#!/usr/bin/env bash
# Let's Encrypt certificate for every enabled hostname. Idempotent:
#  - certificate already covers all hostnames -> nothing to do
#  - missing, or a hostname was added         -> issue/expand it, switch Nginx to HTTPS
# Renewal is automatic (certbot's systemd timer); Nginx reloads after renewal.
#
# Inputs (env): PROJECT_SLUG DOMAIN CERTBOT_EMAIL API_SUBDOMAIN ADMIN_SUBDOMAIN
#               HAS_API HAS_ADMIN HAS_WEB
set -euo pipefail

: "${PROJECT_SLUG:?PROJECT_SLUG is required}" "${DOMAIN:?DOMAIN is required}"
: "${API_SUBDOMAIN:=api}" "${ADMIN_SUBDOMAIN:=admin}"
: "${HAS_API:=false}" "${HAS_ADMIN:=false}" "${HAS_WEB:=false}"
: "${CERTBOT_EMAIL:=admin@${DOMAIN}}"

# shellcheck source=nginx.sh
source "/opt/${PROJECT_SLUG}/deploy/nginx.sh"

read -r -a HOSTS <<< "$(all_hosts | tr '\n' ' ')"
[ "${#HOSTS[@]}" -gt 0 ] || { echo "No hostnames to secure."; exit 0; }

covered=true
if cert_exists; then
  SANS="$(openssl x509 -in "${CERT_DIR}/fullchain.pem" -noout -ext subjectAltName 2>/dev/null || true)"
  for h in "${HOSTS[@]}"; do
    grep -q "DNS:${h}\b" <<< "$SANS" || { covered=false; echo "==> Certificate is missing ${h}"; }
  done
else
  covered=false
fi

if [ "$covered" = true ]; then
  echo "==> Certificate already covers: ${HOSTS[*]}"
else
  echo "==> Requesting certificate for: ${HOSTS[*]}"
  # Port 80 must serve the ACME challenge folder before certbot runs.
  write_site && reload_nginx

  # Check that Nginx can serve a file from the challenge folder before asking
  # Let's Encrypt, so a permission problem shows up clearly here.
  probe="deploy-check-$$"
  probe_file="${ACME_ROOT}/.well-known/acme-challenge/${probe}"
  echo ok > "${probe_file}"; chmod 644 "${probe_file}"
  for h in "${HOSTS[@]}"; do
    code="$(curl -s -o /dev/null -w '%{http_code}' -H "Host: ${h}" "http://127.0.0.1/.well-known/acme-challenge/${probe}" || true)"
    echo "==> Challenge folder check for ${h}: HTTP ${code}"
    if [ "${code}" != "200" ]; then
      echo "!! Nginx cannot serve ${probe_file} for ${h}. Folder permissions:"
      namei -l "${probe_file}" || ls -ld /var/www "${ACME_ROOT}" "${ACME_ROOT}/.well-known" "${ACME_ROOT}/.well-known/acme-challenge"
    fi
  done
  rm -f "${probe_file}"
  args=()
  for h in "${HOSTS[@]}"; do args+=(-d "$h"); done
  certbot certonly --webroot -w "${ACME_ROOT}" \
    --cert-name "${DOMAIN}" --expand \
    --non-interactive --agree-tos -m "${CERTBOT_EMAIL}" \
    --deploy-hook "systemctl reload nginx" \
    "${args[@]}"
fi

# (Re)write the site so it uses HTTPS now that the certificate exists.
write_site
reload_nginx
echo "==> HTTPS active for: ${HOSTS[*]}"
