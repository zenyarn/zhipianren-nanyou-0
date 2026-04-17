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
