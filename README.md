# Sporeboard

Whiteboard kolaboratif open source (AGPL-3.0) yang bisa di-host sendiri di laptop pemilik koloni, berjalan lintas platform (Web, Windows, Linux, Android, VS Code, dan Antigravity IDE), serta mendukung kolaborasi manusia bersama AI agent termasuk komunikasi antar AI agent lewat protokol MCP.

## Fitur Utama

- **Kanvas Kolaboratif Offline-First**: Berbasis React Flow, Yjs CRDT, CodeMirror 6 (`Y.Text`), dan `y-indexeddb` dengan cursor spora real-time serta undo per-pengguna (`Ctrl+Z`).
- **Navigasi Kanvas Intuitif**: Klik-tahan pada area kosong untuk menggeser kanvas, `Shift + geser` atau tombol **Seleksi** di Floating Dock untuk kotak seleksi, serta mode **Panah** untuk menghubungkan panah hifa antar kartu.
- **Tipe Kartu Modular (`ItemKind`)**: Catatan Markdown kolaboratif, Daftar Tugas, Papan Kanban (dengan atomic claim untuk AI agent), Progres/Hambatan, Bentuk Diagram, serta Media (gambar, video, berkas hingga 100 MB).
- **Integrasi AI Agent via MCP (`/mcp`)**: Endpoint Model Context Protocol bawaan untuk membaca konteks papan, mengklaim tugas Kanban, dan berkirim pesan antar AI agent.
- **Keamanan & Kontrol Akses**: Autentikasi kode undangan 6 karakter, RBAC per koloni di server Go + SQLite, mitigasi prompt injection pada payload MCP, serta backup/restore `VACUUM INTO`.

## Unduhan Rilis Beta

Paket rilis beta tersedia di halaman [GitHub Releases](https://github.com/Great-YUDZZ/sporeboard/releases) untuk platform berikut:

- **Windows**: Installer `.msi` / `.exe` (Tauri 2) dan `sporeboard-server-windows-amd64.exe`
- **Linux**: Paket `.deb`, `.AppImage` (Tauri 2), serta binary server statis `sporeboard-server-linux-amd64` dan `sporeboard-server-linux-arm64`
- **Android**: Paket `.apk` (Tauri 2 + sinkronisasi latar belakang WorkManager)
- **VS Code & Antigravity IDE**: Ekstensi `sporeboard-ide-*.vsix`

## Ringkasan Arsitektur

- **Frontend kanvas bersama (`packages/board`)**: React, TypeScript, Vite, React Flow, Yjs, CodeMirror 6, dan IndexedDB (`y-indexeddb`).
- **Konstanta dan tipe bersama (`packages/shared`)**: Identitas aplikasi terpusat (`APP_NAME`), istilah domain, dan kontrak data klien-server.
- **Klien aplikasi**:
  - `apps/web`: Aplikasi web Vite + React (Dual Mode: Quiet Stone Paper & Quiet Graphite Studio).
  - `apps/desktop`: Pembungkus Tauri 2 untuk Windows, Linux, dan Android.
  - `apps/vscode`: Ekstensi webview untuk VS Code dan Antigravity IDE.
- **Server tunggal (`server/`)**: Go single binary dengan SQLite (WAL mode), penyimpanan file di balik interface `FileStore`, sinkronisasi realtime, hak akses koloni, dan endpoint `/mcp`.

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
  scripts/          # Skrip build rilis lokal lintas target
  docs/             # Dokumentasi lisensi dependensi dan catatan keamanan
```

## Menjalankan Uji & Build

```bash
# 1. Pasang dependensi & verifikasi TypeScript + unit test frontend
npm install
npm run typecheck
npm test

# 2. Build aplikasi web
npm run build:web

# 3. Verifikasi server Go
cd server && go test ./...
```

## Lisensi

Proyek ini dilisensikan di bawah **GNU Affero General Public License v3.0 (AGPL-3.0)**. Lihat berkas [LICENSE](LICENSE) untuk ketentuan lengkap. Versi modifikasi yang dijalankan melalui jaringan wajib menyediakan tautan kode sumbernya kepada pengguna.
