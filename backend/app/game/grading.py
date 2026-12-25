"""Answer validation, grading, and safe public question payloads."""

import random
from collections import Counter
from hashlib import sha256

from app.content.models import FillBlank, MatchPairs, MultipleChoice, Ordering, Question


class InvalidAnswer(ValueError):
    """Raised when an answer does not match the question's expected shape."""


def _shuffled_indices(question_id: str, count: int) -> list[int]:
    indices = list(range(count))
    seed = int.from_bytes(sha256(question_id.encode("utf-8")).digest()[:8], "big")
    random.Random(seed).shuffle(indices)
    if indices == list(range(count)):
        indices = indices[1:] + indices[:1]
    return indices


def grade(question: Question, answer: object) -> bool:
    if isinstance(question, MultipleChoice):
        if type(answer) is not int or not 0 <= answer < len(question.options):
            raise InvalidAnswer("multiple-choice answer must be a valid option index")
        return answer == question.correct

    if isinstance(question, Ordering):
        if (
            not isinstance(answer, list)
            or any(type(index) is not int for index in answer)
            or len(answer) != len(question.items)
            or sorted(answer) != list(range(len(question.items)))
        ):
            raise InvalidAnswer("ordering answer must be a permutation of item indices")
        displayed_indices = _shuffled_indices(question.id, len(question.items))
        correct_order = [
            displayed_indices.index(correct_index)
            for correct_index in range(len(question.items))
        ]
        return answer == correct_order

    if isinstance(question, FillBlank):
        if not isinstance(answer, str):
            raise InvalidAnswer("fill-blank answer must be text")
        normalize = lambda value: " ".join(value.split()).casefold()
        return normalize(answer) in {normalize(item) for item in question.accepted}

    if isinstance(question, MatchPairs):
        if (
            not isinstance(answer, list)
            or any(
                not isinstance(pair, list)
                or len(pair) != 2
                or any(not isinstance(item, str) for item in pair)
                for pair in answer
            )
            or len(answer) != len(question.pairs)
        ):
            raise InvalidAnswer("match-pairs answer must be a list of two-item string pairs")
        return Counter(map(tuple, answer)) == Counter(question.pairs)

    raise TypeError(f"Unsupported question type: {type(question).__name__}")


def public_view(question: Question) -> dict[str, object]:
    base: dict[str, object] = {
        "id": question.id,
        "type": question.type,
        "prompt": question.prompt,
    }

    if isinstance(question, MultipleChoice):
        return {**base, "options": list(question.options)}

    if isinstance(question, Ordering):
        indices = _shuffled_indices(question.id, len(question.items))
        return {**base, "items": [question.items[index] for index in indices]}

    if isinstance(question, FillBlank):
        return base

    if isinstance(question, MatchPairs):
        right_indices = _shuffled_indices(question.id, len(question.pairs))
        return {
            **base,
            "left_items": [left for left, _ in question.pairs],
            "right_items": [question.pairs[index][1] for index in right_indices],
        }

    raise TypeError(f"Unsupported question type: {type(question).__name__}")
