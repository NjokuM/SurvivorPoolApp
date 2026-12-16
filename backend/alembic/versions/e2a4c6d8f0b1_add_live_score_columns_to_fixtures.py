"""add live score columns to fixtures

Live scores come from football-data.org during matches (Michael,
2026-12-16). They're kept apart from `status`, which stays API-Football's
and is what results processing waits on ("FT"), so a live update can never
score a pick early. All columns are nullable: nothing to backfill.

Revision ID: e2a4c6d8f0b1
Revises: d1f3a5b7c9e2
Create Date: 2026-12-16 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'e2a4c6d8f0b1'
down_revision: Union[str, Sequence[str], None] = 'd1f3a5b7c9e2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('fixtures', sa.Column('fd_match_id', sa.Integer(), nullable=True))
    op.add_column('fixtures', sa.Column('live_status', sa.String(), nullable=True))
    op.add_column('fixtures', sa.Column('live_minute', sa.Integer(), nullable=True))
    op.add_column('fixtures', sa.Column('live_updated_at', sa.DateTime(timezone=True), nullable=True))
    op.create_index('ix_fixtures_fd_match_id', 'fixtures', ['fd_match_id'])


def downgrade() -> None:
    op.drop_index('ix_fixtures_fd_match_id', table_name='fixtures')
    op.drop_column('fixtures', 'live_updated_at')
    op.drop_column('fixtures', 'live_minute')
    op.drop_column('fixtures', 'live_status')
    op.drop_column('fixtures', 'fd_match_id')
