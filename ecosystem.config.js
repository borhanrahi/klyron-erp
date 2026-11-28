module.exports = {
  apps: [
    {
      name: "klyron-api",
      cwd: "./backend",
      script: ".venv/bin/python",
      args: "-m uvicorn app.main:app --host 127.0.0.1 --port 8000",
      instances: 1,
      autorestart: true,
      max_restarts: 10,
      min_uptime: "10s",
    },
  ],
};
