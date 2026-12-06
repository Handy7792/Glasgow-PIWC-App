#!/usr/bin/env bash
# Blue/green zero-downtime deploy.
#
# For each service: start the new image in the idle colour next to the live one,
# wait until it is healthy, then point Nginx at it and retire the old colour.
# If any new container fails its health check, every new container is removed
# and the live version keeps serving: a failed deploy causes no downtime.
#
# Inputs (env): PROJECT_SLUG REGISTRY IMAGE_TAG ENV_FILE DOMAIN API_SUBDOMAIN
#               ADMIN_SUBDOMAIN HAS_API HAS_ADMIN HAS_WEB
set -euo pipefail

for v in PROJECT_SLUG REGISTRY IMAGE_TAG ENV_FILE DOMAIN; do
  [ -n "${!v:-}" ] || { echo "Missing required env: $v" >&2; exit 1; }
done
: "${API_SUBDOMAIN:=api}" "${ADMIN_SUBDOMAIN:=admin}"
: "${HAS_API:=false}" "${HAS_ADMIN:=false}" "${HAS_WEB:=false}"

BASE="/opt/${PROJECT_SLUG}"
STATE="${BASE}/state"
mkdir -p "$STATE"
# shellcheck source=nginx.sh
source "${BASE}/deploy/nginx.sh"

# service -> container port, health path, host ports (blue green)
container_port() { case "$1" in api) echo 5000 ;; *) echo 3000 ;; esac; }
health_path()    { case "$1" in api) echo /health/live ;; *) echo / ;; esac; }
host_port() {  # $1 service, $2 colour
  local base; case "$1" in api) base=5100 ;; web) base=3100 ;; admin) base=3200 ;; esac
  [ "$2" = "blue" ] && echo $((base + 1)) || echo $((base + 2))
}

SERVICES=()
[ "$HAS_API" = "true" ] && SERVICES+=(api)
[ "$HAS_WEB" = "true" ] && SERVICES+=(web)
[ "$HAS_ADMIN" = "true" ] && SERVICES+=(admin)
[ "${#SERVICES[@]}" -gt 0 ] || { echo "No services to deploy." >&2; exit 1; }

declare -A OLD NEW
STARTED=()

rollback() {
  echo "!! Deploy failed: removing new containers; the live version keeps serving."
  for c in "${STARTED[@]}"; do docker rm -f "$c" >/dev/null 2>&1 || true; done
}
trap 'rollback' ERR

# --- 1. Start the new colour for every service -------------------------------
for svc in "${SERVICES[@]}"; do
  live="$(cat "${STATE}/${svc}.colour" 2>/dev/null || echo none)"
  next="blue"; [ "$live" = "blue" ] && next="green"
  OLD[$svc]="$live"; NEW[$svc]="$next"

  image="${REGISTRY}-${svc}:${IMAGE_TAG}"
  name="${PROJECT_SLUG}-${svc}-${next}"
  port="$(host_port "$svc" "$next")"

  echo "==> ${svc}: live=${live}, starting ${next} on 127.0.0.1:${port} (${IMAGE_TAG})"
  # A re-run from db-migrate.sh has no registry login: use the local copy.
  docker pull -q "$image" >/dev/null 2>&1 || docker image inspect "$image" >/dev/null
  docker rm -f "$name" >/dev/null 2>&1 || true

  extra=()
  [ "$svc" = "api" ] && extra+=(-v "${PROJECT_SLUG}-uploads:/app/apps/backend/uploads")
  # The API joins the private network that the server database lives on.
  if [ "$svc" = "api" ] && docker network inspect "${PROJECT_SLUG}-net" >/dev/null 2>&1; then
    extra+=(--network "${PROJECT_SLUG}-net")
  fi

  # PORT is set per container: the shared .env has PORT=5000 (the backend's
  # port), which would otherwise make the Next.js sites listen on 5000 too.
  # A -e flag takes priority over --env-file.
  docker run -d --name "$name" \
    --restart unless-stopped \
    --env-file "$ENV_FILE" \
    -e APP_VERSION="$IMAGE_TAG" \
    -e PORT="$(container_port "$svc")" \
    -p "127.0.0.1:${port}:$(container_port "$svc")" \
    --log-opt max-size=10m --log-opt max-file=3 \
    "${extra[@]}" \
    "$image" >/dev/null
  STARTED+=("$name")
done

# --- 2. Wait until every new container is healthy -----------------------------
for svc in "${SERVICES[@]}"; do
  name="${PROJECT_SLUG}-${svc}-${NEW[$svc]}"
  url="http://127.0.0.1:$(host_port "$svc" "${NEW[$svc]}")$(health_path "$svc")"
  printf '==> waiting for %s ' "$name"
  healthy=false
  for _ in $(seq 1 60); do
    if [ "$(docker inspect -f '{{.State.Running}}' "$name" 2>/dev/null)" != "true" ]; then break; fi
    code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "$url" || true)"
    if [ -n "$code" ] && [ "$code" != "000" ] && [ "$code" -lt 500 ]; then healthy=true; break; fi
    printf '.'; sleep 3
  done
  if [ "$healthy" != true ]; then
    echo " FAILED"
    docker logs --tail 60 "$name" 2>&1 || true
    false   # triggers rollback
  fi
  echo " healthy"
done

# --- 3. Switch Nginx to the new colour -----------------------------------------
echo "==> Switching Nginx to the new containers"
{
  echo "# Managed by deploy/deploy.sh: the live colour of each service."
  for svc in "${SERVICES[@]}"; do
    echo "upstream ${SLUG_ID}_${svc} { server 127.0.0.1:$(host_port "$svc" "${NEW[$svc]}"); }"
  done
} > "${UPSTREAM_FILE}.new"
cp -f "${UPSTREAM_FILE}" "${UPSTREAM_FILE}.bak" 2>/dev/null || true
mv -f "${UPSTREAM_FILE}.new" "${UPSTREAM_FILE}"
write_site
if ! reload_nginx; then
  echo "!! Nginx rejected the new config; restoring the previous one"
  if [ -f "${UPSTREAM_FILE}.bak" ]; then mv -f "${UPSTREAM_FILE}.bak" "${UPSTREAM_FILE}"; else rm -f "${UPSTREAM_FILE}"; fi
  nginx -t && systemctl reload nginx || true
  false
fi
trap - ERR

for svc in "${SERVICES[@]}"; do echo "${NEW[$svc]}" > "${STATE}/${svc}.colour"; done

# Remember this deploy so db-migrate.sh can restart the same version.
( umask 077
  for v in PROJECT_SLUG REGISTRY IMAGE_TAG ENV_FILE DOMAIN API_SUBDOMAIN ADMIN_SUBDOMAIN HAS_API HAS_ADMIN HAS_WEB; do
    printf 'export %s=%q
' "$v" "${!v}"
  done ) > "${STATE}/last-deploy.env"

# --- 4. Let in-flight requests finish, then retire the old colour -------------
sleep 15
for svc in "${SERVICES[@]}"; do
  if [ "${OLD[$svc]}" != "none" ] && [ "${OLD[$svc]}" != "${NEW[$svc]}" ]; then
    docker rm -f "${PROJECT_SLUG}-${svc}-${OLD[$svc]}" >/dev/null 2>&1 || true
    echo "==> ${svc}: retired ${OLD[$svc]}"
  fi
done

# --- One-time migration from the earlier PM2 setup -----------------------------
if command -v pm2 >/dev/null 2>&1 && pm2 jlist 2>/dev/null | grep -q '"name"'; then
  echo "==> Stopping the old PM2 apps (now replaced by containers)"
  pm2 delete church-backend church-admin super-admin >/dev/null 2>&1 || true
  pm2 save --force >/dev/null 2>&1 || true
fi

docker ps --filter "name=${PROJECT_SLUG}-" --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'
echo "==> Deploy finished: ${IMAGE_TAG}"
