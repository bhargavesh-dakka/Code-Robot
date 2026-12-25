from pathlib import Path

from app.content.loader import load_catalog

CONTENT_DIR = Path(__file__).resolve().parents[2] / "content"

EXPECTED_COUNTS = {
    "python-foundations": 15,
    "llms": 26,
    "rag": 21,
    "ai-system-design": 27,
    "ai-agents": 43,
    "backend": 28,
    "evals": 33,
    "ai-security": 24,
    "deployment": 27,
}


def test_real_catalog_loads():
    catalog = load_catalog(CONTENT_DIR)
    assert set(catalog.worlds) == set(EXPECTED_COUNTS)
    assert {w.id for w in catalog.worlds.values() if w.status == "live"} == {"llms"}
    assert sorted(w.order for w in catalog.worlds.values()) == list(range(1, 10))
    assert set(catalog.worlds["llms"].concepts) == {
        "tokenization",
        "context-windows",
        "temperature-and-top-p",
    }


def test_244_concepts_across_9_worlds():
    catalog = load_catalog(CONTENT_DIR)
    assert {k: len(w.concept_names) for k, w in catalog.worlds.items()} == EXPECTED_COUNTS
    assert sum(len(w.concept_names) for w in catalog.worlds.values()) == 244


def test_sample_lessons_are_well_formed():
    catalog = load_catalog(CONTENT_DIR)
    for concept in catalog.concepts.values():
        assert len(concept.questions) >= 2
        assert len({q.type for q in concept.questions}) >= 2
        assert concept.sources


def test_sample_lab_is_wired_to_tokenization():
    catalog = load_catalog(CONTENT_DIR)
    assert catalog.concepts["tokenization"].lab == "sample-tokenizer-lab"
    assert catalog.labs["sample-tokenizer-lab"].concept_id == "tokenization"

