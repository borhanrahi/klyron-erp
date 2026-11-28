# Klyron ERP API

FastAPI backend for Klyron ERP. Runs on port **8001** and connects to Neon Postgres.

## Local run

```powershell
python -m venv venv
venv\Scripts\pip install -r requirements.txt
venv\Scripts\python -m uvicorn app.main:app --host 127.0.0.1 --port 8001
```

Create `backend/.env` before starting:

```env
DATABASE_URL=postgresql+asyncpg://USER:PASSWORD@<neon-host>/neondb?ssl=require
JWT_SECRET_KEY=<long-random-secret>
```

## Database

```powershell
venv\Scripts\python -m alembic upgrade head
```

There is no `/health` endpoint. Use `GET /` for a simple uptime check.

## Deployment

The `api` Git branch contains the contents of this folder at its root. The VPS clones that branch
into `/var/www/api-klyron`. See `VPS_SETUP.md` in the repository root for the full guide.
