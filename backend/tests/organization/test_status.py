"""Stale automatic-organization states read as one clear status; stored placement is untouched."""
import pytest

from symbiknow.organization.status import EVALUATED, NOT_EVALUATED, normalize
from symbiknow.search import index
from tests.api.test_ui_api import context as context, decision, indexed


@pytest.mark.parametrize("stale", ["pending", "failed", "organization_failed", "reset_pending", "reset_failed",
                                   "reset_skipped", "completed", "not_evaluated", "", None])
def test_stale_statuses_map_to_not_evaluated(stale):
    assert normalize(stale) == NOT_EVALUATED


def test_saved_organization_keeps_its_status():
    assert normalize("evaluated") == EVALUATED


@pytest.mark.parametrize("stored", ["failed", "pending", "organization_failed"])
def test_reads_show_not_evaluated_for_a_stored_failure_but_keep_the_folder(context, stored):
    root, _, _ = context
    meta = indexed(root)
    index.save_organization(root, meta["document_id"], "v1", {**decision("Kept"), "status": stored})
    row = index.get_document_status(root, meta["document_id"])
    assert row["organization_status"] == NOT_EVALUATED and row["folder"] == "Kept"
    assert index.find_documents(root, "cat", mode="keyword")[0]["organization_status"] == NOT_EVALUATED


def test_new_and_evaluated_documents(context):
    root, _, _ = context
    fresh, placed = indexed(root, name="fresh.txt"), indexed(root, name="placed.txt")
    index.save_organization(root, placed["document_id"], "v1", decision("Placed"))
    assert index.get_document_status(root, fresh["document_id"])["organization_status"] == NOT_EVALUATED
    assert index.get_document_status(root, placed["document_id"])["organization_status"] == EVALUATED
