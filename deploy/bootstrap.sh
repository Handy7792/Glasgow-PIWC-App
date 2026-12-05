#!/usr/bin/env bash
# Server self-bootstrap. Idempotent: every step is skipped when already done.
# Expects Ubuntu/Debian and root.
# Inputs (env): PROJECT_SLUG
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive

: "${PROJECT_SLUG:?PROJECT_SLUG is required}"
BASE="/opt/${PROJECT_SLUG}"

missing() { ! command -v "$1" >/dev/null 2>&1; }

if missing apt-get; then
  echo "This script expects an Ubuntu/Debian server (apt-get not found)." >&2
  exit 1
fi

# --- System packages -----------------------------------------------------------
if missing nginx || missing certbot || missing curl || missing ufw || missing openssl; then
  echo "==> Installing Nginx, Certbot, firewall tools"
  apt-get update -y
  apt-get install -y nginx certbot python3-certbot-nginx curl ufw openssl ca-certificates
fi

# --- Docker ------------------------------------------------------------------
if missing docker; then
  echo "==> Installing Docker"
  curl -fsSL https://get.docker.com | sh
fi
systemctl enable --now docker >/dev/null 2>&1 || true

# --- Swap (keeps a small VPS stable when several containers start) ----------
if ! swapon --show | grep -q .; then
  echo "==> Adding 2G swap"
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile >/dev/null
  swapon /swapfile
  grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

# --- Firewall: only SSH and web traffic in -----------------------------------
# Containers publish on 127.0.0.1 only, so Docker's own iptables rules do not
# expose them; Nginx is the single public entry point.
SSH_PORT="$(ss -tlnp 2>/dev/null | awk '/sshd/ {split($4,a,":"); print a[length(a)]; exit}')"
SSH_PORT="${SSH_PORT:-22}"
if ! ufw status | grep -q "Status: active"; then
  echo "==> Enabling firewall (SSH on ${SSH_PORT})"
  ufw allow "${SSH_PORT}/tcp"
  ufw allow 'Nginx Full'
  ufw --force enable
fi

# --- Nginx: remove the stock welcome site --------------------------------------
rm -f /etc/nginx/sites-enabled/default
systemctl enable --now nginx >/dev/null 2>&1 || true

# --- Docker housekeeping: drop images older than a week, keep disk in check ---
docker image prune -af --filter "until=168h" >/dev/null 2>&1 || true

mkdir -p "${BASE}/deploy" "${BASE}/state"
echo "==> Server ready: $(docker --version), $(nginx -v 2>&1)"
