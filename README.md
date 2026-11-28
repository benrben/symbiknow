# Symbiknow

Symbiknow is a local document library for people and coding agents who need to find,
understand, and maintain a collection of files. Its browser and MCP clients share
the same originals, version history, and searchable evidence.

- **Keep the source:** save exact original bytes and retrieve earlier versions.
- **Find the evidence:** search the text of every file and follow cited passages. Search reads
  text only: an image is found through the description saved with it.
- **Work across tools:** upload, update, and download files or folders through MCP.
- **Organize by hand:** place files in folders and groups yourself; manual moves, corrections and
  their history are kept. Nothing is organized automatically.
- **Ask locally:** Ask retrieves passages and scores each one against the question with Symbiknow's
  own Pointer model. The best passage is the answer if it reaches a score cut-off; otherwise the
  library has no answer. The calling agent words the final answer from the cited passage.

Originals, indexes, search and answers all stay on this machine; no text is sent to any hosted service.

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

Brain mode is a headless Symbiknow server that another Python program installs as a normal dependency. It needs no
Node, no shell setup and no Rust: the wheel carries prebuilt `rocfl` and `symbiknow-ocfl-reader` for macOS arm64 and
Linux x86_64/aarch64 (built by `scripts/brain/build_native.sh`), and the three senses models (about 750 MB) download
by themselves on first start into `<data-dir>/models`, each checked against its SHA-256.

```sh
uv add /path/to/symbiknow          # or: uv add /path/to/symbiknow-0.1.0-py3-none-any.whl
uv run symbiknow-brain serve --data-dir ~/brain --port 8790 --admin-token-file ~/brain/token
curl http://127.0.0.1:8790/health   # {"status": "ready", ...} once the models are loaded
```

From Python: `from symbiknow.brain import launcher; brain = launcher.start(data_dir, port, admin_token_file, timeout=900)`;
then `brain.mcp_url`, `brain.admin_token`, `brain.health()`, `brain.stop()`.
`SYMBIKNOW_BRAIN_MODELS_SOURCE` (https base URL or a folder laid out like `models/senses`) replaces the download source
for offline installs. Do not install from a `git+https` URL without `GIT_LFS_SKIP_SMUDGE=1`: the repository stores the
models in Git LFS.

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
