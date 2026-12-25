import random

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.api.deps import current_player, get_catalog, get_store
from app.content.models import Catalog, Question, World
from app.db.models import Player
from app.db.store import Store
from app.game.grading import InvalidAnswer, grade, public_view
from app.game.rules import BOSS_PASS_RATIO, BOSS_SIZE, BOSS_XP, unlocked_concepts

router = APIRouter(prefix="/api/worlds")


class BossSubmission(BaseModel):
    answers: dict[str, object]


def _world_questions(catalog: Catalog, world: World) -> dict[str, Question]:
    return {q.id: q for cid in world.concepts for q in catalog.concepts[cid].questions}


def _boss_unlocked(world: World, completed: set[str]) -> bool:
    return world.status == "live" and bool(world.concepts) and set(world.concepts) <= completed


def _get_world(catalog: Catalog, world_id: str) -> World:
    world = catalog.worlds.get(world_id)
    if world is None:
        raise HTTPException(404, "unknown world")
    return world


@router.get("")
def list_worlds(
    catalog: Catalog = Depends(get_catalog),
    player: Player = Depends(current_player),
    store: Store = Depends(get_store),
) -> list[dict[str, object]]:
    completed = store.completed_concepts(player.id)
    unlocked = unlocked_concepts(catalog, completed)
    result: list[dict[str, object]] = []
    for world in sorted(catalog.worlds.values(), key=lambda w: w.order):
        concepts = []
        for cid in world.concepts:
            concept = catalog.concepts[cid]
            state = "completed" if cid in completed else "available" if cid in unlocked else "locked"
            concepts.append(
                {"id": cid, "title": concept.title, "difficulty": concept.difficulty, "state": state}
            )
        result.append(
            {
                "id": world.id,
                "title": world.title,
                "order": world.order,
                "status": world.status,
                "total_concepts": len(world.concept_names),
                "authored_concepts": len(world.concepts),
                "completed_concepts": sum(1 for cid in world.concepts if cid in completed),
                "boss_unlocked": _boss_unlocked(world, completed),
                "concept_names": world.concept_names,
                "concepts": concepts,
            }
        )
    return result


@router.get("/{world_id}/boss")
def get_boss(
    world_id: str,
    catalog: Catalog = Depends(get_catalog),
    player: Player = Depends(current_player),
    store: Store = Depends(get_store),
) -> dict[str, object]:
    world = _get_world(catalog, world_id)
    if not _boss_unlocked(world, store.completed_concepts(player.id)):
        raise HTTPException(403, "complete every concept in this world first")
    questions = list(_world_questions(catalog, world).values())
    picked = random.sample(questions, min(BOSS_SIZE, len(questions)))
    return {"world": world.id, "size": len(picked), "questions": [public_view(q) for q in picked]}


@router.post("/{world_id}/boss")
def submit_boss(
    world_id: str,
    body: BossSubmission,
    catalog: Catalog = Depends(get_catalog),
    player: Player = Depends(current_player),
    store: Store = Depends(get_store),
) -> dict[str, object]:
    world = _get_world(catalog, world_id)
    if not _boss_unlocked(world, store.completed_concepts(player.id)):
        raise HTTPException(403, "complete every concept in this world first")
    questions = _world_questions(catalog, world)
    expected = min(BOSS_SIZE, len(questions))
    foreign = [qid for qid in body.answers if qid not in questions]
    if foreign:
        raise HTTPException(422, f"questions not in this world: {', '.join(foreign)}")
    if len(body.answers) != expected:
        raise HTTPException(422, f"expected answers to {expected} questions")

    correct = 0
    for qid, answer in body.answers.items():
        try:
            correct += grade(questions[qid], answer)
        except InvalidAnswer:
            pass
    score = correct / expected
    passed = score >= BOSS_PASS_RATIO

    xp_gained = 0
    badge: str | None = None
    if passed and store.add_badge(player.id, f"world-{world.id}"):
        badge = f"world-{world.id}"
        xp_gained = BOSS_XP
        store.add_xp(player.id, BOSS_XP)
    return {
        "correct": correct,
        "total": expected,
        "score": score,
        "passed": passed,
        "xp_gained": xp_gained,
        "badge": badge,
    }
