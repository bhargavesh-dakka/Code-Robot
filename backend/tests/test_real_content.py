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
LIVE_WORLDS = {"python-foundations", "llms", "rag"}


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
        assert 150 <= len(concept.lesson_md.split()) <= 1700, f"{where}: {len(concept.lesson_md.split())} words"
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


def test_labs_are_well_formed_and_linked_to_their_concept(catalog):
    for lab in catalog.labs.values():
        concept = catalog.concepts[lab.concept_id]
        assert concept.lab == lab.id, f"{lab.id}: concept '{concept.id}' points at '{concept.lab}'"
        assert concept.world in LIVE_WORLDS, lab.id
        if lab.steps:
            assert len(lab.steps) >= 2, f"{lab.id}: warm-up steps should come as a set of at least 2"
        assert lab.steps or lab.sandbox, lab.id
    labs_per_concept = [c.lab for c in catalog.concepts.values() if c.lab]
    assert len(labs_per_concept) == len(set(labs_per_concept)), "two concepts share a lab"
    if REQUIRE_RICH_LESSONS_EVERYWHERE:
        assert all(c.lab for c in live_concepts(catalog)), "every live concept needs a lab"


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


RICH_HEADINGS = [
    "What it is",
    "Why it matters",
    "When to use it",
    "How it works",
    "Types and variants",
    "Worked example",
    "Common mistakes",
    "Key takeaways",
]
# Flip to True once every lesson has been expanded to the full what/why/when/how/types/example structure.
REQUIRE_RICH_LESSONS_EVERYWHERE = True


def _h2_headings(markdown: str) -> list[str]:
    import re

    in_code = False
    headings = []
    for line in markdown.splitlines():
        if line.startswith("```"):
            in_code = not in_code
        elif not in_code and (match := re.match(r"^## (.+?)\s*$", line)):
            headings.append(match.group(1))
    return headings


def test_expanded_lessons_follow_the_full_structure(catalog):
    expanded = [
        c
        for c in live_concepts(catalog)
        if REQUIRE_RICH_LESSONS_EVERYWHERE or "## What it is" in c.lesson_md
    ]
    assert expanded, "expected at least one expanded lesson"
    for concept in expanded:
        where = f"concept '{concept.id}'"
        assert _h2_headings(concept.lesson_md) == RICH_HEADINGS, where
        words = len(concept.lesson_md.split())
        assert 600 <= words <= 1700, f"{where}: {words} words"
        assert not concept.lesson_md.lstrip().startswith("# "), f"{where}: starts with a title heading"


def test_every_expanded_lesson_has_a_verified_sandbox_lab(catalog):
    for concept in live_concepts(catalog):
        if not (REQUIRE_RICH_LESSONS_EVERYWHERE or "## What it is" in concept.lesson_md):
            continue
        assert concept.lab, f"concept '{concept.id}' has no lab"
        lab = catalog.labs[concept.lab]
        assert lab.sandbox is not None, f"lab '{lab.id}' has no sandbox"
        sandbox = lab.sandbox
        assert 3 <= len(sandbox.tests) <= 12, lab.id
        assert len(sandbox.guide) >= 3, f"{lab.id}: needs at least 3 guide sections"
        assert len(sandbox.hints) >= 2, f"{lab.id}: needs at least 2 hints"
        assert "TODO" in sandbox.starter_code, f"{lab.id}: starter code should mark what to write"
        assert "TODO" not in sandbox.solution_code, lab.id


def test_python_world_labs_are_python_sandboxes(catalog):
    for concept_id in catalog.worlds["python-foundations"].concepts:
        lab = catalog.labs[catalog.concepts[concept_id].lab]
        assert lab.sandbox.language == "python", lab.id
