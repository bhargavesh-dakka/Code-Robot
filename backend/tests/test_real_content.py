from pathlib import Path

import pytest

from app.content.loader import load_catalog
from app.game.placement import TIERS, select_placement_questions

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
LIVE_WORLDS = {"llms", "rag"}


@pytest.fixture(scope="module")
def catalog():
    return load_catalog(CONTENT_DIR)


def live_concepts(catalog):
    return [c for c in catalog.concepts.values() if c.world in LIVE_WORLDS]


def test_real_catalog_loads(catalog):
    assert set(catalog.worlds) == set(EXPECTED_COUNTS)
    assert {w.id for w in catalog.worlds.values() if w.status == "live"} == LIVE_WORLDS
    assert sorted(w.order for w in catalog.worlds.values()) == list(range(1, 10))


def test_244_concepts_across_9_worlds(catalog):
    assert {k: len(w.concept_names) for k, w in catalog.worlds.items()} == EXPECTED_COUNTS
    assert sum(len(w.concept_names) for w in catalog.worlds.values()) == 244


def test_concept_names_follow_the_pdf_numbering(catalog):
    # These names were once rotated between worlds by a PDF two-column extraction error.
    assert catalog.worlds["llms"].concept_names[13:15] == ["Hallucinations", "Grounding with IDs"]
    assert catalog.worlds["rag"].concept_names[11:14] == ["Agentic RAG", "Citations", "Recall@k"]
    assert catalog.worlds["ai-system-design"].concept_names[11:14] == [
        "RAG vs Fine-tuning",
        "Cost Optimization",
        "CDNs",
    ]


@pytest.mark.parametrize("world_id", sorted(LIVE_WORLDS))
def test_live_world_is_fully_authored(catalog, world_id):
    world = catalog.worlds[world_id]
    assert len(world.concepts) == len(world.concept_names)
    assert sorted(catalog.concepts[cid].title for cid in world.concepts) == sorted(world.concept_names)
    assert {c.id for c in catalog.concepts.values() if c.world == world_id} == set(world.concepts)


def test_locked_worlds_have_no_authored_concepts(catalog):
    for world in catalog.worlds.values():
        if world.id not in LIVE_WORLDS:
            assert world.status == "locked" and world.concepts == []


def test_every_lesson_meets_the_quality_bar(catalog):
    for concept in live_concepts(catalog):
        where = f"concept '{concept.id}'"
        assert len(concept.questions) >= 3, where
        assert len({q.type for q in concept.questions}) >= 2, where
        assert concept.sources, where
        assert all(s.url.startswith("https://") for s in concept.sources), where
        assert 150 <= len(concept.lesson_md.split()) <= 700, f"{where}: {len(concept.lesson_md.split())} words"
        assert "SAMPLE" not in concept.lesson_md, where
        assert "<script" not in concept.lesson_md.lower(), where


def test_multiple_choice_correct_index_is_not_always_the_same(catalog):
    positions = [
        q.correct
        for c in live_concepts(catalog)
        for q in c.questions
        if q.type == "multiple_choice"
    ]
    assert len(positions) >= 40
    assert all(positions.count(i) / len(positions) < 0.5 for i in set(positions))


def test_labs_two_per_live_world_with_three_steps(catalog):
    by_world: dict[str, list[str]] = {}
    for lab in catalog.labs.values():
        by_world.setdefault(catalog.concepts[lab.concept_id].world, []).append(lab.id)
        assert len(lab.steps) >= 3, lab.id
        assert catalog.concepts[lab.concept_id].lab == lab.id
    assert {w: len(ids) for w, ids in by_world.items()} == {"llms": 2, "rag": 2}


def test_placement_has_questions_in_every_tier(catalog):
    selected = select_placement_questions(catalog)
    for tier in TIERS:
        assert sum(1 for t, _ in selected if t == tier) == 3, tier


def test_tiers_are_consistent_with_prerequisites(catalog):
    order = {tier: i for i, tier in enumerate(TIERS)}
    for concept in live_concepts(catalog):
        for pre in concept.prerequisites:
            assert order[catalog.concepts[pre].difficulty] <= order[concept.difficulty], (
                f"{concept.id} ({concept.difficulty}) requires harder {pre}"
            )


def _all_questions(catalog):
    for concept in catalog.concepts.values():
        yield from concept.questions
    for lab in catalog.labs.values():
        for step in lab.steps:
            yield step.question


def _correct_answer(question, view):
    if question.type == "multiple_choice":
        return question.correct
    if question.type == "ordering":
        return [view["items"].index(item) for item in question.items]
    if question.type == "fill_blank":
        return question.accepted[0]
    return [list(pair) for pair in question.pairs]


def test_every_question_is_solvable_through_its_public_view(catalog):
    from app.game.grading import grade, public_view

    for question in _all_questions(catalog):
        view = public_view(question)
        assert "correct" not in view and "accepted" not in view, question.id
        if question.type == "ordering":
            assert len(set(question.items)) == len(question.items), f"{question.id}: duplicate items"
            assert 3 <= len(question.items) <= 6, question.id
        if question.type == "match_pairs":
            lefts = [p[0] for p in question.pairs]
            rights = [p[1] for p in question.pairs]
            assert len(set(lefts)) == len(lefts) and len(set(rights)) == len(rights), question.id
        if question.type == "multiple_choice":
            assert len(set(question.options)) == len(question.options), question.id
        assert grade(question, _correct_answer(question, view)) is True, question.id


def test_question_ids_are_conventional_and_prompts_are_not_empty(catalog):
    for concept in catalog.concepts.values():
        for question in concept.questions:
            assert question.id.startswith(f"q-{concept.id}-"), question.id
            assert len(question.prompt.split()) >= 4, question.id
    for lab in catalog.labs.values():
        for step in lab.steps:
            assert step.question.id.startswith(f"q-lab-{lab.id.removesuffix('-lab')}-"), step.question.id
            assert step.mock_output.strip(), f"{lab.id}/{step.id}"
