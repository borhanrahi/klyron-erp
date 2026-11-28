"""Add notification lookup index

Revision ID: 5e2a9c1d7b40
Revises: 9f1c4a7b2d30
Create Date: 2026-11-28
"""
from alembic import op

revision = "5e2a9c1d7b40"
down_revision = "9f1c4a7b2d30"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_index(
        "ix_notifications_user_created",
        "notifications",
        ["user_id", "created_at"],
        if_not_exists=True,
    )


def downgrade() -> None:
    op.drop_index("ix_notifications_user_created", table_name="notifications", if_exists=True)
