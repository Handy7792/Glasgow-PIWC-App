#!/usr/bin/env bash
# Bring the old app's data (PIWC Stoneyburn: members, sermons, events, giving,
# prayer, groups, notification devices, ...) into the live site, in one command:
#   ssh -t root@<server> /opt/church-app/deploy/db-import-old.sh
#
#   1. copies the old app's database on Atlas (default "test") into a staging
#      database on the server, and checks every collection's document count
#   2. links every record to PIWC Stoneyburn, makes the church's own account
#      its church admin (same password as before) and keeps media uploaded on
#      the new site (the logo)
#   3. backs up the live data, replaces it with the staging copy, checks the
#      counts again and restarts the API
#
# The old database is only read: the old app keeps working until it is retired.
# Each run REPLACES what the new site holds with a fresh copy of the old data,
# so run it again right before the new app is released to pick up the latest.
#
# Options:
#   --from <db>  old database name on the Atlas cluster (default: test)
#   --yes        do not ask for confirmation
set -euo pipefail
: "${PROJECT_SLUG:=$(basename "$(cd "$(dirname "$0")/.." && pwd)")}"
# shellcheck source=db-common.sh
. "$(dirname "$0")/db-common.sh"

FROM=test YES=false
while [ "$#" -gt 0 ]; do
  case "$1" in
    --from) FROM="${2:-}"; shift ;;
    --yes|-y) YES=true ;;
    -h|--help) sed -n '2,20p' "$0"; exit 0 ;;
    *) echo "Unknown option: $1 (see --help)" >&2; exit 1 ;;
  esac
  shift
done
[[ "$FROM" =~ ^[A-Za-z0-9_-]+$ ]] || { echo "--from needs a database name" >&2; exit 1; }

load_db_env
[ -f "${STATE}/last-deploy.env" ] || { echo "No deploy found yet: push to main first." >&2; exit 1; }
# shellcheck disable=SC1091
. "${STATE}/last-deploy.env"
[ "$(db_mode)" = server ] || { echo "The live site does not use the server database yet: run db-migrate.sh first." >&2; exit 1; }
mongo_running || { echo "${MONGO_NAME} is not running. Push to main to (re)create it." >&2; exit 1; }

DST_DB="$SERVER_DB_NAME"
STAGE_DB="${DST_DB}-import"
# Same Atlas cluster and user as DATABASE_URL, other database.
SRC_URL="$(printf '%s' "$ATLAS_URL" | sed -E "s#^(mongodb(\+srv)?://[^/?]*)/?[^?]*#\1/${FROM}#")"
DST_URL="$(root_url)"
CHURCH_ADMIN_EMAIL="$(sed -n 's/^CHURCH_ADMIN_EMAIL=//p' "$ENV_FILE" | tail -1 | tr -d "\"'\r")"
IMPORT_DB="$STAGE_DB" LIVE_DB="$DST_DB"
export SRC_URL DST_URL FROM STAGE_DB DST_DB CHURCH_ADMIN_EMAIL IMPORT_DB LIVE_DB

# same_counts <label-a> <counts-a> <label-b> <counts-b>: prints the table, fails if any differ.
same_counts() {
  LC_ALL=C join -a1 -a2 -e MISSING -o 0,1.2,2.2 <(echo "$2" | LC_ALL=C sort) <(echo "$4" | LC_ALL=C sort) |
    awk -v a="$1" -v b="$3" 'BEGIN { printf "    %-32s %10s %10s\n", "collection", a, b }
         { mark = ($2 == $3) ? "" : "   <-- differs"; printf "    %-32s %10s %10s%s\n", $1, $2, $3, mark }'
  [ "$(echo "$2" | LC_ALL=C sort)" = "$(echo "$4" | LC_ALL=C sort)" ]
}

echo "Source:  old app database ${FROM} on Atlas (only read)"
echo "Target:  live server database ${DST_DB}: its current data is REPLACED (a backup is taken first)"
[ -n "$CHURCH_ADMIN_EMAIL" ] && echo "Church admin: ${CHURCH_ADMIN_EMAIL}"
if ! $YES; then
  read -r -p "Start the import? Type yes to continue: " ans < /dev/tty
  [ "$ans" = "yes" ] || { echo "Cancelled."; exit 1; }
fi

# 1. Copy into staging. The old app is live, so a write during the copy can
#    make the counts differ: copy again (up to 3 times).
for try in 1 2 3; do
  echo "==> Copying ${FROM} -> ${STAGE_DB} (attempt ${try})"
  mongo_tool -e SRC_URL -e DST_URL -e FROM -e STAGE_DB -- sh -c '
    set -e
    mongodump --uri "$SRC_URL" --archive --quiet |
      mongorestore --uri "$DST_URL" --archive --drop --quiet \
        --nsInclude "$FROM.*" --nsFrom "$FROM.*" --nsTo "$STAGE_DB.*"
  '
  echo "==> Checking document counts"
  SRC_COUNTS="$(counts SRC_URL "$FROM")"
  STAGE_COUNTS="$(counts DST_URL "$STAGE_DB")"
  if same_counts old "$SRC_COUNTS" staging "$STAGE_COUNTS"; then break; fi
  [ "$try" = 3 ] && { echo "!! Counts still differ after 3 copies. Nothing on the live site was changed." >&2; exit 1; }
  echo "    someone was using the old app during the copy; copying again"
done

# 2. Link everything to the church, set up the church admin, keep new media.
echo "==> Preparing the data for PIWC Stoneyburn"
mongo_tool -v "${BASE}/deploy/db-import-old.js:/import-fix.js:ro" \
  -e DST_URL -e IMPORT_DB -e LIVE_DB -e CHURCH_ADMIN_EMAIL -- \
  sh -c 'mongosh "$DST_URL" --quiet --file /import-fix.js'

# 3. Replace the live data.
echo "==> Backing up the current live data"
"${BASE}/deploy/backup.sh"
echo "==> Replacing ${DST_DB} with the imported data"
STAGE_COUNTS="$(counts DST_URL "$STAGE_DB")"
mongo_tool -e DST_URL -e STAGE_DB -e DST_DB -- sh -c '
  set -e
  mongodump --uri "$DST_URL" --db "$STAGE_DB" --archive --quiet |
    mongorestore --uri "$DST_URL" --archive --drop --quiet \
      --nsInclude "$STAGE_DB.*" --nsFrom "$STAGE_DB.*" --nsTo "$DST_DB.*"
'
LIVE_COUNTS="$(counts DST_URL "$DST_DB")"
if ! same_counts staging "$STAGE_COUNTS" live "$LIVE_COUNTS"; then
  echo "!! The live copy does not match. Restore the backup from ${BACKUP_DIR} (see backup.sh)." >&2
  exit 1
fi
mongo_tool -e DST_URL -e STAGE_DB -- sh -c \
  'mongosh "$DST_URL" --quiet --eval "db.getSiblingDB(process.env.STAGE_DB).dropDatabase()" >/dev/null'

# The API caches the church id, and its start-up checks create the super admin.
echo "==> Restarting the API with zero downtime"
"${BASE}/deploy/deploy.sh"
"${BASE}/deploy/backup.sh" || true

echo
echo "==> Done. The live site now has the old app's data under PIWC Stoneyburn."
echo "    Backup taken before the import: ${BACKUP_DIR}"
echo "    The old app still works on its own database until you retire it."
