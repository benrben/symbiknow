#!/usr/bin/env python3
"""Run a command while holding the SLLM GPU lock (rule 094), same protocol as playground/src/sllm_playground/gpu.py.

    with_gpu_lock.py [--owner NAME] [--poll S] [--timeout S] -- cmd args...

/tmp/sllm-gpu.lock is created atomically (O_EXCL) holding JSON {owner, pid, start_time, start_iso}. If it exists and
its pid is alive the script polls every --poll seconds (default 30) and gives up after --timeout (default 1200).
A lock whose pid is dead is stale and is removed. The lock is released (only if it still names this pid) when the
command exits, on SIGINT/SIGTERM, or on error. The command's exit status is returned.

Waiters take turns in arrival order (D040): each waiter drops a ticket in /tmp/sllm-gpu.queue named by its arrival time
and only tries the lock while its ticket is the oldest live one, so a holder that re-queues goes behind the others.
Tickets of dead pids are dropped. Clients that do not queue (playground gpu.py) still contend for the lock itself.

Dev mode (D051, `--dev`): short development runs share the GPU. A dev run takes one of SLLM_GPU_DEV_SLOTS (default 3)
slot files in /tmp/sllm-gpu.dev instead of the lock, and only while nobody holds the lock or waits for it, and only
while the declared GPU memory of all dev runs (--mem-gb each, default 8) stays within SLLM_GPU_DEV_MEM_GB (default 28;
the machine's GPU wired-memory limit is about 40 GB and running past it fails command buffers with out-of-memory). It is killed
(whole process group) after --max-seconds (default 180) and then exits 124. Its numbers are for iteration only, never
for a decision. An exclusive holder waits for the dev slots to drain before running, so decision numbers stay quiet.
A dev run whose --mem-gb alone is above SLLM_GPU_DEV_MEM_GB could never start: it exits 2 at once with a message.
"""
import argparse
import contextlib
import fcntl
import json
import os
import signal
import subprocess
import sys
import time
from datetime import datetime, timezone

LOCK = "/tmp/sllm-gpu.lock"
QUEUE = "/tmp/sllm-gpu.queue"
DEV = "/tmp/sllm-gpu.dev"
DEV_SLOTS = int(os.environ.get("SLLM_GPU_DEV_SLOTS", "3"))
DEV_MEM_GB = float(os.environ.get("SLLM_GPU_DEV_MEM_GB", "28"))


def pid_alive(pid):
    if pid <= 0:
        return False
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return False
    except PermissionError:
        return True
    return True


def read_lock():
    try:
        with open(LOCK) as f:
            raw = f.read()
            age = time.time() - os.fstat(f.fileno()).st_mtime
    except FileNotFoundError:
        return None
    try:
        d = json.loads(raw)
        return {"owner": d["owner"], "pid": int(d["pid"]), "start_time": float(d["start_time"])}
    except (ValueError, KeyError, TypeError):
        return {"owner": "unknown", "pid": -1, "start_time": 0.0, "broken": True, "age": age}


@contextlib.contextmanager
def protocol_guard():
    # Never unlink the guard: all contenders must flock the same inode.
    with open(LOCK + ".guard", "a") as guard:
        fcntl.flock(guard, fcntl.LOCK_EX)
        try:
            yield
        finally:
            fcntl.flock(guard, fcntl.LOCK_UN)


def try_acquire(owner):
    with protocol_guard():
        return _try_acquire(owner)


def _try_acquire(owner):
    for _ in range(3):
        try:
            fd = os.open(LOCK, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o644)
        except FileExistsError:
            info = read_lock()
            if info is None:
                continue
            if info.get("broken"):
                if info["age"] > 60:  # creator is long gone; same rule as gpu.py
                    _break(info)
                    continue
                return False
            if not pid_alive(info["pid"]):
                _break(info)
                continue
            return False
        now = time.time()
        payload = {"owner": owner, "pid": os.getpid(), "start_time": now,
                   "start_iso": datetime.fromtimestamp(now, timezone.utc).isoformat()}
        try:
            os.write(fd, json.dumps(payload).encode())
        finally:
            os.close(fd)
        return True
    return False


def _break(seen):
    # Called under protocol_guard; revalidate after a competing stale observer.
    current = read_lock()
    if current is None:
        return
    if (current["pid"], current["start_time"], current.get("broken", False)) != (
            seen["pid"], seen["start_time"], seen.get("broken", False)):
        return
    dequeue(LOCK)
    print(f"with_gpu_lock: broke stale lock (owner={seen['owner']} pid={seen['pid']})", file=sys.stderr)


def enqueue():
    os.makedirs(QUEUE, exist_ok=True)
    ticket = os.path.join(QUEUE, f"{time.time_ns():020d}-{os.getpid()}")
    open(ticket, "x").close()
    return ticket


def dequeue(ticket):
    try:
        os.unlink(ticket)
    except FileNotFoundError:
        pass


def first_in_line(ticket):
    """True when `ticket` is the oldest ticket whose pid is alive; dead waiters' tickets are dropped."""
    for name in sorted(os.listdir(QUEUE)):
        path = os.path.join(QUEUE, name)
        if path == ticket:
            return True
        try:
            pid = int(name.rsplit("-", 1)[1])
        except (IndexError, ValueError):
            continue
        if pid_alive(pid):
            return False
        dequeue(path)
    return True  # our own ticket vanished: we are not behind anyone


def lock_busy():
    info = read_lock()
    return info is not None and (info.get("broken") or pid_alive(info["pid"]))


def waiters():
    """Live exclusive waiters in the queue (dead tickets are dropped)."""
    n = 0
    for name in os.listdir(QUEUE) if os.path.isdir(QUEUE) else []:
        try:
            pid = int(name.rsplit("-", 1)[1])
        except (IndexError, ValueError):
            continue
        if pid_alive(pid):
            n += 1
        else:
            dequeue(os.path.join(QUEUE, name))
    return n


def dev_holders():
    with protocol_guard():
        return _dev_holders()


def _dev_holders():
    """(pid, declared GB) of live dev runs; slots of dead pids are freed. A slot file holds "pid [gb]". A slot that
    is still being published (created, not yet written) counts as live (pid 0) for 60 s."""
    pids = []
    for name in os.listdir(DEV) if os.path.isdir(DEV) else []:
        path = os.path.join(DEV, name)
        try:
            with open(path) as f:
                parts = f.read().split()
                age = time.time() - os.fstat(f.fileno()).st_mtime
            try:
                pid = int(parts[0])
                gb = float(parts[1]) if len(parts) > 1 else 8.0
            except (IndexError, ValueError):
                pid, gb = (0 if age <= 60 else -1), 8.0
        except FileNotFoundError:
            continue
        if pid == 0 or pid_alive(pid):
            pids.append((pid, gb))
        else:
            dequeue(path)
    return pids


def try_dev_slot(mem_gb):
    """Check the budget and claim a slot under the protocol guard, so simultaneous dev runs cannot all pass the check."""
    with protocol_guard():
        return _try_dev_slot(mem_gb)


def _try_dev_slot(mem_gb):
    if lock_busy() or waiters():
        return None
    os.makedirs(DEV, exist_ok=True)
    # The older clients serialize the claim with DEV.mutex only; take it too (inside the guard, always in this order)
    with open(DEV + ".mutex", "a") as m:
        fcntl.flock(m, fcntl.LOCK_EX)
        try:
            return _claim_dev_slot(mem_gb)
        finally:
            fcntl.flock(m, fcntl.LOCK_UN)


def _claim_dev_slot(mem_gb):
    if sum(gb for _, gb in _dev_holders()) + mem_gb > DEV_MEM_GB:  # also frees the slots of dead runs
        return None
    for i in range(DEV_SLOTS):
        path = os.path.join(DEV, f"slot-{i}")
        try:
            fd = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o644)
        except FileExistsError:
            continue
        os.write(fd, f"{os.getpid()} {mem_gb:g}".encode())
        os.close(fd)
        if lock_busy() or waiters():  # an exclusive run arrived meanwhile: it goes first
            dequeue(path)
            return None
        return path
    return None


def run_capped(cmd, max_seconds):
    p = subprocess.Popen(cmd, start_new_session=True)
    try:
        try:
            return p.wait(timeout=max_seconds)
        except subprocess.TimeoutExpired:
            print(f"with_gpu_lock: dev run passed {max_seconds:.0f}s; killing it", file=sys.stderr)
            return 124
    finally:
        # Keep the lease until the child AND any descendants have been stopped.
        # This also runs when the wrapper alone receives SIGINT/SIGTERM.
        previous = {sig: signal.signal(sig, signal.SIG_IGN) for sig in (signal.SIGINT, signal.SIGTERM)}
        try:
            with contextlib.suppress(ProcessLookupError):
                os.killpg(p.pid, signal.SIGTERM)
            try:
                p.wait(timeout=5)
            except subprocess.TimeoutExpired:
                pass
            with contextlib.suppress(ProcessLookupError):
                os.killpg(p.pid, signal.SIGKILL)
            p.wait()
        finally:
            for sig, handler in previous.items():
                signal.signal(sig, handler)


def release():
    with protocol_guard():
        _release()


def _release():
    info = read_lock()
    if info is not None and info["pid"] == os.getpid():
        try:
            os.unlink(LOCK)
        except FileNotFoundError:
            pass


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--owner", default="sllm-playground-phase1-task1")
    ap.add_argument("--poll", type=float, default=30.0)
    ap.add_argument("--timeout", type=float, default=1200.0)
    ap.add_argument("--dev", action="store_true", help="share the GPU with other dev runs (iteration numbers only)")
    ap.add_argument("--max-seconds", type=float, default=180.0, help="dev runs only: kill after this long")
    ap.add_argument("--mem-gb", type=float, default=8.0, help="dev runs only: GPU memory this run may use (budgeted)")
    ap.add_argument("cmd", nargs=argparse.REMAINDER)
    a = ap.parse_args()
    cmd = a.cmd[1:] if a.cmd[:1] == ["--"] else a.cmd
    if not cmd:
        ap.error("no command")

    def on_signal(signum, _frame):
        sys.exit(128 + signum)

    signal.signal(signal.SIGINT, on_signal)
    signal.signal(signal.SIGTERM, on_signal)
    deadline = time.monotonic() + a.timeout
    if a.dev and a.mem_gb > DEV_MEM_GB:
        # Such a run could never get a slot (the budget is for all dev runs together): fail now instead of waiting.
        print(f"with_gpu_lock: --mem-gb {a.mem_gb:g} is above the whole dev budget (SLLM_GPU_DEV_MEM_GB={DEV_MEM_GB:g}), "
              "so this dev run could never start; lower --mem-gb or take the exclusive lock (drop --dev)", file=sys.stderr)
        return 2
    if a.dev:
        slot = None
        try:
            while (slot := try_dev_slot(a.mem_gb)) is None:
                print("with_gpu_lock: dev slots or GPU memory budget full, or an exclusive run is due; waiting", file=sys.stderr)
                if time.monotonic() + min(a.poll, 10) > deadline:
                    print(f"with_gpu_lock: gave up after {a.timeout:.0f}s", file=sys.stderr)
                    return 75
                time.sleep(min(a.poll, 10))
            return run_capped(cmd, a.max_seconds)
        finally:
            if slot:
                with protocol_guard():
                    dequeue(slot)

    ticket = enqueue()
    try:
        while not (first_in_line(ticket) and try_acquire(a.owner)):
            info = read_lock()
            held = f"held by {info['owner']} pid={info['pid']}" if info else "queued behind earlier waiters"
            print(f"with_gpu_lock: {held}; waiting", file=sys.stderr)
            if time.monotonic() + a.poll > deadline:
                print(f"with_gpu_lock: gave up after {a.timeout:.0f}s", file=sys.stderr)
                return 75
            time.sleep(a.poll)
        dequeue(ticket)
        while dev_holders():
            print("with_gpu_lock: waiting for dev runs to finish", file=sys.stderr)
            if time.monotonic() + min(a.poll, 5) > deadline:
                print(f"with_gpu_lock: gave up waiting for dev runs after {a.timeout:.0f}s", file=sys.stderr)
                return 75
            time.sleep(min(a.poll, 5))
        return run_capped(cmd, None)
    finally:
        dequeue(ticket)
        release()


if __name__ == "__main__":
    sys.exit(main())
