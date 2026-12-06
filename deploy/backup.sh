#!/usr/bin/env bash
# Back up the server database to /opt/<slug>/backups and keep the last 7 days.
# Runs daily from cron (installed by mongo.sh); safe to run by hand:
#   PROJECT_SLUG=church-app /opt/church-app/deploy/backup.sh
#
# Restore a backup (replaces the current data):
#   docker run --rm -i --network church-app-net mongo:8 \
#     mongorestore --uri "mongodb://root:$(cat /opt/church-app/state/mongo-root.pw)@church-app-mongo:27017/?authSource=admin" \
#     --archive --gzip --drop < /opt/church-app/backups/<file>.archive.gz
set -euo pipefail
: "${PROJECT_SLUG:=$(basename "$(cd "$(dirname "$0")/.." && pwd)")}"
# shellcheck source=db-common.sh
. "$(dirname "$0")/db-common.sh"

load_db_env
mongo_running || { echo "$(date -Is) ${MONGO_NAME} is not running; no backup taken" >&2; exit 1; }

mkdir -p "$BACKUP_DIR"; chmod 700 "$BACKUP_DIR"
FILE="${BACKUP_DIR}/${SERVER_DB_NAME}-$(date +%Y%m%d-%H%M%S).archive.gz"
ROOT_URL="$(root_url)"; export ROOT_URL SERVER_DB_NAME
umask 077
if mongo_tool -e ROOT_URL -e SERVER_DB_NAME -- sh -c 'mongodump --uri "$ROOT_URL" --db "$SERVER_DB_NAME" --archive --gzip --quiet' > "${FILE}.part"; then
  mv "${FILE}.part" "$FILE"
  echo "$(date -Is) backup written: ${FILE} ($(du -h "$FILE" | cut -f1))"
else
  rm -f "${FILE}.part"; echo "$(date -Is) backup FAILED" >&2; exit 1
fi

find "$BACKUP_DIR" -name "${SERVER_DB_NAME}-*.archive.gz" -mtime +7 -delete
