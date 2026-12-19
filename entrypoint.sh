#!/bin/sh
set -e

mkdir -p /app/logs /app/storage /var/run/tailscale /var/lib/tailscale /var/run/sshd

# Normalisasi URL internal Docker jika .env host memakai 127.0.0.1/localhost
case "${BACKEND_API_URL:-}" in
  *127.0.0.1:2000*|*localhost:2000*|"")
    export BACKEND_API_URL="http://api-gateway:2000"
    ;;
esac

if [ -n "${DATABASE_URL:-}" ]; then
  export DATABASE_URL="$(printf '%s' "$DATABASE_URL" | sed -E 's/(127\.0\.0\.1|localhost):6432/saas-pgbouncer:5432/g')"
fi
if [ -n "${DIRECT_URL:-}" ]; then
  export DIRECT_URL="$(printf '%s' "$DIRECT_URL" | sed -E 's/(127\.0\.0\.1|localhost):6432/saas-pgbouncer:5432/g')"
fi

# Generate /app/.env otomatis setiap startup dari parameter environment Docker Compose
node -e '
const fs = require("node:fs");
const allowList = [
  "NODE_ENV",
  "PORT",
  "HOSTNAME",
  "DATABASE_URL",
  "DIRECT_URL",
  "BACKEND_API_URL",
  "TAKMIR_SESSION_COOKIE_NAME",
  "NEXT_PUBLIC_",
  "R2_",
  "TS_",
];
const lines = Object.keys(process.env)
  .filter((key) =>
    allowList.some((rule) => (rule.endsWith("_") ? key.startsWith(rule) : key === rule)),
  )
  .sort()
  .map((key) => `${key}=${JSON.stringify(process.env[key] ?? "")}`);
fs.writeFileSync("/app/.env", `${lines.join("\n")}\n`, { mode: 0o600 });
'

# Jalankan OpenSSH daemon jika tersedia (opsional untuk akses SSH container)
if command -v sshd >/dev/null 2>&1; then
  ssh-keygen -A >/dev/null 2>&1 || true
  /usr/sbin/sshd || echo "[entrypoint] Warning: sshd gagal start, melanjutkan startup aplikasi."
fi

# Jalankan daemon Tailscale di background (fail-safe agar Next.js tetap berjalan)
if command -v tailscaled >/dev/null 2>&1; then
  tailscaled --state=/var/lib/tailscale/tailscaled.state --socket=/var/run/tailscale/tailscaled.sock &
  sleep 2
  if [ -n "$TS_AUTHKEY" ]; then
    tailscale up --timeout=10s --authkey="$TS_AUTHKEY" --hostname="${TS_HOSTNAME:-takmir-financial}" --ssh \
      || echo "[entrypoint] Warning: tailscale up gagal, melanjutkan startup aplikasi."
  else
    echo "[entrypoint] Info: TS_AUTHKEY tidak diset, tailscaled siap untuk autentikasi manual."
  fi
fi

# Jalankan Next.js standalone melalui PM2 di foreground
exec pm2-runtime start ecosystem.config.js --env production
