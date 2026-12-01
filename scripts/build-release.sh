#!/usr/bin/env bash
set -euo pipefail

export PATH="/usr/local/go/bin:$HOME/.cargo/bin:$PATH"
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT_DIR="$ROOT_DIR/server/bin"
mkdir -p "$OUT_DIR"

echo "[1/4] Verifying TypeScript workspace & frontend tests..."
cd "$ROOT_DIR"
npm run typecheck
npm test
npm run build:web

echo "[2/4] Building static Go server binaries (Linux & Windows)..."
cd "$ROOT_DIR/server"
GOTOOLCHAIN=local go test -race ./...
CGO_ENABLED=0 GOOS=linux GOARCH=amd64 GOTOOLCHAIN=local go build -trimpath -ldflags="-s -w" -o "$OUT_DIR/sporeboard-server-linux-amd64" ./cmd/sporeboard
CGO_ENABLED=0 GOOS=windows GOARCH=amd64 GOTOOLCHAIN=local go build -trimpath -ldflags="-s -w" -o "$OUT_DIR/sporeboard-server-windows-amd64.exe" ./cmd/sporeboard

echo "[3/4] Packaging VS Code / Antigravity IDE extension (.vsix)..."
cd "$ROOT_DIR/apps/vscode"
npm run package

echo "[4/4] Checking Tauri 2 native desktop compilation..."
cd "$ROOT_DIR/apps/desktop/src-tauri"
cargo check

echo "Local release artifacts ready:"
ls -lh "$OUT_DIR"/sporeboard-server-* "$ROOT_DIR"/apps/vscode/*.vsix
