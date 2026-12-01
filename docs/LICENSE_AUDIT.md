# Audit Lisensi Dependensi (AGPL-3.0)

Sporeboard dirilis dengan lisensi **GNU Affero General Public License v3.0 (AGPL-3.0)**. Sebelum menambahkan library pihak ketiga (npm, Go module, atau Rust crate), pastikan lisensinya kompatibel dengan AGPL-3.0 (seperti MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC, MPL-2.0, atau GPL/AGPL-3.0) dan catat pada tabel di bawah ini.

## Dependensi Terpasang Saat Ini

| Ekosistem | Paket | Versi / Modul | Lisensi | Status Kompatibilitas AGPL-3.0 | Catatan |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Node / TS | `typescript` | `^5.7.0` | Apache-2.0 | Kompatibel | Dev dependency untuk typechecking workspace |
| Go | Standard library | Go 1.23 | BSD-3-Clause | Kompatibel | Fondasi awal server tanpa dependensi eksternal |

## Rencana Dependensi Tahap Berikutnya (Wajib Verifikasi Sebelum Install)

| Tahap | Paket Target | Lisensi Diharapkan | Catatan |
| :--- | :--- | :--- | :--- |
| Tahap 0 / 1 | `react`, `react-dom`, `vite`, `@xyflow/react`, `yjs`, `y-indexeddb` | MIT | Periksa versi terbaru sebelum `npm install` |
| Tahap 0 / 1 | Driver SQLite Go (`modernc.org/sqlite` atau `mattn/go-sqlite3`), WebSocket Go | BSD-3-Clause / MIT | Pilih pure-Go bila ingin cross-compile single binary tanpa CGO |
| Tahap 5 | MCP Go SDK | MIT / Apache-2.0 | Verifikasi repositori resmi saat Task 09 |
| Tahap 7 | Tauri 2 | MIT / Apache-2.0 | Audit crate Rust tambahan saat Task 10 |
