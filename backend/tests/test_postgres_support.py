import os
import subprocess
import sys
from pathlib import Path

import pytest
from sqlalchemy import text

from app.db.session import make_engine, normalize_database_url, run_migrations

BACKEND = Path(__file__).resolve().parents[1]


@pytest.mark.parametrize(
    ("given", "expected"),
    [
        ("postgres://u:p@h/db?sslmode=require", "postgresql+psycopg://u:p@h/db?sslmode=require"),
        ("postgresql://u:p@h/db", "postgresql+psycopg://u:p@h/db"),
        ("postgresql+psycopg://u:p@h/db", "postgresql+psycopg://u:p@h/db"),
        ("sqlite:///x.db", "sqlite:///x.db"),
        ("sqlite://", "sqlite://"),
    ],
)
def test_normalize_database_url(given, expected):
    assert normalize_database_url(given) == expected


def test_postgres_engine_checks_connections_before_use():
    # Neon-style hosts close idle connections, so stale ones must be detected and replaced.
    engine = make_engine("postgres://u:p@localhost/db")
    try:
        assert engine.dialect.name == "postgresql"
        assert engine.pool._pre_ping is True
    finally:
        engine.dispose()


def test_migrations_emit_postgres_ddl_offline():
    env = {**os.environ, "ARCADE_DATABASE_URL": "postgresql://u:p@localhost/db"}
    out = subprocess.run(
        [sys.executable, "-m", "alembic", "upgrade", "head", "--sql"],
        cwd=BACKEND,
        env=env,
        capture_output=True,
        text=True,
        timeout=60,
    )
    assert out.returncode == 0, out.stderr
    for table in ("players", "question_results", "concept_completions", "badges", "placement_attempts"):
        assert f"CREATE TABLE {table}" in out.stdout
    assert "BOOLEAN" in out.stdout and "TIMESTAMP WITHOUT TIME ZONE" in out.stdout


@pytest.mark.skipif(
    not os.environ.get("ARCADE_TEST_POSTGRES_URL"),
    reason="set ARCADE_TEST_POSTGRES_URL to a throwaway Postgres database to run",
)
def test_full_flow_against_a_real_postgres():
    from app.db.session import make_session_factory
    from app.db.store import Store

    engine = make_engine(os.environ["ARCADE_TEST_POSTGRES_URL"])
    try:
        with engine.begin() as conn:
            conn.execute(text("DROP SCHEMA public CASCADE"))
            conn.execute(text("CREATE SCHEMA public"))
        run_migrations(engine)
        run_migrations(engine)  # idempotent on restart
        with make_session_factory(engine)() as session:
            store = Store(session)
            pid = store.get_or_create_player(None).id
            assert store.record_answer(pid, "q1", True).xp_gained == 10
            assert store.record_answer(pid, "q1", True).already_solved is True
            store.complete_concept(pid, "c1")
            assert store.add_badge(pid, "b") is True
            assert store.profile(pid).xp == 10
    finally:
        engine.dispose()
