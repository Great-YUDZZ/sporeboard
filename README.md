# Sporeboard

Whiteboard kolaboratif open source (AGPL-3.0) yang bisa di-host sendiri di laptop pemilik koloni, berjalan lintas platform (Web, Windows, Linux, Android, VS Code, dan Antigravity IDE), serta mendukung kolaborasi manusia bersama AI agent termasuk komunikasi antar AI agent lewat protokol MCP.

## Ringkasan Arsitektur

- **Frontend kanvas bersama (`packages/board`)**: React, TypeScript, Vite, React Flow, Yjs, dan IndexedDB (`y-indexeddb`) untuk kerja offline-first.
- **Konstanta dan tipe bersama (`packages/shared`)**: Identitas aplikasi terpusat (`APP_NAME`), istilah domain, dan kontrak data klien-server.
- **Klien aplikasi**:
  - `apps/web`: Aplikasi web Vite + React.
  - `apps/desktop`: Pembungkus Tauri 2 untuk Windows, Linux, dan Android (termasuk background sync WorkManager).
  - `apps/vscode`: Ekstensi webview untuk VS Code dan Antigravity IDE.
- **Server tunggal (`server/`)**: Go single binary dengan SQLite, penyimpanan file di balik interface `FileStore`, sinkronisasi realtime, hak akses koloni, dan endpoint `/mcp` untuk AI agent.

## Struktur Direktori

```text
sporeboard/
  packages/
    shared/         # Konstanta identitas, tipe data, dan kontrak protokol bersama
    board/          # Mesin kanvas bersama (ItemKind registry, panah hifa, cursor spora)
  apps/
    web/            # Aplikasi web utama
    desktop/        # Target Tauri 2 (Windows, Linux, Android)
    vscode/         # Ekstensi webview untuk VS Code & Antigravity IDE
  server/           # Server Go single binary (HTTP API, WebSocket, SQLite, MCP)
  docs/             # Dokumentasi lisensi dependensi dan catatan publik
```

## Menjalankan Uji Dasar

```bash
# Verifikasi workspace JavaScript/TypeScript
npm install
npm run typecheck

# Verifikasi server Go
cd server && go test ./...
```

## Lisensi

Proyek ini dilisensikan di bawah **GNU Affero General Public License v3.0 (AGPL-3.0)**. Lihat berkas [LICENSE](LICENSE) untuk ketentuan lengkap. Versi modifikasi yang dijalankan melalui jaringan wajib menyediakan tautan kode sumbernya kepada pengguna.
