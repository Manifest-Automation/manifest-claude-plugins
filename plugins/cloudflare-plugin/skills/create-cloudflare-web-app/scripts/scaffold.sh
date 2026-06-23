#!/usr/bin/env bash
# Scaffold a new Cloudflare web app (Astro static + Pages Functions + D1 + cron Worker).
# Lays down the exact directory layout and config/boilerplate, substituting the
# project name. Does NOT run npm/wrangler/D1 — those need auth + judgment and are
# documented as follow-up steps (printed at the end and in SKILL.md).
#
# Usage: scaffold.sh <project-name> [target-dir]
set -euo pipefail

NAME="${1:-}"
if [ -z "$NAME" ]; then
  echo "usage: scaffold.sh <project-name> [target-dir]" >&2
  exit 1
fi
TARGET="${2:-$NAME}"
ASSETS="$(cd "$(dirname "${BASH_SOURCE[0]}")/../assets" && pwd)"

if [ -e "$TARGET" ] && [ -n "$(ls -A "$TARGET" 2>/dev/null)" ]; then
  echo "error: target '$TARGET' already exists and is not empty" >&2
  exit 1
fi

mkdir -p \
  "$TARGET/site/functions/api/items" \
  "$TARGET/site/functions/lib" \
  "$TARGET/site/src/pages" \
  "$TARGET/site/public" \
  "$TARGET/site/migrations" \
  "$TARGET/sync-worker"

# copy an asset to a destination, substituting __PROJECT_NAME__
sub() { sed "s/__PROJECT_NAME__/$NAME/g" "$ASSETS/$1" > "$TARGET/$2"; }

sub site-wrangler.toml   site/wrangler.toml
sub site-package.json    site/package.json
sub astro.config.mjs     site/astro.config.mjs
sub dev.vars.example     site/.dev.vars.example
sub index.astro          site/src/pages/index.astro
sub lib-core.js          site/functions/lib/core.js
sub function-hello.js    site/functions/api/hello.js
sub function-item.js     "site/functions/api/items/[id].js"
sub migration-0001.sql   site/migrations/0001_init.sql
sub worker-wrangler.toml sync-worker/wrangler.toml
sub worker-index.js      sync-worker/index.js
sub gitignore            .gitignore

cat <<EOF

Scaffolded '$NAME' into $TARGET/

Layout:
  $TARGET/site/                 Astro static frontend + Pages Functions API
  $TARGET/site/functions/api/   file-routed endpoints (hello.js, items/[id].js)
  $TARGET/site/functions/lib/   shared logic (core.js) — imported by BOTH surfaces
  $TARGET/sync-worker/          cron Worker (imports ../site/functions/lib/core.js)

Next steps (need auth / are interactive — run them yourself):
  1. cd $TARGET/site && npm install
  2. wrangler login                 # FIRST: unset CLOUDFLARE_API_TOKEN if your shell exports one
  3. wrangler d1 create $NAME-db    # paste the printed database_id over __DATABASE_ID__
                                    # in BOTH site/wrangler.toml and sync-worker/wrangler.toml
  4. wrangler d1 execute $NAME-db --remote --file=migrations/0001_init.sql -y
     wrangler d1 execute $NAME-db --local  --file=migrations/0001_init.sql -y
  5. npm run build && npx wrangler pages dev dist/   # local dev (binds a LOCAL D1 copy)
  6. npm run deploy                                  # deploy Pages + Functions
  7. cd ../sync-worker && npx wrangler deploy        # deploy the cron Worker
EOF
