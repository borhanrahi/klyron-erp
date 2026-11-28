"""Add fresh demo data across modules without deleting or changing existing rows.

Run: cd backend && python scripts/seed_fresh_data.py
Reads DATABASE_URL from backend/.env (or the environment).
"""
import asyncio
import os
import sys
from datetime import datetime, timedelta, timezone
from decimal import Decimal

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from dotenv import load_dotenv
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine

load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".env"))
DATABASE_URL = os.environ.get(
    "DATABASE_URL",
    "postgresql+asyncpg://klyron_borhan:klyron123@localhost:5433/klyron_erp",
)
engine = create_async_engine(DATABASE_URL, echo=False)

CID = 1
SUFFIX = datetime.now().strftime("%Y%m%d%H%M")
NOW = datetime.now(timezone.utc)
TODAY = NOW.replace(hour=0, minute=0, second=0, microsecond=0)


async def one(conn, sql, **params):
    r = await conn.execute(text(sql), params)
    return r.scalar()


async def insert(conn, sql, **params):
    r = await conn.execute(text(sql), params)
    return r.scalar()


async def main():
    async with engine.begin() as conn:
        customer = await one(conn, "SELECT id FROM customers WHERE company_id=:c AND deleted_at IS NULL ORDER BY id LIMIT 1", c=CID)
        item = await one(conn, "SELECT id FROM items WHERE company_id=:c AND deleted_at IS NULL ORDER BY id LIMIT 1", c=CID)
        warehouse = await one(conn, "SELECT id FROM warehouses WHERE company_id=:c ORDER BY id LIMIT 1", c=CID)
        warehouse2 = await one(conn, "SELECT id FROM warehouses WHERE company_id=:c ORDER BY id DESC LIMIT 1", c=CID)
        project = await one(conn, "SELECT id FROM projects WHERE company_id=:c ORDER BY id LIMIT 1", c=CID)
        employee = await one(conn, "SELECT id FROM employees WHERE company_id=:c ORDER BY id LIMIT 1", c=CID)
        employee2 = await one(conn, "SELECT id FROM employees WHERE company_id=:c ORDER BY id DESC LIMIT 1", c=CID)
        account = await one(conn, "SELECT id FROM bank_accounts WHERE company_id=:c ORDER BY id LIMIT 1", c=CID)
        lead = await one(conn, "SELECT id FROM leads WHERE company_id=:c ORDER BY id LIMIT 1", c=CID)
        leave_type = await one(conn, "SELECT id FROM leave_types ORDER BY id LIMIT 1")
        expense_cat = await one(conn, "SELECT id FROM expense_categories ORDER BY id LIMIT 1") if await one(conn, "SELECT to_regclass('public.expense_categories')") else None
        print(f"Related ids: customer={customer} item={item} warehouse={warehouse}/{warehouse2} project={project} employee={employee}/{employee2} account={account}")

        # Sales
        for i, (name, status) in enumerate([("Northwind Trading", "active"), ("Blue Harbor Supply", "active"), ("Cedar Ridge Co", "active")]):
            await insert(conn, "INSERT INTO customers (company_id,name,email,status,created_at) VALUES (:c,:n,:e,:s,:t) RETURNING id",
                         c=CID, n=f"{name} {SUFFIX}", e=f"fresh{i}@example.com", s=status, t=NOW)
        for i, (name, status) in enumerate([("New Enterprise Lead", "new"), ("Follow-up Lead", "contacted"), ("Qualified Lead", "qualified")]):
            await insert(conn, "INSERT INTO leads (company_id,name,email,status,lead_value,created_at) VALUES (:c,:n,:e,:s,:v,:t) RETURNING id",
                         c=CID, n=f"{name} {SUFFIX}", e=f"lead{i}@example.com", s=status, v=Decimal("2500.00"), t=NOW)
        for i, (status, value) in enumerate([("won", "18000.00"), ("open", "9500.00")]):
            await insert(conn, "INSERT INTO deals (company_id,title,value,status,created_at) VALUES (:c,:t,:v,:s,:now) RETURNING id",
                         c=CID, t=f"Fresh Expansion Deal {i} {SUFFIX}", v=Decimal(value), s=status, now=NOW)
        for i, (status, total) in enumerate([("draft", "4200.00"), ("confirmed", "7350.00"), ("processing", "5180.00")]):
            await insert(conn, "INSERT INTO sales_orders (company_id,order_number,customer_id,date,status,subtotal,total,created_at) VALUES (:c,:n,:cu,:d,:s,:sub,:tot,:now) RETURNING id",
                         c=CID, n=f"SO-FRESH-{SUFFIX}-{i}", cu=customer, d=TODAY, s=status, sub=Decimal(total), tot=Decimal(total), now=NOW)
        for i in range(2):
            await insert(conn, "INSERT INTO quotations (company_id,quote_number,customer_id,date,created_at) VALUES (:c,:n,:cu,:d,:now) RETURNING id",
                         c=CID, n=f"QT-FRESH-{SUFFIX}-{i}", cu=customer, d=TODAY, now=NOW)
        for i in range(2):
            await insert(conn, "INSERT INTO inquiries (company_id,name,email,created_at) VALUES (:c,:n,:e,:now) RETURNING id",
                         c=CID, n=f"Fresh Inquiry {i} {SUFFIX}", e=f"inquiry{i}@example.com", now=NOW)
        for i in range(2):
            await insert(conn, "INSERT INTO sales_campaigns (company_id,name,created_at) VALUES (:c,:n,:now) RETURNING id",
                         c=CID, n=f"Fresh Campaign {i} {SUFFIX}", now=NOW)

        # Finance — keep paid_amount + balance_due = total, and dates current
        finance = [
            ("paid", "12000.00", "12000.00", "0"),
            ("partial", "8000.00", "3000.00", "5000.00"),
            ("sent", "6400.00", "0", "6400.00"),
            ("overdue", "4100.00", "0", "4100.00"),
        ]
        for i, (status, total, paid, due) in enumerate(finance):
            await insert(conn, "INSERT INTO invoices (company_id,invoice_number,customer_id,date,due_date,subtotal,total,status,paid_amount,balance_due,created_at) VALUES (:c,:n,:cu,:d,:dd,:sub,:tot,:s,:paid,:due,:now) RETURNING id",
                         c=CID, n=f"INV-FRESH-{SUFFIX}-{i}", cu=customer, d=TODAY, dd=TODAY + timedelta(days=14),
                         sub=Decimal(total), tot=Decimal(total), s=status, paid=Decimal(paid), due=Decimal(due), now=NOW)
        for i, amount in enumerate(["1250.00", "980.00", "2340.00", "760.00"]):
            await insert(conn, "INSERT INTO expenses (company_id,amount,date,vendor,description,created_at) VALUES (:c,:a,:d,:v,:desc,:now) RETURNING id",
                         c=CID, a=Decimal(amount), d=TODAY, v=f"Fresh Vendor {i}", desc=f"Fresh expense {SUFFIX}", now=NOW)
        if account:
            for i, kind in enumerate(["credit", "debit"]):
                await insert(conn, "INSERT INTO transactions (company_id,account_id,type,amount,date,created_at) VALUES (:c,:a,:t,:v,:d,:now) RETURNING id",
                             c=CID, a=account, t=kind, v=Decimal("1500.00"), d=TODAY, now=NOW)
        await insert(conn, "INSERT INTO credit_notes (company_id,credit_number,customer_id,amount,created_at) VALUES (:c,:n,:cu,:a,:now) RETURNING id",
                     c=CID, n=f"CN-FRESH-{SUFFIX}", cu=customer, a=Decimal("500.00"), now=NOW)
        await insert(conn, "INSERT INTO debit_notes (company_id,debit_number,supplier_id,amount,created_at) VALUES (:c,:n,:s,:a,:now) RETURNING id",
                     c=CID, n=f"DN-FRESH-{SUFFIX}", s=None, a=Decimal("350.00"), now=NOW)
        await insert(conn, "INSERT INTO estimates (company_id,estimate_number,customer_id,subtotal,total,created_at) VALUES (:c,:n,:cu,:sub,:tot,:now) RETURNING id",
                     c=CID, n=f"EST-FRESH-{SUFFIX}", cu=customer, sub=Decimal("3000.00"), tot=Decimal("3000.00"), now=NOW)
        await insert(conn, "INSERT INTO budgets (company_id,fiscal_year,allocated,spent,remaining,created_at) VALUES (:c,:y,:a,:s,:r,:now) RETURNING id",
                     c=CID, y=NOW.year, a=Decimal("50000.00"), s=Decimal("12000.00"), r=Decimal("38000.00"), now=NOW)

        # Inventory
        new_items = []
        for i in range(3):
            iid = await insert(conn, "INSERT INTO items (company_id,sku,name,unit,cost_price,sell_price,created_at) VALUES (:c,:sku,:n,:u,:cost,:sell,:now) RETURNING id",
                               c=CID, sku=f"FRESH-{SUFFIX}-{i}", n=f"Fresh Item {i} {SUFFIX}", u="pcs", cost=Decimal("50.00"), sell=Decimal("85.00"), now=NOW)
            new_items.append(iid)
        for iid in new_items:
            await insert(conn, "INSERT INTO stock (company_id,item_id,warehouse_id,quantity,reorder_level,reorder_qty,created_at) VALUES (:c,:i,:w,:q,:rl,:rq,:now) RETURNING id",
                         c=CID, i=iid, w=warehouse, q=60, rl=15, rq=30, now=NOW)
        await insert(conn, "INSERT INTO stock_adjustments (company_id,item_id,warehouse_id,qty_change,created_at) VALUES (:c,:i,:w,:q,:now) RETURNING id",
                     c=CID, i=new_items[0], w=warehouse, q=10, now=NOW)
        if warehouse2 and warehouse2 != warehouse:
            await insert(conn, "INSERT INTO stock_transfers (company_id,from_warehouse_id,to_warehouse_id,item_id,qty,created_at) VALUES (:c,:f,:t,:i,:q,:now) RETURNING id",
                         c=CID, f=warehouse, t=warehouse2, i=new_items[1], q=12, now=NOW)

        # Procurement
        suppliers = []
        for i in range(2):
            sid = await insert(conn, "INSERT INTO suppliers (company_id,name,created_at) VALUES (:c,:n,:now) RETURNING id",
                               c=CID, n=f"Fresh Supplier {i} {SUFFIX}", now=NOW)
            suppliers.append(sid)
        pr = await insert(conn, "INSERT INTO purchase_requisitions (company_id,pr_number,created_at) VALUES (:c,:n,:now) RETURNING id",
                          c=CID, n=f"PR-FRESH-{SUFFIX}", now=NOW)
        await insert(conn, "INSERT INTO pr_items (pr_id,item_id,qty) VALUES (:p,:i,:q) RETURNING id", p=pr, i=new_items[0], q=20)
        po_item_id = None
        for i, supplier in enumerate(suppliers):
            po = await insert(conn, "INSERT INTO purchase_orders (company_id,po_number,supplier_id,created_at) VALUES (:c,:n,:s,:now) RETURNING id",
                              c=CID, n=f"PO-FRESH-{SUFFIX}-{i}", s=supplier, now=NOW)
            po_item_id = await insert(conn, "INSERT INTO po_items (po_id,item_id,qty,unit_price,total) VALUES (:p,:i,:q,:up,:tot) RETURNING id",
                                      p=po, i=new_items[i], q=25, up=Decimal("50.00"), tot=Decimal("1250.00"))
        po = await one(conn, "SELECT id FROM purchase_orders WHERE company_id=:c ORDER BY id DESC LIMIT 1", c=CID)
        grn = await insert(conn, "INSERT INTO grn (company_id,grn_number,po_id,date,warehouse_id,status,created_at) VALUES (:c,:n,:p,:d,:w,:st,:now) RETURNING id",
                           c=CID, n=f"GRN-FRESH-{SUFFIX}", p=po, d=TODAY, w=warehouse, st="completed", now=NOW)
        await insert(conn, "INSERT INTO grn_items (grn_id,po_item_id,received_qty,accepted_qty,rejected_qty) VALUES (:g,:p,:r,:a,:rej) RETURNING id",
                     g=grn, p=po_item_id, r=25, a=25, rej=0)

        # POS — current-day sales affect the dashboard's POS figure
        session = await insert(conn, "INSERT INTO pos_sessions (company_id,opened_at,status,created_at) VALUES (:c,:s,:st,:now) RETURNING id",
                               c=CID, s=TODAY, st="open", now=NOW)
        for i, total in enumerate(["780.00", "1240.00"]):
            sale = await insert(conn, "INSERT INTO pos_sales (company_id,session_id,sale_number,subtotal,total,paid,payment_method,status,created_at) VALUES (:c,:s,:n,:sub,:tot,:paid,:pm,:st,:now) RETURNING id",
                                c=CID, s=session, n=f"POS-FRESH-{SUFFIX}-{i}", sub=Decimal(total), tot=Decimal(total), paid=Decimal(total), pm="cash", st="completed", now=NOW)
            await insert(conn, "INSERT INTO pos_sale_items (pos_sale_id,item_id,qty,unit_price,total) VALUES (:s,:i,:q,:up,:tot) RETURNING id",
                         s=sale, i=new_items[i], q=2, up=Decimal("85.00"), tot=Decimal("170.00"))

        # Projects — mix of statuses and priorities, including overdue tasks
        projects = []
        for i in range(2):
            pid = await insert(conn, "INSERT INTO projects (company_id,code,name,created_at) VALUES (:c,:code,:n,:now) RETURNING id",
                               c=CID, code=f"FRESH-{SUFFIX}-{i}", n=f"Fresh Project {i} {SUFFIX}", now=NOW)
            projects.append(pid)
        for i, (status, priority, due) in enumerate([
            ("todo", "high", TODAY + timedelta(days=3)),
            ("in_progress", "critical", TODAY - timedelta(days=1)),
            ("review", "medium", TODAY + timedelta(days=5)),
            ("done", "low", TODAY + timedelta(days=2)),
            ("blocked", "high", TODAY - timedelta(days=3)),
            ("in_progress", "medium", TODAY + timedelta(days=7)),
        ]):
            await insert(conn, "INSERT INTO project_tasks (project_id,title,status,priority,due_date,created_at) VALUES (:p,:n,:s,:pr,:d,:now) RETURNING id",
                         p=projects[i % 2], n=f"Fresh Task {i} {SUFFIX}", s=status, pr=priority, d=due, now=NOW)
        for i in range(2):
            await insert(conn, "INSERT INTO project_bugs (project_id,title,created_at) VALUES (:p,:n,:now) RETURNING id",
                         p=projects[i], n=f"Fresh Bug {i} {SUFFIX}", now=NOW)
        await insert(conn, "INSERT INTO timesheets (company_id,employee_id,date,hours,created_at) VALUES (:c,:e,:d,:h,:now) RETURNING id",
                     c=CID, e=employee, d=TODAY, h=Decimal("7.5"), now=NOW)

        # Support
        for i, status in enumerate(["open", "new", "pending", "resolved"]):
            tid = await insert(conn, "INSERT INTO tickets (company_id,ticket_number,subject,status,priority,created_at) VALUES (:c,:n,:s,:st,:pr,:now) RETURNING id",
                               c=CID, n=f"TKT-FRESH-{SUFFIX}-{i}", s=f"Fresh support issue {i} {SUFFIX}", st=status, pr="medium", now=NOW)
            if i == 0:
                await insert(conn, "INSERT INTO ticket_comments (ticket_id,message,created_at) VALUES (:t,:m,:now) RETURNING id",
                             t=tid, m=f"Initial note {SUFFIX}", now=NOW)
        await insert(conn, "INSERT INTO meetings (company_id,title,start_time,created_at) VALUES (:c,:n,:s,:now) RETURNING id",
                     c=CID, n=f"Fresh Review Meeting {SUFFIX}", s=NOW + timedelta(days=2), now=NOW)

        # HR
        for i, status in enumerate(["present", "present"]):
            await insert(conn, "INSERT INTO attendance (company_id,employee_id,date,status,created_at) VALUES (:c,:e,:d,:s,:now) RETURNING id",
                         c=CID, e=(employee if i == 0 else employee2), d=TODAY, s=status, now=NOW)
        if leave_type:
            await insert(conn, "INSERT INTO leaves (company_id,employee_id,leave_type_id,type,start_date,end_date,days,status,applied_at,created_at) VALUES (:c,:e,:lt,:t,:sd,:ed,:d,:s,:ap,:now) RETURNING id",
                         c=CID, e=employee, lt=leave_type, t="casual", sd=TODAY, ed=TODAY + timedelta(days=1), d=2, s="pending", ap=NOW, now=NOW)
        for eid in (employee, employee2):
            await insert(conn, "INSERT INTO payroll (company_id,employee_id,month,year,base_salary,net_pay,status,created_at) VALUES (:c,:e,:m,:y,:b,:n,:s,:now) RETURNING id",
                         c=CID, e=eid, m=NOW.month, y=NOW.year, b=Decimal("50000.00"), n=Decimal("48500.00"), s="draft", now=NOW)
        await insert(conn, "INSERT INTO loans (company_id,employee_id,type,amount,remaining,created_at) VALUES (:c,:e,:t,:a,:r,:now) RETURNING id",
                     c=CID, e=employee2, t="salary advance", a=Decimal("10000.00"), r=Decimal("8000.00"), now=NOW)
        training = await insert(conn, "INSERT INTO trainings (company_id,title,created_at) VALUES (:c,:n,:now) RETURNING id",
                                c=CID, n=f"Fresh Compliance Training {SUFFIX}", now=NOW)
        await insert(conn, "INSERT INTO training_enrollments (training_id,employee_id,status) VALUES (:t,:e,:s) RETURNING id",
                     t=training, e=employee, s="enrolled")
        await insert(conn, "INSERT INTO kpis (company_id,name,created_at) VALUES (:c,:n,:now) RETURNING id",
                     c=CID, n=f"Fresh KPI {SUFFIX}", now=NOW)
        await insert(conn, "INSERT INTO performance_reviews (company_id,employee_id,created_at) VALUES (:c,:e,:now) RETURNING id",
                     c=CID, e=employee, now=NOW)

        # Activity
        for i, (title, entity, level) in enumerate([
            ("Fresh Order Received", "sales_order", "success"),
            ("Low Stock Alert", "item", "warning"),
            ("New Support Ticket", "ticket", "info"),
        ]):
            await insert(conn, "INSERT INTO notifications (company_id,user_id,type,title,message,entity_type,is_read,created_at) VALUES (:c,:u,:level,:t,:m,:e,false,:now) RETURNING id",
                         c=CID, u=1, level=level, t=title, m=f"Fresh notification {SUFFIX}", e=entity, now=NOW)
        for action, entity in [("CREATE", "SalesOrder"), ("CREATE", "Invoice"), ("UPDATE", "Stock")]:
            await insert(conn, "INSERT INTO audit_logs (user_id,company_id,action,entity,timestamp) VALUES (:u,:c,:a,:e,:now) RETURNING id",
                         u=1, c=CID, a=action, e=entity, now=NOW)

        print(f"Fresh data added with suffix {SUFFIX}")

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
