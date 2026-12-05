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
