"""add content reports

Members can report a pool picture or a profile photo (Michael, 2027-01-01;
App Store guideline 1.2). A new table only: nothing to backfill, and older
app versions never see it.

Revision ID: e6a8c0d2f4b5
Revises: d5f7b9c1e3a4
Create Date: 2027-01-01 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'e6a8c0d2f4b5'
down_revision: Union[str, Sequence[str], None] = 'd5f7b9c1e3a4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'content_reports',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('reporter_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('kind', sa.String(), nullable=False),
        sa.Column('pool_id', sa.Integer(), sa.ForeignKey('pools.id', ondelete='CASCADE'), nullable=True),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=True),
        sa.Column('image_version', sa.DateTime(timezone=True), nullable=False),
        sa.Column('reason', sa.String(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolution', sa.String(), nullable=True),
    )
    op.create_index('ix_content_reports_id', 'content_reports', ['id'])
    op.create_index('ix_content_reports_reporter_id', 'content_reports', ['reporter_id'])
    op.create_index('ix_content_reports_pool_id', 'content_reports', ['pool_id'])
    op.create_index('ix_content_reports_user_id', 'content_reports', ['user_id'])


def downgrade() -> None:
    op.drop_index('ix_content_reports_user_id', table_name='content_reports')
    op.drop_index('ix_content_reports_pool_id', table_name='content_reports')
    op.drop_index('ix_content_reports_reporter_id', table_name='content_reports')
    op.drop_index('ix_content_reports_id', table_name='content_reports')
    op.drop_table('content_reports')
