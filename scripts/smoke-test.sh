#!/usr/bin/env bash
# Post-deploy smoke test:  bash scripts/smoke-test.sh https://your-app.up.railway.app
# Checks the parts of docs/production-checklist.md that can be automated.
# Publishing a post and the Sentry event/replay still have to be checked by hand.
set -euo pipefail

BASE_URL="${1:-${NEXT_PUBLIC_APP_URL:-http://localhost:3000}}"
BASE_URL="${BASE_URL%/}"
EDITOR_EMAIL="${EDITOR_EMAIL:-editor@creatorhub.dev}"
EDITOR_PASSWORD="${EDITOR_PASSWORD:-editor123}"
SLUG="${SLUG:-first-post}"
JAR="$(mktemp)"
trap 'rm -f "$JAR"' EXIT

failures=0
pass() { printf '  PASS  %s\n' "$1"; }
fail() { printf '  FAIL  %s\n' "$1"; failures=$((failures + 1)); }
check() { # check "description" "actual" "expected substring"
  if [[ "$2" == *"$3"* ]]; then pass "$1"; else fail "$1 (got: ${2:-<empty>})"; fi
}

echo "Smoke test against $BASE_URL"

echo "1) Homepage"
status="$(curl -s -o /tmp/smoke-home.html -w '%{http_code}' "$BASE_URL/")"
check "GET / returns 200" "$status" "200"
check "homepage renders the hero image" "$(cat /tmp/smoke-home.html)" "home-hero.jpg"

echo "2) Open Graph tags on /blog/$SLUG"
post_html="$(curl -s "$BASE_URL/blog/$SLUG")"
check "og:title present" "$post_html" 'property="og:title"'
og_image="$(grep -oE 'property="og:image" content="[^"]*"' <<<"$post_html" | head -1 || true)"
check "og:image is an absolute URL" "$og_image" 'content="http'

echo "3) Security headers"
headers="$(curl -sI "$BASE_URL/" | tr -d '\r')"
# header names are case-insensitive, so compare in lower case and show only the relevant line
xfo="$(grep -i '^x-frame-options:' <<<"$headers" || true)"
xcto="$(grep -i '^x-content-type-options:' <<<"$headers" || true)"
check "X-Frame-Options: DENY" "${xfo,,}" "deny"
check "X-Content-Type-Options: nosniff" "${xcto,,}" "nosniff"

echo "4) Sign in as $EDITOR_EMAIL"
csrf="$(curl -s -c "$JAR" "$BASE_URL/api/auth/csrf" | sed -E 's/.*"csrfToken":"([^"]+)".*/\1/')"
curl -s -o /dev/null -b "$JAR" -c "$JAR" -X POST "$BASE_URL/api/auth/callback/credentials" \
  --data-urlencode "csrfToken=$csrf" \
  --data-urlencode "email=$EDITOR_EMAIL" \
  --data-urlencode "password=$EDITOR_PASSWORD"
session="$(curl -s -b "$JAR" "$BASE_URL/api/auth/session")"
check "session belongs to the editor" "$session" "$EDITOR_EMAIL"
check "session carries the EDITOR role" "$session" '"role":"EDITOR"'

echo "5) Route protection"
check "/dashboard/posts is reachable when signed in" \
  "$(curl -s -o /dev/null -w '%{http_code}' -b "$JAR" "$BASE_URL/dashboard/posts")" "200"
admin_hop="$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' -b "$JAR" "$BASE_URL/admin")"
check "/admin redirects a non-ADMIN to /dashboard" "$admin_hop" "/dashboard"
anon_hop="$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' "$BASE_URL/dashboard")"
check "/dashboard redirects anonymous visitors to sign-in" "$anon_hop" "/api/auth/signin"

echo
if ((failures > 0)); then
  echo "$failures check(s) FAILED"
  exit 1
fi
echo "All automated smoke checks passed."
