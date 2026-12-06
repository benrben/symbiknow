"""SYMBIKNOW_SENSES_RESIDENT=one keeps a single sense model in memory; SYMBIKNOW_SENSES_IDLE_SECONDS drops them all.

Everything here uses tiny fake models: the point is when a model lives in memory, not what it computes."""
import gc
import threading
import time
import weakref

import numpy as np
import pytest

from symbiknow import senses
from symbiknow.embeddings import runtime as embeddings
from symbiknow.senses import runtime


class FakeModel:
    def __init__(self, name):
        self.name = name

    def encode(self, inputs, **_):
        return np.ones((len(inputs), 3), dtype=np.float32)


@pytest.fixture
def fakes(monkeypatch):
    """Fake builds that remember every model they made (weakly), where each build ran and what was alive then."""
    log = {"built": [], "alive_at_build": [], "build_threads": [], "free_threads": [], "trims": 0, "refs": []}
    monkeypatch.delenv("SYMBIKNOW_SENSES_RESIDENT", raising=False)
    monkeypatch.delenv("SYMBIKNOW_SENSES_IDLE_SECONDS", raising=False)
    monkeypatch.setenv("SYMBIKNOW_SENSES_WORKER", "inline")  # these tests fake in-process builds
    monkeypatch.setattr(runtime, "unavailable_reason", lambda name: None)
    monkeypatch.setattr(runtime, "_device", lambda: "cpu")
    monkeypatch.setattr(runtime, "root", lambda: "/fake")

    def build(name, folder, device):
        gc.collect()
        log["alive_at_build"].append(sum(ref() is not None for ref in log["refs"]))
        log["build_threads"].append(threading.current_thread().name)
        model = FakeModel(name)
        log["refs"].append(weakref.ref(model))
        log["built"].append(name)
        return model

    def trim():
        log["trims"] += 1

    def release(force=False):
        log["free_threads"].append(threading.current_thread().name)

    monkeypatch.setattr(runtime, "_build", build)
    monkeypatch.setattr(runtime, "_trim_heap", trim)
    monkeypatch.setattr(runtime, "_release_cache", release)
    runtime._MODELS.clear()
    runtime._TURNS.__init__()
    runtime._MEMORY.update(loads=0, swaps=0, unloads=0, load_seconds=0.0, last_used=time.monotonic())
    log["alive"] = lambda: (gc.collect(), sum(ref() is not None for ref in log["refs"]))[1]
    yield log
    from symbiknow.senses import process as sense_process

    sense_process.stop()
    if runtime._IDLE["timer"] is not None:
        runtime._IDLE["timer"].cancel()
        runtime._IDLE["timer"] = None
    runtime._MODELS.clear()


def use(name):
    return runtime._timed(name, 1, lambda model: model.name)


def test_default_keeps_eyes_with_pointer_and_change_replaces_them(fakes):
    assert runtime.resident() == "pair" and runtime.idle_seconds() == 0.0
    for name in ("eyes", "pointer"):
        use(name)
    assert fakes["alive"]() == 2 and sorted(senses.stats()["memory"]["loaded"]) == ["eyes", "pointer"]
    use("change")
    assert fakes["alive"]() == 1 and senses.stats()["memory"]["loaded"] == ["change"]
    use("eyes")
    use("pointer")
    assert fakes["built"] == ["eyes", "pointer", "change", "eyes", "pointer"] and fakes["alive"]() == 2
    memory = senses.stats()["memory"]
    assert memory["resident"] == "pair" and memory["swaps"] == 2 and sorted(memory["loaded"]) == ["eyes", "pointer"]
    assert runtime._IDLE["timer"] is None  # idle 0 = never: no timer at all


def test_one_swaps_in_order_and_never_holds_two(fakes, monkeypatch):
    monkeypatch.setenv("SYMBIKNOW_SENSES_RESIDENT", "one")
    order = ["eyes", "pointer", "pointer", "change", "eyes", "eyes", "pointer"]
    for name in order:
        assert use(name) == name
        assert fakes["alive"]() == 1
    assert fakes["built"] == ["eyes", "pointer", "change", "eyes", "pointer"]
    assert fakes["alive_at_build"] == [0, 0, 0, 0, 0]  # the old model was gone before the next one was read
    memory = senses.stats()["memory"]
    assert memory["loaded"] == ["pointer"] and memory["loads"] == 5 and memory["swaps"] == 4
    assert memory["load_seconds"] >= 0 and fakes["trims"] == 4


def test_one_runs_one_sense_at_a_time_across_threads(fakes, monkeypatch):
    monkeypatch.setenv("SYMBIKNOW_SENSES_RESIDENT", "one")
    running, widest, guard = set(), [0], threading.Lock()

    def slow(model):
        with guard:
            running.add(model.name)
            widest[0] = max(widest[0], len(running))
        time.sleep(0.03)
        with guard:
            running.discard(model.name)

    callers = [threading.Thread(target=runtime._timed, args=(name, 1, slow)) for name in ("eyes", "pointer", "change") * 3]
    [t.start() for t in callers]
    [t.join() for t in callers]
    assert widest[0] == 1 and fakes["alive"]() == 1


def _queue(name, record):
    thread = threading.Thread(target=runtime._timed, args=(name, 1, lambda model: record.append(name)))
    thread.start()
    return thread


def _wait_for(predicate):
    deadline = time.monotonic() + 5
    while not predicate() and time.monotonic() < deadline:
        time.sleep(0.005)
    assert predicate()


def test_the_loaded_sense_keeps_its_turn_while_its_own_work_waits(fakes, monkeypatch):
    monkeypatch.setenv("SYMBIKNOW_SENSES_RESIDENT", "one")
    release, inside, record = threading.Event(), threading.Event(), []

    def blocker(model):
        inside.set()
        release.wait(5)

    holder = threading.Thread(target=runtime._timed, args=("eyes", 1, blocker))
    holder.start()
    assert inside.wait(5)
    threads = []
    for name in ("pointer", "eyes", "eyes", "change"):  # pointer asked first, but eyes holds the slot and has more work
        threads.append(_queue(name, record))
        _wait_for(lambda n=len(threads): len(runtime._TURNS.waiting) == n)
    release.set()
    [t.join() for t in [holder, *threads]]
    assert record == ["eyes", "eyes", "pointer", "change"]
    assert fakes["built"] == ["eyes", "pointer", "change"]  # eyes was not swapped out between its own calls


def test_a_waiting_sense_is_not_starved_by_a_long_stream(fakes, monkeypatch):
    monkeypatch.setenv("SYMBIKNOW_SENSES_RESIDENT", "one")
    monkeypatch.setattr(runtime, "MAX_STREAK", 2)
    release, inside, record = threading.Event(), threading.Event(), []

    def blocker(model):
        inside.set()
        release.wait(5)

    holder = threading.Thread(target=runtime._timed, args=("eyes", 1, blocker))
    holder.start()
    assert inside.wait(5)
    threads = []
    for name in ("pointer", "eyes", "eyes", "eyes", "eyes"):
        threads.append(_queue(name, record))
        _wait_for(lambda n=len(threads): len(runtime._TURNS.waiting) == n)
    release.set()
    [t.join() for t in [holder, *threads]]
    assert record[:2] == ["eyes", "pointer"]  # eyes kept the slot for one more call, then the oldest waiter went
    assert sorted(record) == ["eyes"] * 4 + ["pointer"]


@pytest.mark.parametrize("mode", ["all", "one"])
def test_idle_unload_frees_the_loaded_models(fakes, monkeypatch, mode):
    monkeypatch.setenv("SYMBIKNOW_SENSES_RESIDENT", mode)
    # 1 s, not 0.15 s: on a busy CI runner the shorter timer fired before the "loaded" check below (2026-12-02, -06).
    monkeypatch.setenv("SYMBIKNOW_SENSES_IDLE_SECONDS", "1")
    use("eyes")
    if mode == "all":
        use("pointer")
    assert fakes["alive"]() >= 1
    _wait_for(lambda: not runtime._MODELS)
    assert fakes["alive"]() == 0
    assert senses.stats()["memory"]["loaded"] == [] and senses.stats()["memory"]["unloads"] == 1
    assert use("eyes") == "eyes" and fakes["alive"]() == 1  # asked again: it simply loads again


@pytest.mark.parametrize("mode", ["all", "one"])
def test_a_call_that_fails_after_loading_still_starts_the_idle_clock(fakes, monkeypatch, mode):
    monkeypatch.setenv("SYMBIKNOW_SENSES_RESIDENT", mode)
    monkeypatch.setenv("SYMBIKNOW_SENSES_IDLE_SECONDS", "0.15")

    def broken(model):
        raise RuntimeError("the call itself failed")

    with pytest.raises(RuntimeError, match="the call itself failed"):
        runtime._timed("eyes", 1, broken)
    assert runtime._MODELS  # the model was loaded before the call failed
    _wait_for(lambda: not runtime._MODELS)


def test_idle_clock_restarts_with_each_call(fakes, monkeypatch):
    monkeypatch.setenv("SYMBIKNOW_SENSES_IDLE_SECONDS", "0.3")
    use("eyes")
    for _ in range(4):
        time.sleep(0.12)
        use("eyes")  # a call every 0.12 s: never 0.3 s without one
    assert runtime._MODELS and fakes["built"] == ["eyes"]
    _wait_for(lambda: not runtime._MODELS)


def test_unload_waits_for_a_running_call(fakes, monkeypatch):
    monkeypatch.setenv("SYMBIKNOW_SENSES_RESIDENT", "one")
    release, inside = threading.Event(), threading.Event()

    def blocker(model):
        inside.set()
        release.wait(5)

    holder = threading.Thread(target=runtime._timed, args=("eyes", 1, blocker))
    holder.start()
    assert inside.wait(5)
    result = []
    unloader = threading.Thread(target=lambda: result.append(senses.unload()))
    unloader.start()
    time.sleep(0.1)
    assert runtime._MODELS and not result  # the model in use was not pulled away
    release.set()
    holder.join()
    unloader.join()
    assert result == [["eyes"]] and not runtime._MODELS


def test_unload_of_one_sense_leaves_the_others(fakes):
    for name in ("eyes", "pointer"):
        use(name)
    assert senses.unload(("eyes",)) == ["eyes"]
    assert [key[0] for key in runtime._MODELS] == ["pointer"] and fakes["alive"]() == 1


def test_the_model_manager_unload_drops_the_eyes_model_too(fakes, monkeypatch):
    monkeypatch.setattr(senses, "available", lambda name: True)
    manager = embeddings.ModelManager(timeout=0)
    monkeypatch.setattr(embeddings, "descriptor", lambda: {"model": "fake"})
    assert manager._encode(["title: a | text: b"]).shape == (1, 3)
    assert [key[0] for key in runtime._MODELS] == ["eyes"] and fakes["alive"]() == 1
    manager.unload(force=True)
    assert not runtime._MODELS and fakes["alive"]() == 0
    assert manager.runtime is None


@pytest.mark.parametrize("mode", ["all", "one"])
def test_on_mps_loading_swapping_and_freeing_stay_on_the_one_gpu_thread(fakes, monkeypatch, mode):
    monkeypatch.setattr(runtime, "_device", lambda: "mps")
    monkeypatch.setenv("SYMBIKNOW_SENSES_RESIDENT", mode)
    threads = [threading.Thread(target=use, args=(name,)) for name in ("eyes", "pointer", "change", "eyes")]
    [t.start() for t in threads]
    [t.join() for t in threads]
    senses.unload()
    assert fakes["build_threads"] and all(n.startswith("symbiknow-gpu") for n in fakes["build_threads"])
    assert fakes["free_threads"] and all(n.startswith("symbiknow-gpu") for n in fakes["free_threads"])
    assert not runtime._MODELS


def test_a_failed_load_leaves_an_empty_slot_not_a_stuck_turn(fakes, monkeypatch):
    monkeypatch.setenv("SYMBIKNOW_SENSES_RESIDENT", "one")
    use("eyes")
    real = runtime._build

    def broken(name, folder, device):
        raise OSError("disk gone")

    monkeypatch.setattr(runtime, "_build", broken)
    with pytest.raises(OSError):
        use("pointer")
    monkeypatch.setattr(runtime, "_build", real)
    assert use("change") == "change" and not runtime._TURNS.busy


@pytest.mark.parametrize("name,value", [("SYMBIKNOW_SENSES_RESIDENT", "two"), ("SYMBIKNOW_SENSES_IDLE_SECONDS", "soon"),
                                        ("SYMBIKNOW_SENSES_IDLE_SECONDS", "-1")])
def test_bad_settings_are_refused_with_the_name(monkeypatch, name, value):
    monkeypatch.setenv(name, value)
    with pytest.raises(ValueError, match=name):
        runtime.resident() if "RESIDENT" in name else runtime.idle_seconds()
