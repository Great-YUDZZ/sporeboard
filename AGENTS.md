# AGENTS.md

Panduan kerja untuk AI coding agent dan kontributor yang menulis kode di repositori **Sporeboard**.

## 1. Struktur Repositori

- `packages/shared/`: Konstanta terpusat (`APP_NAME`, `ROOM_TERM`, `SOURCE_REPO_URL`, `ANDROID_PACKAGE_ID`) dan kontrak tipe data bersama antara frontend dan protokol agent. Jangan menduplikasi nama aplikasi secara hardcode di file lain.
- `packages/board/`: Komponen kanvas tunggal yang dipakai ulang di `apps/web`, `apps/desktop`, dan `apps/vscode`. Semua tipe node kanvas wajib didaftarkan lewat antarmuka `ItemKind`.
- `apps/web/`: Shell aplikasi web Vite + React + TypeScript.
- `apps/desktop/`: Wrapper Tauri 2 untuk Windows, Linux, dan Android.
- `apps/vscode/`: Ekstensi webview untuk VS Code dan Antigravity IDE.
- `server/`: Server Go single binary (`cmd/sporeboard/` dan `internal/`).
- `docs/LICENSE_AUDIT.md`: Daftar audit kecocokan lisensi dependensi terhadap AGPL-3.0.

## 2. Aturan Kerja per Perubahan

1. **Satu tugas fokus per perubahan**: Hindari mencampur perubahan arsitektur besar yang tidak saling terkait dalam satu commit/PR.
2. **Keamanan dasar wajib diterapkan sejak awal**:
   - Semua pemeriksaan hak akses (hapus koloni, keluarkan anggota, tempat sampah/hapus permanen board, klaim Kanban agent) wajib diperiksa di server Go dengan SQLite, bukan mengandalkan client atau Yjs.
   - Jangan pernah memakai nama file unggahan dari user sebagai path disk.
   - File `.html` dan `.svg` yang diunggah wajib disajikan sebagai lampiran (`Content-Disposition: attachment`).
   - Isi note dan komentar yang dikirim ke MCP agent wajib dibungkus sebagai data referensi (mitigasi prompt injection).
3. **Kepatuhan lisensi AGPL-3.0**:
   - Setiap penambahan dependensi npm, Go module, atau Rust crate wajib dicek kecocokan lisensinya dan dicatat di `docs/LICENSE_AUDIT.md`.
   - Jangan menyalin aset, ikon, atau template dari produk komersial (Miro, Milanote, dll).
4. **Gaya kode dan penulisan**:
   - Kode modular, bersih, beri komentar singkat pada logika non-trivial.
   - Jangan gunakan emoji atau tanda em dash pada kode, komentar, dan teks UI.

## 3. Perintah Verifikasi Wajib

Jalankan perintah berikut sebelum menyelesaikan perubahan:

```bash
# Cek tipe TypeScript di seluruh workspace
npm run typecheck

# Jalankan unit test server Go
cd server && go test ./...
```

Jika perintah Go tidak ada di `PATH` bawaan pada Linux lokal, gunakan `/usr/local/go/bin/go`.
