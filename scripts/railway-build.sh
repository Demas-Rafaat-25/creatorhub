#!/usr/bin/env bash
set -euo pipefail # Halt the build if any command fails

echo "==> Generating Prisma Client..."
npx prisma generate

echo "==> Deploying Database Migrations..."
# Railway's private network (*.railway.internal) does not exist during builds, so a migration
# started here would fail with "can't reach database". In that case the same migration runs in
# the pre-deploy command (see railway.toml), where the private network is available.
if [[ "${DATABASE_URL:-}" == *".railway.internal"* ]]; then
  echo "    DATABASE_URL uses Railway's private network (not reachable during builds)."
  echo "    Skipping here: 'prisma migrate deploy' runs in the pre-deploy command instead."
else
  npx prisma migrate deploy
fi

echo "==> Building Next.js Application..."
npm run build
