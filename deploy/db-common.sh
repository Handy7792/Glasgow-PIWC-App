#!/usr/bin/env bash
# Shared helpers for the server's MongoDB. Source this file; it defines
# variables and functions only.
# Needs env: PROJECT_SLUG
#
# Files in /opt/<slug>/state (all chmod 600, root only):
#   db.env          SERVER_DB_NAME/USER/PASSWORD and ATLAS_URL, refreshed on every deploy
#   mongo-root.pw   MongoDB admin password, generated once on the server
#   mongo.image     MongoDB image chosen at first start (mongo:8, or mongo:4.4 without AVX)
#   db-mode         "server" once data is migrated; otherwise the API uses Atlas
#   migrated        timestamp of the last migration
#   last-deploy.env settings of the last deploy, so a migration can restart the API

: "${PROJECT_SLUG:?PROJECT_SLUG is required}"
BASE="${DEPLOY_BASE:-/opt/${PROJECT_SLUG}}"
STATE="${BASE}/state"
BACKUP_DIR="${BASE}/backups"
DB_NET="${PROJECT_SLUG}-net"
MONGO_NAME="${PROJECT_SLUG}-mongo"
MONGO_VOLUME="${PROJECT_SLUG}-mongo-data"
# Client tools (mongosh, mongodump, mongorestore) need no AVX, so the tools
# image is always the current one, whatever image the server runs.
TOOLS_IMAGE="mongo:8"

db_configured() { [ -f "${STATE}/db.env" ]; }

load_db_env() {
  db_configured || { echo "Server database is not configured (SERVER_DB_* missing from ENV_VER)." >&2; return 1; }
  # shellcheck disable=SC1091
  set -a; . "${STATE}/db.env"; set +a
  MONGO_ROOT_PASSWORD="$(cat "${STATE}/mongo-root.pw" 2>/dev/null || true)"
}

db_mode() { cat "${STATE}/db-mode" 2>/dev/null || echo atlas; }

# Connection strings, valid inside the private Docker network only.
app_url()  { echo "mongodb://${SERVER_DB_USER}:${SERVER_DB_PASSWORD}@${MONGO_NAME}:27017/${SERVER_DB_NAME}?authSource=${SERVER_DB_NAME}"; }
root_url() { echo "mongodb://root:${MONGO_ROOT_PASSWORD}@${MONGO_NAME}:27017/?authSource=admin"; }

mongo_running() { [ "$(docker inspect -f '{{.State.Running}}' "$MONGO_NAME" 2>/dev/null)" = "true" ]; }

# mongo_tool [docker run options...] -- <command...>
# Runs a MongoDB client tool in a throwaway container on the private network.
# Secrets go in as -e NAME (taken from this shell's environment), never on
# the command line.
mongo_tool() {
  local opts=()
  while [ "$#" -gt 0 ] && [ "$1" != "--" ]; do opts+=("$1"); shift; done
  shift
  docker run --rm --network "$DB_NET" "${opts[@]}" "$TOOLS_IMAGE" "$@"
}

# counts <url-var> <db>: "collection count" per line, sorted.
counts() {
  CNT_URL="${!1}" CNT_DB="$2" mongo_tool -e CNT_URL -e CNT_DB -- sh -c 'mongosh "$CNT_URL" --quiet --eval "
    const d = db.getSiblingDB(process.env.CNT_DB);
    d.getCollectionNames().filter(c => !c.startsWith(\"system.\")).sort()
      .forEach(c => print(c + \" \" + d.getCollection(c).countDocuments({})));
  "'
}

# Set KEY=value in an env file (the value may contain any character).
set_env_value() {  # $1 file, $2 key, $3 value
  local tmp; tmp="$(mktemp)"
  K="$2" V="$3" awk -F= 'BEGIN { k = ENVIRON["K"]; v = ENVIRON["V"]; done = 0 }
    $1 == k { print k "=" v; done = 1; next } { print }
    END { if (!done) print k "=" v }' "$1" > "$tmp"
  cat "$tmp" > "$1"; rm -f "$tmp"
}
