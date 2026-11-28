"""Agent skills that ship with the code, so a library document can never pose as one.

Follows the Agent Skills format (agentskills.io). Files are read and validated once;
callers name a skill and a manifest path, and nothing here builds a path from them.
"""

from dataclasses import dataclass
from functools import lru_cache
import hashlib
import json
from pathlib import Path
import re

import yaml

from symbiknow.brain.config import brain_mode

ROOT = Path(__file__).parent
ENTRY = "SKILL.md"
NAME = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")
MAX_NAME = 64
MAX_DESCRIPTION = 1024
MAX_BODY_LINES = 500
MAX_BODY_TOKENS = 5000
CHARS_PER_TOKEN = 4
# Per-skill limits every SEP-2640 host must support.
MAX_FILES = 512
MAX_TOTAL_BYTES = 16 * 1024**2


# Brain mode serves worker agents, not a person's own library. Their skills are these; the personal ones are hidden,
# and the worker skill is hidden from the personal library. Names not listed here are served in both modes.
BRAIN_ONLY = frozenset({"factory-brain"})
PERSONAL_ONLY = frozenset({
    "symbiknow-start", "symbiknow-projects", "symbiknow-thoughts", "symbiknow-memory",
    "symbiknow-organizing", "symbiknow-transferring", "symbiknow-removing",
})


@dataclass(frozen=True)
class SkillFile:
    path: str
    uri: str
    digest: str
    size: int
    content: bytes


@dataclass(frozen=True)
class Skill:
    name: str
    description: str
    uri: str
    frontmatter: dict
    files: tuple[SkillFile, ...]

    def entry(self):
        """The SEP-2640 entry: verbatim frontmatter plus every file's digest and size."""
        return {
            "uri": self.uri,
            "frontmatter": self.frontmatter,
            "resources": [
                {"uri": item.uri, "digest": item.digest, "size": item.size} for item in self.files
            ],
        }


def _split(name, content):
    try:
        text = content.decode("utf-8")
    except UnicodeDecodeError:
        raise ValueError(f"Skill {name!r}: {ENTRY} is not UTF-8") from None
    match = re.fullmatch(r"---\n(.*?)\n---\n(.*)", text.replace("\r\n", "\n"), re.DOTALL)
    if not match:
        raise ValueError(f"Skill {name!r}: {ENTRY} must start with YAML frontmatter")
    try:
        frontmatter = yaml.safe_load(match[1])
    except yaml.YAMLError as exc:
        raise ValueError(f"Skill {name!r}: invalid frontmatter YAML: {exc}") from None
    if not isinstance(frontmatter, dict):
        raise ValueError(f"Skill {name!r}: frontmatter must be a mapping")
    return frontmatter, match[2]


def _validate(folder, frontmatter, body):
    name, description = frontmatter.get("name"), frontmatter.get("description")
    if not isinstance(name, str) or len(name) > MAX_NAME or not NAME.fullmatch(name):
        raise ValueError(f"Skill {folder!r}: invalid name {name!r}")
    if name != folder:
        raise ValueError(f"Skill {folder!r}: name {name!r} must match its folder")
    if not isinstance(description, str) or not 1 <= len(description) <= MAX_DESCRIPTION:
        raise ValueError(f"Skill {folder!r}: description must be 1-{MAX_DESCRIPTION} characters")
    if "allowed-tools" in frontmatter:
        # Hosts must ignore this over MCP; the server's own guards decide what is allowed.
        raise ValueError(f"Skill {folder!r}: allowed-tools is not supported")
    try:
        json.dumps(frontmatter)
    except TypeError:
        raise ValueError(f"Skill {folder!r}: frontmatter must be JSON values") from None
    if len(body.splitlines()) >= MAX_BODY_LINES:
        raise ValueError(f"Skill {folder!r}: body must be under {MAX_BODY_LINES} lines")
    if len(body) / CHARS_PER_TOKEN >= MAX_BODY_TOKENS:
        raise ValueError(f"Skill {folder!r}: body must be under {MAX_BODY_TOKENS} tokens")


def _load(folder):
    name = folder.name
    entry = folder / ENTRY
    if not entry.is_file():
        raise ValueError(f"Skill {name!r}: missing {ENTRY}")
    frontmatter, body = _split(name, entry.read_bytes())
    _validate(name, frontmatter, body)
    base = f"skill://{name}/"
    files = []
    for path in sorted(item for item in folder.rglob("*") if item.is_file()):
        relative = path.relative_to(folder).as_posix()
        if "__pycache__" in relative or path.name.startswith("."):
            continue
        content = path.read_bytes()
        files.append(SkillFile(relative, base + relative,
                               "sha256:" + hashlib.sha256(content).hexdigest(), len(content), content))
    if len(files) > MAX_FILES or sum(item.size for item in files) > MAX_TOTAL_BYTES:
        raise ValueError(f"Skill {name!r}: exceeds {MAX_FILES} files or {MAX_TOTAL_BYTES} bytes")
    return Skill(name, frontmatter["description"], base + ENTRY, frontmatter, tuple(files))


@lru_cache(maxsize=4)
def load_catalog(root=ROOT):
    """Name to Skill for every skill folder under root. Any invalid skill is an error."""
    folders = [path for path in sorted(Path(root).iterdir())
               if path.is_dir() and not path.name.startswith(("_", "."))]
    return {folder.name: _load(folder) for folder in folders}


def available(root=ROOT, brain=None):
    """The skills this server shows: the worker set in brain mode, the personal set otherwise."""
    hidden = PERSONAL_ONLY if (brain_mode() if brain is None else brain) else BRAIN_ONLY
    return {name: skill for name, skill in load_catalog(root).items() if name not in hidden}


def list_skills(root=ROOT, brain=None):
    return [{"name": skill.name, "description": skill.description, "uri": skill.uri,
             "files": [item.path for item in skill.files]}
            for skill in available(root, brain).values()]


def read_skill(name, path=ENTRY, root=ROOT, brain=None):
    """One file of one skill, with the digest and size a client can verify."""
    skill = available(root, brain).get(name)
    if skill is None:
        raise ValueError(f"Unknown skill {name!r}; call list_skills for valid names")
    item = next((file for file in skill.files if file.path == path), None)
    if item is None:
        raise ValueError(f"Skill {name!r} has no file {path!r}; valid files: "
                         + ", ".join(file.path for file in skill.files))
    return {"name": name, "path": item.path, "uri": item.uri, "digest": item.digest,
            "size": item.size, "content": item.content.decode("utf-8")}
