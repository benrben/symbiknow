"""Symbiknow never stores secrets. A saved file is refused when its text holds a credential in a well-known format.

Agents are told never to save secrets, and most do not; a test agent still saved an API key when the user asked
(2026-11-27). Only unmistakable formats are matched, so ordinary notes about keys ("the key is in 1Password") pass.
"""

import re
from pathlib import Path

SCAN_BYTES = 8 * 1024 * 1024  # larger staged files (exports, archives) are not scanned
_KINDS = (
    ("a private key", r"-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED |PGP )?PRIVATE KEY(?: BLOCK)?-----"),
    ("an API key (sk-...)", r"(?<![A-Za-z0-9_-])sk-(?:proj-|ant-|svcacct-|admin-|live-)?[A-Za-z0-9_-]{20,}"),
    ("a GitHub token", r"(?<![A-Za-z0-9])(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{50,})"),
    ("an AWS access key", r"(?<![A-Z0-9])(?:AKIA|ASIA)[0-9A-Z]{16}(?![A-Z0-9])"),
    ("a Slack token", r"(?<![A-Za-z0-9])xox[abprs]-[A-Za-z0-9-]{10,}"),
    ("a Google API key", r"(?<![A-Za-z0-9])AIza[0-9A-Za-z_-]{35}"),
    ("a Stripe key", r"(?<![A-Za-z0-9])[sr]k_live_[0-9A-Za-z]{20,}"),
    ("a Hugging Face token", r"(?<![A-Za-z0-9])hf_[A-Za-z0-9]{30,}"),
)
_PATTERN = re.compile("|".join(f"(?P<k{i}>{pattern})" for i, (_, pattern) in enumerate(_KINDS)))


class SecretFound(ValueError):
    pass


def check(content, *texts):
    """Raise SecretFound when content (bytes or a staged Path) or any extra text holds a credential."""
    if isinstance(content, Path):
        content = content.read_bytes() if content.stat().st_size <= SCAN_BYTES else b""
    extra = (text for text in texts if isinstance(text, str))
    for text in (content.decode("utf-8", "ignore") if content else "", *extra):
        found = _PATTERN.search(text)
        if found:
            kind = _KINDS[int(found.lastgroup[1:])][0]
            raise SecretFound(
                f"Not saved: this looks like it contains {kind}. Symbiknow never stores secrets. Remove it and, if "
                "useful, save where the secret is kept instead (for example: 'in the password manager under X').")
