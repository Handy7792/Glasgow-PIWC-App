#!/usr/bin/env bash
# One-time server setup. Safe to run on every deploy: each step is skipped
# when it is already done. Expects Ubuntu/Debian and root.
# Inputs (env): APP_DIR, SSH_PORT
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive

: "${APP_DIR:?APP_DIR is required}"
SSH_PORT="${SSH_PORT:-22}"

missing() { ! command -v "$1" >/dev/null 2>&1; }

if missing apt-get; then
  echo "This script expects an Ubuntu/Debian server (apt-get not found)." >&2
  exit 1
fi

# --- System packages -------------------------------------------------------
if missing rsync || missing nginx || missing certbot || missing curl || missing ufw; then
  echo "==> Installing system packages"
  apt-get update -y
  apt-get install -y rsync nginx certbot python3-certbot-nginx curl ufw
fi

# --- Node.js 22 ------------------------------------------------------------
if missing node || [ "$(node -v | sed 's/^v//; s/\..*//')" -lt 22 ]; then
  echo "==> Installing Node.js 22"
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi

# --- PM2 (keeps the apps running and restarts them on reboot) -------------
if missing pm2; then
  echo "==> Installing PM2"
  npm install -g pm2
  pm2 startup systemd -u root --hp /root >/dev/null
fi

# --- Swap (Next.js builds need more memory than small VPS plans have) ------
if ! swapon --show | grep -q .; then
  echo "==> Adding 2G swap"
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile >/dev/null
  swapon /swapfile
  grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

# --- Firewall: only SSH and web traffic in --------------------------------
# App ports 3000/3001/5000 stay closed to the internet; Nginx proxies to them.
if ! ufw status | grep -q "Status: active"; then
  echo "==> Enabling firewall"
  ufw allow "${SSH_PORT}/tcp"
  ufw allow 'Nginx Full'
  ufw --force enable
fi

# --- Nginx: remove the stock welcome site ----------------------------------
rm -f /etc/nginx/sites-enabled/default

mkdir -p "$APP_DIR"
echo "==> Server ready: node $(node -v), pm2 $(pm2 -v), $(nginx -v 2>&1)"
