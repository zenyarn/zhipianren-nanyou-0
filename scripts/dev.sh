#!/bin/bash
set -Eeuo pipefail

COZE_WORKSPACE_PATH="${COZE_WORKSPACE_PATH:-$(pwd)}"
BASE_PORT="${PORT:-5000}"


cd "${COZE_WORKSPACE_PATH}"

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

PORT="$(find_available_port "${BASE_PORT}")"
echo "Starting HTTP service on port ${PORT} for dev..."

PORT=$PORT pnpm tsx watch src/server.ts
