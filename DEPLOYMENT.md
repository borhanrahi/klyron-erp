# Deployment

Repository: [github.com/borhanrahi/klyron-erp](https://github.com/borhanrahi/klyron-erp)

Current setup:

- **Web:** Next.js frontend hosted **only** on Netlify
  ([https://klyron-erp.netlify.app](https://klyron-erp.netlify.app), `netlify.toml`).
- **API:** FastAPI backend on the VPS at
  [https://api-klyron.borhansoft.me](https://api-klyron.borhansoft.me), running from
  `/var/www/api-klyron` (backend files at the root of that folder).
- **Database:** Neon Postgres, unchanged — the same `DATABASE_URL` supplied earlier.

## Full VPS guide

See **[VPS_SETUP.md](VPS_SETUP.md)** for the complete, step-by-step path: publishing `backend/` as a
backend-only `api` branch with `git subtree`, creating the VPS user and folders, `.env`, systemd,
nginx + certbot, Netlify environment variables, and the `git pull` update flow.

## Key details

- Netlify environment variable: `NEXT_PUBLIC_API_URL=https://api-klyron.borhansoft.me/api/v1`.
  It is inlined at build time, so rebuild after changing it.
- Frontend stays on Netlify only — no frontend process is started on the VPS.
- The backend CORS origins must include the Netlify site origin.
- `/health` has been removed. Use `GET /` on the API or a TCP check for uptime.
- The API pings Neon at startup and every two minutes to keep the compute warm. Query latency is
  dominated by distance to the Neon region; keep the database and VPS in the same region where
  possible.
- There is no GitHub Actions workflow, Render config, or Docker config in the repo. Verification is
  done locally (`npm run typecheck`, `npm run build`) and VPS deployment is manual, described in
  VPS_SETUP.md.

## Daily workflow

`main` is the only branch you develop on. Netlify builds the frontend from it. The `api` branch is
generated from `backend/` and exists only so the VPS can pull backend files at its root — never
commit to `api` directly.

| Change | What to do |
|---|---|
| Frontend only | Push to `main`. Netlify rebuilds. Nothing else. |
| Backend only | Push to `main`, regenerate `api`, then pull on the VPS. |
| Both | Push to `main`, regenerate `api`, then pull on the VPS. |

Normal work:

```powershell
git checkout main
git pull origin main
# edit files
git add -A
git commit -m "your message"
git push origin main
```

Regenerate the VPS branch **only when `backend/` changed**:

```powershell
git checkout main
git pull origin main
git branch -D api
git subtree split --prefix=backend -b api
git push origin api --force
git checkout main
```

`--force` is expected — each `git subtree split` creates new commit IDs, so `api` is rewritten.

On the VPS:

```bash
cd /var/www/api-klyron
git pull origin api
.venv/bin/pip install -r requirements.txt
.venv/bin/python -m alembic upgrade head
sudo systemctl restart klyron-api
```
