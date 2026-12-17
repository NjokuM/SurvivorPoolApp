"""add profile photos

One square photo per user (Michael, 2026-12-17). The bytes live in their
own table so loading a user never loads the image; users.avatar_updated_at
builds the photo's URL. Everything is nullable or a new table: nothing to
backfill, and older app versions never see a difference.

Revision ID: f1a3c5e7b9d2
Revises: e2a4c6d8f0b1
Create Date: 2026-12-17 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'f1a3c5e7b9d2'
down_revision: Union[str, Sequence[str], None] = 'e2a4c6d8f0b1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('users', sa.Column('avatar_updated_at', sa.DateTime(timezone=True), nullable=True))
    op.create_table(
        'user_avatars',
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='CASCADE'), primary_key=True),
        sa.Column('image', sa.LargeBinary(), nullable=False),
        sa.Column('content_type', sa.String(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
    )


def downgrade() -> None:
    op.drop_table('user_avatars')
    op.drop_column('users', 'avatar_updated_at')
