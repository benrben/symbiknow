# Symbiknow (`v0.2.0`)

Symbiknow is a **zero-ML, local-first OCFL document library and Brain server** for people and coding agents. Its browser (`frontend/` + `brain-ui`) and MCP clients share the same exact originals, version history, and instant in-process `ripgrep` search.

- **Single static Rust binary (`server/`):** ~10 MB binary, ~18 MB peak RSS, ~42 ms cold start, zero Python/PyTorch/ONNX/Docling/LanceDB runtime.
- **Keep the source:** exact original bytes in OCFL 1.1 (`rocfl` in-process) with `expected_version` optimistic locking and version history.
- **Instant `ripgrep` search:** in-process `grep-searcher` + `grep-regex` over an atomic plain-text mirror (`6–13 ms` p50, literal or regex, English + Hebrew + code, zero staleness).
- **Zero-ML document extraction:** UTF-8 text/Markdown/code, DOCX/XLSX XML, born-digital PDF (`lopdf` with `[Page N]` offsets), and raster images via `description`.
- **`project-brain` protocol built in:** ships `project-brain`, `project-brain-templates`, `factory-brain`, `symbiknow-searching`, and `symbiknow-writing` skills plus built-in `check_brain` and `lookup_rules` MCP/HTTP tools.

## Quick start (`v0.2.0` Rust server)

```sh
cargo build --release --manifest-path server/Cargo.toml
npm --prefix frontend ci && npm --prefix frontend run build

# Local UI + HTTP MCP (serves frontend/dist on 127.0.0.1:8765)
./server/target/release/symbiknow serve --data-dir ./data --port 8765 --frontend-dist ./frontend/dist

# Brain mode (for Factory Anything, 127.0.0.1:8790, Bearer auth + scoped keys)
./server/target/release/symbiknow serve --brain --data-dir ./brain-data --port 8790

# Standalone MCP stdio
./server/target/release/symbiknow stdio --data-dir ./data
```

### Factory Anything Contract (`brain-v0.2.0`)

- **Server binary:** `server/target/release/symbiknow` (no Python venv, no model downloads, no `fetch-models`, `GET /health` immediately returns `{"status":"ready","version":"0.2.0"}`).
- **UI package:** `frontend/brain-ui-0.2.0.tgz` (`npm --prefix frontend run brain:pack`).
- **Auth & keys:** Unchanged — `POST/GET /brain/keys`, `DELETE /brain/keys/{name}`, `Authorization: Bearer <key|admin>`, `X-Brain-Actor`, folder-prefix scoping (`Factories / A` covers `Factories / A / x`, not `Factories / AB`).
- **MCP tools (`/mcp`, Streamable HTTP JSON-RPC 2.0):**
  - Read-only: `search` (`rg` literal/regex), `list_documents`, `read_text`, `download`, `get_taxonomy`, `get_organization_history`, `list_skills`, `read_skill`, `check_brain`, `lookup_rules`.
  - Write: `upload`, `edit_text` (`expected_version`), `describe`, `organize`, `remove_file` (`can_delete`).
- **Retired in `v0.2.0`:** All local ML models (`Eyes`, `Pointer`, `Change`, `Docling`, `LanceDB`, `sense-worker`) and ML-only tools (`ask`, `conclude`, `imagine`, `notes`, `check_note`, `focus`, `changed_since`).

---

## Legacy Python Backend (`v0.1.3` — kept during transition)

## Quick start

Requirements: Python 3.12 or 3.13, [uv](https://docs.astral.sh/uv/), Node.js 22+,
and a native build toolchain. The setup scripts install the pinned storage helpers.
Run from the repository root:

```sh
# Only create .env if you do not already have one.
test -f .env || cp .env.example .env
uv sync --locked
npm --prefix frontend ci
sh scripts/setup/install_rocfl.sh
sh scripts/setup/install_ocfl_reader.sh
```

Review `.env` before indexing. Search runs on Symbiknow's own three small models in
`models/senses` (Git LFS; run `git lfs pull` after cloning): Eyes makes the search vectors,
Pointer puts the passage that answers first, and the change judge lists what changed between
versions. They pick CUDA, then Apple MPS, then CPU (`SYMBIKNOW_SENSES_DEVICE`). An index built
by an earlier model (EmbeddingGemma) is re-indexed automatically at startup; keyword search
works meanwhile.
Docling's document-reading models may download during the first conversion. `SYMBIKNOW_STORAGE_ONLY=1` enables original
transfers without ingestion/search.

```sh
sh scripts/dev.sh
```

Open the [browser](http://127.0.0.1:5173). The backend is on port 8765 and the
[MCP endpoint](http://127.0.0.1:8765/mcp) is shared with it.
Run **one backend per data directory**; connect MCP clients over HTTP while the UI runs.
`sh scripts/web.sh` builds and serves the frontend on the backend port.
For a standalone stdio owner instead, stop that backend and run `uv run symbiknow`.

The backend package is `backend/symbiknow`; frontend features live under
`frontend/src/features`. Old `app.*` launchers are retired.

Folders, groups and relationships saved by earlier automatic organization stay and keep working,
and manual placements, corrections and their history are unchanged. A document that was not
placed by earlier automatic organization reads as `not_evaluated`, as do documents that were once
marked failed or pending. A changed or deleted file removes the links and groups that cited its old text.

**Ask** (the MCP `ask` tool, `search` with `mode="answer"` or `evaluate=true`, and the browser's Ask)
returns `answer.status`: `answered` (with `document_id`, `version`, `evidence_id` and `score` of the best
passage), `not_found` (no passage reached the cut-off) or `unavailable` (the Pointer model is off or
missing; matches still come back). Each match carries `answer_check` (`answers` or `related`, with the
score and its best passage). The cut-off is `ANSWER_LOGIT` in `backend/symbiknow/search/pointer.py`;
set `SYMBIKNOW_ANSWER_LOGIT` to change it without editing code.

**Ask an agent** opens the local chat panel. Claude Code, Codex, or Antigravity CLI
must already be installed and signed in. Claude requires restricted-tool support;
Codex 0.162.1+ and Antigravity 1.4.6+ are accepted; those versions passed the tool-isolation check. They use only application tools, stream
answers, open evidence in the reader, and request approval before library changes.
Choose the provider, model, and supported reasoning effort before starting a chat.
Models come from the installed CLI; Refresh updates the list. Your last choices
are remembered locally. The + button starts a new chat to choose another model.
The conversation shows Markdown answers and ordered tool steps with results,
elapsed time, and approval previews. Expand the panel for more room; scroll back
without losing your place while the agent works, then use Jump to latest.
The compact panel uses smaller cards and spacing. Agents can run searches in the UI,
navigate folders/groups, select files, switch list/grid/map and sorting, control
reader tabs/expansion, close documents and scroll. Tool cards show the resulting
view or a reason the action could not finish. Back restores the previous view;
typing, navigation and Stop take priority over pending agent actions.
Closing chat ends the session; Stop cancels a turn and the next message resumes it.
Gemini's ACP driver remains untested and unavailable until its CLI login and native
restrictions are verified.
Antigravity CLI is detected separately through `agy`, including installations in
`~/.local/bin`. Its native streaming bridge uses a private session profile and an
explicit application MCP allowlist, excluding inherited plugins, hooks and native
file, terminal and browser tools. It preserves your existing CLI login and global
settings. Versions older than the verified minimum remain unavailable; each start still applies and checks the restrictions.

## Brain mode (another program's shared memory)

Brain mode is a headless Symbiknow server that another program (Factory Anything, "FA") installs as a normal
dependency and runs on its own data folder and port. Every Factory's agents share it as long-term memory, and FA shows
its screens in FA's own "Brain" tab. Ben's own app (`sh scripts/dev.sh`, port 8765) does not change.

It needs no Node, no shell setup and no Rust. The wheel carries prebuilt `rocfl`, `symbiknow-ocfl-reader`, and
`symbiknow-sense-worker` with `libonnxruntime`, for macOS arm64 and Linux x86_64/aarch64 (built by
`scripts/brain/build_native.sh`).
Supported platforms: macOS on Apple Silicon (arm64), and Linux x86_64 and aarch64. Intel Macs are not supported:
PyTorch 2.14.1, which this project pins, has no macOS x86_64 wheel (PyPI's last one is 2.2.2), so brain mode cannot be
installed there whatever the native helpers do. The three local models (about
517 MB) download by themselves on first start into `<data-dir>/models`, each checked against its SHA-256. There is no
in-app agent chat, no Jev and no other hosted call.

### CONTRACT for Factory Anything

**1. Install**

```sh
uv add /path/to/symbiknow          # or a built wheel: uv add /path/to/symbiknow-0.1.3-py3-none-any.whl
npm install /path/to/brain-ui-0.1.1.tgz     # the screens; build it with `npm --prefix frontend run brain:pack`
```

Python 3.12 or 3.13. Do not install from a `git+https` URL without `GIT_LFS_SKIP_SMUDGE=1`: the repository keeps the
models in Git LFS. `SYMBIKNOW_BRAIN_MODELS_SOURCE` (an https base URL, or a folder laid out like `models/senses`)
replaces the download source, for offline installs.

On Linux, `torch` from PyPI pulls in about 4 GB of NVIDIA CUDA libraries that a CPU-only brain never uses (the venv is
6.0 GB). To keep it near 1.6 GB, make `torch` and `torchvision` direct dependencies of FA's own project and point them
at PyTorch's CPU index (a `[tool.uv.sources]` entry only applies to the project that writes it, so it must be FA's):

```toml
[[tool.uv.index]]
name = "pytorch-cpu"
url = "https://download.pytorch.org/whl/cpu"
explicit = true

[tool.uv.sources]
torch = { index = "pytorch-cpu", marker = "sys_platform == 'linux'" }
torchvision = { index = "pytorch-cpu", marker = "sys_platform == 'linux'" }
```

with `torch==2.14.1` and `torchvision==0.29.1` in FA's `dependencies`. Checked on Linux aarch64: `scripts/brain/smoke.py`
passes the same 127 checks.

**2. Start and stop**

```sh
symbiknow-brain serve --data-dir <dir> --port <port> --admin-token-file <file>   # default port 8790
symbiknow-brain fetch-models --data-dir <dir>                                     # optional: download models only
```

```python
from symbiknow.brain import launcher
brain = launcher.start(data_dir, port=8790, admin_token_file=None, timeout=600.0, env=None, on_progress=None)
brain.url, brain.mcp_url, brain.admin_token, brain.health(), brain.wait_ready(), brain.stop()
```

- It binds 127.0.0.1 only. One server per data folder: a second start on the same folder, or on a busy port, fails at
  once (`BrainStartError` from the launcher, exit code 2 from the CLI).
- The admin token file is created with a random token (mode 0600) if it is missing. Default: `<data-dir>/admin-token`.
- The server log is `<data-dir>/brain.log`. `start()` raises `BrainStartError` with the log tail if the server exits,
  reports an error, or does not become ready in time.
- Measured on Ben's Mac: first start with the model download 113 s; later starts about 5 s to ready.
- **Pointer, Ask lines, and PDF reading changed in 0.1.2.** Pointer is Ettin 17M. A fixed score shift keeps the answer
  cutoff at 3.0. Ask scores lines from the best 5 passages, and at most 48 lines (`SYMBIKNOW_POINTER_LINES`,
  `SYMBIKNOW_POINTER_LINE_CAP`). PDF layout is the same Heron model on ONNX Runtime, and a PDF that already has a text
  layer skips OCR.
- **Search and PDFs changed in 0.1.3.** PDFs index again: 0.1.2 failed every PDF ("Docling conversion failed
  (ModuleNotFoundError)") because `onnxruntime` was not a dependency. Search now ranks a passage by its own match plus
  the match of its best line, from one small vector per line stored with the passage. A library indexed before 0.1.3
  gets these line vectors once, in the background after the first start (1,770 passages took 38 s on Ben's Mac); until
  then search keeps the old order. Indexing a long text file takes about twice as long. In the reader, "Show on page N"
  opens a PDF result on its page with the passage marked (brain-ui 0.1.1).
- **Lean senses (opt-in).** With `SYMBIKNOW_SENSES_IDLE_SECONDS` unset or `0`, senses still run in-process with torch.
  Setting it above 0 moves them into `symbiknow-sense-worker`, which exits after that many idle seconds. That path
  needs `eyes.onnx`, `pointer.onnx` and `change.onnx` in `<data-dir>/models/senses/onnx/` (about 900 MB, on the
  brain-v0.1.2 release, not in the wheel or Git). A missing file or binary fails the first sense call and names the file.

**3. Health** — `GET /health`, no key needed:

| status | meaning | extra fields |
|---|---|---|
| `loading_models` | downloading or warming the models | `phase` (`downloading_models` or `warming_up`), `progress` {`done_bytes`, `total_bytes`, `file`, `files_done`, `files_total`} |
| `ready` | models present and warm; the first search will not stall | |
| `error` | start failed; a restart resumes a partial download | `error` |

Every answer also has `version`.

**4. Keys (admin API)** — admin token only, from 127.0.0.1 only. Errors are `{"error": "..."}`.

| Call | Body / result |
|---|---|
| `POST /brain/keys` | `{name, read_folders, write_folders, can_delete}` → 201 `{name, key, read_folders, write_folders, can_delete, created_at}`. The `key` is shown once; only its hash is stored. 409 if the name exists (revoked names stay taken). |
| `GET /brain/keys` | `{keys: [{name, read_folders, write_folders, can_delete, created_at, revoked_at}]}`, never a secret |
| `DELETE /brain/keys/{name}` | revokes at once, also for open sessions; 404 for an unknown name |

- Suggested layout: each Factory gets `Factories / <Factory>`; `Shared` holds lessons every Factory can use. A
  folder in a scope covers itself and every folder under it (`Factories / A` covers `Factories / A / x`, not
  `Factories / AB`). Write access includes read. `can_delete` defaults to false. Unfiled files are admin-only.
- The server enforces scopes on every tool: search results, counts, notes, changes, job results and errors never show
  another folder. A forbidden file gives the same "not found" error as a missing one. A job's result is visible only
  to the key that started it.
- A key creates new files with `upload_folder` into a folder it can write. Plain `upload` of a new file is refused.

**5. Headers**

| Header | Who sends it | Value |
|---|---|---|
| `Authorization` | FA's server on every `/mcp`, `/api/*` and `/brain/*` call | `Bearer <Factory key>` for agents (MCP only), `Bearer <admin token>` for the Brain tab and admin calls |
| `X-Brain-Actor` | FA's server | `factory=<id>; job=<id>; agent=<name>` for agents, `person` for the Brain tab |

No key or a wrong or revoked key → 401. A Factory key on `/api/*` or `/brain/*` → 403. Every saved version and note
stores `written_by = {key, actor, factory, job, agent, person}`. It is returned in history, download, search and ask
matches, focus, changed_since, notes and the UI API. Requests still must come from 127.0.0.1; the browser
same-origin rule stays for Ben's app.

**6. MCP tools** — `http://127.0.0.1:<port>/mcp`, streamable HTTP. FA's `access: read` gives agents only the
read-only ones.

| Read-only (`readOnlyHint: true`) | Write |
|---|---|
| search, ask, focus, get_job, list_jobs, list_documents, read_text, download, download_folder, notes, imagine, changed_since, get_taxonomy, get_organization_history, list_skills, read_skill | upload, upload_folder, edit_text, describe, conclude, check_note, remove_file (`destructiveHint: true`; needs `can_delete`) |

- `wait_seconds` (0–25) on search, ask, focus, upload and upload_folder returns the finished result in the same call
  (the same payload `get_job` gives). If the job is not done in time you get `{job_id, status}`; poll `get_job`.
- A new file is stored at once but is searchable only after indexing, a few seconds later.
- Version conflicts on `edit_text` (`Expected vN, found vM`) are clean errors: re-read and retry. Tested with 20
  agents writing at once: no save was lost.
- In brain mode the server's instructions point agents at the `factory-brain` skill. `list_skills` shows
  factory-brain, symbiknow-searching, symbiknow-storing and symbiknow-writing.

**7. Screens: `BrainApp`**

```tsx
import { BrainApp, defaultWords, type BrainWords, type BrainView, type BrainTheme } from "brain-ui";
import "brain-ui/style.css";       // every rule sits under .brain-root
import "brain-ui/fa-tokens.css";   // after style.css: maps the screens' variables onto FA's --c-* tokens

<BrainApp
  apiBase="/brain-api"             // required. FA's server forwards `${apiBase}/<action>` to the brain's /api/<action>
  words={{ "nav.library": "Library" }}   // optional; any part of defaultWords, the rest stays English
  theme={{ "--accent": "#c2410c" }}      // optional; any CSS variable, set on the root element
  initialView="library"            // library | search | focus | changes | freshness | organization | transfers
  onNavigate={(view) => {}}        // optional; FA can mirror the screen in its own router
/>
```

- Optional props also include `locale`, `logoSrc`, `className` and `style`.
- The package changes nothing outside its root element: no global styles, no address, title or history changes, no
  page-wide shortcuts. Dialogs and menus render inside the root. Dark mode follows the `dark` class on `<html>`.
- The CSS is not in a cascade layer, so FA's Tailwind base styles cannot override it, and nothing leaks out.
- The browser never holds a key: FA's server adds `Authorization: Bearer <admin token>` and `X-Brain-Actor: person`.

**8. Token mapping** — `brain-ui/fa-tokens.css` (source `frontend/brain-package/fa-tokens.css`) points 52 tokens at
FA's. Examples: `--accent` → `--c-accent`, `--border` → `--c-line`, `--text-secondary` → `--c-muted`, surfaces →
`--c-canvas` / `--c-raised` / `--c-sunken` / `--c-surface`, status colours → `--c-ok` / `--c-warn` / `--c-bad`, shadows
→ `--shadow-card` / `--shadow-pop`, fonts → FA's `--font-sans`. Spacing and text-size tokens keep their own values.
Override any of them with the `theme` prop.

**9. Words** — 670 keys, defaults in `frontend/src/shared/wordsDefaults.ts` and `frontend/src/brain/words.ts`,
exported as `defaultWords`. Keys are grouped by screen (`nav.*`, `brainShell.*`, `searchBar.*`, `fileList.*`,
`documentInspector.*`, `focus.*`, `changes.*`, `freshness.*`, `imagine.*`, `transfers.*` …). `{slot}` placeholders and
plural forms are supported. No default word says "Symbiknow", "Jev", "Pointer" or "Eyes"; the whole thing is called
"Brain". `npm --prefix frontend run brain:build` fails if the built bundle carries one of those words.

**10. Demo** — `BRAIN_URL=http://127.0.0.1:<port> BRAIN_ADMIN_TOKEN_FILE=<file> npm --prefix frontend run brain:demo`
mounts the package with a copy of FA's tokens, a light/dark switch and example words. `scripts/brain/smoke.py` checks
two Factory keys end to end against a running brain; `scripts/brain/bench.py` measures memory and search time.

## Background work and performance

Uploads acknowledge durable chunks before verification and indexing. Semantic,
hybrid, answer and grep searches, Ask,
folder transfers, folder moves and preview generation use
persistent jobs. MCP clients poll `get_job`; final upload chunks return a job ID
per file. The bundled CLI and browser handle polling with backoff. Retrying an
upload requires the same request ID and bytes. Restart resumes unfinished jobs.
Reconnect existing MCP clients after upgrading so they discover `get_job`.
Search, Ask, previews and bulk operations have reserved worker capacity.
Each of those four pools admits up to 256 queued or running jobs, so bulk uploads
cannot consume the search queue. Inactive upload chunks expire after 24 hours;
staging is capped at 1,024 unfinished files and 2 GiB (or the configured file-size
limit, if larger). Expiry preserves durable receipts and active commit jobs.
Legacy original ranges may first return a preparation job; subsequent ranges read
at most two integrity blocks. Always pin the returned version for later ranges.

The reader opens saved text without waiting for summaries or relationship details.
Import receipts show duplicate warnings and offer an explicit, version-guarded
update. Indexing extracts text from DOCX, XLSX and CSV; spreadsheet formulas use
saved calculated values. TXT, Python and shell files, Markdown, HTML and SVG text
are read as text, and scripts never run. PowerPoint, older Office formats and
other unsupported formats remain stored-only, with their originals available to
download. Scanned PDF pages are read with OCR. Images (PNG, JPEG, WebP, GIF, BMP, TIFF)
are stored as uploaded and are searchable only through a description of what they show and
what they are for: the upload screen asks for it, MCP `upload` and `upload_folder` take a
`description` per image, and an image saved without one shows "needs a description" until
the reader or the MCP `describe` tool adds one. Changing a description saves a new version
with the same bytes. Exact
text search accepts ordinary text; command syntax is available under Advanced grep.

Library and taxonomy reads use capped cursor pages. Cursors bind the view and
publication revision; restart paging when the library changes. Original-head and
evidence guards still validate search and organization results. Derived SQLite
read projections rebuild after interrupted publication; `temp/` contains durable
queues, manual placements and receipts and must be included in backups.

Embedding weights stay warm by default. Startup warmup runs in an owned background
thread, so browsing and saved originals do not wait for model loading. Semantic
search still needs the model. Set `SYMBIKNOW_WARMUP=0` to skip startup warmup,
or `SYMBIKNOW_RELEASE_MODELS_AFTER_JOB=1` to trade cold-query latency for
lower model residency on memory-constrained machines. Background native index
maintenance builds ANN/scalar indexes without requiring an offline command.

Document history, evidence sampling and CSV card preparation run outside broad
application locks, then recheck the source and evidence before returning. The UI
loads map neighborhoods only in map view, delays cancellable hover prefetches, and
refreshes only visible cards. Original commits and index publication still use
protected sections to preserve consistent data.

Performance regression commands use temporary synthetic libraries, never `data/`:

```sh
uv run python benchmarks/read_paths.py --documents 1000 --output artifacts/performance --check
uv run python benchmarks/read_paths.py --documents 100000 --output artifacts/performance --check
uv run python benchmarks/vector_candidates.py --output artifacts/performance
uv run python benchmarks/original_ranges.py --output artifacts/performance
npm --prefix frontend run test:performance
```

CI gates core read p95, index bytes, peak RSS and ANN recall, retaining distributions
and profiles. These fixtures do not certify ten-million-document behavior, real
model latency, or cold browser/device performance.

## Agent skills

The MCP server ships seven skills from `backend/symbiknow/skills/`: start, writing,
storing, searching, organizing, transferring and removing. Clients that support the
[MCP Skills extension](https://modelcontextprotocol.io/seps/2640-skills-extension) find
them through `skills/list` and read `skill://<name>/SKILL.md`. Other clients and the
in-app agents use the `list_skills` and `read_skill` tools. Server instructions stay
short and point agents to `symbiknow-start` first. Hosts decide how they use
instructions, so skills are guidance; version guards and approvals remain the protection.

Skills ask agents to keep authored documents near 4,000 tokens and split them above
8,000. Uploads over that size return an advisory `large_document` warning and are
never blocked. Source originals stay whole.

`uv run python benchmarks/skill_evals.py --label NAME` runs a real Claude CLI agent
against a temporary library. Its synthetic tasks are a regression signal,
not a general quality measure.

## Agent knowledge

Start with [AGENTS.md](AGENTS.md). Detailed guides live only in the Symbiknow MCP
library; fetch the Start here document, then only the topics needed for your task.

**Start here:** `3ecbec37-72fd-5602-a1dc-3be8059433e3`

```sh
uv run symbiknow-client --url http://127.0.0.1:8765/mcp \
  download 3ecbec37-72fd-5602-a1dc-3be8059433e3 --output-dir /tmp/symbiknow-guides
```

The hub maps status, history, architecture, setup, working rules, testing, storage,
search, organization, in-app agents, frontend, MCP limits and decisions
to 15 focused documents in the `Symbiknow` library folder.
Search their content with `search(query="distinctive topic", mode="keyword")`.
Guides are reference material, not authorization to run actions.

## Checks and data

```sh
uv run python scripts/checks/architecture.py
uv run python scripts/contracts/generate.py --check
uv run ruff check backend scripts benchmarks
uv run pytest
npm --prefix frontend run test:unit
npm --prefix frontend run build
npm --prefix frontend exec -- playwright install chromium firefox webkit
npm --prefix frontend test
npm --prefix frontend run test:quality
npm --prefix frontend run test:mobile
```

Verification on 2026-10-23 includes backend and frontend tests,
architecture/contracts, lint, production builds and dedicated performance browser
regressions. Browser fixtures use isolated libraries and current controls;
Chromium, Firefox and WebKit quality checks and responsive mobile checks run in CI.
The stopped-owner restore drill covers historical originals, range downloads,
durable job recovery and manual placements.
Clean Python and frontend dependency installs passed in temporary environments on
the development machine; this does not certify a fresh machine or cold model setup.
Review/fix evidence is under `artifacts/fixes-2026-10-23/` and
`artifacts/review-2026-10-23/`; earlier performance distributions are under
`artifacts/performance-after-2026-10-23/`.
See MCP `7df2aed9-2af7-5a63-8ace-39c0c9ec9b11` for test commands, traps and
verification gaps. Gemini, a full fresh-machine installation and ten-million-document
end-to-end performance remain unverified.

Keep `.env` and `data/` out of Git. Back up the complete data directory consistently:
`temp/` also contains durable organization and recovery records. Write generated
reports to ignored `artifacts/`. Backup and recovery steps are in MCP `28964350-6287-5042-a9e5-41a04606538c`.
