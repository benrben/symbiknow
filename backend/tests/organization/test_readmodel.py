"""Published read projections retain exact evidence/manual invalidation semantics."""
import pytest

from symbiknow.core.application import ApplicationContext
from symbiknow.library import storage
from symbiknow.organization import edits, readmodel
from symbiknow.search import index
from tests.search.test_search import FixtureEmbedder, _add


@pytest.fixture
def pending(tmp_path):
    """Two indexed documents; the first carries organization saved earlier (a folder, a group and an old status)."""
    storage.init_storage(tmp_path)
    embedder = FixtureEmbedder()
    source = _add(tmp_path, embedder, "API notes.md", b"# Atlas API\nThe cat API manages project records.")
    target = _add(tmp_path, embedder, "Architecture.md", b"# Atlas architecture\nThe cat service stores API records.")
    source_row = index.get_document_status(tmp_path, source["document_id"])
    evidence = index.document_evidence(tmp_path, source["document_id"], source["version"])[0]["evidence_id"]
    state = dict(status="evaluated", folder="Saved / Earlier", groups=["api"], links=[],
                 evidence_revision=source_row["evidence_revision"], evidence_ids=[evidence])
    index.save_organization(tmp_path, source["document_id"], source["version"], state)
    return ApplicationContext(tmp_path), source, target, state, embedder


def test_projections_follow_publications_and_manual_moves(pending):
    ctx, source, target, _, _ = pending
    readmodel.rebuild(ctx.DATA_DIR)
    assert readmodel.aggregates(ctx.DATA_DIR)["library_total"] == 2
    assert readmodel.aggregates(ctx.DATA_DIR)["folders"]["Saved / Earlier"] == 1
    edits.edit("move-documents", {"folder": "Chosen / Folder", "documents": [
        {"document_id": source["document_id"], "expected_version": "v1"}]}, ctx)
    assert index.browse_documents(ctx.DATA_DIR, folder="Chosen")["total"] == 1
    assert readmodel.aggregates(ctx.DATA_DIR)["folders"]["Chosen / Folder"] == 1
    assert "Saved / Earlier" not in readmodel.aggregates(ctx.DATA_DIR)["folders"]
    states = readmodel.aggregates(ctx.DATA_DIR)["processing_states"]
    assert not {"organization_failed", "organization_pending"} & set(states)  # No automatic organization to fail.


def test_cursor_binds_scope_sort_and_publication(pending):
    ctx, source, _, _, _ = pending
    readmodel.rebuild(ctx.DATA_DIR)
    page = index.browse_documents(ctx.DATA_DIR, limit=1)
    tail = index.browse_documents(ctx.DATA_DIR, limit=1, cursor=page["next_cursor"])
    assert tail["documents"][0]["document_id"] != page["documents"][0]["document_id"]
    with pytest.raises(ValueError, match="cursor"):
        index.browse_documents(ctx.DATA_DIR, limit=1, sort="date", cursor=page["next_cursor"])
    readmodel.source_changed(ctx.DATA_DIR, source["document_id"])
    with pytest.raises(ValueError, match="changed"):
        index.browse_documents(ctx.DATA_DIR, limit=1, cursor=page["next_cursor"])


def test_original_change_revokes_dependent_folder_before_registration(pending):
    from symbiknow.library import storage
    ctx, source, target, _, _ = pending
    state = index.get_document_status(ctx.DATA_DIR, target["document_id"])
    index.save_organization(ctx.DATA_DIR, source["document_id"], "v1", {
        "status": "evaluated", "folder": "Dependent", "groups": [], "links": [],
        "dependency_evidence_revisions": {target["document_id"]: state["evidence_revision"]}})
    readmodel.rebuild(ctx.DATA_DIR)
    assert index.browse_documents(ctx.DATA_DIR, folder="Dependent")["total"] == 1
    storage.save_file(ctx.DATA_DIR, b"changed", target["filename"], document_id=target["document_id"])
    assert index.browse_documents(ctx.DATA_DIR, folder="Dependent")["total"] == 0


def test_hot_reads_do_not_iterate_metadata(pending, monkeypatch):
    ctx, *_ = pending
    readmodel.rebuild(ctx.DATA_DIR)
    monkeypatch.setattr(index, "metadata_batches", lambda *a, **kw: pytest.fail("read scanned metadata"))
    assert ctx.library.library({}).to_wire()["total"] == 2


def test_taxonomy_cursor_keeps_scopes_beyond_first_page(tmp_path):
    import uuid
    with readmodel.connection(tmp_path, create=True) as db:
        for number in range(205):
            readmodel._put(db, index._document_row({"document_id": str(number), "filename": str(number), "version": "v1"}, folder=f"Project {number:03} / Topic", groups=[f"group-{number:03}"]))
        db.execute("INSERT INTO meta VALUES('ready','1')")
        db.execute("INSERT INTO meta VALUES('revision',?)", (uuid.uuid4().hex,))
    page = readmodel.aggregates(tmp_path, folder="Project 204")
    assert page['scoped_folders'] == {'Project 204 / Topic': 1}
    names = set(page['folders'])
    while page['taxonomy_has_more']:
        page = readmodel.aggregates(tmp_path, after=page['taxonomy_next_after'])
        names.update(page['folders'])
    assert len(names) == 205
    assert readmodel.browse(tmp_path, folder='Project 204')['total'] == 1
    assert len(index.organization_catalog(tmp_path)['folders']) == 205
