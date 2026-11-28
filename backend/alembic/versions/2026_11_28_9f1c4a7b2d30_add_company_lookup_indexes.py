"""Add company-scoped lookup indexes

Revision ID: 9f1c4a7b2d30
Revises: b4b8c26e8cb0
Create Date: 2026-11-28
"""
from alembic import op

revision = "9f1c4a7b2d30"
down_revision = "b4b8c26e8cb0"
branch_labels = None
depends_on = None

# Every business query is scoped by company_id, usually with a status or a
# date sort. These composite indexes keep those scans local as data grows.
INDEXES = [
    ("ix_invoices_company_created", "invoices", ["company_id", "created_at"]),
    ("ix_invoices_company_status", "invoices", ["company_id", "status"]),
    ("ix_sales_orders_company_created", "sales_orders", ["company_id", "created_at"]),
    ("ix_sales_orders_company_status", "sales_orders", ["company_id", "status"]),
    ("ix_customers_company_created", "customers", ["company_id", "created_at"]),
    ("ix_expenses_company", "expenses", ["company_id"]),
    ("ix_leads_company_status", "leads", ["company_id", "status"]),
    ("ix_deals_company_status", "deals", ["company_id", "status"]),
    ("ix_pos_sales_company_created", "pos_sales", ["company_id", "created_at"]),
    ("ix_tickets_company_status", "tickets", ["company_id", "status"]),
    ("ix_employees_company_deleted", "employees", ["company_id", "deleted_at"]),
]


def upgrade() -> None:
    for name, table, columns in INDEXES:
        op.create_index(name, table, columns, if_not_exists=True)


def downgrade() -> None:
    for name, table, columns in reversed(INDEXES):
        op.drop_index(name, table_name=table, if_exists=True)
