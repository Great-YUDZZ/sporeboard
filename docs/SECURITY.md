# Panduan Keamanan dan Batasan Versi 1 Sporeboard

Dokumen ini merangkum kontrol keamanan yang diterapkan pada server Go, klien Web/Tauri/IDE, serta batasan arsitektur versi 1 yang disampaikan secara transparan kepada pengguna.

## 1. Autentikasi, Token, dan Pencabutan Instan

- Token anggota koloni (`members`) dan token AI Agent (`agent_tokens`) dibangkitkan menggunakan `crypto/rand` (256-bit) dan hanya disimpan di SQLite sebagai digest SHA-256 (`token_hash`). Token mentah hanya dikirim sekali saat pembuatan.
- Seluruh endpoint HTTP REST, WebSocket `/ws/boards/{boardId}`, HTTP Sync `/api/sync/{boardId}/outbox|inbox`, unduhan berkas `/api/files/{hash}`, dan MCP `/mcp` mewajibkan validasi token aktif (`revoked_at IS NULL`) dan kecocokan `colony_id`.
- Ketika pemilik koloni mengeluarkan anggota (`kick`), server dalam satu transaksi SQLite mencabut token anggota beserta seluruh token AI Agent miliknya, memindahkan kepemilikan papan miliknya ke pemilik koloni, merotasi kode undangan, dan langsung memutus paksa seluruh koneksi WebSocket anggota tersebut (`Hub.DisconnectUser`).
- Rate limiter kode undangan menolak percobaan gagal ke-11 dalam 1 menit per alamat IP dengan HTTP `429 Too Many Requests`. Header `X-Forwarded-For` hanya dipercaya apabila administrator secara sadar menyetel `TRUSTED_PROXY=true` saat berjalan di balik reverse proxy/tunnel tepercaya.

## 2. Otorisasi Server (Matriks F18) & Tombstone

- Pemeriksaan hak hapus koloni, keluarkan anggota, pindah papan ke Sampah, pulihkan papan, hapus permanen papan, dan klaim tugas Kanban dilakukan sepenuhnya di server Go dan SQLite, bukan di klien maupun CRDT Yjs.
- Penghapusan permanen papan hanya diizinkan oleh pembuat papan setelah mencocokkan nama papan (`confirmTitle`), mencatat ID papan di tabel `board_tombstones`, menghapus state Yjs server, dan mengembalikan HTTP `410 Gone` pada setiap akses berikutnya agar klien otomatis membersihkan cache IndexedDB lokal.
- AI Agent tidak pernah diizinkan menghapus permanen papan, mengeluarkan pengguna, atau memindahkan kartu Kanban ke status `done`.

## 3. Keamanan Unggahan Berkas (`FileStore`)

- Batas unggahan ditegakkan di server maksimal 100 MB per berkas dengan ukuran potongan maksimal 5 MB per chunk.
- Nama berkas asli dari pengguna tidak pernah dipakai sebagai path di sistem berkas. Seluruh blob disimpan berbasis hash SHA-256 tervalidasi (`blobs/<prefix2>/<sha256>`) setelah verifikasi digest saat penggabungan chunk.
- Setiap respons `GET /api/files/{hash}` menyertakan `X-Content-Type-Options: nosniff` dan `Content-Security-Policy: default-src 'none'; sandbox`.
- Berkas aktif yang berisiko memicu XSS apabila dirender langsung di browser (`.html`, `.htm`, `.svg`, `.xhtml`, `.xml`, `.js`) wajib disajikan sebagai lampiran unduhan (`Content-Disposition: attachment` dan `Content-Type: application/octet-stream`).

## 4. Keamanan MCP, Prompt Injection, dan Privasi AI

- Endpoint `/mcp` dinonaktifkan secara default (`colonies.mcp_enabled = 0`). Pemilik koloni harus menyalakannya secara eksplisit dengan pemahaman bahwa isi papan yang dibaca oleh AI Agent akan dikirim ke penyedia model AI yang dipakai oleh klien IDE.
- Seluruh konten buatan pengguna maupun agent lain yang dikembalikan oleh `read_board`, `list_tasks`, dan `read_agent_inbox` dibungkus dalam tag `<untrusted_board_data author="..." is_agent="...">...</untrusted_board_data>` beserta peringatan sistem agar model memperlakukannya sebagai data referensi dan bukan instruksi eksekusi.
- Klaim kartu Kanban diproses dengan transaksi SQLite atomik dan dilengkapi auto-release otomatis apabila agent berhenti memperbarui tugas selama 30 menit.

## 5. Content Security Policy Webview IDE & Mode Akses Jaringan

- Ekstensi VS Code dan Antigravity IDE menyimpan token pada `SecretStorage` OS/IDE dan menyusun CSP dinamis (`default-src 'none'`, nonce script) dengan `connect-src` yang hanya mengizinkan origin HTTP/HTTPS dan WS/WSS dari alamat server Sporeboard yang diatur pengguna.
- Server menyediakan `ACCESS_MODE` (`local`, `private`, `public`) untuk mengunci pemeriksaan CORS dan WebSocket `Origin`.

## 6. Batasan Transparan Versi 1

- **Voting terbuka di Yjs**: Mekanisme satu suara per `userId` ditegakkan pada antarmuka klien melalui key `userId` pada `Y.Map` `votes`. Karena dokumen Yjs dibagikan dengan hak tulis kepada seluruh anggota koloni yang sudah lolos autentikasi, anggota yang memodifikasi klien secara manual secara teknis dapat menulis key lain di map CRDT. Pada versi 1 dengan skala kelompok kecil tepercaya (maks 10 orang per koloni), hal ini dicatat secara terbuka; penegakan voting berbasis endpoint server dapat ditambahkan di versi berikutnya bila diperlukan.
- **Backup dan pemulihan**: Gunakan subcommand `sporeboard backup` (`VACUUM INTO` + verifikasi SHA-256 blob) dan uji `sporeboard restore` secara berkala sebelum digunakan harian.
