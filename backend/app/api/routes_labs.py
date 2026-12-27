from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.api.deps import current_player, get_catalog, get_store, require_unlocked
from app.content.models import Catalog, Lab, Sandbox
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
        "sandbox": _sandbox_payload(lab.sandbox),
        "sandbox_completed": lab.sandbox is not None and _sandbox_marker(lab) in solved,
    }


def _sandbox_payload(sandbox: Sandbox | None) -> dict[str, object] | None:
    if sandbox is None:
        return None
    # solution_code is deliberately absent; see get_sandbox_solution.
    return {
        "language": sandbox.language,
        "task_md": sandbox.task_md,
        "starter_code": sandbox.starter_code,
        "tests": [t.model_dump() for t in sandbox.tests],
        "hints": sandbox.hints,
        "guide": [g.model_dump() for g in sandbox.guide],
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
        lab_completed = _lab_is_complete(lab, store.solved_questions(player.id))
        if lab_completed:
            store.add_badge(player.id, f"lab:{lab.id}")
    # Labs are practice: wrong answers cost nothing, and output is only shown for correct ones.
    return {
        "correct": correct,
        "mock_output": step.mock_output if correct else None,
        "lab_completed": lab_completed,
    }


def _sandbox_marker(lab: Lab) -> str:
    return f"sandbox:{lab.id}"


def _lab_is_complete(lab: Lab, solved: set[str]) -> bool:
    steps_done = all(s.question.id in solved for s in lab.steps)
    sandbox_done = lab.sandbox is None or _sandbox_marker(lab) in solved
    return steps_done and sandbox_done


def _require_sandbox(lab: Lab) -> Sandbox:
    if lab.sandbox is None:
        raise HTTPException(404, "this lab has no sandbox")
    return lab.sandbox


@router.get("/{lab_id}/sandbox/solution")
def get_sandbox_solution(
    lab_id: str,
    catalog: Catalog = Depends(get_catalog),
    player: Player = Depends(current_player),
    store: Store = Depends(get_store),
) -> dict[str, str]:
    """Served separately so the solution is not part of the normal lab payload."""
    lab = _get_lab(catalog, lab_id)
    require_unlocked(catalog, store, player, lab.concept_id)
    return {"solution_code": _require_sandbox(lab).solution_code}


@router.post("/{lab_id}/sandbox/complete")
def complete_sandbox(
    lab_id: str,
    catalog: Catalog = Depends(get_catalog),
    player: Player = Depends(current_player),
    store: Store = Depends(get_store),
) -> dict[str, object]:
    """The sandbox runs in the browser, so the server cannot verify it: this is practice only
    (a badge, never XP)."""
    lab = _get_lab(catalog, lab_id)
    require_unlocked(catalog, store, player, lab.concept_id)
    _require_sandbox(lab)
    store.mark_question_solved(player.id, _sandbox_marker(lab))
    lab_completed = _lab_is_complete(lab, store.solved_questions(player.id))
    if lab_completed:
        store.add_badge(player.id, f"lab:{lab.id}")
    return {"sandbox_completed": True, "lab_completed": lab_completed}
