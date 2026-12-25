from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.api.deps import current_player, get_catalog, get_store
from app.content.models import Catalog
from app.db.models import Player
from app.db.store import Store
from app.game.grading import InvalidAnswer, grade, public_view
from app.game.rules import unlocked_concepts

router = APIRouter(prefix="/api/concepts")


class AnswerRequest(BaseModel):
    question_id: str
    answer: object


@router.get("/{concept_id}")
def get_concept(
    concept_id: str,
    catalog: Catalog = Depends(get_catalog),
    player: Player = Depends(current_player),
    store: Store = Depends(get_store),
) -> dict[str, object]:
    concept = catalog.concepts.get(concept_id)
    if concept is None:
        raise HTTPException(404, "unknown concept")
    if concept_id not in unlocked_concepts(catalog, store.completed_concepts(player.id)):
        raise HTTPException(403, "prerequisites not completed")
    return {
        "id": concept.id,
        "world": concept.world,
        "title": concept.title,
        "difficulty": concept.difficulty,
        "lesson_md": concept.lesson_md,
        "sources": [source.model_dump() for source in concept.sources],
        "last_verified": concept.last_verified.isoformat(),
        "questions": [public_view(q) for q in concept.questions],
        "solved_question_ids": sorted(
            store.solved_questions(player.id) & {q.id for q in concept.questions}
        ),
        "lab": concept.lab,
    }


@router.post("/{concept_id}/answer")
def answer_question(
    concept_id: str,
    body: AnswerRequest,
    catalog: Catalog = Depends(get_catalog),
    player: Player = Depends(current_player),
    store: Store = Depends(get_store),
) -> dict[str, object]:
    concept = catalog.concepts.get(concept_id)
    if concept is None:
        raise HTTPException(404, "unknown concept")
    if concept_id not in unlocked_concepts(catalog, store.completed_concepts(player.id)):
        raise HTTPException(403, "prerequisites not completed")
    question = next((q for q in concept.questions if q.id == body.question_id), None)
    if question is None:
        raise HTTPException(404, "unknown question")
    try:
        correct = grade(question, body.answer)
    except InvalidAnswer as exc:
        raise HTTPException(422, str(exc)) from exc

    if not store.question_solved(player.id, question.id) and store.hearts(player.id) == 0:
        raise HTTPException(409, "out_of_hearts")

    outcome = store.record_answer(player.id, question.id, correct)
    solved = store.solved_questions(player.id)
    completed = all(q.id in solved for q in concept.questions)
    if completed:
        store.complete_concept(player.id, concept_id)
    return {
        "correct": correct,
        "xp_gained": outcome.xp_gained,
        "hearts": outcome.hearts,
        "out_of_hearts": outcome.hearts == 0,
        "concept_completed": completed,
    }
