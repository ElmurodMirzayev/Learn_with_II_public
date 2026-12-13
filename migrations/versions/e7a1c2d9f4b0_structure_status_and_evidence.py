"""Book structure status, topic soft delete, question evidence

Revision ID: e7a1c2d9f4b0
Revises: cd418a5bd568
Create Date: 2026-12-13 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'e7a1c2d9f4b0'
down_revision: Union[str, None] = 'cd418a5bd568'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('books', sa.Column('structure_status', sa.String(), server_default='none', nullable=False))
    op.add_column('books', sa.Column('structure_error', sa.Text(), nullable=True))
    # Books that already have topics were structured by hand.
    op.execute(
        "UPDATE books SET structure_status = 'done' "
        "WHERE EXISTS (SELECT 1 FROM topics WHERE topics.book_id = books.id)"
    )
    op.add_column('topics', sa.Column('is_active', sa.Boolean(), server_default=sa.text('true'), nullable=False))
    op.add_column('questions', sa.Column('evidence_quote', sa.Text(), nullable=True))
    op.add_column('questions', sa.Column('evidence_page', sa.Integer(), nullable=True))


def downgrade() -> None:
    op.drop_column('questions', 'evidence_page')
    op.drop_column('questions', 'evidence_quote')
    op.drop_column('topics', 'is_active')
    op.drop_column('books', 'structure_error')
    op.drop_column('books', 'structure_status')
