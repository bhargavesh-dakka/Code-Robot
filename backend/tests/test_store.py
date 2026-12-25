from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy import inspect

from app.db.session import make_engine, make_session_factory, run_migrations
from app.db.store import Store
from app.game.rules import MAX_HEARTS, XP_FIRST_TRY, XP_RETRY

T0 = datetime(2026, 1, 1, 12, 0, tzinfo=timezone.utc)


@pytest.fixture
def engine():
    engine = make_engine("sqlite://")
    run_migrations(engine)
    yield engine
    engine.dispose()


@pytest.fixture
def store(engine):
    with make_session_factory(engine)() as session:
        yield Store(session)


def test_migrations_create_all_tables(engine):
    assert {
        "players",
        "question_results",
        "concept_completions",
        "badges",
    } <= set(inspect(engine).get_table_names())


def test_unknown_or_malformed_ids_create_fresh_players(store):
    existing = store.get_or_create_player(None, T0)
    for bad in [None, "nope", "x" * 10_000, "1'; DROP TABLE players;--", "a" * 32]:
        player = store.get_or_create_player(bad, T0)
        assert player.id != existing.id
        assert player.hearts == MAX_HEARTS
    assert store.get_or_create_player(existing.id, T0).id == existing.id


def test_first_try_vs_retry_xp(store):
    pid = store.get_or_create_player(None, T0).id
    first = store.record_answer(pid, "q1", True, T0)
    assert (first.xp_gained, first.already_solved) == (XP_FIRST_TRY, False)

    store.record_answer(pid, "q2", False, T0)
    retry = store.record_answer(pid, "q2", True, T0)
    assert retry.xp_gained == XP_RETRY
    assert store.profile(pid, T0).xp == XP_FIRST_TRY + XP_RETRY


def test_repeat_correct_answer_gives_no_extra_xp(store):
    pid = store.get_or_create_player(None, T0).id
    store.record_answer(pid, "q1", True, T0)
    again = store.record_answer(pid, "q1", True, T0)
    assert (again.xp_gained, again.already_solved) == (0, True)
    assert store.profile(pid, T0).xp == XP_FIRST_TRY


def test_wrong_answer_costs_heart_never_below_zero(store):
    pid = store.get_or_create_player(None, T0).id
    for _ in range(MAX_HEARTS + 3):
        outcome = store.record_answer(pid, "q1", False, T0)
    assert outcome.hearts == 0
    assert store.profile(pid, T0).hearts == 0


def test_solved_question_wrong_resubmit_is_free(store):
    pid = store.get_or_create_player(None, T0).id
    store.record_answer(pid, "q1", True, T0)
    outcome = store.record_answer(pid, "q1", False, T0)
    assert outcome.already_solved and outcome.hearts == MAX_HEARTS


def test_hearts_refill_over_time(store):
    pid = store.get_or_create_player(None, T0).id
    for _ in range(3):
        store.record_answer(pid, "q1", False, T0)
    assert store.profile(pid, T0).hearts == MAX_HEARTS - 3
    later = T0 + timedelta(minutes=61)
    assert store.profile(pid, later).hearts == MAX_HEARTS - 1


def test_complete_concept_and_badge_are_idempotent(store):
    pid = store.get_or_create_player(None, T0).id
    store.complete_concept(pid, "c1", T0)
    store.complete_concept(pid, "c1", T0)
    assert store.completed_concepts(pid) == {"c1"}
    assert store.add_badge(pid, "world-llms", T0) is True
    assert store.add_badge(pid, "world-llms", T0) is False
    assert store.profile(pid, T0).badges == ["world-llms"]


def test_streak_updates_on_correct_answers(store):
    pid = store.get_or_create_player(None, T0).id
    store.record_answer(pid, "q1", True, T0)
    store.record_answer(pid, "q2", True, T0)
    assert store.profile(pid, T0).streak == 1
    store.record_answer(pid, "q3", True, T0 + timedelta(days=1))
    assert store.profile(pid, T0).streak == 2
    store.record_answer(pid, "q4", True, T0 + timedelta(days=4))
    assert store.profile(pid, T0).streak == 1


def test_add_xp_and_level(store):
    pid = store.get_or_create_player(None, T0).id
    store.add_xp(pid, 250, T0)
    profile = store.profile(pid, T0)
    assert (profile.xp, profile.level) == (250, 3)
