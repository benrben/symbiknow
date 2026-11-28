"""Repository assets shared by the local application and developer launchers."""
from pathlib import Path

_SOURCE_ROOT = next(
    (parent for parent in Path(__file__).resolve().parents
     if (parent / "pyproject.toml").is_file() and (parent / "backend/symbiknow").is_dir()),
    None,
)
# False when Symbiknow is installed as a package (brain mode): then REPO_ROOT is only the working directory and
# nothing may be looked up in it (no .env, no .tools, no models/ folder).
SOURCE_CHECKOUT = _SOURCE_ROOT is not None
REPO_ROOT = _SOURCE_ROOT or Path.cwd()
