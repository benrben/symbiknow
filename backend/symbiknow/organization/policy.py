"""Project identity and representative evidence for stored organization: names, exact aliases and clean excerpts."""

import re
from functools import wraps
import copy

from symbiknow.core.cache import CoalescingCache, dependency_key

# Stable evidence analysis and corpus decisions have separate byte budgets.
_ANALYSIS = CoalescingCache(max_entries=2048, max_bytes=16 * 1024**2, max_inflight=8)
ANALYSIS_POLICY = "organization-features-3-identity-subject-separation"


def _reused(cache, namespace):
    def decorate(function):
        @wraps(function)
        def reuse(*args, **kwargs):
            def dependencies(value):
                if isinstance(value, ProjectNames):
                    return {"project_names_digest": value.digest}
                if isinstance(value, dict):
                    return {key: dependencies(item) for key, item in value.items()}
                if isinstance(value, (list, tuple)):
                    return [dependencies(item) for item in value]
                return value
            key = dependency_key(namespace, policy=ANALYSIS_POLICY,
                                 args=dependencies(args), kwargs=dependencies(kwargs))
            return copy.deepcopy(cache.get_or_compute(key, lambda: function(*args, **kwargs)))
        return reuse
    return decorate


class ProjectNames(tuple):
    """Reusable exact-name lookup, so recognition never scans every project per document."""

    def __new__(cls, names):
        result = super().__new__(cls, sorted(set(names)))
        result.lookup = {name.casefold(): name for name in reversed(result)}
        result.max_words = max((len(name.split()) for name in result), default=0)
        result.digest = dependency_key("organization-project-names", names=list(result))
        return result


def _canonical_root(root, known, ocr=False):
    """Resolve casing and a dangling OCR possessive only against a known identity.

    Deliberately do not fuzzy-merge arbitrary names, or a real company named Atlas S.
    Extracted evidence and its provenance remain untouched.
    """
    if ocr:
        if root.casefold() in known.lookup:
            return known.lookup[root.casefold()]
        base = re.sub(r"(?:\s+s|['’]s)$", "", root)
        if base != root and base.casefold() in known.lookup:
            return known.lookup[base.casefold()]
    return known.lookup.get(root.casefold(), root)


@_reused(_ANALYSIS, "topic_paths")
def topic_paths(evidence, known=()):
    """A heading like Project / Subject / Title names a reusable subject folder."""
    known = known if isinstance(known, ProjectNames) else ProjectNames(known)
    paths = []
    for row in evidence:
        headings = row.get("provenance", {}).get("headings", [])
        for heading in [*headings, *row.get("text", "").splitlines()]:
            heading = heading.strip().lstrip("#").strip()
            parts = [p.strip() for p in re.split(r"\s+[/>›]\s+", heading)]
            # The final document title is free to be long or sentence-shaped;
            # the reusable prefix must still look like folder labels.
            prefix = parts[:-1] if len(parts) > 2 else parts
            reusable = " / ".join(prefix)
            if (
                len(heading) <= 1000
                and 2 <= len(parts) <= 5
                and parts[-1]
                and all(p and any(c.isalnum() for c in p)
                        and len(p) <= 60 and len(p.split()) <= 4 for p in prefix)
                and not re.search(r"https?://|[.!?;=`{}]", reusable)
                and not re.search(
                    r"\b(?:is|are|was|were|must|should|can|will|when|because|then)\b",
                    reusable,
                    re.I,
                )
            ):
                parts[0] = _canonical_root(parts[0], known, row.get("basis") == "ocr")
                paths.append(" / ".join(parts[:-1] if len(parts) > 2 else parts))
    return sorted(set(paths), key=lambda p: (p.casefold(), p))




def identity_statements(evidence):
    """Explicit identity claims are hypotheses with exact supporting passages.

    They are local evidence, never permission to merge registry identities.
    Names can be lowercase product names; dates, title suffixes and feature
    headings are not identity claims.
    """
    token = r"[\w](?:[\w-]|\.(?=\w))*"
    name = rf"{token}(?:[ \t]+[A-Z](?:[\w-]|\.(?=\w))*){{0,3}}"
    patterns = [
        rf"(?P<left>{name})\s+is\s+(?:the\s+)?(?:user-facing\s+|public\s+|new\s+)?name\s+(?:of|for)\s+(?P<right>{name})",
        rf"(?P<left>{name})\s+(?:is\s+)?(?:also\s+known\s+as|formerly\s+known\s+as|renamed\s+to)\s+(?P<right>{name})",
    ]
    claims = []
    for row in evidence:
        if row.get("basis") == "title":
            continue
        text = row.get("text", "")
        for pattern in patterns:
            for match in re.finditer(pattern, text):
                claims.append({"left": match["left"], "right": match["right"],
                               "reason": "explicit identity statement",
                               "evidence_id": row.get("evidence_id", row.get("chunk_id")),
                               "passage": match.group(), "start": match.start(), "end": match.end()})
    return claims


def project_identity(name, projects=()):
    """Stable IDs are independent of ingestion and supplied choice order."""
    import uuid

    if hasattr(projects, "lookup"):
        found = projects.lookup.get(name.casefold())
        if found is not None:
            return {key: found[key] for key in ("id", "name", "aliases", "features") if key in found}
    for project in (() if hasattr(projects, "lookup") else projects):
        if name.casefold() in {
            n.casefold() for n in [project["name"], *project.get("aliases", [])]
        }:
            return {key: project[key] for key in ("id", "name", "aliases", "features") if key in project}
    return {
        "id": str(uuid.uuid5(uuid.NAMESPACE_URL, "symbiknow:project:" + name.casefold())),
        "name": name,
        "aliases": [],
    }




def _sentences(text):
    return [part.strip() for part in re.split(r"(?<=[.!?])\s+|\n+", text) if part.strip()]


def _boilerplate(text):
    lower = text.lower().strip(" #")
    return bool(
        re.match(
            r"(?:this is|these are|all details are|synthetic|fictional|for testing|test fixture|shared synthetic)\b",
            lower,
        )
        and re.search(r"\b(?:test|fictional|synthetic|fixture|qa)\b", lower)
    )


def clean_text(text, common_lines=()):
    common = {re.sub(r"\s+", " ", line).casefold().strip() for line in common_lines}
    return "\n".join(
        sentence
        for sentence in _sentences(text)
        if not _boilerplate(sentence) and re.sub(r"\s+", " ", sentence).casefold() not in common
    )


@_reused(_ANALYSIS, "representative_evidence")
def representative_evidence(evidence, common_lines=(), limit=3):
    """Remove non-substantive notices throughout passages, retaining real evidence IDs."""
    rows = []
    for row in evidence:
        if not row.get("text") or row.get("basis") in {"visual", "image", "native_image"}:
            continue
        # Repetition is useful for topic ranking, not grounds to erase evidence.
        # Shared project headers and policies still establish ownership/context.
        text = clean_text(row["text"])
        if text:
            rows.append({**row, "text": text})
    opening = rows[0] if rows else None
    rows.sort(
        key=lambda r: (
            -bool(topic_paths([{"text": r["text"]}])),
            -bool(r.get("provenance", {}).get("headings")),
            -len(set(re.findall(r"\w+", clean_text(r["text"], common_lines).lower()))),
            r.get("evidence_id", ""),
        )
    )
    return ([opening, *[r for r in rows if r is not opening]] if opening else rows)[:limit]





