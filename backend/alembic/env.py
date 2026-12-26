"""Alembic environment. Uses an existing connection when one is supplied
(see app.db.session.run_migrations); otherwise builds an engine from
ARCADE_DATABASE_URL / app settings for CLI use."""

from alembic import context

from app.db.models import Base

target_metadata = Base.metadata


def _run(connection) -> None:
    context.configure(connection=connection, target_metadata=target_metadata)
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_offline() -> None:
    from app.config import Settings
    from app.db.session import normalize_database_url

    context.configure(
        url=normalize_database_url(Settings().database_url),
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    connection = context.config.attributes.get("connection")
    if connection is not None:
        _run(connection)
        return

    from app.config import Settings
    from app.db.session import make_engine

    engine = make_engine(Settings().database_url)
    with engine.connect() as conn:
        _run(conn)
        conn.commit()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
