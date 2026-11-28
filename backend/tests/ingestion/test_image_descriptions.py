"""Symbiknow searches text only: an image is stored as uploaded and is searchable only through its description."""
import base64
from io import BytesIO

import pytest
from PIL import Image

from symbiknow.core.application import ApplicationContext
from symbiknow.ingestion.service import extract_units, index_document, is_image, supported
from symbiknow.library import storage
from symbiknow.search import index as search
from tests.search.test_search import FixtureEmbedder

FORMATS = {"PNG": "image/png", "JPEG": "image/jpeg", "WEBP": "image/webp", "GIF": "image/gif",
           "BMP": "image/bmp", "TIFF": "image/tiff"}
DESCRIPTION = "Whiteboard photo of the cat adoption flow: intake, vet check, then home visit."


def picture(format="PNG"):
    output = BytesIO()
    with Image.new("RGB", (32, 24), "blue") as image:
        image.save(output, format=format)
    return output.getvalue()


@pytest.mark.parametrize("format", FORMATS)
def test_every_image_format_is_stored_and_searchable_only_by_its_description(tmp_path, format):
    content = picture(format)
    name = "board." + format.lower()
    plain = storage.save_file(tmp_path, content, name, mime_type=FORMATS[format])
    assert is_image(plain) and supported(plain)
    state = index_document(tmp_path, plain, content, FixtureEmbedder())
    assert state["status"] == "needs_description" and not state["searchable_text"]
    assert "add a description" in state["index_error"]

    described = storage.save_file(tmp_path, content, name, mime_type=FORMATS[format],
                                  document_id=plain["document_id"], expected_version="v1",
                                  description=DESCRIPTION)
    assert described["version"] == "v2" and described["sha256"] == plain["sha256"]
    assert described["description"] == DESCRIPTION
    state = index_document(tmp_path, described, content, FixtureEmbedder())
    assert state["status"] == "indexed" and state["searchable_text"] and not state["searchable_visual"]
    evidence = search.document_evidence(tmp_path, plain["document_id"], "v2")
    assert [e["text"] for e in evidence] == [DESCRIPTION]
    found = search.find_documents(tmp_path, "cat adoption", "keyword", 5, embedder=FixtureEmbedder())
    assert [m["document_id"] for m in found] == [plain["document_id"]]


def test_description_units_and_svg_stays_text():
    units, warnings = extract_units({"filename": "a.png", "mime_type": "image/png", "description": " A  cat. "},
                                    b"not decoded", FixtureEmbedder())
    assert units == [{"text": "A cat.", "basis": "description", "provenance": {"pages": [], "headings": []}}]
    assert warnings == []
    assert extract_units({"filename": "a.png", "mime_type": "image/png"}, b"x", FixtureEmbedder()) == ([], [])
    assert not is_image({"filename": "logo.svg", "mime_type": "image/svg+xml"})


def test_description_must_be_text_and_short(tmp_path):
    with pytest.raises(ValueError, match="at most 2000"):
        storage.save_file(tmp_path, b"x", "a.png", description="x" * 2001)
    with pytest.raises(ValueError, match="must be text"):
        storage.save_file(tmp_path, b"x", "a.png", description=5)
    assert "description" not in storage.save_file(tmp_path, b"x", "a.png", description="   ")


@pytest.fixture
def context(tmp_path):
    return ApplicationContext(tmp_path)


def upload(context, content, filename, **item):
    item = dict(item, filename=filename, content_base64=base64.b64encode(content).decode())
    return context.transfers.upload([item])["files"][0]


def test_upload_without_description_is_stored_and_flagged(context):
    result = upload(context, picture(), "board.png")
    assert result["stored"] and not result["searchable"]
    assert result["indexing_status"] == "needs_description"
    assert "describe" in result["index_error"]
    described = upload(context, picture(), "board2.png", description=DESCRIPTION)
    assert described["description"] == DESCRIPTION and described["indexing_status"] == "pending"


def test_description_is_only_for_images(context):
    result = context.transfers.upload([{"filename": "notes.md", "description": "notes",
                                        "content_base64": base64.b64encode(b"# Notes").decode()}])["files"][0]
    assert not result.get("stored") and "only for images" in result["error"]


def test_chunked_upload_keeps_the_description(context):
    import hashlib

    content = picture()
    first, rest = content[:20], content[20:]
    common = {"filename": "board.png", "request_id": "11111111-1111-4111-8111-111111111111",
              "total_size": len(content), "sha256": hashlib.sha256(content).hexdigest(), "description": DESCRIPTION}
    context.transfers.upload([dict(common, offset=0, content_base64=base64.b64encode(first).decode())])
    result = context.transfers.upload([dict(common, offset=20, final=True,
                                            content_base64=base64.b64encode(rest).decode())])["files"][0]
    assert result["stored"] and result["description"] == DESCRIPTION


def test_describe_saves_a_new_version_with_the_same_bytes(context):
    first = upload(context, picture(), "board.png")
    described = context.transfers.describe(first["document_id"], "v1", DESCRIPTION)
    assert described["version"] == "v2" and described["sha256"] == first["sha256"]
    assert described["description"] == DESCRIPTION and described["indexing_status"] != "needs_description"
    history = storage.version_page(context.DATA_DIR, first["document_id"])["versions"]
    assert [v.get("description") for v in history] == [DESCRIPTION, None]
    with pytest.raises(storage.VersionConflict):
        context.transfers.describe(first["document_id"], "v1", "Stale version")
    with pytest.raises(ValueError, match="description is required"):
        context.transfers.describe(first["document_id"], "v2", "  ")
    notes = upload(context, b"# Notes", "notes.md")
    with pytest.raises(ValueError, match="Descriptions are for images"):
        context.transfers.describe(notes["document_id"], "v1", "notes")
