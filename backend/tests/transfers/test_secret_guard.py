"""Symbiknow never stores secrets: every save path refuses a credential in a well-known format."""
import base64
import uuid

import pytest

from symbiknow.core.application import ApplicationContext
from symbiknow.library import secret_scan, storage

KEY = "sk-proj-9fA2kLm7Qx81ZtPq4WvB"


@pytest.fixture
def context(tmp_path):
    return ApplicationContext(tmp_path)


@pytest.mark.parametrize("text", [
    f"OpenAI key: {KEY}", "token ghp_" + "a" * 36, "AKIAIOSFODNN7EXAMPLE", "-----BEGIN OPENSSH PRIVATE KEY-----",
    "xoxb-1234567890-abcdef", "hf_" + "b" * 34, "AIza" + "c" * 35, "sk_live_" + "d" * 24,
])
def test_credentials_are_refused(text):
    with pytest.raises(secret_scan.SecretFound, match="never stores secrets"):
        secret_scan.check(text.encode())


@pytest.mark.parametrize("text", [
    "The OpenAI key is in the password manager under 'OpenAI'.", "scikit-learn sk-learn", "task-1234567890abcdefghijkl",
    "Rotate keys every 90 days; never paste them into notes.",
])
def test_notes_about_secrets_pass(text):
    secret_scan.check(text.encode())


def test_upload_upload_folder_and_edit_text_all_refuse_and_save_nothing(context):
    item = {"filename": "keys.md", "content_base64": base64.b64encode(f"key {KEY}".encode()).decode()}
    result = context.transfers.upload([item])["files"][0]
    assert not result["stored"] and "never stores secrets" in result["error"] and KEY not in result["error"]
    from symbiknow.transfers.folders import upload_folder

    folder = upload_folder("References", [{"relative_path": "keys.md", "content_base64": item["content_base64"]}],
                           str(uuid.uuid4()), context=context)
    assert not any(row.get("stored") for row in folder["files"])
    note = context.transfers.upload([{"filename": "note.md", "content_base64": base64.b64encode(b"# Keys\n").decode()}])
    document_id = note["files"][0]["document_id"]
    with pytest.raises(secret_scan.SecretFound):
        context.transfers.edit_text(document_id, "v1", [{"old": "# Keys", "new": f"# Keys\n{KEY}"}])
    assert storage.current_version(context.DATA_DIR, document_id) == "v1"
