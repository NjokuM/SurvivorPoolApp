"""allow a double week's two picks to be both teams in one match

One pick per (pool, user, fixture) becomes one pick per (pool, user,
fixture, team): a player can back both sides of a match in a double week
(Michael, 2026-12-16), but still can't save the same team twice.

Revision ID: d1f3a5b7c9e2
Revises: c4e8a2d6f1b3
Create Date: 2026-12-16 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op


# revision identifiers, used by Alembic.
revision: str = 'd1f3a5b7c9e2'
down_revision: Union[str, Sequence[str], None] = 'c4e8a2d6f1b3'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Every row that satisfies the old constraint satisfies the new, wider
    # one, so this can't fail on existing data.
    op.create_unique_constraint('uq_pick_team', 'picks', ['pool_id', 'user_id', 'fixture_id', 'team_id'])
    op.drop_constraint('uq_pick', 'picks', type_='unique')


def downgrade() -> None:
    # Fails if any player has both teams from one match saved; remove those
    # picks first.
    op.create_unique_constraint('uq_pick', 'picks', ['pool_id', 'user_id', 'fixture_id'])
    op.drop_constraint('uq_pick_team', 'picks', type_='unique')
