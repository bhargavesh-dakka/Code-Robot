"""initial progress tables

Revision ID: 0001
Revises:
Create Date: 2026-12-25
"""
from alembic import op
import sqlalchemy as sa

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "players",
        sa.Column("id", sa.String(32), primary_key=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("xp", sa.Integer(), nullable=False),
        sa.Column("hearts", sa.Integer(), nullable=False),
        sa.Column("hearts_updated_at", sa.DateTime(), nullable=False),
        sa.Column("streak", sa.Integer(), nullable=False),
        sa.Column("last_active_day", sa.Date(), nullable=True),
    )
    op.create_table(
        "question_results",
        sa.Column("player_id", sa.String(32), sa.ForeignKey("players.id"), primary_key=True),
        sa.Column("question_id", sa.String(200), primary_key=True),
        sa.Column("first_try_correct", sa.Boolean(), nullable=False),
        sa.Column("solved_at", sa.DateTime(), nullable=True),
    )
    op.create_table(
        "concept_completions",
        sa.Column("player_id", sa.String(32), sa.ForeignKey("players.id"), primary_key=True),
        sa.Column("concept_id", sa.String(200), primary_key=True),
        sa.Column("completed_at", sa.DateTime(), nullable=False),
    )
    op.create_table(
        "badges",
        sa.Column("player_id", sa.String(32), sa.ForeignKey("players.id"), primary_key=True),
        sa.Column("badge_id", sa.String(200), primary_key=True),
        sa.Column("earned_at", sa.DateTime(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("badges")
    op.drop_table("concept_completions")
    op.drop_table("question_results")
    op.drop_table("players")
