# Sporeboard

Whiteboard kolaboratif open source (AGPL-3.0) yang berjalan otomatis di perangkat pemilik koloni maupun server mandiri, mendukung lintas platform (Windows, Linux, Android, Web, serta ekstensi VS Code dan Antigravity IDE), dan dirancang untuk kolaborasi manusia bersama AI agent lewat protokol MCP.

Lihat riwayat pembaruan lengkap di [CHANGELOG.md](CHANGELOG.md).

---

## Unduh Sporeboard (`v0.3.1-beta`)

Untuk pengguna laptop/PC biasa, cukup unduh dan pasang aplikasi desktop sesuai sistem operasi. Server lokal sudah dibundel dan otomatis menyala saat aplikasi dibuka tanpa perlu terminal.

| Platform | Paket Unduhan | Keterangan |
| :--- | :--- | :--- |
| **Windows (64-bit)** | [Sporeboard_0.3.1_x64-setup.exe](https://github.com/Great-YUDZZ/sporeboard/releases/download/v0.3.1-beta/Sporeboard_0.3.1_x64-setup.exe) / [Sporeboard_0.3.1_x64_en-US.msi](https://github.com/Great-YUDZZ/sporeboard/releases/download/v0.3.1-beta/Sporeboard_0.3.1_x64_en-US.msi) | Installer desktop (server lokal otomatis aktif) |
| **Linux (Ubuntu / Debian)** | [Sporeboard_0.3.1_amd64.deb](https://github.com/Great-YUDZZ/sporeboard/releases/download/v0.3.1-beta/Sporeboard_0.3.1_amd64.deb) | Paket `.deb` (server lokal otomatis aktif) |
| **Linux (Portable)** | [Sporeboard_0.3.1_amd64.AppImage](https://github.com/Great-YUDZZ/sporeboard/releases/download/v0.3.1-beta/Sporeboard_0.3.1_amd64.AppImage) | Jalankan langsung tanpa install (`chmod +x`) |
| **Android** | [app-universal-release-unsigned.apk](https://github.com/Great-YUDZZ/sporeboard/releases/download/v0.3.1-beta/app-universal-release-unsigned.apk) | Aplikasi klien Android + sinkronisasi latar belakang |
| **VS Code & Antigravity IDE** | [sporeboard-ide-0.3.1.vsix](https://github.com/Great-YUDZZ/sporeboard/releases/download/v0.3.1-beta/sporeboard-ide-0.3.1.vsix) | Ekstensi webview kanvas + generator config MCP |

Seluruh rilis dan daftar aset juga tersedia di halaman [GitHub Releases](https://github.com/Great-YUDZZ/sporeboard/releases/tag/v0.3.1-beta).

### Server Mandiri (Opsional untuk VPS / Self-Host 24 Jam)

Pengguna desktop tidak perlu mengunduh berkas di bawah ini. Binary headless ini hanya untuk pengguna yang ingin menghosting Sporeboard di VPS, Raspberry Pi, atau server kantor lewat terminal (Web UI sudah tertanam di dalamnya):

- **Linux x86_64**: [sporeboard-server-linux-amd64](https://github.com/Great-YUDZZ/sporeboard/releases/download/v0.3.1-beta/sporeboard-server-linux-amd64)
- **Linux ARM64**: [sporeboard-server-linux-arm64](https://github.com/Great-YUDZZ/sporeboard/releases/download/v0.3.1-beta/sporeboard-server-linux-arm64)
- **Windows x86_64**: [sporeboard-server-windows-amd64.exe](https://github.com/Great-YUDZZ/sporeboard/releases/download/v0.3.1-beta/sporeboard-server-windows-amd64.exe)

---

## Fitur Utama

- **Siap Pakai Tanpa Setup Server Manual**: Aplikasi desktop otomatis menyalakan sidecar server Go di port kosong, mendeteksi IP Wi-Fi/LAN untuk tautan undangan browser, serta menyediakan tombol opsional **Bagikan ke Internet** (Cloudflare Quick Tunnel auto-unduh dan Tailscale).
- **Kanvas Kolaboratif Offline-First**: Berbasis React Flow, Yjs CRDT, CodeMirror 6 (`Y.Text`), dan `y-indexeddb` dengan cursor spora real-time serta undo per-pengguna (`Ctrl+Z`).
- **Interaksi Kanvas Intuitif**:
  - Tarik kartu dari seluruh area badan atau header untuk menggeser; klik ganda untuk mengedit teks atau judul.
  - Panah hifa 4 sisi bebas (`atas`, `kanan`, `bawah`, `kiri`) dengan preview live mengikuti kursor, tombol **Hapus** / `Delete`, serta 2 titik pegangan untuk memindahkan pangkal atau ujung panah.
- **Tipe Kartu Modular (`ItemKind`)**:
  - Catatan Markdown kolaboratif, Daftar Kerja, Progres/Hambatan, Bentuk Diagram.
  - **Kanban Manusia dan AI Agent**: Drag-and-drop tugas antar kolom atau klik tombol pindah cepat; AI agent tetap memakai klaim atomik di SQLite dan maksimal memindahkan tugas sampai tahap Tinjau.
  - **Media & Pratinjau Dokumen Inline**: Foto dan video tampil murni tanpa card pembungkus, sedangkan berkas `.docx`, `.xlsx` (multi-sheet), `.csv`, `.txt`/`.md`, dan `.pdf` dapat dilihat isinya langsung di dalam kanvas.
- **Integrasi AI Agent via MCP (`/mcp`)**: Endpoint Model Context Protocol bawaan untuk membaca konteks papan, mengklaim tugas Kanban, dan berkirim pesan antar AI agent.
- **Keamanan & Kontrol Akses**: Autentikasi kode undangan 6 karakter, RBAC per koloni di server Go + SQLite, sanitasi HTML dokumen, mitigasi prompt injection pada payload MCP, serta backup/restore `VACUUM INTO`.

## Ringkasan Arsitektur

- **Frontend kanvas bersama (`packages/board`)**: React, TypeScript, Vite, React Flow, Yjs, CodeMirror 6, IndexedDB (`y-indexeddb`), `mammoth`, dan `read-excel-file`.
- **Konstanta dan tipe bersama (`packages/shared`)**: Identitas aplikasi terpusat (`APP_NAME`), istilah domain, dan kontrak data klien-server.
- **Klien aplikasi**:
  - `apps/web`: Aplikasi web Vite + React (Dual Mode: Quiet Stone Paper & Quiet Graphite Studio).
  - `apps/desktop`: Pembungkus Tauri 2 untuk Windows, Linux (dengan sidecar otomatis), dan Android.
  - `apps/vscode`: Ekstensi webview untuk VS Code dan Antigravity IDE.
- **Server tunggal (`server/`)**: Go single binary dengan SQLite (WAL mode), Web UI tertanam (`-tags embedweb`), penyimpanan file di balik interface `FileStore`, sinkronisasi realtime, hak akses koloni, dan endpoint `/mcp`.

## Struktur Direktori

```text
sporeboard/
├── packages/
│   ├── shared/                           # Konstanta identitas, tipe data, dan kontrak protokol
│   └── board/                            # Mesin kanvas bersama (React Flow, Yjs, ItemKind)
│       └── src/
│           ├── canvas/                   # SporeCanvas, BoardContext, FloatingDock, nodeReconcile
│           ├── components/               # NodeHandles (4 sisi), VotePill
│           ├── edges/                    # HyphaEdge, HyphaConnectionLine (preview live)
│           ├── editor/                   # CollaborativeNoteEditor (CodeMirror 6 + Y.Text)
│           ├── items/                    # NoteNode, TodoNode, KanbanNode, ProgressNode, ShapeNode, MediaNode
│           ├── media/                    # chunkUploader, documentPreview (.docx, .xlsx, .csv, .pdf)
│           ├── panel/                    # DeletedItemsPanel, DiscussionPanel, AgentChatPanel
│           ├── presence/                 # usePresence, SporeCursors, LocalCustomCursor, CursorColorCustomizer
│           ├── sync/                     # BoardSyncProvider, tauriBridge
│           └── yjs/                      # SporeBoardDoc dan Y.UndoManager
├── apps/
│   ├── web/                              # Lapisan Antarmuka Web (Vite + React + TypeScript)
│   │   ├── vite.config.ts
│   │   └── src/
│   │       ├── App.tsx
│   │       ├── lib/                      # api, storage, desktopBridge, inviteParser
│   │       ├── screens/                  # JoinColonyScreen, ColonyWorkspaceScreen, BoardRoomScreen
│   │       └── components/               # Empat boundary states (Skeleton, Empty, Error, Toast)
│   ├── desktop/                          # Pembungkus Native Tauri 2 (Linux, Windows, Android)
│   │   ├── android/                      # Proyek Android dan background sync WorkManager
│   │   └── src-tauri/
│   │       ├── Cargo.toml
│   │       ├── tauri.conf.json
│   │       └── src/
│   │           ├── main.rs
│   │           ├── lib.rs                # IPC Tauri, System Tray, dan lifecycle desktop
│   │           ├── sidecar.rs            # Manajer auto-start server Go dan pencarian port
│   │           └── tunnel.rs             # Cloudflare Quick Tunnel (auto-unduh) dan Tailscale
│   └── vscode/                           # Ekstensi Webview untuk VS Code dan Antigravity IDE
├── server/                               # Server Go Single Binary (HTTP, WebSocket, SQLite, MCP)
│   ├── cmd/
│   │   └── sporeboard/                   # Entrypoint server dan CLI (recover-owner, backup, restore)
│   └── internal/
│       ├── api/                          # REST API koloni, papan, RBAC, upload, dan kontrol lokal
│       ├── auth/                         # Kode undangan 6 karakter, token hash SHA-256, rate limiter
│       ├── backup/                       # Backup VACUUM INTO, restore SHA-256, dan cleanup file
│       ├── config/                       # Env config, CORS/Origin, dan deteksi IP LAN otomatis
│       ├── db/                           # Skema SQLite WAL dan migrasi
│       ├── filestore/                    # Interface FileStore dan penyimpanan blob SHA-256
│       ├── integration/                  # Uji simulasi beban 10 client WebSocket + 2 AI agent
│       ├── mcp/                          # Server MCP (/mcp), Kanban atomic claim, dan agent chat
│       ├── sync/                         # Hub CRDT Yjs berbasis Deln0r/ygo
│       └── webui/                        # Web UI tertanam (-tags embedweb)
├── scripts/
│   └── build-release.sh                  # Skrip build rilis lokal lintas target
├── docs/
│   ├── LICENSE_AUDIT.md                  # Daftar audit kecocokan lisensi AGPL-3.0
│   └── SECURITY.md                       # Catatan arsitektur dan audit keamanan
├── AGENTS.md                             # Panduan kerja kontributor dan AI coding agent
├── CHANGELOG.md                          # Riwayat perubahan per versi rilis
└── LICENSE                               # Lisensi GNU Affero General Public License v3.0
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
cd server && go test -race ./...
```

## Lisensi

Proyek ini dilisensikan di bawah **GNU Affero General Public License v3.0 (AGPL-3.0)**. Lihat berkas [LICENSE](LICENSE) untuk ketentuan lengkap. Versi modifikasi yang dijalankan melalui jaringan wajib menyediakan tautan kode sumbernya kepada pengguna.
