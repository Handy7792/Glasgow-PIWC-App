#!/usr/bin/env bash
# Server MongoDB: create it once, then keep it running. Idempotent; runs on
# every deploy, before deploy.sh.
#
#  - Container <slug>-mongo on the private network <slug>-net; no port is
#    published, so only containers on that network (the API) can reach it
#  - Data in the Docker volume <slug>-mongo-data: survives deploys and restarts
#  - Admin user "root" (password generated here, kept in state/mongo-root.pw)
#  - App user SERVER_DB_USER with readWrite on SERVER_DB_NAME only; its
#    password follows SERVER_DB_PASSWORD in ENV_VER on every deploy
#  - Daily backup at 03:00 (backup.sh), last 7 days kept
#
# Inputs (env): PROJECT_SLUG
set -euo pipefail
# shellcheck source=db-common.sh
. "$(dirname "$0")/db-common.sh"

if ! db_configured; then
  echo "==> Server database not configured (no SERVER_DB_* in ENV_VER): skipping"
  exit 0
fi
load_db_env

docker network inspect "$DB_NET" >/dev/null 2>&1 || {
  echo "==> Creating private network ${DB_NET}"
  docker network create "$DB_NET" >/dev/null
}

umask 077
if [ -z "$MONGO_ROOT_PASSWORD" ]; then
  MONGO_ROOT_PASSWORD="$(openssl rand -hex 24)"
  echo "$MONGO_ROOT_PASSWORD" > "${STATE}/mongo-root.pw"
fi

# MongoDB 5+ needs a CPU with AVX. The choice is made once and kept, so a
# deploy never changes the database's major version by itself.
if [ ! -f "${STATE}/mongo.image" ]; then
  if grep -qw avx /proc/cpuinfo; then echo "mongo:8" > "${STATE}/mongo.image"
  else echo "mongo:4.4" > "${STATE}/mongo.image"; echo "==> CPU has no AVX: using MongoDB 4.4"; fi
fi
MONGO_IMAGE="$(cat "${STATE}/mongo.image")"

if ! docker inspect "$MONGO_NAME" >/dev/null 2>&1; then
  # WiredTiger cache: about a quarter of RAM, between 0.25 and 1 GB, so the
  # database leaves room for the API and the two Next.js sites.
  MEM_KB="$(awk '/^MemTotal:/ {print $2}' /proc/meminfo)"
  CACHE_GB="$(awk -v kb="$MEM_KB" 'BEGIN { g = kb / 1048576 / 4; if (g < 0.25) g = 0.25; if (g > 1) g = 1; printf "%.2f", g }')"
  echo "==> Starting ${MONGO_NAME} (${MONGO_IMAGE}, cache ${CACHE_GB} GB)"
  docker pull -q "$MONGO_IMAGE" >/dev/null
  printf 'MONGO_INITDB_ROOT_USERNAME=root\nMONGO_INITDB_ROOT_PASSWORD=%s\n' "$MONGO_ROOT_PASSWORD" > "${STATE}/mongo-init.env"
  docker run -d --name "$MONGO_NAME" \
    --network "$DB_NET" \
    --restart unless-stopped \
    --env-file "${STATE}/mongo-init.env" \
    -v "${MONGO_VOLUME}:/data/db" \
    --log-opt max-size=10m --log-opt max-file=3 \
    "$MONGO_IMAGE" --wiredTigerCacheSizeGB "$CACHE_GB" >/dev/null
elif ! mongo_running; then
  echo "==> Starting existing ${MONGO_NAME}"
  docker start "$MONGO_NAME" >/dev/null
fi

docker pull -q "$TOOLS_IMAGE" >/dev/null 2>&1 || docker image inspect "$TOOLS_IMAGE" >/dev/null

printf '==> Waiting for MongoDB '
ROOT_URL="$(root_url)"; export ROOT_URL
for i in $(seq 1 40); do
  if mongo_tool -e ROOT_URL -- sh -c 'mongosh "$ROOT_URL" --quiet --eval "db.adminCommand({ping:1}).ok"' 2>/dev/null | grep -q 1; then
    echo " ready"; break
  fi
  [ "$i" -eq 40 ] && { echo " FAILED"; docker logs --tail 40 "$MONGO_NAME" 2>&1 || true; exit 1; }
  printf '.'; sleep 3
done

# App user: created on first run; password and role re-applied on every deploy.
export SERVER_DB_NAME SERVER_DB_USER SERVER_DB_PASSWORD
mongo_tool -e ROOT_URL -e SERVER_DB_NAME -e SERVER_DB_USER -e SERVER_DB_PASSWORD -- \
  sh -c 'mongosh "$ROOT_URL" --quiet --eval "
    const name = process.env.SERVER_DB_NAME, user = process.env.SERVER_DB_USER;
    const spec = { pwd: process.env.SERVER_DB_PASSWORD, roles: [{ role: \"readWrite\", db: name }] };
    const d = db.getSiblingDB(name);
    if (d.getUser(user)) { d.updateUser(user, spec); print(\"==> App user \" + user + \" updated\"); }
    else { d.createUser(Object.assign({ user: user }, spec)); print(\"==> App user \" + user + \" created\"); }
  "'

# Daily backup.
mkdir -p "$BACKUP_DIR"
CRON_FILE="/etc/cron.d/${PROJECT_SLUG}-db-backup"
CRON_LINE="0 3 * * * root PROJECT_SLUG=${PROJECT_SLUG} ${BASE}/deploy/backup.sh >> /var/log/${PROJECT_SLUG}-db-backup.log 2>&1"
if [ "$(cat "$CRON_FILE" 2>/dev/null)" != "$CRON_LINE" ]; then
  echo "$CRON_LINE" > "$CRON_FILE"; chmod 644 "$CRON_FILE"
  echo "==> Daily database backup scheduled (03:00, ${BACKUP_DIR})"
fi

echo "==> Server database ready: ${SERVER_DB_NAME} on ${MONGO_NAME} (${MONGO_IMAGE}); the API uses: $(db_mode)"
