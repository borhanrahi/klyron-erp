# VPS setup — API at `api-klyron.borhansoft.me`

Source repository: [github.com/borhanrahi/klyron-erp](https://github.com/borhanrahi/klyron-erp)

This moves **only the backend** off Render onto your VPS. Neon and Netlify stay as they are:
the frontend stays at [https://klyron-erp.netlify.app](https://klyron-erp.netlify.app) **only**, and
the database remains the same Neon Postgres instance.

```
Browser → Netlify (Next.js) → https://api-klyron.borhansoft.me/api/v1 → VPS (FastAPI) → Neon
```

Target layout on the VPS: `/var/www/api-klyron` contains `app/`, `alembic/`, `requirements.txt`,
`alembic.ini`, `scripts/` and `.env` **directly** — no `backend/` wrapper folder.

---

## 1. One-time prep on your local machine

The monorepo keeps the backend in `backend/`. To let the VPS `git pull` a folder whose root *is* the
backend, publish that folder as its own small repository with `git subtree`.

1. Create an empty **private** repository under your account, e.g. `borhanrahi/api-klyron`.
   Do not add a README.
2. From `github.com/borhanrahi/klyron-erp` on your machine:

```powershell
git remote add api-origin https://github.com/borhanrahi/api-klyron.git
git subtree push --prefix=backend api-origin main
```

This pushes the contents of `backend/` as the root of `api-klyron`. `backend/.gitignore` keeps
`.env`, `venv/` and `__pycache__/` out of that repository.

If GitHub rejects the push as non-fast-forward later, rebuild and force-push the split:

```powershell
git subtree split --prefix=backend -b api-split
git push api-origin api-split:main --force
git branch -D api-split
```

What these mean: `git subtree push --prefix=backend` publishes just the `backend/` folder as the
root of another repository. The three fallback commands do the same thing but create a temporary
local branch (`api-split`), force-push it over the remote `main`, then delete that temporary
branch. Force is only needed because subtree splits create new commit IDs each time.

Two terminal symbols that often confuse here:
- `>` is the PowerShell/Bash **continuation prompt** — it appears when a command is unfinished.
  It is not part of the command; do not type it.
- `??` in `git status` means **untracked** (a new file Git does not know about yet). `M` means
  modified, `D` means deleted.

**Simpler alternative (no subtree):** create the empty `api-klyron` repo, copy the *contents* of
`backend/` into a local clone of it, commit, and push. For later updates, copy the changed backend
files over and commit again. More manual, but easier to understand.

---

## 2. VPS one-time setup (Ubuntu 22.04 / 24.04)

DNS is already pointed at the server. Confirm it resolves before continuing:

```bash
nslookup api-klyron.borhansoft.me
```

Install what is needed:

```bash
sudo apt update
sudo apt install -y git python3 python3-venv python3-pip nginx certbot python3-certbot-nginx
```

Create a deploy user and copy your SSH key from your machine:

```bash
sudo adduser --disabled-password --gecos "" deploy
sudo usermod -aG sudo deploy
```

From your machine: `ssh-copy-id deploy@<vps-ip>` (or on Windows:
`type $env:USERPROFILE\.ssh\id_rsa.pub | ssh deploy@<vps-ip> "mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys"`).

Clone into the target folder as that user:

```bash
sudo mkdir -p /var/www/api-klyron
sudo chown -R deploy:deploy /var/www/api-klyron
su - deploy
git clone https://github.com/borhanrahi/api-klyron.git /var/www/api-klyron
cd /var/www/api-klyron
python3 -m venv .venv
.venv/bin/pip install --upgrade pip
.venv/bin/pip install -r requirements.txt
```

---

## 3. `.env` on the VPS

Create `/var/www/api-klyron/.env`. Generate a secret with `openssl rand -hex 32`.

```env
DATABASE_URL=postgresql+asyncpg://neondb_owner:npg_5Db4LdWnECoS@ep-winter-darkness-b4g7uw08.c-6.us-east-2.aws.neon.tech/neondb?ssl=require
JWT_SECRET_KEY=<paste-a-long-random-secret>
JWT_ALGORITHM=HS256
DEBUG=false
APP_DEBUG=false
CORS_ORIGINS=["https://klyron-erp.netlify.app"]
ALLOWED_ORIGINS=["https://klyron-erp.netlify.app"]
```

Notes:
- Use the **direct** Neon host (not `-pooler`) with `?ssl=require`.
- `CORS_ORIGINS` must include the exact Netlify origin; `["*"]` also works for a quick test.
- `pydantic-settings` reads `.env` from the working directory, so the systemd `WorkingDirectory`
  below matters.
- Lock it down: `chmod 600 /var/www/api-klyron/.env`. Never commit it.

Run migrations once:

```bash
cd /var/www/api-klyron
.venv/bin/python -m alembic upgrade head
```

Smoke test before adding a service:

```bash
.venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8001
curl -s http://127.0.0.1:8001/
```

You should get `{"message":"Welcome to Klyron ERP API", ...}`. There is no `/health` route anymore;
use `/` for uptime checks.

---

## 4. systemd service

`/etc/systemd/system/klyron-api.service`:

```ini
[Unit]
Description=Klyron ERP API
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=deploy
Group=deploy
WorkingDirectory=/var/www/api-klyron
ExecStart=/var/www/api-klyron/.venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8001
Restart=always
RestartSec=3
TimeoutStopSec=20

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now klyron-api
sudo systemctl status klyron-api
sudo journalctl -u klyron-api -f
```

---

## 5. Nginx + HTTPS

`/etc/nginx/sites-available/api-klyron`:

```nginx
server {
    server_name api-klyron.borhansoft.me;

    client_max_body_size 25M;

    location / {
        proxy_pass http://127.0.0.1:8001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_connect_timeout 120s;
        proxy_read_timeout 120s;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/api-klyron /etc/nginx/sites-enabled/api-klyron
sudo nginx -t
sudo systemctl reload nginx
sudo certbot --nginx -d api-klyron.borhansoft.me
```

Verify: `curl -s https://api-klyron.borhansoft.me/` returns the API JSON.

---

## 6. Netlify

In Netlify **Site settings → Environment variables**:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_API_URL` | `https://api-klyron.borhansoft.me/api/v1` |

No trailing slash. Trigger a rebuild after setting or changing it — Next.js inlines this value at
build time.

---

## 7. Update flow

### Local (monorepo)
After any backend change:

```powershell
git subtree push --prefix=backend api-origin main
```

### VPS
```bash
cd /var/www/api-klyron
git pull --ff-only
.venv/bin/pip install -r requirements.txt
.venv/bin/python -m alembic upgrade head
sudo systemctl restart klyron-api
```

Check: `sudo journalctl -u klyron-api -n 30` and `curl -s https://api-klyron.borhansoft.me/`.

If `git pull --ff-only` complains about divergent history after a force-push, recover with:

```bash
git fetch origin
git reset --hard origin/main
```

---

## 8. Troubleshooting

| Symptom | Cause / fix |
|---|---|
| Frontend loads but API calls fail | `NEXT_PUBLIC_API_URL` on Netlify still points to Render. Set it to the VPS URL and rebuild. |
| `CORS blocked` in browser console | Add the Netlify origin to `CORS_ORIGINS` in `/var/www/api-klyron/.env`, then restart `klyron-api`. |
| `401` on every request | JWT secret changed; users must sign in again. |
| First request takes seconds | Neon cold start; the API pings the DB every 4 minutes while running. Keep the database in a region close to the VPS. |
| `502 Bad Gateway` | `sudo systemctl status klyron-api` and `journalctl -u klyron-api -n 50`. Usually a bad `.env` or failed import. |
| `permission denied` on `.env` | `sudo chown deploy:deploy /var/www/api-klyron/.env && chmod 600 ...` |
| Alembic fails with auth error | `DATABASE_URL` must be the asyncpg form ending in `?ssl=require`. |
