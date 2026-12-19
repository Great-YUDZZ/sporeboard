<div align="center">
  <img src="apps/desktop/src-tauri/icons/128x128.png" alt="Logo Sporeboard" width="96" height="96" />
  <h1>Sporeboard</h1>
  <p>
    Whiteboard kolaboratif open source (AGPL-3.0) yang berjalan otomatis di perangkat pemilik koloni maupun server mandiri, mendukung lintas platform (Windows, Linux, Android, Web, serta ekstensi VS Code dan Antigravity IDE), dan dirancang untuk kolaborasi manusia bersama AI agent lewat protokol MCP.
  </p>

  <p>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-AGPL--3.0-26684E?style=flat-square" alt="AGPL-3.0" /></a>
    <a href="https://react.dev"><img src="https://img.shields.io/badge/React-19-171715?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19" /></a>
    <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" /></a>
    <a href="https://vite.dev"><img src="https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" /></a>
    <a href="https://reactflow.dev"><img src="https://img.shields.io/badge/React_Flow-12-FF0072?style=flat-square" alt="React Flow 12" /></a>
    <a href="https://docs.yjs.dev"><img src="https://img.shields.io/badge/Yjs-CRDT-52B788?style=flat-square" alt="Yjs CRDT" /></a>
    <a href="https://codemirror.net"><img src="https://img.shields.io/badge/CodeMirror-6-D30707?style=flat-square" alt="CodeMirror 6" /></a>
    <a href="https://go.dev"><img src="https://img.shields.io/badge/Go-1.23.4-00ADD8?style=flat-square&logo=go&logoColor=white" alt="Go 1.23" /></a>
    <a href="https://sqlite.org"><img src="https://img.shields.io/badge/SQLite-WAL-003B57?style=flat-square&logo=sqlite&logoColor=white" alt="SQLite WAL" /></a>
    <a href="https://modelcontextprotocol.io"><img src="https://img.shields.io/badge/MCP-Go_SDK-26684E?style=flat-square" alt="Model Context Protocol" /></a>
    <a href="https://v2.tauri.app"><img src="https://img.shields.io/badge/Tauri-2-FFC131?style=flat-square&logo=tauri&logoColor=171715" alt="Tauri 2" /></a>
    <a href="https://code.visualstudio.com/api/extension-guides/webview"><img src="https://img.shields.io/badge/VS_Code-Webview-007ACC?style=flat-square&logo=visualstudiocode&logoColor=white" alt="VS Code Webview" /></a>
  </p>
</div>

Lihat riwayat pembaruan lengkap di [CHANGELOG.md](CHANGELOG.md).

---

## Unduh Sporeboard (`v1.4.0`)

Untuk pengguna laptop/PC biasa, cukup unduh dan pasang aplikasi desktop sesuai sistem operasi. Server lokal sudah dibundel dan otomatis menyala saat aplikasi dibuka tanpa perlu terminal.

| Platform | Paket Unduhan | Keterangan |
| :--- | :--- | :--- |
| **Windows (64-bit)** | [Sporeboard_1.4.0_x64-setup.exe](https://github.com/Great-YUDZZ/sporeboard/releases/download/v1.4.0/Sporeboard_1.4.0_x64-setup.exe) / [Sporeboard_1.4.0_x64_en-US.msi](https://github.com/Great-YUDZZ/sporeboard/releases/download/v1.4.0/Sporeboard_1.4.0_x64_en-US.msi) | Installer desktop (server lokal otomatis aktif) |
| **Linux (Ubuntu / Debian)** | [Sporeboard_1.4.0_amd64.deb](https://github.com/Great-YUDZZ/sporeboard/releases/download/v1.4.0/Sporeboard_1.4.0_amd64.deb) | Paket `.deb` (server lokal otomatis aktif) |
| **Linux (Portable)** | [Sporeboard_1.4.0_amd64.AppImage](https://github.com/Great-YUDZZ/sporeboard/releases/download/v1.4.0/Sporeboard_1.4.0_amd64.AppImage) | Jalankan langsung tanpa install (`chmod +x`) |
| **Android** | [Sporeboard_1.4.0_android.apk](https://github.com/Great-YUDZZ/sporeboard/releases/download/v1.4.0/Sporeboard_1.4.0_android.apk) | Aplikasi klien Android + sinkronisasi latar belakang |
| **VS Code & Antigravity IDE** | [sporeboard-ide-1.4.0.vsix](https://github.com/Great-YUDZZ/sporeboard/releases/download/v1.4.0/sporeboard-ide-1.4.0.vsix) | Ekstensi webview kanvas + generator config MCP |

Seluruh rilis dan daftar aset juga tersedia di halaman [GitHub Releases](https://github.com/Great-YUDZZ/sporeboard/releases/tag/v1.4.0).

### Server Mandiri (Opsional untuk VPS / Self-Host 24 Jam)

Pengguna desktop tidak perlu mengunduh berkas di bawah ini. Binary headless ini hanya untuk pengguna yang ingin menghosting Sporeboard di VPS, Raspberry Pi, atau server kantor lewat terminal (Web UI sudah tertanam di dalamnya):

- **Linux x86_64**: [sporeboard-server-linux-amd64](https://github.com/Great-YUDZZ/sporeboard/releases/download/v1.4.0/sporeboard-server-linux-amd64)
- **Linux ARM64**: [sporeboard-server-linux-arm64](https://github.com/Great-YUDZZ/sporeboard/releases/download/v1.4.0/sporeboard-server-linux-arm64)
- **Windows x86_64**: [sporeboard-server-windows-amd64.exe](https://github.com/Great-YUDZZ/sporeboard/releases/download/v1.4.0/sporeboard-server-windows-amd64.exe)

---

## Fitur Utama

- **Siap Pakai Tanpa Setup Server Manual**: Aplikasi desktop otomatis menyalakan sidecar server Go di port kosong, mendeteksi IP Wi-Fi/LAN untuk tautan undangan browser, serta menyediakan tombol opsional **Bagikan ke Internet** (Cloudflare Quick Tunnel auto-unduh dan Tailscale).
- **Kanvas Kolaboratif Offline-First**: Berbasis React Flow, Yjs CRDT, CodeMirror 6 (`Y.Text`), dan `y-indexeddb` dengan cursor spora real-time serta undo per-pengguna (`Ctrl+Z`).
- **Template Papan Dokumentasi**: Saat papan masih kosong, pilih template Keputusan arsitektur (ADR), Peta arsitektur, Kontrak API, Onboarding tim, atau kanvas kosong. Seluruh kartu awal ditanam sekali jalan, jadi cukup satu `Ctrl+Z` untuk membatalkannya.
- **Interaksi Kanvas Intuitif**:
  - Tarik kartu dari seluruh area badan atau header untuk menggeser; klik ganda untuk mengedit teks atau judul.
  - Gambar **panah** dengan dua mode dari dock bawah: **Hifa** (klik titik sisi kartu asal, garis mengikuti kursor, lalu klik titik sisi kartu tujuan) dan **Bebas** (panah berdiri sendiri yang digambar bebas di kanvas).
  - Setiap panah bisa diberi gaya lewat panel kiri: warna, lebar, garis penuh/putus-putus/titik-titik, jalur lurus/lengkung/siku, mata panah, opasitas, dan label teks.
  - Titik jalur panah bisa dibentuk ulang: seret titiknya, klik dua kali di jalur untuk menambah titik, klik dua kali atau `Ctrl`+klik pada titik untuk menghapusnya.
- **Tipe Kartu Modular (`ItemKind`)**:
  - Catatan Markdown kolaboratif, Daftar Kerja, Progres/Hambatan, Bentuk Diagram.
  - **Kanban Manusia dan AI Agent**: Drag-and-drop tugas antar kolom atau klik tombol pindah cepat; AI agent tetap memakai klaim atomik di SQLite dan maksimal memindahkan tugas sampai tahap Tinjau.
  - **Media & Pratinjau Dokumen Inline**: Foto dan video tampil murni tanpa card pembungkus, sedangkan berkas `.docx`, `.xlsx` (multi-sheet), `.csv`, `.txt`/`.md`, dan `.pdf` dapat dilihat isinya langsung di dalam kanvas.
- **Integrasi AI Agent via MCP (`/mcp`)**: Endpoint Model Context Protocol bawaan untuk membaca konteks papan, mengklaim tugas Kanban, dan berkirim pesan antar AI agent.
- **Keamanan & Kontrol Akses**: Autentikasi kode undangan 6 karakter, RBAC per koloni di server Go + SQLite, sanitasi HTML dokumen, mitigasi prompt injection pada payload MCP, serta backup/restore `VACUUM INTO`.

## Cara Menggunakan Aplikasi

### 1. Mulai Cepat di Desktop (Windows & Linux)

1. Unduh dan pasang paket desktop (`Sporeboard_1.4.0_x64-setup.exe` / `.msi` untuk Windows, atau `.deb` / `.AppImage` untuk Linux).
2. Buka aplikasi **Sporeboard**. Server lokal Go akan menyala otomatis di port kosong tanpa perlu menjalankan terminal.
3. Di layar awal:
   - Pilih **Buat koloni** untuk membuat ruang kerja baru milikmu, masukkan nama tampilan serta warna kursor, lalu klik masuk.
   - Atau pilih **Pakai kode undangan** dan tempel tautan / kode 6 karakter untuk bergabung ke koloni rekan tim.
4. Sesi koloni tersimpan otomatis di perangkat. Kamu dapat berpindah antar beberapa koloni lewat switcher di sidebar, atau menghapus koloni dari daftar **Koloni tersimpan di perangkat ini** pada layar awal.

### 2. Berbagi ke Rekan Tim (LAN & Internet)

- **Jaringan Lokal (Wi-Fi / LAN)**: Buka tab **Anggota** atau panel berbagi di workspace, lalu salin tautan undangan lokal (IP LAN otomatis terdeteksi). Rekan satu Wi-Fi cukup membuka tautan tersebut di browser atau aplikasi Sporeboard.
- **Internet Publik**: Klik **Bagikan ke Internet** untuk mengaktifkan Cloudflare Quick Tunnel (otomatis diunduh saat pertama kali dipakai) atau hubungkan melalui Tailscale.

### 3. Bekerja di Kanvas & Mengelola Papan

- **Kelola Papan**: Buat papan baru dari workspace, ganti nama papan langsung lewat ikon ubah nama pada kartu papan atau bilah atas kanvas, dan pulihkan item terhapus dari panel sampah.
- **Tambah Item**: Gunakan dock mengambang di bawah kanvas untuk membuat **Catatan** (Markdown kolaboratif), **Daftar Kerja**, **Kanban**, **Progres/Hambatan**, **Bentuk**, atau unggah **Media/Dokumen** (foto, video, `.docx`, `.xlsx`, `.csv`, `.txt`/`.md`, dan `.pdf` dengan pratinjau langsung di kanvas).
- **Hubungkan Ide dengan Panah Hifa**: Arahkan pointer ke sisi mana saja (`atas`, `kanan`, `bawah`, `kiri`) pada sebuah kartu, lalu tarik ke kartu tujuan untuk membuat panah hifa melengkung. Klik panah untuk memindahkan pangkal/ujung atau menghapusnya.

### 4. Menghubungkan AI Agent via MCP

1. Buka tab **AI Agent** di sidebar koloni (khusus Pemilik atau Admin).
2. Buat identitas agent baru untuk mendapatkan token akses dan alamat endpoint `/mcp`.
3. Tempel konfigurasi MCP tersebut ke klien AI pilihanmu (VS Code, Antigravity IDE, atau agen MCP lainnya). Jika memakai ekstensi **Sporeboard IDE** (`.vsix`), kamu bisa langsung menyalin konfigurasi MCP lewat perintah `Sporeboard: Copy MCP Config`.
4. AI agent dapat membaca ringkasan papan, mengklaim tugas Kanban secara atomik (maksimal memindahkan sampai tahap Tinjau), dan meninggalkan pembaruan progres di utas agent.

### 5. Membuat Server yang Bisa Diakses Orang Lain

Ada dua jalur utama agar rekan tim bisa masuk ke server Sporeboard milikmu:

#### Jalur A: Dari Aplikasi Desktop (Tanpa Terminal)

1. **Satu Jaringan Wi-Fi / LAN**:
   - Buka tab **Anggota** atau panel berbagi di workspace, lalu salin tautan undangan lokal (IP LAN terdeteksi otomatis).
   - Pastikan firewall sistem operasi (Windows Defender Firewall / `ufw`) mengizinkan koneksi masuk ke aplikasi Sporeboard pada port yang ditampilkan.
2. **Lewat Internet (Cloudflare Quick Tunnel)**:
   - Klik **Bagikan ke Internet** di workspace. Aplikasi akan mengunduh `cloudflared` secara otomatis saat pertama kali dipakai dan membuat alamat HTTPS publik sementara (`*.trycloudflare.com`) tanpa perlu port-forwarding router atau IP publik.
3. **Lewat VPN Mesh (Tailscale)**:
   - Hubungkan perangkat host dan perangkat rekan tim ke jaringan Tailscale yang sama, lalu pilih opsi berbagi Tailscale atau bagikan alamat `http://<IP-Tailscale>:<port>`.

#### Jalur B: Server Mandiri di VPS / Server Kantor (`sporeboard-server`)

Jika ingin menghosting koloni 24 jam di VPS, Raspberry Pi, atau server kantor, gunakan binary `sporeboard-server` (Web UI sudah tertanam) dan atur variabel lingkungan berikut:

| Variabel | Default | Keterangan |
| :--- | :--- | :--- |
| `LISTEN_ADDR` | `:8080` | Alamat dan port bind server (`:8080` atau `0.0.0.0:8080` agar menerima koneksi dari luar `localhost`) |
| `PUBLIC_URL` | `http://localhost:8080` | Alamat publik utama yang dipakai untuk tautan undangan dan validasi Origin WebSocket |
| `ACCESS_MODE` | `local` | Mode eksposur jaringan: `local` (hanya perangkat ini), `private` (LAN/VPN), atau `public` (domain internet) |
| `DATA_DIR` | `./data` | Lokasi penyimpanan database SQLite dan lampiran file |
| `TRUSTED_PROXY` | `false` | Set `true` jika server berjalan di balik reverse proxy (Nginx, Caddy, Cloudflare) |

**Contoh 1: Akses Langsung di Jaringan Kantor / VPN (`private`)**

```bash
chmod +x sporeboard-server-linux-amd64
LISTEN_ADDR=:8080 \
PUBLIC_URL=http://192.168.1.50:8080 \
ACCESS_MODE=private \
DATA_DIR=/var/lib/sporeboard \
./sporeboard-server-linux-amd64
```

Pastikan port `8080` dibuka di firewall server (mis. `sudo ufw allow 8080/tcp`).

**Contoh 2: Ekspos ke Internet dengan Domain & HTTPS (`public` + Reverse Proxy)**

Jalankan server pada port lokal (mis. `127.0.0.1:8080`) di belakang Caddy atau Nginx agar koneksi HTTP dan WebSocket (`wss://`) terenkripsi TLS:

```bash
LISTEN_ADDR=127.0.0.1:8080 \
PUBLIC_URL=https://board.domainmu.com \
ACCESS_MODE=public \
TRUSTED_PROXY=true \
DATA_DIR=/var/lib/sporeboard \
./sporeboard-server-linux-amd64
```

Contoh konfigurasi **Caddy** (`/etc/caddy/Caddyfile`):

```caddy
board.domainmu.com {
    reverse_proxy 127.0.0.1:8080
}
```

Contoh konfigurasi **Nginx** (wajib meneruskan header `Upgrade` dan `Connection` untuk sinkronisasi realtime WebSocket):

```nginx
server {
    listen 443 ssl http2;
    server_name board.domainmu.com;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        client_max_body_size 110M;
    }
}
```

Setelah server aktif, buka `PUBLIC_URL` di browser, buat koloni pertama, lalu bagikan kode undangan 6 karakter atau tautan undangan ke rekan tim.

---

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

## Cara Mengembangkan Aplikasi Lebih Lanjut

Sebelum melakukan perubahan, baca [AGENTS.md](AGENTS.md) untuk memahami aturan arsitektur, keamanan, dan audit lisensi proyek ini.

### Prasyarat Lingkungan

- **Node.js 20+** dan **npm** (untuk workspace frontend dan ekstensi IDE)
- **Go 1.23.4+** (untuk server backend, WebSocket sync, SQLite, dan MCP)
- **Rust & Tauri CLI 2** (opsional, hanya jika ingin membangun atau menjalankan wrapper desktop/Android di `apps/desktop`)

### Menjalankan Mode Pengembangan Lokal

Jalankan server Go dan frontend web secara bersamaan di dua terminal terpisah:

```bash
# Terminal 1: Jalankan server Go (default port lokal)
cd server
go run ./cmd/sporeboard
```

```bash
# Terminal 2: Pasang dependensi & jalankan web dev server Vite
npm install
npm run dev --workspace=@sporeboard/web
```

Untuk menjalankan wrapper desktop Tauri 2 dalam mode pengembangan:

```bash
npm run tauri:dev --workspace=@sporeboard/desktop
```

### Panduan Menambah Fitur Baru

1. **Menambah Tipe Kartu Kanvas Baru**:
   - Daftarkan tipe baru melalui antarmuka `ItemKind` di `packages/board/src/items/` dan ekspor komponennya ke `SporeCanvas`, sehingga otomatis tersedia di Web, Desktop, Android, dan Ekstensi IDE.
   - Jangan menduplikasi nama aplikasi atau konstanta domain secara hardcode; gunakan `packages/shared/src/constants.ts`.
2. **Menambah Endpoint API atau Aturan Akses (RBAC)**:
   - Tambahkan handler di `server/internal/api/` dan pastikan seluruh validasi hak akses diperiksa di server Go dengan SQLite (bukan hanya di sisi klien).
   - Jika menambah atau mengubah tool MCP agent, perbarui `server/internal/mcp/` dan pastikan payload catatan/komentar tetap dibungkus sebagai data referensi untuk mencegah prompt injection.
3. **Kepatuhan Lisensi AGPL-3.0**:
   - Setiap penambahan dependensi `npm`, Go module, atau Rust crate wajib dicek kecocokan lisensinya terhadap AGPL-3.0 dan dicatat di [docs/LICENSE_AUDIT.md](docs/LICENSE_AUDIT.md).

### Menjalankan Uji & Build

```bash
# 1. Verifikasi TypeScript & seluruh unit test frontend
npm run typecheck
npm test

# 2. Build aplikasi web produksi
npm run build:web

# 3. Verifikasi unit test server Go (termasuk race detector)
cd server && go test -race ./...

# 4. (Opsional) Build paket rilis lintas target
./scripts/build-release.sh
```

## Lisensi

Proyek ini dilisensikan di bawah **GNU Affero General Public License v3.0 (AGPL-3.0)**. Lihat berkas [LICENSE](LICENSE) untuk ketentuan lengkap. Versi modifikasi yang dijalankan melalui jaringan wajib menyediakan tautan kode sumbernya kepada pengguna.
