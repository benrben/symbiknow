"""Hybrid retrieval fusion choice follows the question's script."""

from symbiknow.search import index as search


def test_hybrid_fusion_keeps_identifiers_and_supports_cross_script_questions():
    from lancedb.rerankers import RRFReranker, LinearCombinationReranker

    assert isinstance(search.hybrid_reranker("SYMBIKNOW_MAX_CHUNK_BYTES"), RRFReranker)
    assert isinstance(search.hybrid_reranker("¿Se conservan los archivos?"), RRFReranker)
    assert isinstance(
        search.hybrid_reranker("האם Symbiknow שומר גרסאות?"), LinearCombinationReranker
    )
    assert isinstance(search.hybrid_reranker("Symbiknow 的版本历史"), LinearCombinationReranker)
