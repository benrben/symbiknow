"""The date a document speaks for, so an agent can tell an old fact from a new one.

A library holds old plans next to current status pages, and both can answer a question with different values (a
limit of $1 in a plan, $5 after Ben raised it). Upload dates do not help: a whole library is often saved on one day.
The date a document states about itself does: its "Updated:" line, a date in its title, or a date in its filename.
"""

from datetime import date
import re

_ISO = r"(\d{4})-(\d{2})-(\d{2})"
_UPDATED = re.compile(r"\b(?:last\s+)?updated\W{0,4}\s*" + _ISO, re.IGNORECASE)
_ANY = re.compile(r"(?<!\d)" + _ISO + r"(?!\d)")
HEAD_CHARS = 2000


def _valid(match):
    try:
        return date(*(int(part) for part in match.groups()[-3:])).isoformat()
    except ValueError:
        return None


def _first(pattern, text):
    return next((found for m in pattern.finditer(text or "") if (found := _valid(m))), None)


def stated_date(filename, head, saved_at=""):
    """{"date": "YYYY-MM-DD", "source": updated | title | filename | saved}, or None when nothing gives a date.

    head: the document's first passage. The title is its first line; a dated range in a title ("2026-11-11 to
    2026-11-19") speaks for its last date."""
    head = (head or "")[:HEAD_CHARS]
    if found := _first(_UPDATED, head):
        return {"date": found, "source": "updated"}
    title = head.split("\n", 1)[0]
    if dates := [d for m in _ANY.finditer(title) if (d := _valid(m))]:
        return {"date": max(dates), "source": "title"}
    if found := _first(_ANY, filename):
        return {"date": found, "source": "filename"}
    if saved_at and (found := _first(_ANY, saved_at[:10])):
        return {"date": found, "source": "saved"}
    return None
