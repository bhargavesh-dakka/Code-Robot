from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.api.deps import current_player, get_catalog, get_store, require_unlocked
from app.content.models import Catalog, Lab
from app.db.models import Player
from app.db.store import Store
from app.game.grading import InvalidAnswer, grade, public_view

router = APIRouter(prefix="/api/labs")


class StepAnswer(BaseModel):
    answer: object


def _get_lab(catalog: Catalog, lab_id: str) -> Lab:
    lab = catalog.labs.get(lab_id)
    if lab is None:
        raise HTTPException(404, "unknown lab")
    return lab


@router.get("/{lab_id}")
def get_lab(
    lab_id: str,
    catalog: Catalog = Depends(get_catalog),
    player: Player = Depends(current_player),
    store: Store = Depends(get_store),
) -> dict[str, object]:
    lab = _get_lab(catalog, lab_id)
    require_unlocked(catalog, store, player, lab.concept_id)
    solved = store.solved_questions(player.id)
    return {
        "id": lab.id,
        "title": lab.title,
        "concept_id": lab.concept_id,
        "intro_md": lab.intro_md,
        "steps": [
            {"id": s.id, "prompt": s.prompt, "question": public_view(s.question)}
            for s in lab.steps
        ],
        "real_mode": lab.real_mode.model_dump() if lab.real_mode else None,
        "completed_step_ids": [s.id for s in lab.steps if s.question.id in solved],
    }


@router.post("/{lab_id}/steps/{step_id}")
def answer_step(
    lab_id: str,
    step_id: str,
    body: StepAnswer,
    catalog: Catalog = Depends(get_catalog),
    player: Player = Depends(current_player),
    store: Store = Depends(get_store),
) -> dict[str, object]:
    lab = _get_lab(catalog, lab_id)
    require_unlocked(catalog, store, player, lab.concept_id)
    step = next((s for s in lab.steps if s.id == step_id), None)
    if step is None:
        raise HTTPException(404, "unknown step")
    try:
        correct = grade(step.question, body.answer)
    except InvalidAnswer as exc:
        raise HTTPException(422, str(exc)) from exc

    lab_completed = False
    if correct:
        store.mark_question_solved(player.id, step.question.id)
        solved = store.solved_questions(player.id)
        lab_completed = all(s.question.id in solved for s in lab.steps)
        if lab_completed:
            store.add_badge(player.id, f"lab:{lab.id}")
    # Labs are practice: wrong answers cost nothing, and output is only shown for correct ones.
    return {
        "correct": correct,
        "mock_output": step.mock_output if correct else None,
        "lab_completed": lab_completed,
    }
