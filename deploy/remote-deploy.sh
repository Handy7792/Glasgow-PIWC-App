#!/usr/bin/env bash
# Runs on the server after the code and .env have been uploaded.
# Installs dependencies, builds, restarts the apps, and configures Nginx + SSL.
# Inputs (env): APP_DIR, CERTBOT_EMAIL
set -euo pipefail

: "${APP_DIR:?APP_DIR is required}"
cd "$APP_DIR"
chmod 600 .env

val() { grep -m1 "^$1=" .env | cut -d= -f2- | tr -d '\r'; }
D_CHURCH="$(val DOMAIN_CHURCH_ADMIN)"
D_WWW="$(val DOMAIN_CHURCH_ADMIN_WWW)"
D_SUPER="$(val DOMAIN_SUPER_ADMIN)"
D_API="$(val DOMAIN_API)"
API_PORT="$(val PORT)"; API_PORT="${API_PORT:-5000}"
CHURCH_PORT=3000   # from apps/church-admin/package.json "start"
SUPER_PORT=3001    # from apps/super-admin/package.json "start"

# --- Build -------------------------------------------------------------------
echo "==> Installing dependencies"
npm ci --no-audit --no-fund

echo "==> Building backend, packages and admin sites"
npx turbo run build --filter='!@church/flutter'

# --- Start / restart the apps --------------------------------------------------
echo "==> Restarting apps with PM2"
pm2 startOrReload ecosystem.config.js --update-env
pm2 save >/dev/null

# --- Nginx ---------------------------------------------------------------------
CERT_DIR="/etc/letsencrypt/live/${D_CHURCH}"
SITE=/etc/nginx/sites-available/church-app

proxy() {  # $1 = upstream port
  cat <<EOF
    location / {
        proxy_pass http://127.0.0.1:$1;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 120s;
    }
EOF
}

write_nginx() {
  if [ -f "${CERT_DIR}/fullchain.pem" ]; then
    local SSL="    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    ssl_certificate ${CERT_DIR}/fullchain.pem;
    ssl_certificate_key ${CERT_DIR}/privkey.pem;"
    if [ -f /etc/letsencrypt/options-ssl-nginx.conf ]; then
      SSL="${SSL}
    include /etc/letsencrypt/options-ssl-nginx.conf;"
    else
      SSL="${SSL}
    ssl_protocols TLSv1.2 TLSv1.3;"
    fi
    if [ -f /etc/letsencrypt/ssl-dhparams.pem ]; then
      SSL="${SSL}
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;"
    fi
    cat > "$SITE" <<EOF
# Managed by deploy/remote-deploy.sh: changes here are overwritten.
server {
    listen 80;
    listen [::]:80;
    server_name ${D_CHURCH} ${D_WWW} ${D_SUPER} ${D_API};
    return 301 https://\$host\$request_uri;
}
server {
${SSL}
    server_name ${D_WWW};
    return 301 https://${D_CHURCH}\$request_uri;
}
server {
${SSL}
    server_name ${D_CHURCH};
$(proxy "$CHURCH_PORT")
}
server {
${SSL}
    server_name ${D_SUPER};
$(proxy "$SUPER_PORT")
}
server {
${SSL}
    server_name ${D_API};
    client_max_body_size 100M;
$(proxy "$API_PORT")
}
EOF
  else
    cat > "$SITE" <<EOF
# Managed by deploy/remote-deploy.sh: changes here are overwritten.
# HTTP only until the SSL certificate has been issued.
server {
    listen 80;
    listen [::]:80;
    server_name ${D_CHURCH} ${D_WWW};
$(proxy "$CHURCH_PORT")
}
server {
    listen 80;
    listen [::]:80;
    server_name ${D_SUPER};
$(proxy "$SUPER_PORT")
}
server {
    listen 80;
    listen [::]:80;
    server_name ${D_API};
    client_max_body_size 100M;
$(proxy "$API_PORT")
}
EOF
  fi
  ln -sf "$SITE" /etc/nginx/sites-enabled/church-app
  nginx -t
  systemctl reload nginx || systemctl restart nginx
}

echo "==> Configuring Nginx"
write_nginx

# --- SSL (first deploy only; certbot's timer renews it afterwards) ------------
if [ ! -f "${CERT_DIR}/fullchain.pem" ]; then
  echo "==> Requesting SSL certificate"
  if certbot certonly --nginx --non-interactive --agree-tos \
       -m "${CERTBOT_EMAIL:?CERTBOT_EMAIL is required}" \
       --cert-name "$D_CHURCH" \
       -d "$D_CHURCH" -d "$D_WWW" -d "$D_SUPER" -d "$D_API" \
       --deploy-hook "systemctl reload nginx"; then
    write_nginx
  else
    echo "!! Certificate request failed (check that all 4 domains point to this server)."
    echo "!! Sites stay on plain HTTP; the next deploy will try again."
  fi
fi

# --- Health check -------------------------------------------------------------
echo "==> Checking the apps respond"
ok=true
for port in "$API_PORT" "$CHURCH_PORT" "$SUPER_PORT"; do
  for _ in $(seq 1 30); do
    if curl -s -o /dev/null "http://127.0.0.1:${port}/"; then
      echo "    port ${port}: up"; continue 2
    fi
    sleep 2
  done
  echo "    port ${port}: NOT responding"; ok=false
done
pm2 status
if [ "$ok" != true ]; then
  pm2 logs --lines 40 --nostream || true
  exit 1
fi
echo "==> Deploy finished"
