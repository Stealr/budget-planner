#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

case "${1:-}" in
  frontend)
    npm ci --no-audit --no-fund
    npm run lint
    npm run format:check
    npm test
    npm run build
    ;;
  backend)
    cd backend
    bash ./gradlew --no-daemon clean check bootJar
    ;;
  *)
    echo 'Usage: bash scripts/ci.sh frontend|backend' >&2
    exit 2
    ;;
esac
