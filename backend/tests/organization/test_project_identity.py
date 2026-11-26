"""Identity, placement and topic authority remain independent across reruns."""

import json

import pytest

from symbiknow.organization import edits, projects, store
from symbiknow.organization.policy import identity_statements, project_identity
from symbiknow.library import storage
from symbiknow.search import index as search
from tests.api.test_ui_api import context as context, indexed, decision


IDENTITY = ("myai is the user-facing name of qwrun, our Rust engine. "
            "Source: /Users/example/Projects/crazyidea/runner. "
            "myai includes Lens Finder, a feature for searching library documents.")


def correction_arguments(root, document):
    row = search.get_document_status(root, document["document_id"])
    passage = search.document_evidence(root, document["document_id"], "v1")[0]
    return dict(expected_version="v1", expected_evidence_revision=row["evidence_revision"],
                expected_manual_revision=(edits.override(root, document["document_id"]) or {}).get("revision"),
                reason="Inspected app identity and repository provenance",
                evidence=[dict(document_id=document["document_id"], version="v1",
                               evidence_revision=row["evidence_revision"],
                               evidence_id=passage["evidence_id"], quote=passage["text"])])


def register(root, document):
    return projects.correct_ownership(
        root, document["document_id"],
        dict(name="Crazyidea", aliases=["myai", "qwrun"], features=["Lens Finder"]),
        **correction_arguments(root, document))


def test_identity_statements_keep_unknown_owner_despite_known_supplier():
    evidence = [{"evidence_id": "d:v1:t0", "basis": "text", "text":
                 "myai is the user-facing name of qwrun. Symbiknow supplies its documents."}]
    statements = identity_statements(evidence)
    assert statements[0]["passage"] == "myai is the user-facing name of qwrun"
    assert (statements[0]["left"], statements[0]["right"]) == ("myai", "qwrun")
    assert statements[0]["reason"] == "explicit identity statement"


def test_explicit_correction_preserves_suggestion_and_folder_and_survives_automatic_run(context):
    root, _, _ = context
    doc = indexed(root, content=IDENTITY.encode())
    automatic = {**decision("Symbiknow / Search"), "canonical_project": project_identity("Symbiknow")}
    search.save_organization(root, doc["document_id"], "v1", automatic)
    edits.edit("move-documents", {"folder": "Read", "documents": [
        {"document_id": doc["document_id"], "expected_version": "v1"}]})
    before = json.loads(search.get_document_status(root, doc["document_id"])["organization_json"])
    assert before["effective_owner"]["name"] == "Symbiknow"
    assert before["manual_folder_override"]["folder"] == "Read"
    record = register(root, doc)
    search.save_organization(root, doc["document_id"], "v1", automatic)
    row = search.get_document_status(root, doc["document_id"])
    details = json.loads(row["organization_json"])
    assert row["folder"] == "Read"
    assert details["effective_owner"]["name"] == details["canonical_project"]["name"] == "Crazyidea"
    assert details["automatic_owner_suggestion"]["name"] == "Symbiknow"
    assert details["correction_provenance"][-1]["revision"] == record["revision"]
    assert projects.project_registry(root)[0]["aliases"] == ["myai", "qwrun"]
    assert "lens finder" not in store.catalog(root).lookup  # A feature is not an identity alias.
    assert projects.history(root, doc["document_id"])[0]["reason"] == record["reason"]
    cleared = projects.overlay(root, [{"document_id": doc["document_id"], "organization_json": "{}"}])[0]
    assert json.loads(cleared["organization_json"])["automatic_owner_suggestion"]["name"] == "Symbiknow"
    # Persisted registry works after clearing process caches as well.
    store._CATALOG_CACHE.values.clear()
    assert store.catalog(root).lookup["qwrun"]["name"] == "Crazyidea"


@pytest.mark.parametrize("field,value", [
    ("expected_version", "v0"), ("expected_evidence_revision", "stale"),
    ("expected_manual_revision", "stale"), ("expected_ownership_revision", "stale"),
])
def test_correction_guard_failure_does_not_change_registry(context, field, value):
    root, _, _ = context
    doc = indexed(root, content=IDENTITY.encode())
    arguments = {**correction_arguments(root, doc), field: value}
    with pytest.raises(ValueError):
        projects.correct_ownership(root, doc["document_id"], {"name": "Crazyidea"}, **arguments)
    assert not projects.project_registry(root)
    assert not projects.ownership_overrides(root, [doc["document_id"]])


@pytest.mark.parametrize("text", [
    "Crazyidea compares qwrun with Symbiknow.",
    "myai is the user-facing name of qwrun. Source: /Users/example/Projects/crazyidea/runner. Symbiknow supplies its documents.",
])
def test_alias_registration_requires_relationship_passage_not_cooccurrence(context, text):
    root, _, _ = context
    doc = indexed(root, content=text.encode())
    with pytest.raises(ValueError, match="explicit identity"):
        projects.correct_ownership(root, doc["document_id"], {"name": "Crazyidea", "aliases": ["Symbiknow"]},
                                   **correction_arguments(root, doc))
    assert projects.project_registry(root) == []


def test_deleted_source_erases_identity_quotes_and_registry(context):
    root, _, _ = context
    doc = indexed(root, content=IDENTITY.encode())
    register(root, doc)
    projects.purge_document(root, doc["document_id"])
    assert not projects.history(root, doc["document_id"])
    assert not projects.project_registry(root)
    for path in (root / "temp").glob("project-identities.sqlite3*"):
        assert b"myai is the user-facing" not in path.read_bytes()


def test_registry_aliases_expire_with_evidence_but_manual_owner_remains(context):
    root, _, _ = context
    doc = indexed(root, content=IDENTITY.encode())
    record = register(root, doc)
    # Exercise a persisted catalog too: it must not resurrect stale aliases.
    search.save_organization(root, doc["document_id"], "v1", {
        **decision("Crazyidea"), "canonical_project": record["effective_owner"]})
    assert store.catalog(root).lookup["myai"]["name"] == "Crazyidea"
    documents = search._table(root, "documents")
    documents.update(where=f"document_id = '{doc['document_id']}'", values={"evidence_revision": "replacement"})
    assert projects.project_registry(root) == []
    assert "myai" not in store.catalog(root).lookup
    details = json.loads(search.get_document_status(root, doc["document_id"])["organization_json"])
    assert details["effective_owner"]["name"] == "Crazyidea"


def test_repeated_correction_keeps_one_copy_of_registry_evidence(context):
    root, _, _ = context
    doc = indexed(root, content=IDENTITY.encode())
    record = register(root, doc)
    arguments = correction_arguments(root, doc)
    arguments["expected_ownership_revision"] = record["revision"]
    projects.correct_ownership(root, doc["document_id"],
        {"name": "Crazyidea", "aliases": ["myai", "qwrun"], "features": ["Lens Finder"]}, **arguments)
    assert len(projects.project_registry(root)[0]["identity_evidence"]) == 1
    assert len(projects.history(root, doc["document_id"])) == 2



def test_ownership_history_read_retains_provenance_and_effective_identity(context):
    from symbiknow.core.application import ApplicationContext
    root, _, _ = context
    document = indexed(root, name="identity.md", content=IDENTITY.encode())
    correction = register(root, document)
    history = ApplicationContext(root).catalog.history(document["document_id"], limit=1)
    assert history["current"]["project"]["name"] == "Crazyidea"
    event = history["entries"][0]
    assert event["id"] == correction["revision"] and event["action"] == "correct-ownership"
    assert event["actor"] == correction["actor"] and event["timestamp"] == correction["created_at"]
    assert event["effective_owner"]["id"] == correction["effective_owner"]["id"]



def test_registered_project_survives_one_changed_evidence_source(context):
    root, _, _ = context
    stable = indexed(root, name="overview.md", content=IDENTITY.encode())
    changing = indexed(root, name="decision-log.md", content=IDENTITY.encode())
    register(root, stable)
    register(root, changing)
    evidence = {e["document_id"] for e in projects.project_registry(root)[0]["identity_evidence"]}
    assert evidence == {stable["document_id"], changing["document_id"]}
    storage.save_file(root, b"appended decision log entry", "decision-log.md", document_id=changing["document_id"])
    [project] = projects.project_registry(root)
    assert project["name"] == "Crazyidea" and project["aliases"] == ["myai", "qwrun"]
    assert {e["document_id"] for e in project["identity_evidence"]} == {stable["document_id"]}


