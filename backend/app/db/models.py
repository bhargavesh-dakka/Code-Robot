"""Anonymous-player progress tables. Mirrored by the Alembic migration."""

from datetime import date, datetime

from sqlalchemy import Boolean, Date, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class Player(Base):
    __tablename__ = "players"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    created_at: Mapped[datetime] = mapped_column(DateTime)
    xp: Mapped[int] = mapped_column(Integer, default=0)
    hearts: Mapped[int] = mapped_column(Integer)
    hearts_updated_at: Mapped[datetime] = mapped_column(DateTime)
    streak: Mapped[int] = mapped_column(Integer, default=0)
    last_active_day: Mapped[date | None] = mapped_column(Date, nullable=True)


class QuestionResult(Base):
    __tablename__ = "question_results"

    player_id: Mapped[str] = mapped_column(ForeignKey("players.id"), primary_key=True)
    question_id: Mapped[str] = mapped_column(String(200), primary_key=True)
    first_try_correct: Mapped[bool] = mapped_column(Boolean)
    # NULL until the question is answered correctly.
    solved_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)


class ConceptCompletion(Base):
    __tablename__ = "concept_completions"

    player_id: Mapped[str] = mapped_column(ForeignKey("players.id"), primary_key=True)
    concept_id: Mapped[str] = mapped_column(String(200), primary_key=True)
    completed_at: Mapped[datetime] = mapped_column(DateTime)


class Badge(Base):
    __tablename__ = "badges"

    player_id: Mapped[str] = mapped_column(ForeignKey("players.id"), primary_key=True)
    badge_id: Mapped[str] = mapped_column(String(200), primary_key=True)
    earned_at: Mapped[datetime] = mapped_column(DateTime)


class PlacementAttempt(Base):
    __tablename__ = "placement_attempts"

    player_id: Mapped[str] = mapped_column(ForeignKey("players.id"), primary_key=True)
    taken_at: Mapped[datetime] = mapped_column(DateTime)
