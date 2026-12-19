"""add live_second_half_at to fixtures

football-data.org's free plan sends no match minute, so the server works
it out from kick-off and from when it saw half time end (Michael,
2026-12-19). Nullable: nothing to backfill.

Revision ID: a9c3e5f7b1d2
Revises: f1a3c5e7b9d2
Create Date: 2026-12-19 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'a9c3e5f7b1d2'
down_revision: Union[str, Sequence[str], None] = 'f1a3c5e7b9d2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('fixtures', sa.Column('live_second_half_at', sa.DateTime(timezone=True), nullable=True))


def downgrade() -> None:
    op.drop_column('fixtures', 'live_second_half_at')
