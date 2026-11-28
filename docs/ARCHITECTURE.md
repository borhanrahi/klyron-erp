# Architecture

## Overview

Klyron ERP is a full-stack enterprise resource planning system built for modern office environments.

Source: [github.com/borhanrahi/klyron-erp](https://github.com/borhanrahi/klyron-erp)

## Deployed services

| Service | Location |
|---|---|
| Frontend | Netlify only — [https://klyron-erp.netlify.app](https://klyron-erp.netlify.app) |
| Backend API | VPS — [https://api-klyron.borhansoft.me](https://api-klyron.borhansoft.me) |
| Database | Neon Postgres (unchanged) |

See `VPS_SETUP.md` at the repository root for the backend deployment path.

## Tech Stack

### Frontend
- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4
- **UI Components:** Shadcn/ui
- **State Management:** Zustand (client), TanStack Query (server)
- **Forms:** React Hook Form + Zod

### Backend
- **Framework:** FastAPI (Python 3.12+)
- **ORM:** SQLAlchemy 2.0 (async)
- **Database:** PostgreSQL (Neon)
- **Cache:** Redis
- **Queue:** Celery + Redis
- **Auth:** JWT (python-jose)

## Architecture Pattern

Modular monolith with logical separation:
- Each business domain has its own models, schemas, routers, and services
- Shared utilities and common schemas
- Event bus for module decoupling

## Directory Structure

```
klyron-erp/
├── frontend/          # Next.js App Router → Netlify
├── backend/           # FastAPI → VPS (/var/www/api-klyron)
├── docs/              # Documentation
├── DEPLOYMENT.md      # Deployment summary
└── VPS_SETUP.md       # Full VPS guide
```

## API Convention

- RESTful endpoints under `/api/v1/`
- JWT authentication via Bearer tokens
- RBAC enforced at router level
- Consistent response format with `ResponseModel`
