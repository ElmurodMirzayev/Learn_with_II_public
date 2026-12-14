"""Stored files: uploaded PDFs and covers kept in the database

Revision ID: f3b8a1c2d4e5
Revises: e7a1c2d9f4b0
Create Date: 2026-12-14
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "f3b8a1c2d4e5"
down_revision: Union[str, None] = "e7a1c2d9f4b0"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "stored_files",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("key", sa.String(length=80), nullable=False),
        sa.Column("content_type", sa.String(length=120), nullable=False),
        sa.Column("size", sa.Integer(), nullable=False),
        sa.Column("data", sa.LargeBinary(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_stored_files_key", "stored_files", ["key"], unique=True)


def downgrade() -> None:
    op.drop_index("ix_stored_files_key", table_name="stored_files")
    op.drop_table("stored_files")
