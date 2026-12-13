#!/usr/bin/env bash
# Shared Nginx helpers. Source this file; it defines functions only.
# Needs env: PROJECT_SLUG DOMAIN API_SUBDOMAIN ADMIN_SUBDOMAIN HAS_API HAS_ADMIN HAS_WEB
#
# Layout:
#   /etc/nginx/conf.d/<slug>-upstreams.conf  which container (blue/green) is live
#                                            (written by deploy.sh on every swap)
#   /etc/nginx/sites-available/<slug>        server blocks per domain
#                                            (written here; HTTPS once a cert exists)

SLUG_ID="${PROJECT_SLUG//-/_}"
SITE_FILE="/etc/nginx/sites-available/${PROJECT_SLUG}"
UPSTREAM_FILE="/etc/nginx/conf.d/${PROJECT_SLUG}-upstreams.conf"
CERT_DIR="/etc/letsencrypt/live/${DOMAIN}"
ACME_ROOT="/var/www/letsencrypt"

WEB_HOST="${DOMAIN}"
WWW_HOST="www.${DOMAIN}"
ADMIN_HOST="${ADMIN_SUBDOMAIN}.${DOMAIN}"
API_HOST="${API_SUBDOMAIN}.${DOMAIN}"

# Every hostname that should be on the certificate, in a stable order.
all_hosts() {
  [ "${HAS_WEB}" = "true" ] && echo "${WEB_HOST} ${WWW_HOST}"
  [ "${HAS_ADMIN}" = "true" ] && echo "${ADMIN_HOST}"
  [ "${HAS_API}" = "true" ] && echo "${API_HOST}"
  true
}

# The folder Let's Encrypt downloads its check files from. Nginx (www-data)
# must be able to read it, whatever umask the deploy shell has: certbot copies
# this folder's permissions onto the files it creates.
prepare_acme_root() {
  mkdir -p "${ACME_ROOT}/.well-known/acme-challenge"
  chmod 755 /var/www "${ACME_ROOT}" "${ACME_ROOT}/.well-known" "${ACME_ROOT}/.well-known/acme-challenge"
}

cert_exists() { [ -f "${CERT_DIR}/fullchain.pem" ] && [ -f "${CERT_DIR}/privkey.pem" ]; }

# Nginx 1.25.1+ wants "http2 on;"; older versions only know "listen ... http2".
_nginx_has_http2_directive() {
  local v; v="$(nginx -v 2>&1 | grep -oE '[0-9]+\.[0-9]+\.[0-9]+' | head -n 1)"
  [ -n "$v" ] && [ "$(printf '%s\n1.25.1\n' "$v" | sort -V | head -n 1)" = "1.25.1" ]
}

_ssl_block() {
  if _nginx_has_http2_directive; then
    echo "    listen 443 ssl;"
    echo "    listen [::]:443 ssl;"
    echo "    http2 on;"
  else
    echo "    listen 443 ssl http2;"
    echo "    listen [::]:443 ssl http2;"
  fi
  echo "    ssl_certificate ${CERT_DIR}/fullchain.pem;"
  echo "    ssl_certificate_key ${CERT_DIR}/privkey.pem;"
  if [ -f /etc/letsencrypt/options-ssl-nginx.conf ]; then
    echo "    include /etc/letsencrypt/options-ssl-nginx.conf;"
  else
    echo "    ssl_protocols TLSv1.2 TLSv1.3;"
  fi
  [ -f /etc/letsencrypt/ssl-dhparams.pem ] && echo "    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;"
  true
}

_proxy_block() {  # $1 = upstream name, $2 = max body size
  cat <<EOF
    client_max_body_size $2;
    location / {
        proxy_pass http://$1;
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

_acme_location() {
  echo "    location ^~ /.well-known/acme-challenge/ { root ${ACME_ROOT}; default_type text/plain; }"
}

# _site_server <server_names> <upstream> <body_size>
_site_server() {
  if cert_exists; then
    echo "server {"; _ssl_block; echo "    server_name $1;"; _proxy_block "$2" "$3"; echo "}"
  else
    echo "server {"
    echo "    listen 80;"; echo "    listen [::]:80;"
    echo "    server_name $1;"
    _acme_location
    _proxy_block "$2" "$3"
    echo "}"
  fi
}

write_site() {
  prepare_acme_root
  {
    echo "# Managed by deploy/nginx.sh: changes here are overwritten on deploy."
    if cert_exists; then
      echo "server {"
      echo "    listen 80;"; echo "    listen [::]:80;"
      echo "    server_name $(all_hosts | tr '\n' ' ');"
      _acme_location
      echo "    location / { return 301 https://\$host\$request_uri; }"
      echo "}"
      if [ "${HAS_WEB}" = "true" ]; then
        echo "server {"; _ssl_block; echo "    server_name ${WWW_HOST};"
        echo "    return 301 https://${WEB_HOST}\$request_uri;"; echo "}"
      fi
    fi
    [ "${HAS_WEB}" = "true" ] && _site_server "$( cert_exists && echo "${WEB_HOST}" || echo "${WEB_HOST} ${WWW_HOST}")" "${SLUG_ID}_web" 25M
    [ "${HAS_ADMIN}" = "true" ] && _site_server "${ADMIN_HOST}" "${SLUG_ID}_admin" 25M
    [ "${HAS_API}" = "true" ] && _site_server "${API_HOST}" "${SLUG_ID}_api" 100M
    true
  } > "${SITE_FILE}"
  ln -sf "${SITE_FILE}" "/etc/nginx/sites-enabled/${PROJECT_SLUG}"
}

reload_nginx() {
  nginx -t
  systemctl reload nginx || systemctl restart nginx
}
