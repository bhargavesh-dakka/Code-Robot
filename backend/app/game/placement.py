"""Placement quiz: reuses existing concept questions from live worlds, tier by tier."""

import random
from collections import defaultdict
from hashlib import sha256
from typing import get_args

from app.content.models import Catalog, Difficulty

TIERS: tuple[Difficulty, ...] = get_args(Difficulty)
TIER_PASS_RATIO = 0.75


def select_placement_questions(
    catalog: Catalog, per_tier: int = 3, seed: str = ""
) -> list[tuple[Difficulty, str]]:
    by_tier: dict[Difficulty, list[str]] = defaultdict(list)
    for world in catalog.worlds.values():
        if world.status != "live":
            continue
        for concept_id in world.concepts:
            concept = catalog.concepts[concept_id]
            by_tier[concept.difficulty].extend(q.id for q in concept.questions)

    selected: list[tuple[Difficulty, str]] = []
    for tier in TIERS:
        ids = sorted(by_tier[tier])
        rng = random.Random(int.from_bytes(sha256(f"{seed}:{tier}".encode()).digest()[:8], "big"))
        rng.shuffle(ids)
        selected.extend((tier, qid) for qid in ids[:per_tier])
    return selected


def evaluate_placement(
    catalog: Catalog,
    results: dict[str, bool],
    per_tier: int = 3,
    seed: str = "",
) -> tuple[list[Difficulty], set[str]]:
    """Walk tiers easiest to hardest; stop at the first tier that is not passed.

    A tier with no questions counts as not passed. Unanswered questions count as wrong.
    Returns the passed tiers and the ids of all live concepts in those tiers.
    """
    selection = select_placement_questions(catalog, per_tier, seed)
    passed: list[Difficulty] = []
    for tier in TIERS:
        ids = [qid for t, qid in selection if t == tier]
        if not ids or sum(results.get(qid, False) for qid in ids) / len(ids) < TIER_PASS_RATIO:
            break
        passed.append(tier)

    completed = {
        concept_id
        for world in catalog.worlds.values()
        if world.status == "live"
        for concept_id in world.concepts
        if catalog.concepts[concept_id].difficulty in passed
    }
    return passed, completed
