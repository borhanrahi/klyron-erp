from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func as sa_func, or_
from datetime import datetime
from typing import Optional

from app.database import get_db
from app.routers.auth import get_current_user
from app.dependencies.auth import require_company
from app.models.auth import User
from app.models.portal import PortalUser, PortalSession
from app.models.finance import Invoice
from app.models.sales import Quotation, SalesOrder, CustomerContract
from app.models.subscription import Payment
from app.models.support import Ticket
from app.schemas.portal import (
    PortalUserCreate, PortalUserUpdate, PortalUserResponse,
    PortalSessionCreate, PortalSessionUpdate, PortalSessionResponse,
)
from app.schemas.finance import InvoiceResponse
from app.schemas.sales import QuotationResponse, SalesOrderResponse, CustomerContractResponse
from app.schemas.subscription import PaymentResponse
from app.schemas.support import TicketResponse
from app.schemas.common import PaginatedResponse, ResponseModel

router = APIRouter(prefix="/portal", tags=["Customer Portal"])


# ── Shared read-only customer data helpers ───────────────────────

def _paged(items, total: int, page: int, per_page: int) -> PaginatedResponse:
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        pages=(total + per_page - 1) // per_page,
    )


async def _portal_listing(
    db: AsyncSession,
    model,
    response_schema,
    current_user: User,
    page: int,
    per_page: int,
    search: Optional[str],
    search_columns: list,
    order_column,
    extra_filters: Optional[list] = None,
) -> PaginatedResponse:
    """List real company-owned records for the signed-in portal user.

    Read-only: never mutates existing data. Records are always scoped to the
    authenticated user's company so a customer never sees another tenant.
    """
    filters = [model.company_id == current_user.company_id]
    if hasattr(model, "deleted_at"):
        filters.append(model.deleted_at.is_(None))
    if extra_filters:
        filters.extend(extra_filters)

    query = select(model).where(*filters)
    count_query = select(sa_func.count()).select_from(model).where(*filters)

    if search and search_columns:
        clause = or_(*[col.ilike(f"%{search}%") for col in search_columns])
        query = query.where(clause)
        count_query = count_query.where(clause)

    query = query.order_by(order_column.desc()).offset((page - 1) * per_page).limit(per_page)

    total = (await db.execute(count_query)).scalar() or 0
    result = await db.execute(query)
    items = [response_schema.model_validate(row) for row in result.scalars().all()]
    return _paged(items, total, page, per_page)


# ── Portal Users ─────────────────────────────────────────────────

@router.get("/users", response_model=PaginatedResponse)
async def list_portal_users(
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    search: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_company),
):
    query = select(PortalUser).where(
        PortalUser.company_id == current_user.company_id,
        PortalUser.deleted_at.is_(None),
    )
    count_query = select(sa_func.count()).select_from(PortalUser).where(
        PortalUser.company_id == current_user.company_id,
        PortalUser.deleted_at.is_(None),
    )

    if search:
        query = query.where(PortalUser.customer_id.ilike(f"%{search}%"))
        count_query = count_query.where(PortalUser.customer_id.ilike(f"%{search}%"))

    total = (await db.execute(count_query)).scalar() or 0
    query = query.offset((page - 1) * per_page).limit(per_page)
    result = await db.execute(query)
    items = result.scalars().all()

    return PaginatedResponse(
        items=[PortalUserResponse.model_validate(i) for i in items],
        total=total,
        page=page,
        per_page=per_page,
        pages=(total + per_page - 1) // per_page,
    )


@router.get("/users/{portal_user_id}", response_model=ResponseModel)
async def get_portal_user(
    portal_user_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_company),
):
    result = await db.execute(select(PortalUser).where(
        PortalUser.id == portal_user_id,
        PortalUser.company_id == current_user.company_id,
        PortalUser.deleted_at.is_(None),
    ))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Portal user not found")
    return ResponseModel(data=PortalUserResponse.model_validate(item))


@router.post("/users", response_model=ResponseModel, status_code=201)
async def create_portal_user(
    data: PortalUserCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_company),
):
    item = PortalUser(**data.model_dump(exclude={"company_id"}), company_id=current_user.company_id)
    db.add(item)
    await db.flush()
    await db.refresh(item)
    return ResponseModel(data=PortalUserResponse.model_validate(item))


@router.put("/users/{portal_user_id}", response_model=ResponseModel)
async def update_portal_user(
    portal_user_id: int,
    data: PortalUserUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_company),
):
    result = await db.execute(select(PortalUser).where(
        PortalUser.id == portal_user_id,
        PortalUser.company_id == current_user.company_id,
        PortalUser.deleted_at.is_(None),
    ))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Portal user not found")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(item, k, v)
    await db.flush()
    await db.refresh(item)
    return ResponseModel(data=PortalUserResponse.model_validate(item))


@router.delete("/users/{portal_user_id}", response_model=ResponseModel)
async def delete_portal_user(
    portal_user_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_company),
):
    result = await db.execute(select(PortalUser).where(
        PortalUser.id == portal_user_id,
        PortalUser.company_id == current_user.company_id,
        PortalUser.deleted_at.is_(None),
    ))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Portal user not found")
    item.deleted_at = datetime.utcnow()
    await db.flush()
    return ResponseModel(message="Portal user deleted")


# ── Portal Sessions ──────────────────────────────────────────────

@router.get("/sessions", response_model=PaginatedResponse)
async def list_portal_sessions(
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    portal_user_id: Optional[int] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_company),
):
    query = select(PortalSession)
    count_query = select(sa_func.count()).select_from(PortalSession)

    if portal_user_id:
        query = query.where(PortalSession.portal_user_id == portal_user_id)
        count_query = count_query.where(PortalSession.portal_user_id == portal_user_id)

    total = (await db.execute(count_query)).scalar() or 0
    query = query.order_by(PortalSession.created_at.desc()).offset((page - 1) * per_page).limit(per_page)
    result = await db.execute(query)
    items = result.scalars().all()

    return PaginatedResponse(
        items=[PortalSessionResponse.model_validate(i) for i in items],
        total=total,
        page=page,
        per_page=per_page,
        pages=(total + per_page - 1) // per_page,
    )


@router.get("/sessions/{session_id}", response_model=ResponseModel)
async def get_portal_session(
    session_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_company),
):
    result = await db.execute(select(PortalSession).where(PortalSession.id == session_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Portal session not found")
    return ResponseModel(data=PortalSessionResponse.model_validate(item))


@router.post("/sessions", response_model=ResponseModel, status_code=201)
async def create_portal_session(
    data: PortalSessionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_company),
):
    item = PortalSession(**data.model_dump())
    db.add(item)
    await db.flush()
    await db.refresh(item)
    return ResponseModel(data=PortalSessionResponse.model_validate(item))


@router.put("/sessions/{session_id}", response_model=ResponseModel)
async def update_portal_session(
    session_id: int,
    data: PortalSessionUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_company),
):
    result = await db.execute(select(PortalSession).where(PortalSession.id == session_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Portal session not found")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(item, k, v)
    await db.flush()
    await db.refresh(item)
    return ResponseModel(data=PortalSessionResponse.model_validate(item))


@router.delete("/sessions/{session_id}", response_model=ResponseModel)
async def delete_portal_session(
    session_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_company),
):
    result = await db.execute(select(PortalSession).where(PortalSession.id == session_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Portal session not found")
    await db.delete(item)
    await db.flush()
    return ResponseModel(message="Portal session deleted")


# ── Customer Portal Data (read-only) ─────────────────────────────

@router.get("/invoices", response_model=PaginatedResponse)
async def portal_list_invoices(
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    search: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_company),
):
    return await _portal_listing(
        db, Invoice, InvoiceResponse, current_user, page, per_page, search,
        [Invoice.invoice_number], Invoice.date,
    )


@router.get("/orders", response_model=PaginatedResponse)
async def portal_list_orders(
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    search: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_company),
):
    return await _portal_listing(
        db, SalesOrder, SalesOrderResponse, current_user, page, per_page, search,
        [SalesOrder.order_number], SalesOrder.date,
    )


@router.get("/payments", response_model=PaginatedResponse)
async def portal_list_payments(
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    search: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_company),
):
    return await _portal_listing(
        db, Payment, PaymentResponse, current_user, page, per_page, search,
        [Payment.gateway, Payment.status], Payment.created_at,
    )


@router.get("/quotations", response_model=PaginatedResponse)
async def portal_list_quotations(
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    search: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_company),
):
    return await _portal_listing(
        db, Quotation, QuotationResponse, current_user, page, per_page, search,
        [Quotation.quote_number], Quotation.date,
    )


@router.get("/documents", response_model=PaginatedResponse)
async def portal_list_documents(
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    search: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_company),
):
    # Customer contracts are the real customer-facing documents that carry an
    # attached file. No rows are fabricated when none exist.
    return await _portal_listing(
        db, CustomerContract, CustomerContractResponse, current_user, page, per_page, search,
        [CustomerContract.title], CustomerContract.created_at,
        extra_filters=[CustomerContract.file_url.isnot(None)],
    )


@router.get("/tickets", response_model=PaginatedResponse)
async def portal_list_tickets(
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    search: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_company),
):
    return await _portal_listing(
        db, Ticket, TicketResponse, current_user, page, per_page, search,
        [Ticket.ticket_number, Ticket.subject], Ticket.created_at,
    )
