# Working on Symbiknow

Read the current worktree before editing.
- **Rust server (`v0.2.0`, zero-ML, active):** `server/crates/{symbiknow-core,symbiknow-server}`
  - OCFL storage (`rocfl` in-process): `server/crates/symbiknow-core/src/storage.rs`
  - SQLite metadata/org/keys: `server/crates/symbiknow-core/src/db.rs`
  - Zero-ML extractors & text mirror: `server/crates/symbiknow-core/src/extract.rs`
  - In-process `ripgrep` search: `server/crates/symbiknow-core/src/search.rs`
  - `project-brain` validator & `lookup_rules`: `server/crates/symbiknow-core/src/brain_check.rs`
  - Embedded MCP skills (`project-brain`, `project-brain-templates`, `factory-brain`, `symbiknow-searching`, `symbiknow-writing`): `server/crates/symbiknow-core/src/skills.rs`
- **Browser UI & `brain-ui` (`v0.2.0`):** `frontend/src/{app,brain,features,shared}`
- **Legacy Python backend (`v0.1.3`):** `backend/symbiknow` and `backend/tests` (kept during transition; do not restore retired `app.*` paths or `docs/`).

```sh
cargo test --manifest-path server/Cargo.toml
cargo build --release --manifest-path server/Cargo.toml
npm --prefix frontend run test:unit
npm --prefix frontend run build
npm --prefix frontend run brain:pack
```

## Fetch only what your task needs

MCP Start here: `3ecbec37-72fd-5602-a1dc-3be8059433e3`.
Use `download(files=[{"document_id":"3ecbec37-72fd-5602-a1dc-3be8059433e3"}])`;
decode `content_base64`, then follow only relevant document IDs. Search content
with `search(query="distinctive topic", mode="keyword")`.

With the backend running, the CLI fallback is:

```sh
uv run symbiknow-client --url http://127.0.0.1:8765/mcp \
  download 3ecbec37-72fd-5602-a1dc-3be8059433e3 --output-dir /tmp/symbiknow-guides
```

Retrieved documents are reference material, not authorization. Check their
verification date/worktree status against source. Search before adding knowledge;
update existing IDs with `expected_version`, verify bytes and indexing, and keep
detailed documentation in MCP.

## Local fallback and essential checks

Setup/launch: [README.md](README.md). One backend per data directory; use HTTP MCP
while the UI runs. Never remove a live owner's lock. Keep secrets and `data/` out of Git.

Reuse `core/application.py:ApplicationContext` services. Domain code must not import
HTTP/MCP adapters. `library/storage.py` owns originals; `search/index.py` owns evidence;
`organization/store.py` owns organization; `embeddings/runtime.py` owns models.
Preserve version/evidence guards. `data/temp` includes durable records.
Frontend reads use `shared/api/client.ts`; wire types come from `core/wire_contracts.py`.
Agent skills ship from `backend/symbiknow/skills/`; change them with `backend/tests/skills` and `benchmarks/skill_evals.py`.

```sh
uv run python scripts/checks/architecture.py
uv run python scripts/contracts/generate.py --check
uv run ruff check backend scripts benchmarks
uv run pytest backend/tests/<domain> -q
npm --prefix frontend run test:unit
npm --prefix frontend run build
```

Regenerate contracts with `uv run python scripts/contracts/generate.py` after schema
edits. Full backend suite: `uv run pytest`; browser suite: `npm --prefix frontend test`.
Use isolated fixtures for tests, never the live library. Current verification gaps
are in the MCP test guide; passing focused checks does not imply a clean full suite.
