"""Representative evidence for cards and search excerpts: boilerplate is dropped, the source text never changes."""

from symbiknow.organization.policy import clean_text, representative_evidence


def test_boilerplate_removed_from_opening_middle_and_closing_without_changing_source():
    text = (
        "Synthetic QA fixture.\n# Atlas / Search / Design\nHybrid retrieval combines keywords and meaning. "
        "This is a fictional test procedure.\nExact identifiers stay searchable."
    )
    row = {"evidence_id": "d:v1:t2", "text": text, "basis": "text", "provenance": {"page": 2}}
    cleaned = representative_evidence([row])[0]
    assert "synthetic" not in cleaned["text"].lower() and "fictional" not in cleaned["text"].lower()
    assert "Hybrid retrieval" in cleaned["text"] and "Exact identifiers" in cleaned["text"]
    assert (
        cleaned["evidence_id"] == row["evidence_id"] and cleaned["provenance"] == row["provenance"]
    )
    assert row["text"] == text
    assert (
        clean_text("A current billing policy governs refunds.")
        == "A current billing policy governs refunds."
    )
