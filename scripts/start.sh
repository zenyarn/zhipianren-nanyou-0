#!/bin/bash
set -Eeuo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
COZE_WORKSPACE_PATH="${COZE_WORKSPACE_PATH:-${PROJECT_ROOT}}"

BASE_PORT="${DEPLOY_RUN_PORT:-${PORT:-5000}}"

if [[ ! -d "${COZE_WORKSPACE_PATH}" ]]; then
    echo "Warning: COZE_WORKSPACE_PATH '${COZE_WORKSPACE_PATH}' does not exist, falling back to '${PROJECT_ROOT}'."
    COZE_WORKSPACE_PATH="${PROJECT_ROOT}"
fi

is_port_in_use() {
    local port="$1"
    if command -v ss >/dev/null 2>&1; then
        ss -H -lnt "( sport = :${port} )" 2>/dev/null | grep -q .
        return
    fi

    lsof -iTCP:"${port}" -sTCP:LISTEN >/dev/null 2>&1
}

find_available_port() {
    local port="$1"
    while is_port_in_use "${port}"; do
        port=$((port + 1))
    done

    printf '%s\n' "${port}"
}

start_service() {
    cd "${COZE_WORKSPACE_PATH}"
    local port
    port="$(find_available_port "${BASE_PORT}")"
    echo "Starting HTTP service on port ${port} for deploy..."
    PORT="${port}" node dist/server.js
}

start_service
