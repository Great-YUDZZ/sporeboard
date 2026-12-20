# Audit Lisensi Dependensi (AGPL-3.0)

Sporeboard dirilis dengan lisensi **GNU Affero General Public License v3.0 (AGPL-3.0)**. Sebelum menambahkan library pihak ketiga (npm, Go module, atau Rust crate), pastikan lisensinya kompatibel dengan AGPL-3.0 (seperti MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC, MPL-2.0, atau GPL/AGPL-3.0) dan catat pada tabel di bawah ini.

## Dependensi Terpasang Saat Ini

| Ekosistem | Paket | Versi / Modul | Lisensi | Status Kompatibilitas AGPL-3.0 | Catatan |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Node / TS | `typescript` | `^5.7.3` | Apache-2.0 | Kompatibel | Dev dependency untuk typechecking workspace |
| Node / TS | `react`, `react-dom` | `^19.1.0` | MIT | Kompatibel | Inti antarmuka frontend Web, Tauri, dan Webview IDE |
| Node / TS | `vite`, `@vitejs/plugin-react` | `^6.3.5`, `^4.5.0` | MIT | Kompatibel | Bundler frontend cepat |
| Node / TS | `@xyflow/react` | `^12.6.0` | MIT | Kompatibel | Mesin kanvas node dan panah hifa (`packages/board`) |
| Node / TS | `yjs`, `y-websocket`, `y-indexeddb`, `y-protocols`, `lib0` | `^13.6.24`, `^2.1.0`, `^9.0.12`, `^1.0.6`, `^0.2.104` | MIT | Kompatibel | CRDT sinkronisasi realtime, Awareness, dan offline IndexedDB |
| Node / TS | `@codemirror/state`, `@codemirror/view`, `@codemirror/commands`, `@codemirror/lang-markdown`, `y-codemirror.next` | `^6.x`, `^0.3.5` | MIT | Kompatibel | Editor kolaboratif ringan terikat `Y.Text` di dalam kartu Note |
| Node / TS | `@codemirror/language`, `@codemirror/lang-javascript`, `@codemirror/lang-python`, `@codemirror/lang-html`, `@codemirror/lang-css`, `@codemirror/lang-json`, `@codemirror/lang-rust`, `@codemirror/lang-sql`, `@codemirror/legacy-modes`, `@lezer/highlight` | `^6.x` | MIT | Kompatibel | Grammar dan syntax highlighting untuk item kode (JS/TS, Python, HTML, CSS, JSON, Rust, SQL, Go, Bash) |
| Node / TS | `motion` | `^12.12.0` | MIT | Kompatibel | Transisi antarmuka dan animasi spora tumbuh |
| Node / TS | `modern-screenshot` | `^4.7.0` | MIT | Kompatibel | Render kanvas (node dan panah) menjadi PNG untuk export papan |
| Node / TS | `mammoth` | `^1.13.0` | BSD-2-Clause | Kompatibel | Konversi dokumen `.docx` ke HTML ter-sanitasi untuk pratinjau dan sumber awal editor di kanvas |
| Node / TS | `docx` | `^9.16.2` | MIT | Kompatibel | Generator berkas `.docx` biner dari struktur rich-text editor |
| Node / TS | `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-underline`, `@tiptap/extension-link`, `@tiptap/extension-table`, `@tiptap/extension-table-row`, `@tiptap/extension-table-cell`, `@tiptap/extension-table-header` | `^3.35.1` | MIT | Kompatibel | Editor rich-text WYSIWYG untuk penyuntingan dokumen `.docx` |
| Node / TS | `read-excel-file` | `^9.3.20` | MIT | Kompatibel | Pembaca spreadsheet `.xlsx` multi-sheet untuk pratinjau dan sumber awal editor di kanvas |
| Node / TS | `write-excel-file` | `^4.1.3` | MIT | Kompatibel | Penulis spreadsheet `.xlsx` multi-sheet dari grid editor kanvas |
| Node / TS | `marked` | `^18.4.0` | MIT | Kompatibel | Parser Markdown untuk pratinjau langsung editor `.md` |
| Node / TS | `dompurify` | `^3.5.1` | MPL-2.0 OR Apache-2.0 | Kompatibel | Sanitasi HTML hasil konversi `.docx` dan Markdown sebelum dirender |
| Node / TS | `vitest`, `jsdom` | `^3.2.4`, `^26.1.0` | MIT | Kompatibel | Dev dependency pengujian unit frontend |
| Node / TS | `esbuild`, `@vscode/vsce`, `@types/vscode`, `@types/node` | `^0.25.0`, `^3.3.2`, `^1.95.0`, `^22.10.0` | MIT | Kompatibel | Bundler, tipe API, dan pengemasan `.vsix` ekstensi VS Code & Antigravity IDE |
| Go | Standard library | Go 1.23.4 | BSD-3-Clause | Kompatibel | Fondasi server HTTP, kripto, dan CLI |
| Go | `github.com/Deln0r/ygo` | `v1.56.1` | MIT | Kompatibel | Implementasi pure-Go Yjs V1/V2, Awareness, dan WebSocket server |
| Go | `github.com/coder/websocket` | `v1.8.15` (via `ygo`) | ISC | Kompatibel | Transport WebSocket Go |
| Go | `modernc.org/sqlite` | `v1.34.5` | BSD-3-Clause | Kompatibel | Driver SQLite pure-Go tanpa CGO untuk cross-compile single binary |
| Go | `github.com/modelcontextprotocol/go-sdk` | `v1.1.0` | MIT / Apache-2.0 | Kompatibel | SDK resmi MCP Go untuk endpoint `/mcp` dan Streamable HTTP |
| Rust | `tauri`, `tauri-build` | `2.x` | Apache-2.0 OR MIT | Kompatibel | Pembungkus native Linux, Windows, dan Android beserta System Tray |
| Rust | `serde`, `serde_json`, `base64` | `1.x`, `0.22` | Apache-2.0 OR MIT | Kompatibel | Serialisasi payload command Tauri outbox/inbox |
| Rust | `reqwest`, `getrandom`, `url` | `0.12`, `0.2`, `2` | Apache-2.0 OR MIT | Kompatibel | Client HTTP desktop untuk health check sidecar, secret acak, dan unduhan `cloudflared` |
| Rust | `tauri-plugin-dialog` | `2.x` | Apache-2.0 OR MIT | Kompatibel | Dialog folder native untuk memilih folder project lokal di desktop |
| Android / Kotlin | `androidx.work:work-runtime-ktx`, `androidx.security:security-crypto` | AndroidX | Apache-2.0 | Kompatibel | Sinkronisasi latar belakang WorkManager dan EncryptedSharedPreferences |

## Kode Pihak Ketiga yang Diadaptasi (Bukan Dependensi)

| Sumber | Lisensi | Lokasi di Sporeboard | Catatan |
| :--- | :--- | :--- | :--- |
| `excalidraw/excalidraw` (`packages/math/src/curveToBezier.ts`) | MIT | `packages/board/src/edges/arrowGeometry.ts` (`buildSmoothPath`) | Konversi Catmull-Rom ke cubic bezier untuk kurva panah, diterjemahkan ke TypeScript tanpa menambah dependensi baru |
| `jgraph/drawio` (stencil shape library) | Apache-2.0 | `packages/board/src/items/drawioShapes.generated.ts` | Geometri bentuk stencil draw.io dikonversi ke path SVG lewat `scripts/import-drawio-stencils.mjs`; atribusi Apache-2.0 dipertahankan |

## Rencana Dependensi Tahap Berikutnya (Wajib Verifikasi Sebelum Install)

| Tahap | Paket Target | Lisensi Diharapkan | Catatan |
| :--- | :--- | :--- | :--- |
| Tahap 5 (Task 09) | `github.com/modelcontextprotocol/go-sdk` (`v1.1.0`) | MIT / Apache-2.0 | SDK resmi MCP Go untuk endpoint `/mcp` |
| Tahap 6 (Task 11) | `esbuild`, `@vscode/vsce`, `@types/vscode` | MIT | Bundling dan pengemasan `.vsix` ekstensi VS Code & Antigravity IDE |
| Tahap 7 (Task 10) | `tauri`, `serde`, `serde_json`, `@tauri-apps/cli`, `@tauri-apps/api` | MIT / Apache-2.0 | Packaging native Desktop (Linux/Windows) dan Android |
