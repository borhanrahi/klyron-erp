from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func as sa_func, text, text
from datetime import datetime, timedelta

from app.database import get_db
from app.models.auth import User, Company
from app.models.sales import Customer, Lead, Deal, SalesCampaign, Inquiry, SalesOrder
from app.models.finance import Invoice, Transaction, Expense, BankAccount
from app.models.inventory import Item, Stock, Warehouse
from app.models.procurement import Supplier, PurchaseOrder
from app.models.project import Project, ProjectTask
from app.models.support import Ticket, Meeting
from app.models.pos import POSSession, POSSale
from app.models.hr import Employee
from app.schemas.common import ResponseModel
from app.dependencies.auth import require_company

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/dashboard", response_model=ResponseModel)
async def reports_dashboard(db: AsyncSession = Depends(get_db), current_user: User = Depends(require_company)):
    cid = current_user.company_id

    # One round trip instead of sixteen. The aggregates are trivial; the
    # latency of a remote database is what made this endpoint slow.
    statement = text("""
        SELECT
          (SELECT count(*) FROM customers WHERE company_id = :cid AND deleted_at IS NULL) AS customers,
          (SELECT count(*) FROM leads WHERE company_id = :cid AND deleted_at IS NULL) AS leads,
          (SELECT count(*) FROM deals WHERE company_id = :cid AND deleted_at IS NULL) AS deals,
          (SELECT count(*) FROM sales_orders WHERE company_id = :cid AND deleted_at IS NULL) AS orders,
          (SELECT count(*) FROM invoices WHERE company_id = :cid AND deleted_at IS NULL) AS invoices,
          (SELECT coalesce(sum(total), 0) FROM invoices WHERE company_id = :cid AND deleted_at IS NULL) AS revenue,
          (SELECT coalesce(sum(amount), 0) FROM expenses WHERE company_id = :cid AND deleted_at IS NULL) AS expenses,
          (SELECT count(*) FROM items WHERE company_id = :cid AND deleted_at IS NULL) AS items,
          (SELECT count(*) FROM warehouses WHERE company_id = :cid AND deleted_at IS NULL) AS warehouses,
          (SELECT count(*) FROM suppliers WHERE company_id = :cid AND deleted_at IS NULL) AS suppliers,
          (SELECT count(*) FROM purchase_orders WHERE company_id = :cid) AS purchase_orders,
          (SELECT count(*) FROM projects WHERE company_id = :cid AND deleted_at IS NULL) AS projects,
          (SELECT count(*) FROM project_tasks t JOIN projects p ON t.project_id = p.id
             WHERE p.company_id = :cid) AS tasks,
          (SELECT count(*) FROM tickets WHERE company_id = :cid AND deleted_at IS NULL) AS tickets,
          (SELECT count(*) FROM tickets
             WHERE company_id = :cid AND deleted_at IS NULL
               AND status IN ('open', 'new', 'pending')) AS open_tickets,
          (SELECT count(*) FROM employees WHERE company_id = :cid AND deleted_at IS NULL) AS employees,
          (SELECT count(*) FROM pos_sales WHERE company_id = :cid) AS pos_sales
    """)
    row = (await db.execute(statement, {"cid": cid})).mappings().one()
    revenue = float(row["revenue"] or 0)
    expenses = float(row["expenses"] or 0)

    return ResponseModel(data={
        "sales": {
            "customers": row["customers"], "leads": row["leads"],
            "deals": row["deals"], "orders": row["orders"],
        },
        "finance": {
            "invoices": row["invoices"], "revenue": revenue,
            "expenses": expenses, "profit": revenue - expenses,
        },
        "inventory": {"items": row["items"], "warehouses": row["warehouses"]},
        "procurement": {"suppliers": row["suppliers"], "purchase_orders": row["purchase_orders"]},
        "projects": {"projects": row["projects"], "tasks": row["tasks"]},
        "support": {"tickets": row["tickets"], "open_tickets": row["open_tickets"]},
        "hr": {"employees": row["employees"]},
        "pos": {"sales": row["pos_sales"]},
    })


@router.get("/pos-summary", response_model=ResponseModel)
async def pos_reports(db: AsyncSession = Depends(get_db), current_user: User = Depends(require_company)):
    cid = current_user.company_id

    total_sessions = (await db.execute(select(sa_func.count()).select_from(POSSession).where(POSSession.company_id == cid))).scalar() or 0
    total_sales = (await db.execute(select(sa_func.count()).select_from(POSSale).where(POSSale.company_id == cid))).scalar() or 0
    total_revenue = (await db.execute(select(sa_func.coalesce(sa_func.sum(POSSale.total), 0)).where(POSSale.company_id == cid))).scalar() or 0
    avg_sale = (await db.execute(select(sa_func.coalesce(sa_func.avg(POSSale.total), 0)).where(POSSale.company_id == cid))).scalar() or 0

    # Recent sessions
    sessions_q = await db.execute(
        select(POSSession).where(POSSession.company_id == cid).order_by(POSSession.created_at.desc()).limit(10)
    )
    sessions = sessions_q.scalars().all()

    # Recent sales
    sales_q = await db.execute(
        select(POSSale).where(POSSale.company_id == cid).order_by(POSSale.created_at.desc()).limit(10)
    )
    sales = sales_q.scalars().all()

    # Payment method breakdown
    pm_q = await db.execute(
        select(POSSale.payment_method, sa_func.count(), sa_func.coalesce(sa_func.sum(POSSale.total), 0))
        .where(POSSale.company_id == cid)
        .group_by(POSSale.payment_method)
    )
    payment_methods = [{"method": r[0] or "Unknown", "count": r[1], "total": float(r[2])} for r in pm_q.all()]

    return ResponseModel(data={
        "summary": {
            "total_sessions": total_sessions,
            "total_sales": total_sales,
            "total_revenue": float(total_revenue),
            "avg_sale": float(avg_sale),
        },
        "payment_methods": payment_methods,
        "recent_sessions": [
            {
                "id": s.id,
                "status": s.status,
                "opening_balance": float(s.opening_balance or 0),
                "closing_balance": float(s.closing_balance or 0),
                "opened_at": s.opened_at.isoformat() if s.opened_at else None,
                "closed_at": s.closed_at.isoformat() if s.closed_at else None,
            }
            for s in sessions
        ],
        "recent_sales": [
            {
                "id": s.id,
                "total_amount": float(s.total or 0),
                "payment_method": s.payment_method,
                "created_at": s.created_at.isoformat() if s.created_at else None,
            }
            for s in sales
        ],
    })
