#!/bin/sh
set -e

echo "→ Running database migrations…"
npm run migrate

# Adds any missing staff, positions, departments and products. Create-only, so app edits survive. RUN_SEED=false skips it.
if [ "$RUN_SEED" = "true" ]; then
  echo "→ Seeding staff, positions, departments and products…"
  node dist/db/seed.js || echo "→ Seeding failed; starting anyway. Check the log above."
fi

echo "→ Starting MyBizPush Dev Space API…"
exec node dist/index.js
