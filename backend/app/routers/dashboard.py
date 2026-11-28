from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func as sa_func, text
from datetime import datetime, timedelta

from app.database import get_db
from app.models.auth import User, AuditLog, Notification, Company
from app.models.sales import Customer, Lead, Deal, SalesOrder, Quotation
from app.models.finance import Invoice, Transaction, Expense
from app.models.inventory import Item, Stock
from app.models.project import Project, ProjectTask
from app.models.support import Ticket
from app.models.hr import Employee
from app.models.pos import POSSale
from app.schemas.common import ResponseModel
from app.dependencies.auth import require_company

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/executive", response_model=ResponseModel)
async def executive_dashboard(db: AsyncSession = Depends(get_db), current_user: User = Depends(require_company)):
    cid = current_user.company_id
    month_start = datetime.utcnow().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)

    # A single statement returns every metric and both recent lists. With a
    # remote database, round trips cost far more than the aggregates themselves.
    statement = text("""
        SELECT
          (SELECT coalesce(sum(total), 0) FROM invoices
            WHERE company_id = :cid AND deleted_at IS NULL AND status IN ('paid', 'partial')) AS total_revenue,
          (SELECT coalesce(sum(balance_due), 0) FROM invoices
            WHERE company_id = :cid AND deleted_at IS NULL AND status IN ('sent', 'overdue', 'partial')) AS pending_revenue,
          (SELECT coalesce(sum(amount), 0) FROM expenses
            WHERE company_id = :cid AND deleted_at IS NULL) AS total_expenses,
          (SELECT count(*) FROM customers WHERE company_id = :cid AND deleted_at IS NULL) AS total_customers,
          (SELECT count(*) FROM customers
            WHERE company_id = :cid AND deleted_at IS NULL AND created_at >= :month_start) AS new_customers_month,
          (SELECT count(*) FROM sales_orders WHERE company_id = :cid AND deleted_at IS NULL) AS total_orders,
          (SELECT count(*) FROM sales_orders
            WHERE company_id = :cid AND deleted_at IS NULL AND status IN ('draft', 'confirmed', 'processing')) AS pending_orders,
          (SELECT count(*) FROM leads WHERE company_id = :cid AND deleted_at IS NULL) AS total_leads,
          (SELECT count(*) FROM leads
            WHERE company_id = :cid AND deleted_at IS NULL AND status IN ('new', 'contacted', 'qualified', 'proposal')) AS active_leads,
          (SELECT count(*) FROM deals WHERE company_id = :cid AND deleted_at IS NULL) AS total_deals,
          (SELECT count(*) FROM deals WHERE company_id = :cid AND deleted_at IS NULL AND status = 'won') AS won_deals,
          (SELECT coalesce(sum(total), 0) FROM pos_sales
            WHERE company_id = :cid AND created_at >= :today_start) AS pos_today,
          (SELECT count(*) FROM tickets
            WHERE company_id = :cid AND deleted_at IS NULL AND status IN ('open', 'new', 'pending')) AS open_tickets,
          (SELECT count(*) FROM employees
            WHERE company_id = :cid AND deleted_at IS NULL) AS total_employees,
          (SELECT coalesce(json_agg(json_build_object(
              'id', id, 'invoice_number', invoice_number, 'total', total,
              'status', status, 'created_at', created_at) ORDER BY created_at DESC), '[]'::json)
             FROM (SELECT id, invoice_number, total, status, created_at FROM invoices
                   WHERE company_id = :cid AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 5) AS recent_invoices) AS recent_invoices,
          (SELECT coalesce(json_agg(json_build_object(
              'id', id, 'order_number', order_number, 'total', total,
              'status', status, 'created_at', created_at) ORDER BY created_at DESC), '[]'::json)
             FROM (SELECT id, order_number, total, status, created_at FROM sales_orders
                   WHERE company_id = :cid AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 5) AS recent_orders) AS recent_orders
    """)

    row = (await db.execute(statement, {
        "cid": cid,
        "month_start": month_start,
        "today_start": today_start,
    })).mappings().one()

    total_revenue = float(row["total_revenue"] or 0)
    total_expenses = float(row["total_expenses"] or 0)
    recent_invoices = row["recent_invoices"] or []
    recent_orders = row["recent_orders"] or []
    if isinstance(recent_invoices, str):
        import json
        recent_invoices = json.loads(recent_invoices)
    if isinstance(recent_orders, str):
        import json
        recent_orders = json.loads(recent_orders)

    return ResponseModel(data={
        "revenue": {
            "total": total_revenue,
            "pending": float(row["pending_revenue"] or 0),
            "expenses": total_expenses,
            "profit": total_revenue - total_expenses,
        },
        "customers": {"total": row["total_customers"], "new_this_month": row["new_customers_month"]},
        "orders": {"total": row["total_orders"], "pending": row["pending_orders"]},
        "leads": {"total": row["total_leads"], "active": row["active_leads"]},
        "deals": {"total": row["total_deals"], "won": row["won_deals"]},
        "pos_today": float(row["pos_today"] or 0),
        "tickets": {"open": row["open_tickets"]},
        "employees": row["total_employees"],
        "recent_invoices": recent_invoices,
        "recent_orders": recent_orders,
    })


@router.get("/team", response_model=ResponseModel)
async def team_dashboard(db: AsyncSession = Depends(get_db), current_user: User = Depends(require_company)):
    cid = current_user.company_id
    now = datetime.utcnow()

    # Conditional aggregation replaces nine separate count queries.
    counts_stmt = text("""
        SELECT
          count(*) FILTER (WHERE t.status = 'backlog') AS backlog,
          count(*) FILTER (WHERE t.status = 'todo') AS todo,
          count(*) FILTER (WHERE t.status = 'in_progress') AS in_progress,
          count(*) FILTER (WHERE t.status = 'review') AS review,
          count(*) FILTER (WHERE t.status = 'done') AS done,
          count(*) FILTER (WHERE t.status = 'blocked') AS blocked,
          count(*) FILTER (WHERE t.priority = 'high') AS high,
          count(*) FILTER (WHERE t.priority = 'medium') AS medium,
          count(*) FILTER (WHERE t.priority = 'low') AS low,
          count(*) FILTER (WHERE t.due_date < :now AND t.status <> 'done') AS overdue
        FROM project_tasks t
        JOIN projects p ON t.project_id = p.id
        WHERE p.company_id = :cid
    """)
    counts = (await db.execute(counts_stmt, {"cid": cid, "now": now})).mappings().one()

    statuses = ["backlog", "todo", "in_progress", "review", "done", "blocked"]
    priorities = ["high", "medium", "low"]
    task_counts = {s: counts[s] for s in statuses}
    priority_counts = {p: counts[p] for p in priorities}

    recent_tasks_q = await db.execute(
        select(ProjectTask.id, ProjectTask.title, ProjectTask.status, ProjectTask.priority,
               ProjectTask.due_date, Project.name.label("project_name"), ProjectTask.assignee_id)
        .join(Project, ProjectTask.project_id == Project.id)
        .where(Project.company_id == cid)
        .order_by(ProjectTask.created_at.desc())
        .limit(100)
    )
    recent_tasks = [
        {"id": r[0], "title": r[1], "status": r[2], "priority": r[3],
         "due_date": r[4].isoformat() if r[4] else None, "project_name": r[5], "assignee_id": r[6]}
        for r in recent_tasks_q.all()
    ]

    team_q = await db.execute(
        select(Employee.id, User.full_name, Employee.designation_id,
               sa_func.count(ProjectTask.id).label("task_count"))
        .outerjoin(User, Employee.user_id == User.id)
        .outerjoin(ProjectTask, ProjectTask.assignee_id == Employee.id)
        .outerjoin(Project, ProjectTask.project_id == Project.id)
        .where(Employee.company_id == cid, Employee.deleted_at.is_(None))
        .group_by(Employee.id, User.full_name, Employee.designation_id)
        .order_by(sa_func.count(ProjectTask.id).desc())
        .limit(10)
    )
    team_members = [
        {"id": r[0], "name": r[1] or "Unknown", "designation_id": r[2], "tasks": r[3]}
        for r in team_q.all()
    ]

    projects_q = await db.execute(
        select(Project).where(Project.company_id == cid, Project.status.in_(["active", "in_progress"]))
        .order_by(Project.created_at.desc()).limit(5)
    )
    active_projects = [
        {"id": p.id, "name": p.name, "status": p.status, "progress_pct": p.progress_pct or 0}
        for p in projects_q.scalars().all()
    ]

    return ResponseModel(data={
        "task_counts": task_counts,
        "total_tasks": sum(task_counts.values()),
        "priority_counts": priority_counts,
        "overdue_tasks": counts["overdue"],
        "recent_tasks": recent_tasks,
        "team_members": team_members,
        "active_projects": active_projects,
    })


@router.get("/activity", response_model=ResponseModel)
async def activity_feed(db: AsyncSession = Depends(get_db), current_user: User = Depends(require_company)):
    cid = current_user.company_id

    # Recent audit logs
    logs_q = await db.execute(
        select(AuditLog).where(AuditLog.company_id == cid)
        .order_by(AuditLog.timestamp.desc()).limit(50)
    )
    logs = logs_q.scalars().all()

    activities = []
    for log in logs:
        # Determine icon/color based on action
        if log.action in ("create", "created"):
            icon = "plus"
            color = "success"
        elif log.action in ("update", "updated"):
            icon = "edit"
            color = "info"
        elif log.action in ("delete", "deleted"):
            icon = "trash"
            color = "danger"
        elif log.action in ("login", "logged_in"):
            icon = "log-in"
            color = "primary"
        else:
            icon = "activity"
            color = "muted"

        activities.append({
            "id": log.id,
            "action": log.action,
            "entity": log.entity,
            "entity_id": log.entity_id,
            "user_id": log.user_id,
            "timestamp": log.timestamp.isoformat() if log.timestamp else None,
            "icon": icon,
            "color": color,
            "details": log.new_values if log.new_values else None,
        })

    # Activity pulse
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    week_start = today_start - timedelta(days=today_start.weekday())

    events_today = (await db.execute(
        select(sa_func.count()).select_from(AuditLog)
        .where(AuditLog.company_id == cid, AuditLog.timestamp >= today_start)
    )).scalar() or 0

    events_week = (await db.execute(
        select(sa_func.count()).select_from(AuditLog)
        .where(AuditLog.company_id == cid, AuditLog.timestamp >= week_start)
    )).scalar() or 0

    # Active users (users with recent activity)
    active_users_q = await db.execute(
        select(AuditLog.user_id, sa_func.count().label("activity_count"))
        .where(AuditLog.company_id == cid, AuditLog.timestamp >= week_start)
        .group_by(AuditLog.user_id)
        .order_by(sa_func.count().desc())
        .limit(10)
    )
    active_user_ids = [(r[0], r[1]) for r in active_users_q.all()]

    active_users = []
    for uid, count in active_user_ids:
        user_q = await db.execute(select(User).where(User.id == uid))
        user = user_q.scalar_one_or_none()
        if user:
            active_users.append({
                "id": user.id,
                "name": user.full_name or user.email,
                "activity_count": count,
            })

    return ResponseModel(data={
        "activities": activities,
        "pulse": {
            "events_today": events_today,
            "events_this_week": events_week,
        },
        "active_users": active_users,
    })
