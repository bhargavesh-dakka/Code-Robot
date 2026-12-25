from datetime import date, datetime, timedelta, timezone

from app.content.models import Catalog, Concept, Source, World
from app.game.rules import (
    BOSS_PASS_RATIO,
    BOSS_XP,
    HEART_REFILL_MINUTES,
    MAX_HEARTS,
    XP_FIRST_TRY,
    XP_PER_LEVEL,
    XP_RETRY,
    level_for_xp,
    refill_hearts,
    unlocked_concepts,
    update_streak,
    xp_for_answer,
)


def test_refill_adds_one_heart_after_full_interval():
    updated_at = datetime(2026, 1, 1, tzinfo=timezone.utc)
    now = updated_at + timedelta(minutes=HEART_REFILL_MINUTES, seconds=5)

    hearts, next_updated_at = refill_hearts(2, updated_at, now)

    assert hearts == 3
    assert next_updated_at == updated_at + timedelta(minutes=HEART_REFILL_MINUTES)


def test_refill_caps_at_max_and_discards_excess_elapsed_time():
    updated_at = datetime(2026, 1, 1, tzinfo=timezone.utc)
    now = updated_at + timedelta(days=1)

    hearts, next_updated_at = refill_hearts(MAX_HEARTS - 1, updated_at, now)

    assert hearts == MAX_HEARTS
    assert next_updated_at == now


def test_refill_preserves_partial_interval():
    updated_at = datetime(2026, 1, 1, tzinfo=timezone.utc)
    now = updated_at + timedelta(minutes=HEART_REFILL_MINUTES - 1)

    hearts, next_updated_at = refill_hearts(2, updated_at, now)

    assert hearts == 2
    assert next_updated_at == updated_at


def test_refill_at_full_hearts_resets_refill_clock():
    updated_at = datetime(2026, 1, 1, tzinfo=timezone.utc)
    now = updated_at + timedelta(hours=2)

    assert refill_hearts(MAX_HEARTS, updated_at, now) == (MAX_HEARTS, now)


def test_xp_and_level_boundaries():
    assert xp_for_answer(first_try=True) == XP_FIRST_TRY
    assert xp_for_answer(first_try=False) == XP_RETRY
    assert level_for_xp(0) == 1
    assert level_for_xp(XP_PER_LEVEL - 1) == 1
    assert level_for_xp(XP_PER_LEVEL) == 2


def test_streak_updates_same_day_next_day_and_after_gap():
    yesterday = date(2026, 1, 1)
    today = date(2026, 1, 2)

    assert update_streak(today, 3, today) == 3
    assert update_streak(yesterday, 3, today) == 4
    assert update_streak(date(2025, 12, 30), 3, today) == 1
    assert update_streak(None, 0, today) == 1


def _concept(concept_id: str, prerequisites: list[str] | None = None) -> Concept:
    return Concept(
        id=concept_id,
        world="llms",
        title=concept_id,
        prerequisites=prerequisites or [],
        difficulty="beginner",
        sources=[Source(title="Source", url="https://example.com")],
        last_verified=date(2026, 1, 1),
    )


def test_unlocks_live_concepts_with_completed_prerequisites():
    catalog = Catalog(
        worlds={
            "llms": World(
                id="llms",
                title="LLMs",
                order=1,
                status="live",
                concepts=["intro", "next", "advanced"],
            ),
            "locked": World(
                id="locked",
                title="Locked",
                order=2,
                status="locked",
                concepts=["stub"],
            ),
        },
        concepts={
            "intro": _concept("intro"),
            "next": _concept("next", ["intro"]),
            "advanced": _concept("advanced", ["intro", "next"]),
            "stub": Concept(
                id="stub",
                world="locked",
                title="stub",
                difficulty="beginner",
                sources=[Source(title="Source", url="https://example.com")],
                last_verified=date(2026, 1, 1),
            ),
        },
    )

    assert unlocked_concepts(catalog, set()) == {"intro"}
    assert unlocked_concepts(catalog, {"intro"}) == {"intro", "next"}
    assert unlocked_concepts(catalog, {"next"}) == {"intro", "next"}
    assert unlocked_concepts(catalog, {"intro", "next"}) == {
        "intro",
        "next",
        "advanced",
    }


def test_game_balance_defaults():
    assert BOSS_PASS_RATIO == 0.8
    assert BOSS_XP == 50
