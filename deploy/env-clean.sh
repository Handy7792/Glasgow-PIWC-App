#!/usr/bin/env bash
# Turn the raw ENV_VER file into the env file the containers receive.
#   env-clean.sh <raw.env> <cleaned.env>
#
#  - Drops comments, blank lines and Windows line endings
#  - Drops deploy-only keys (server login, domains, slug, ...)
#  - Applies PROD_<NAME>=value overrides as <NAME>=value
#  - Forces NODE_ENV=production
#  - Strips surrounding quotes (docker --env-file would keep them literally)
#  - Keeps the LAST value when a key appears more than once
set -euo pipefail

RAW="${1:?usage: env-clean.sh <raw.env> <cleaned.env>}"
OUT="${2:?usage: env-clean.sh <raw.env> <cleaned.env>}"

umask 077
tr -d '\r' < "$RAW" | awk '
  /^[[:space:]]*#/ || /^[[:space:]]*$/ { next }
  {
    eq = index($0, "=")
    if (eq == 0) next
    key = substr($0, 1, eq - 1); val = substr($0, eq + 1)
    gsub(/^[[:space:]]+|[[:space:]]+$/, "", key)
    sub(/^export[[:space:]]+/, "", key)
    if (key !~ /^[A-Za-z_][A-Za-z0-9_]*$/) next

    # strip one pair of matching surrounding quotes
    if (val ~ /^".*"$/ || val ~ /^\047.*\047$/) val = substr(val, 2, length(val) - 2)

    # deploy-only keys never reach the app
    if (key ~ /^(SERVER_|DEPLOY_)/) next
    if (key ~ /^(DOMAIN|DOMAIN_.*|PROJECT_SLUG|API_SUBDOMAIN|ADMIN_SUBDOMAIN|CERTBOT_EMAIL)$/) next

    if (key ~ /^PROD_/) { prod[substr(key, 6)] = val; next }

    if (!(key in seen)) order[++n] = key
    seen[key] = 1; vals[key] = val
  }
  END {
    for (k in prod) { if (!(k in seen)) order[++n] = k; seen[k] = 1; vals[k] = prod[k] }
    vals["NODE_ENV"] = "production"; if (!("NODE_ENV" in seen)) order[++n] = "NODE_ENV"
    for (i = 1; i <= n; i++) print order[i] "=" vals[order[i]]
  }
' > "$OUT"

echo "==> Wrote $(wc -l < "$OUT") variables to ${OUT} (deploy-only keys removed)"

# --- Server database ------------------------------------------------------------
# SERVER_DB_* never reach the app (dropped above as SERVER_ keys). They go to
# state/db.env for mongo.sh, backup.sh and db-migrate.sh, together with the
# Atlas URL (the migration source). Once the data is migrated (state/db-mode =
# server) the app's DATABASE_URL points at the server database instead.
STATE="$(cd "$(dirname "$OUT")" && pwd)/state"
mkdir -p "$STATE"
raw_get() { tr -d '\r' < "$RAW" | grep -E "^[[:space:]]*$1=" | tail -n 1 | cut -d= -f2- | sed -E "s/^[\"'](.*)[\"']$/\1/" || true; }
DB_NAME="$(raw_get SERVER_DB_NAME)"; DB_USER="$(raw_get SERVER_DB_USER)"; DB_PASS="$(raw_get SERVER_DB_PASSWORD)"

if [ -z "$DB_NAME" ] || [ -z "$DB_USER" ] || [ -z "$DB_PASS" ]; then
  echo "==> SERVER_DB_NAME/USER/PASSWORD not all set: the server database is skipped; the app uses DATABASE_URL"
  rm -f "${STATE}/db.env"
  exit 0
fi
for v in "$DB_NAME" "$DB_USER" "$DB_PASS"; do
  if ! [[ "$v" =~ ^[A-Za-z0-9_-]+$ ]]; then
    echo "SERVER_DB_NAME, SERVER_DB_USER and SERVER_DB_PASSWORD may contain only letters, numbers, - and _" >&2
    exit 1
  fi
done

ATLAS_URL="$(grep -E '^DATABASE_URL=' "$OUT" | tail -n 1 | cut -d= -f2-)"
{
  echo "SERVER_DB_NAME=${DB_NAME}"
  echo "SERVER_DB_USER=${DB_USER}"
  echo "SERVER_DB_PASSWORD=${DB_PASS}"
  printf 'ATLAS_URL=%q\n' "$ATLAS_URL"
} > "${STATE}/db.env"

if [ "$(cat "${STATE}/db-mode" 2>/dev/null)" = "server" ]; then
  PROJECT_SLUG="$(basename "$(dirname "$STATE")")"; DEPLOY_BASE="$(dirname "$STATE")"
  # shellcheck source=db-common.sh
  . "$(dirname "$0")/db-common.sh"
  load_db_env
  set_env_value "$OUT" DATABASE_URL "$(app_url)"
  echo "==> App uses the server database (${DB_NAME})"
else
  echo "==> App uses Atlas (DATABASE_URL); server database ready for migration"
fi
