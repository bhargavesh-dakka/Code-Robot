from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.api.deps import current_player, get_catalog, get_store
from app.content.models import Catalog, Question
from app.db.models import Player
from app.db.store import Store
from app.game.grading import InvalidAnswer, grade, public_view
from app.game.placement import evaluate_placement, select_placement_questions

router = APIRouter(prefix="/api/placement")


class PlacementSubmission(BaseModel):
    answers: dict[str, object]


def _questions_by_id(catalog: Catalog) -> dict[str, Question]:
    return {q.id: q for c in catalog.concepts.values() for q in c.questions}


@router.get("")
def get_placement(
    catalog: Catalog = Depends(get_catalog),
    player: Player = Depends(current_player),
    store: Store = Depends(get_store),
) -> dict[str, object]:
    questions = _questions_by_id(catalog)
    return {
        "taken": store.placement_taken(player.id),
        "questions": [
            {**public_view(questions[qid]), "tier": tier}
            for tier, qid in select_placement_questions(catalog, seed=player.id)
        ],
    }


@router.post("")
def submit_placement(
    body: PlacementSubmission,
    catalog: Catalog = Depends(get_catalog),
    player: Player = Depends(current_player),
    store: Store = Depends(get_store),
) -> dict[str, object]:
    if store.placement_taken(player.id):
        raise HTTPException(409, "placement already taken")
    questions = _questions_by_id(catalog)
    offered = {qid for _, qid in select_placement_questions(catalog, seed=player.id)}
    foreign = [qid for qid in body.answers if qid not in offered]
    if foreign:
        raise HTTPException(422, f"questions not in this placement: {', '.join(foreign)}")

    results: dict[str, bool] = {}
    for qid, answer in body.answers.items():
        try:
            results[qid] = grade(questions[qid], answer)
        except InvalidAnswer:
            results[qid] = False
    passed, completed = evaluate_placement(catalog, results, seed=player.id)
    store.record_placement(player.id, completed)
    return {"passed_tiers": passed, "completed_concept_ids": sorted(completed)}
