#!/usr/bin/env bash
set -euo pipefail

export PATH="/usr/local/go/bin:$HOME/.cargo/bin:$PATH"
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT_DIR="$ROOT_DIR/server/bin"
mkdir -p "$OUT_DIR"

echo "[1/4] Verifying TypeScript workspace, frontend tests & web bundle..."
cd "$ROOT_DIR"
npm run typecheck
npm test
npm run build:web

rm -rf "$ROOT_DIR/server/internal/webui/dist"
cp -r "$ROOT_DIR/apps/web/dist" "$ROOT_DIR/server/internal/webui/dist"

echo "[2/4] Building static Go server binaries with embedded Web UI (Linux & Windows)..."
cd "$ROOT_DIR/server"
GOTOOLCHAIN=local go test -race ./...
CGO_ENABLED=0 GOOS=linux GOARCH=amd64 GOTOOLCHAIN=local go build -tags embedweb -trimpath -ldflags="-s -w" -o "$OUT_DIR/sporeboard-server-linux-amd64" ./cmd/sporeboard
CGO_ENABLED=0 GOOS=windows GOARCH=amd64 GOTOOLCHAIN=local go build -tags embedweb -trimpath -ldflags="-s -w" -o "$OUT_DIR/sporeboard-server-windows-amd64.exe" ./cmd/sporeboard

mkdir -p "$ROOT_DIR/apps/desktop/src-tauri/binaries"
cp "$OUT_DIR/sporeboard-server-linux-amd64" "$ROOT_DIR/apps/desktop/src-tauri/binaries/sporeboard-server-x86_64-unknown-linux-gnu"
cp "$OUT_DIR/sporeboard-server-windows-amd64.exe" "$ROOT_DIR/apps/desktop/src-tauri/binaries/sporeboard-server-x86_64-pc-windows-msvc.exe"
chmod +x "$ROOT_DIR/apps/desktop/src-tauri/binaries/sporeboard-server-x86_64-unknown-linux-gnu"

echo "[3/4] Packaging VS Code / Antigravity IDE extension (.vsix)..."
cd "$ROOT_DIR/apps/vscode"
npm run package

echo "[4/4] Checking Tauri 2 native desktop compilation..."
cd "$ROOT_DIR/apps/desktop/src-tauri"
cargo check

echo "Local release artifacts ready:"
ls -lh "$OUT_DIR"/sporeboard-server-* "$ROOT_DIR"/apps/vscode/*.vsix
