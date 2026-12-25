import pytest

from app.content.models import FillBlank, MatchPairs, MultipleChoice, Ordering
from app.game.grading import InvalidAnswer, grade, public_view


def test_multiple_choice_correct_and_wrong():
    question = MultipleChoice(
        id="mc", prompt="Which answer?", options=["A", "B", "C"], correct=1
    )

    assert grade(question, 1)
    assert not grade(question, 0)


def test_ordering_grades_indices_from_public_display_order():
    question = Ordering(
        id="ordering",
        prompt="Put these in order",
        items=["collect", "process", "respond"],
    )
    view = public_view(question)
    expected_order = [view["items"].index(item) for item in question.items]

    assert view["items"] != question.items
    assert grade(question, expected_order)
    assert not grade(question, list(reversed(expected_order)))


def test_fill_blank_ignores_case_and_outer_whitespace():
    question = FillBlank(
        id="blank", prompt="A model reads ___", accepted=["token"]
    )

    assert grade(question, " Token ")
    assert not grade(question, "word")


def test_match_pairs_accepts_pairs_in_any_order():
    question = MatchPairs(
        id="pairs",
        prompt="Match each term",
        pairs=[("token", "text unit"), ("context", "working input")],
    )

    assert grade(question, [["context", "working input"], ["token", "text unit"]])
    assert not grade(question, [["context", "text unit"], ["token", "working input"]])


@pytest.mark.parametrize(
    ("question", "answer"),
    [
        (
            MultipleChoice(id="mc", prompt="Pick", options=["A", "B"], correct=1),
            True,
        ),
        (
            MultipleChoice(id="mc", prompt="Pick", options=["A", "B"], correct=1),
            2,
        ),
        (
            Ordering(id="order", prompt="Arrange", items=["A", "B", "C"]),
            "0, 1, 2",
        ),
        (
            Ordering(id="order", prompt="Arrange", items=["A", "B", "C"]),
            [0, 0, 2],
        ),
        (
            FillBlank(id="blank", prompt="A ___", accepted=["token"]),
            ["token"],
        ),
        (
            MatchPairs(
                id="pairs",
                prompt="Match",
                pairs=[("A", "1"), ("B", "2")],
            ),
            [["A", "1", "extra"], ["B", "2"]],
        ),
    ],
)
def test_invalid_answer_shapes_raise(question, answer):
    with pytest.raises(InvalidAnswer):
        grade(question, answer)


def test_public_views_do_not_expose_answer_fields():
    questions = [
        MultipleChoice(id="mc", prompt="Pick", options=["A", "B"], correct=1),
        Ordering(id="order", prompt="Arrange", items=["A", "B"]),
        FillBlank(id="blank", prompt="A ___", accepted=["token"]),
        MatchPairs(
            id="pairs", prompt="Match", pairs=[("A", "1"), ("B", "2")]
        ),
    ]

    for question in questions:
        view = public_view(question)
        assert "correct" not in view
        assert "accepted" not in view
        if isinstance(question, Ordering):
            assert view["items"] != question.items
        if isinstance(question, MatchPairs):
            assert view["right_items"] != [
                pair[1] for pair in question.pairs
            ]
