"""Progress persistence. Every method commits; times are stored as naive UTC."""

import re
from dataclasses import dataclass
from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Badge, ConceptCompletion, PlacementAttempt, Player, QuestionResult
from app.game.rules import (
    MAX_HEARTS,
    level_for_xp,
    refill_hearts,
    update_streak,
    xp_for_answer,
)

_PLAYER_ID = re.compile(r"^[0-9a-f]{32}$")


@dataclass(frozen=True)
class AnswerOutcome:
    xp_gained: int
    hearts: int
    already_solved: bool


@dataclass(frozen=True)
class Profile:
    xp: int
    level: int
    hearts: int
    streak: int
    badges: list[str]


def _naive_utc(now: datetime | None) -> datetime:
    now = now or datetime.now(timezone.utc)
    if now.tzinfo is not None:
        now = now.astimezone(timezone.utc).replace(tzinfo=None)
    return now


class Store:
    def __init__(self, session: Session):
        self.session = session

    def get_or_create_player(self, player_id: str | None, now: datetime | None = None) -> Player:
        if player_id is not None and _PLAYER_ID.match(player_id):
            existing = self.session.get(Player, player_id)
            if existing is not None:
                return existing
        moment = _naive_utc(now)
        player = Player(
            id=uuid4().hex,
            created_at=moment,
            xp=0,
            hearts=MAX_HEARTS,
            hearts_updated_at=moment,
            streak=0,
            last_active_day=None,
        )
        self.session.add(player)
        self.session.commit()
        return player

    def _player(self, player_id: str) -> Player:
        player = self.session.get(Player, player_id)
        if player is None:
            raise KeyError(player_id)
        return player

    def _refilled(self, player: Player, moment: datetime) -> Player:
        player.hearts, player.hearts_updated_at = refill_hearts(
            player.hearts, player.hearts_updated_at, moment
        )
        return player

    def hearts(self, player_id: str, now: datetime | None = None) -> int:
        player = self._refilled(self._player(player_id), _naive_utc(now))
        self.session.commit()
        return player.hearts

    def question_solved(self, player_id: str, question_id: str) -> bool:
        result = self.session.get(QuestionResult, (player_id, question_id))
        return result is not None and result.solved_at is not None

    def solved_questions(self, player_id: str) -> set[str]:
        rows = self.session.scalars(
            select(QuestionResult.question_id).where(
                QuestionResult.player_id == player_id,
                QuestionResult.solved_at.is_not(None),
            )
        )
        return set(rows)

    def record_answer(
        self, player_id: str, question_id: str, correct: bool, now: datetime | None = None
    ) -> AnswerOutcome:
        moment = _naive_utc(now)
        player = self._refilled(self._player(player_id), moment)
        result = self.session.get(QuestionResult, (player_id, question_id))

        if result is not None and result.solved_at is not None:
            self.session.commit()
            return AnswerOutcome(0, player.hearts, True)

        if not correct:
            if result is None:
                self.session.add(
                    QuestionResult(
                        player_id=player_id,
                        question_id=question_id,
                        first_try_correct=False,
                        solved_at=None,
                    )
                )
            player.hearts = max(0, player.hearts - 1)
            self.session.commit()
            return AnswerOutcome(0, player.hearts, False)

        first_try = result is None
        if result is None:
            self.session.add(
                QuestionResult(
                    player_id=player_id,
                    question_id=question_id,
                    first_try_correct=True,
                    solved_at=moment,
                )
            )
        else:
            result.solved_at = moment
        gained = xp_for_answer(first_try)
        player.xp += gained
        player.streak = update_streak(player.last_active_day, player.streak, moment.date())
        player.last_active_day = moment.date()
        self.session.commit()
        return AnswerOutcome(gained, player.hearts, False)

    def mark_question_solved(
        self, player_id: str, question_id: str, now: datetime | None = None
    ) -> bool:
        """Records a solve without XP, hearts or streak (labs). True if newly solved."""
        result = self.session.get(QuestionResult, (player_id, question_id))
        if result is not None and result.solved_at is not None:
            return False
        if result is None:
            self.session.add(
                QuestionResult(
                    player_id=player_id,
                    question_id=question_id,
                    first_try_correct=True,
                    solved_at=_naive_utc(now),
                )
            )
        else:
            result.solved_at = _naive_utc(now)
        self.session.commit()
        return True

    def placement_taken(self, player_id: str) -> bool:
        return self.session.get(PlacementAttempt, player_id) is not None

    def record_placement(
        self, player_id: str, concept_ids: set[str], now: datetime | None = None
    ) -> None:
        """Marks the placement as taken and completes concepts without awarding XP."""
        self.session.add(PlacementAttempt(player_id=player_id, taken_at=_naive_utc(now)))
        self.session.commit()
        for concept_id in sorted(concept_ids):
            self.complete_concept(player_id, concept_id, now)

    def add_xp(self, player_id: str, amount: int, now: datetime | None = None) -> None:
        player = self._player(player_id)
        player.xp += amount
        moment = _naive_utc(now)
        player.streak = update_streak(player.last_active_day, player.streak, moment.date())
        player.last_active_day = moment.date()
        self.session.commit()

    def complete_concept(
        self, player_id: str, concept_id: str, now: datetime | None = None
    ) -> None:
        if self.session.get(ConceptCompletion, (player_id, concept_id)) is None:
            self.session.add(
                ConceptCompletion(
                    player_id=player_id, concept_id=concept_id, completed_at=_naive_utc(now)
                )
            )
            self.session.commit()

    def completed_concepts(self, player_id: str) -> set[str]:
        return set(
            self.session.scalars(
                select(ConceptCompletion.concept_id).where(
                    ConceptCompletion.player_id == player_id
                )
            )
        )

    def add_badge(self, player_id: str, badge_id: str, now: datetime | None = None) -> bool:
        """Returns True only when the badge was newly earned."""
        if self.session.get(Badge, (player_id, badge_id)) is not None:
            return False
        self.session.add(Badge(player_id=player_id, badge_id=badge_id, earned_at=_naive_utc(now)))
        self.session.commit()
        return True

    def profile(self, player_id: str, now: datetime | None = None) -> Profile:
        player = self._refilled(self._player(player_id), _naive_utc(now))
        self.session.commit()
        badges = self.session.scalars(
            select(Badge.badge_id).where(Badge.player_id == player_id).order_by(Badge.earned_at, Badge.badge_id)
        )
        return Profile(
            xp=player.xp,
            level=level_for_xp(player.xp),
            hearts=player.hearts,
            streak=player.streak,
            badges=list(badges),
        )
