"""Pure progression rules; callers provide the current time and date."""

from datetime import date, datetime, timedelta

from app.content.models import Catalog

MAX_HEARTS = 5
HEART_REFILL_MINUTES = 30
XP_FIRST_TRY = 10
XP_RETRY = 5
XP_PER_LEVEL = 100
BOSS_PASS_RATIO = 0.8
BOSS_XP = 50
BOSS_SIZE = 10


def refill_hearts(
    hearts: int, updated_at: datetime, now: datetime
) -> tuple[int, datetime]:
    current_hearts = min(MAX_HEARTS, max(0, hearts))
    if current_hearts == MAX_HEARTS:
        return current_hearts, now

    interval = timedelta(minutes=HEART_REFILL_MINUTES)
    elapsed = now - updated_at
    intervals_elapsed = elapsed // interval
    if intervals_elapsed <= 0:
        return current_hearts, updated_at

    refilled = min(MAX_HEARTS, current_hearts + intervals_elapsed)
    if refilled == MAX_HEARTS:
        return refilled, now
    return refilled, updated_at + interval * intervals_elapsed


def xp_for_answer(first_try: bool) -> int:
    return XP_FIRST_TRY if first_try else XP_RETRY


def level_for_xp(xp: int) -> int:
    return 1 + xp // XP_PER_LEVEL


def update_streak(last_day: date | None, streak: int, today: date) -> int:
    if last_day == today:
        return streak
    if last_day is not None and today - last_day == timedelta(days=1):
        return streak + 1
    return 1


def unlocked_concepts(catalog: Catalog, completed: set[str]) -> set[str]:
    unlocked: set[str] = set()
    for concept_id, concept in catalog.concepts.items():
        world = catalog.worlds.get(concept.world)
        if world is None or world.status != "live":
            continue
        if concept_id in completed or set(concept.prerequisites) <= completed:
            unlocked.add(concept_id)
    return unlocked
