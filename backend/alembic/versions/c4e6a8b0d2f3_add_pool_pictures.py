"""add pool pictures

A picture per pool, set by its admin (Michael, 2027-01-01), stored like
profile photos: the bytes in their own table, pools.image_updated_at builds
the signed URL. Nullable column and a new table: nothing to backfill, and
older app versions never see a difference.

Revision ID: c4e6a8b0d2f3
Revises: a9c3e5f7b1d2
Create Date: 2027-01-01 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'c4e6a8b0d2f3'
down_revision: Union[str, Sequence[str], None] = 'a9c3e5f7b1d2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('pools', sa.Column('image_updated_at', sa.DateTime(timezone=True), nullable=True))
    op.create_table(
        'pool_images',
        sa.Column('pool_id', sa.Integer(), sa.ForeignKey('pools.id', ondelete='CASCADE'), primary_key=True),
        sa.Column('image', sa.LargeBinary(), nullable=False),
        sa.Column('content_type', sa.String(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
    )


def downgrade() -> None:
    op.drop_table('pool_images')
    op.drop_column('pools', 'image_updated_at')
