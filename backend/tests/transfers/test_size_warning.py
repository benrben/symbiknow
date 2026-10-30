"""The large_document warning is advisory and only covers authored text."""
import base64
import hashlib

import pytest

from symbiknow.core.application import ApplicationContext, ApplicationSettings
from symbiknow.embeddings import runtime
from symbiknow.transfers import service
from symbiknow.transfers.service import LARGE_DOCUMENT_TOKENS

LARGE = ("word " * LARGE_DOCUMENT_TOKENS).encode()
SMALL = ("word " * 2000).encode()


class WordTokenizer:
    def encode(self, text, add_special_tokens=True):
        assert add_special_tokens is False
        return text.split()


class BrokenTokenizer:
    def encode(self, text, add_special_tokens=True):
        raise RuntimeError("tokenizer unavailable")


@pytest.fixture
def context(tmp_path, monkeypatch):
    monkeypatch.setattr(runtime, "get_tokenizer", WordTokenizer)
    return ApplicationContext(tmp_path)


def upload(context, content, filename="notes.md", **item):
    item = dict(item, filename=filename, content_base64=base64.b64encode(content).decode())
    return context.transfers.upload([item])["files"][0]


def codes(result):
    return [warning["code"] for warning in result.get("warnings", [])]


def test_large_markdown_warns_but_is_saved(context):
    result = upload(context, LARGE + b" more")
    assert result["stored"] and codes(result) == ["large_document"]
    warning = result["warnings"][0]
    assert "saved" in warning["message"] and "splitting" in warning["message"]


def test_over_the_limit_warns_and_counts_tokens(context):
    result = upload(context, LARGE + b" one more")
    assert result["warnings"][0]["tokens"] == LARGE_DOCUMENT_TOKENS + 2


def test_under_the_limit_does_not_warn(context):
    assert "large_document" not in codes(upload(context, SMALL))


@pytest.mark.parametrize("filename", ["report.pdf", "chart.png", "data.csv", "tool.py", "book.docx"])
def test_other_formats_never_warn(context, filename):
    result = upload(context, LARGE + b" extra", filename)
    assert result["stored"] and "large_document" not in codes(result)


def test_code_sent_as_plain_text_does_not_warn(context):
    assert "large_document" not in codes(upload(context, LARGE + b" x", "tool.py", mime_type="text/plain"))


def test_text_mime_without_suffix_warns(context):
    assert codes(upload(context, LARGE + b" x", "notes", mime_type="text/plain")) == ["large_document"]


def test_undecodable_text_is_saved_without_warning(context):
    result = upload(context, b"\xff\xfe" * 9000)
    assert result["stored"] and "large_document" not in codes(result)


def test_storage_only_does_not_warn(tmp_path, monkeypatch):
    monkeypatch.setattr(runtime, "get_tokenizer", WordTokenizer)
    context = ApplicationContext(tmp_path, settings=ApplicationSettings(storage_only=True))
    result = upload(context, LARGE + b" x")
    assert result["stored"] and "large_document" not in codes(result)


def test_tokenizer_failure_does_not_fail_the_upload(tmp_path, monkeypatch):
    monkeypatch.setattr(runtime, "get_tokenizer", BrokenTokenizer)
    result = upload(ApplicationContext(tmp_path), LARGE + b" x")
    assert result["stored"] and "large_document" not in codes(result)


def test_update_warns(context):
    first = upload(context, SMALL)
    updated = upload(context, LARGE + b" x", document_id=first["document_id"], expected_version="v1")
    assert updated["version"] == "v2" and codes(updated) == ["large_document"]


def test_chunked_commit_job_warns(context):
    item = {
        "filename": "notes.md", "content_base64": base64.b64encode(LARGE + b" x").decode(),
        "request_id": "11111111-1111-4111-8111-111111111111", "offset": 0,
        "total_size": len(LARGE) + 2, "sha256": hashlib.sha256(LARGE + b" x").hexdigest(), "final": True,
    }
    assert codes(context.transfers.upload([item])["files"][0]) == ["large_document"]
    # A job retry reads the committed receipt and reports the same single warning.
    assert codes(context.transfers.commit_upload(item["request_id"])) == ["large_document"]


def test_duplicate_warning_is_kept_beside_the_size_warning(context):
    upload(context, LARGE + b" x")
    assert set(codes(upload(context, LARGE + b" x"))) == {"possible_duplicate", "large_document"}


def test_huge_files_are_estimated_from_a_sample(context, monkeypatch):
    monkeypatch.setattr(service, "TOKEN_SAMPLE_BYTES", 10_000)
    result = upload(context, LARGE * 2)
    assert abs(result["warnings"][0]["tokens"] - 2 * LARGE_DOCUMENT_TOKENS) < 200
