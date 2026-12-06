#!/usr/bin/env bash
# Move the live site from MongoDB Atlas to the server database, in one command:
#   ssh -t root@<server> /opt/church-app/deploy/db-migrate.sh
#
#   1. copies the Atlas database (DATABASE_URL in ENV_VER) into SERVER_DB_NAME
#   2. checks every collection has the same number of documents on both sides
#   3. switches the API to the server database (zero-downtime restart)
#
# Options:
#   --yes       do not ask for confirmation
#   --force     migrate again although it was done before: REPLACES the
#               server data with the Atlas data (a backup is taken first)
#   --rollback  point the API back at Atlas (Atlas data is never changed)
#
# Atlas is only read, never written: it stays as a fallback.
set -euo pipefail
: "${PROJECT_SLUG:=$(basename "$(cd "$(dirname "$0")/.." && pwd)")}"
# shellcheck source=db-common.sh
. "$(dirname "$0")/db-common.sh"

YES=false FORCE=false ROLLBACK=false
for a in "$@"; do
  case "$a" in
    --yes|-y) YES=true ;;
    --force) FORCE=true ;;
    --rollback) ROLLBACK=true ;;
    -h|--help) sed -n '2,15p' "$0"; exit 0 ;;
    *) echo "Unknown option: $a (see --help)" >&2; exit 1 ;;
  esac
done

load_db_env
[ -f "${STATE}/last-deploy.env" ] || { echo "No deploy found yet: push to main first, then run this again." >&2; exit 1; }
# shellcheck disable=SC1091
. "${STATE}/last-deploy.env"

confirm() {
  $YES && return 0
  local ans; read -r -p "$1 Type yes to continue: " ans < /dev/tty
  [ "$ans" = "yes" ] || { echo "Cancelled."; exit 1; }
}

# Restart the API (and the sites, unchanged) with the current env file.
restart_api() {
  echo "==> Restarting the API with zero downtime"
  "${BASE}/deploy/deploy.sh"
}

if $ROLLBACK; then
  confirm "Point the live API back at Atlas? Data written to the server database since the migration stays on the server only."
  echo atlas > "${STATE}/db-mode"
  set_env_value "$ENV_FILE" DATABASE_URL "$ATLAS_URL"
  restart_api
  echo "==> Rolled back: the API uses Atlas again. Run db-migrate.sh --force to migrate again."
  exit 0
fi

mongo_running || { echo "${MONGO_NAME} is not running. Push to main to (re)create it." >&2; exit 1; }

# Source database: the path of the Atlas URL (mongodb[+srv]://.../<db>?...).
SRC_DB="$(printf '%s' "$ATLAS_URL" | sed -E 's#^mongodb(\+srv)?://[^/]*/?##; s#\?.*$##')"
[ -n "$SRC_DB" ] || { echo "DATABASE_URL has no database name (expected .../<name>?...)." >&2; exit 1; }
DST_DB="$SERVER_DB_NAME"

if [ -f "${STATE}/migrated" ] && ! $FORCE; then
  echo "Already migrated on $(cat "${STATE}/migrated"); the live site now writes to the server database."
  echo "Migrating again would replace that data with the older Atlas copy. Use --force if you really mean it."
  exit 1
fi

SRC_URL="$ATLAS_URL"; DST_URL="$(root_url)"
export SRC_URL DST_URL SRC_DB DST_DB

# counts <url-var> <db>: "collection count" per line, sorted.
counts() {
  CNT_URL="${!1}" CNT_DB="$2" mongo_tool -e CNT_URL -e CNT_DB -- sh -c 'mongosh "$CNT_URL" --quiet --eval "
    const d = db.getSiblingDB(process.env.CNT_DB);
    d.getCollectionNames().filter(c => !c.startsWith(\"system.\")).sort()
      .forEach(c => print(c + \" \" + d.getCollection(c).countDocuments({})));
  "'
}

echo "Source:  Atlas database  ${SRC_DB}"
echo "Target:  server database ${DST_DB} (${MONGO_NAME})"
echo "Then:    the live API switches to the server database."
$FORCE && echo "--force: existing server data in ${DST_DB} will be REPLACED (a backup is taken first)."
confirm "Start the migration?"

if [ -n "$(counts DST_URL "$DST_DB")" ]; then
  echo "==> Backing up the current server data first"
  "${BASE}/deploy/backup.sh"
fi

echo "==> Copying ${SRC_DB} -> ${DST_DB} (collections, documents, indexes)"
mongo_tool -e SRC_URL -e DST_URL -e SRC_DB -e DST_DB -- sh -c '
  set -e
  mongodump --uri "$SRC_URL" --archive --quiet |
    mongorestore --uri "$DST_URL" --archive --drop --quiet \
      --nsInclude "$SRC_DB.*" --nsFrom "$SRC_DB.*" --nsTo "$DST_DB.*"
'

echo "==> Checking document counts"
SRC_COUNTS="$(counts SRC_URL "$SRC_DB")"
DST_COUNTS="$(counts DST_URL "$DST_DB")"
LC_ALL=C join -a1 -a2 -e MISSING -o 0,1.2,2.2 <(echo "$SRC_COUNTS" | LC_ALL=C sort) <(echo "$DST_COUNTS" | LC_ALL=C sort) |
  awk 'BEGIN { printf "    %-32s %10s %10s\n", "collection", "atlas", "server" }
       { mark = ($2 == $3) ? "" : "   <-- differs"; printf "    %-32s %10s %10s%s\n", $1, $2, $3, mark }'
if [ "$SRC_COUNTS" != "$DST_COUNTS" ]; then
  echo "!! Counts differ. The live site was NOT switched and still uses Atlas." >&2
  echo "   If someone was using the app during the copy, just run db-migrate.sh --force again." >&2
  exit 1
fi
echo "    all $(echo "$SRC_COUNTS" | grep -c .) collections match"

echo server > "${STATE}/db-mode"
date -Is > "${STATE}/migrated"
set_env_value "$ENV_FILE" DATABASE_URL "$(app_url)"
if ! restart_api; then
  echo "!! The API did not start on the server database; switching back to Atlas" >&2
  echo atlas > "${STATE}/db-mode"; rm -f "${STATE}/migrated"
  set_env_value "$ENV_FILE" DATABASE_URL "$ATLAS_URL"
  restart_api || true
  exit 1
fi

"${BASE}/deploy/backup.sh" || true
echo
echo "==> Done. The live site now uses the server database (${DST_DB})."
echo "    Your PC keeps using Atlas. Daily backups: ${BACKUP_DIR}"
echo "    Undo: ssh -t root@<server> ${BASE}/deploy/db-migrate.sh --rollback"
