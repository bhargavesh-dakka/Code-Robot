import shutil
from pathlib import Path

import pytest

from app.content.loader import ContentError, load_catalog

FIXTURES = Path(__file__).parent / "fixtures"


@pytest.fixture
def tree(tmp_path: Path) -> Path:
    """A writable copy of the valid tree."""
    dest = tmp_path / "content"
    shutil.copytree(FIXTURES / "content_valid", dest)
    return dest


def write_concept(root: Path, cid: str, *, prereqs: str = "[]", sources: bool = True,
                  questions: str = "", folder: str = "") -> None:
    src = '  - {title: S, url: "https://example.com"}\n' if sources else ""
    qs = f"questions:\n{questions}" if questions else ""
    directory = root / "concepts" / folder
    directory.mkdir(parents=True, exist_ok=True)
    (directory / f"{cid}.md").write_text(
        f"---\nid: {cid}\nworld: w1\ntitle: {cid}\nprerequisites: {prereqs}\n"
        f"difficulty: beginner\nsources: {'' if sources else '[]'}\n{src}"
        f"last_verified: 2026-01-01\n{qs}---\nBody\n",
        encoding="utf-8",
    )


def problems_of(root: Path) -> list[str]:
    with pytest.raises(ContentError) as exc:
        load_catalog(root)
    return exc.value.problems


def test_loads_valid_tree():
    catalog = load_catalog(FIXTURES / "content_valid")
    assert set(catalog.worlds) == {"w1"}
    assert set(catalog.concepts) == {"alpha", "beta"}
    assert catalog.concepts["beta"].prerequisites == ["alpha"]
    assert catalog.concepts["alpha"].questions[1].items == ["first", "second", "third"]
    assert catalog.labs == {}


def test_front_matter_split_lesson_body():
    catalog = load_catalog(FIXTURES / "content_valid")
    assert catalog.concepts["alpha"].lesson_md == "# Alpha\n\nLesson body for alpha.\n"
    assert "id:" not in catalog.concepts["alpha"].lesson_md


def test_dangling_prerequisite_reported(tree):
    write_concept(tree, "gamma", prereqs="[nope]")
    problems = problems_of(tree)
    assert len(problems) == 1
    assert "dangling prerequisite 'nope'" in problems[0]


def test_prerequisite_cycle_reported(tree):
    write_concept(tree, "x", prereqs="[y]")
    write_concept(tree, "y", prereqs="[z]")
    write_concept(tree, "z", prereqs="[x]")
    problems = problems_of(tree)
    assert len(problems) == 1
    assert "cycle" in problems[0]
    assert all(c in problems[0] for c in "xyz")


def test_duplicate_concept_id_reported(tree):
    write_concept(tree, "alpha", folder="sub")
    problems = problems_of(tree)
    assert len(problems) == 1
    assert "duplicate concept id 'alpha'" in problems[0]


def test_missing_sources_reported(tree):
    write_concept(tree, "gamma", sources=False)
    problems = problems_of(tree)
    assert len(problems) == 1
    assert "sources" in problems[0]


def test_all_problems_listed_together():
    problems = problems_of(FIXTURES / "content_three_faults")
    assert len(problems) == 3


def test_question_ids_unique_across_catalog(tree):
    write_concept(
        tree, "gamma",
        questions="  - {id: q-alpha-1, type: ordering, prompt: p, items: [a, b]}\n",
    )
    problems = problems_of(tree)
    assert len(problems) == 1
    assert "duplicate question id 'q-alpha-1'" in problems[0]


@pytest.mark.parametrize("question", [
    "  - {id: q1, type: ordering, prompt: p, items: [only]}\n",
    "  - {id: q1, type: match_pairs, prompt: p, pairs: [[a, b]]}\n",
])
def test_too_small_ordering_or_match_pairs_rejected(tree, question):
    write_concept(tree, "gamma", questions=question)
    problems = problems_of(tree)
    assert len(problems) == 1
    assert "at least 2" in problems[0]


def test_failed_concept_does_not_cascade(tree):
    # alpha is depended on by beta and listed by world w1; a bad date must give 1 problem.
    alpha = tree / "concepts" / "alpha.md"
    alpha.write_text(
        alpha.read_text(encoding="utf-8").replace("2026-01-01", "not-a-date"),
        encoding="utf-8",
    )
    problems = problems_of(tree)
    assert len(problems) == 1
    assert "alpha.md" in problems[0]


def test_duplicate_concept_still_reports_its_own_faults(tree):
    write_concept(tree, "alpha", prereqs="[nope]", folder="sub")
    problems = problems_of(tree)
    assert len(problems) == 2
    assert any("duplicate concept id 'alpha'" in p for p in problems)
    assert any("dangling prerequisite 'nope'" in p for p in problems)


def test_utf8_bom_file_loads(tree):
    alpha = tree / "concepts" / "alpha.md"
    alpha.write_bytes(b"\xef\xbb\xbf" + alpha.read_bytes())
    catalog = load_catalog(tree)
    assert "alpha" in catalog.concepts


def test_undecodable_file_reported_not_raised(tree):
    (tree / "concepts" / "bad.md").write_bytes(b"\xff\xfe\x00 not utf-8")
    problems = problems_of(tree)
    assert len(problems) == 1
    assert "bad.md" in problems[0]
