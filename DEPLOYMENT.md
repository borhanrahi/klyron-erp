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
- The API pings Neon every four minutes to keep the compute warm. Query latency is dominated by
  distance to the Neon region; keep the database and VPS in the same region where possible.
- `.github/workflows/deploy.yml` is CI only (typecheck + build). VPS deployment is manual, described
  in VPS_SETUP.md.
