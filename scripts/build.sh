#!/bin/bash
set -Eeuo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
COZE_WORKSPACE_PATH="${COZE_WORKSPACE_PATH:-${PROJECT_ROOT}}"

if [[ ! -d "${COZE_WORKSPACE_PATH}" ]]; then
  echo "Warning: COZE_WORKSPACE_PATH '${COZE_WORKSPACE_PATH}' does not exist, falling back to '${PROJECT_ROOT}'."
  COZE_WORKSPACE_PATH="${PROJECT_ROOT}"
fi

cd "${COZE_WORKSPACE_PATH}"

echo "Installing dependencies..."
pnpm install --prefer-frozen-lockfile --prefer-offline --loglevel debug --reporter=append-only

echo "Building the Next.js project..."
pnpm next build

if [[ "${VERCEL:-}" == "1" ]]; then
  echo "Vercel environment detected, skipping custom server bundle."
else
  echo "Bundling server with tsup..."
  pnpm exec tsup src/server.ts --format cjs --platform node --target node20 --outDir dist --no-splitting --no-minify
fi

echo "Build completed successfully!"
