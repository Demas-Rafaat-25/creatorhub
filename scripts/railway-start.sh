#!/usr/bin/env bash
set -euo pipefail

# Railway injects PORT. Bind to all interfaces so the platform proxy can reach the app.
exec npm run start -- --hostname 0.0.0.0 --port "${PORT:-3000}"
