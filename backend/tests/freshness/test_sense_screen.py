"""The local change judge skips Jev only for pairs it is sure state the same fact; with senses off nothing changes."""
import pytest

from symbiknow import senses
from symbiknow.freshness import judgments
from tests.freshness.test_freshness import finish, library as library  # noqa: F401 - fixture
from tests.api.test_ui_api import context as context  # noqa: F401 - fixture used by library


def _pair(identity, a_text, b_text):
    return {"id": identity, "a": {"id": identity + "a", "document_id": "a", "filename": "a.md", "text": a_text},
            "b": {"id": identity + "b", "document_id": "b", "filename": "b.md", "text": b_text}}


@pytest.fixture
def senses_on(monkeypatch):
    monkeypatch.setenv("SYMBIKNOW_SENSES", "1")
    monkeypatch.setattr(senses, "available", lambda name: True)
    return monkeypatch


def _fake(monkeypatch, logits):
    """logits: {pair id: (forward logit, backward logit)}."""
    calls = []

    def score(sides):
        calls.append(sides)
        half = len(sides) // 2
        ids = [a[1].split(":")[0] for a, _ in sides[:half]]
        return [logits[i][0] for i in ids] + [logits[i][1] for i in ids]
    monkeypatch.setattr(senses, "change_scores_between", score)
    return calls


def test_off_skips_nothing_and_never_calls_the_judge(monkeypatch):
    calls = _fake(monkeypatch, {})
    assert judgments.sense_screen([_pair("p", "p: x", "p: y")]) == {}
    assert calls == []


def test_skips_only_below_cut_off_in_both_reading_orders(senses_on):
    pairs = [_pair("sure", "sure: retention is 30 days", "sure: retention is thirty days"),
             _pair("near", "near: a", "near: b"),
             _pair("onesided", "onesided: a", "onesided: b"),
             _pair("changed", "changed: port 9000", "changed: port 8765")]
    calls = _fake(senses_on, {"sure": (-7.0, -6.0), "near": (-4.9, -6.0), "onesided": (-8.0, -3.0),
                              "changed": (4.0, 3.0)})
    before = dict(judgments.SENSE_SCREEN)
    skipped = judgments.sense_screen(pairs)
    assert set(skipped) == {"sure"}
    assert skipped["sure"]["judgments"]["change_sense"] == {"choice": "same_fact", "logit": -6.0}
    assert judgments.label(skipped["sure"]) == (None, None)  # a skipped pair never becomes a finding
    assert calls[0][0] == (("a.md", "sure: retention is 30 days"), ("b.md", "sure: retention is thirty days"))
    assert calls[0][4] == (("b.md", "sure: retention is thirty days"), ("a.md", "sure: retention is 30 days"))
    assert judgments.SENSE_SCREEN["checked_pairs"] - before["checked_pairs"] == 4
    assert judgments.SENSE_SCREEN["skipped_pairs"] - before["skipped_pairs"] == 1


def test_judge_failure_means_jev_reads_every_pair(senses_on):
    senses_on.setattr(senses, "change_scores_between", lambda sides: (_ for _ in ()).throw(RuntimeError("boom")))
    assert judgments.sense_screen([_pair("p", "p: a", "p: b")]) == {}


def test_scan_skips_jev_for_sure_same_fact_pairs_and_does_not_cache_them(library):
    _, patch, _, service, *_ = library
    asked = []
    compare_many = judgments.compare_many

    def counting(pairs, *args, **kwargs):
        asked.extend(p["id"] for p in pairs)
        return compare_many(pairs, *args, **kwargs)
    patch.setattr(judgments, "compare_many", counting)

    # Senses on and sure it is the same fact: Jev is not asked and no finding is made.
    real_available = senses.available
    patch.setenv("SYMBIKNOW_SENSES", "1")
    patch.setattr(senses, "available", lambda name: True)
    patch.setattr(senses, "change_scores_between", lambda sides: [-9.0] * len(sides))
    service.start()
    assert finish(service)["findings"] == []
    assert asked == []

    # Senses off: the skip was not cached, so the fixture's Jev stand-in reads the 30 vs 90 days retention
    # pair and calls it incompatible, exactly as without senses.
    patch.setenv("SYMBIKNOW_SENSES", "0")
    patch.setattr(senses, "available", real_available)
    service.start()
    assert len(finish(service)["findings"]) == 1
    assert len(asked) == 1
