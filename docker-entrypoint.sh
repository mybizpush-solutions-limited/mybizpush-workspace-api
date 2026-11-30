#!/bin/sh
set -e

echo "→ Running database migrations…"
npm run migrate

# One-off: set RUN_SEED=true for a single start to load the staff list, then turn it off again.
if [ "$RUN_SEED" = "true" ]; then
  echo "→ Seeding staff, positions, departments and products…"
  node dist/db/seed.js
fi

echo "→ Starting MyBizPush Dev Space API…"
exec node dist/index.js
