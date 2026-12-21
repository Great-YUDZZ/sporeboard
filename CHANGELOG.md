# Changelog

Seluruh perubahan penting pada proyek **Sporeboard** dicatat pada berkas ini.

---

## [v1.6.1] - 2026-12-21

Rilis perbaikan tata letak kotak pencarian.

### Perbaikan
- Kotak pencarian dipindah dari lapisan mengambang di kanvas ke topbar, sehingga tidak lagi bertumpuk dengan pill topbar.
- Daftar hasil pencarian muncul tepat di bawah input, dan fokus hasil tetap memusatkan kamera ke item.

### Versi
- Nomor versi diselaraskan ke `1.6.1` di seluruh workspace npm, `tauri.conf.json`, `Cargo.toml`, `Cargo.lock`, serta konstanta `APP_RELEASE_VERSION`.

---

## [v1.6.0] - 2026-12-21

Rilis kanvas dokumentasi: kartu sketsa bebas, perpustakaan bentuk draw.io yang jauh lebih lengkap, bentuk UML/ERD tambahan, dan wiki-link antar kartu dengan garis otomatis.

### Fitur Baru & Peningkatan
- **Kartu sketsa bebas (`SketchNode.tsx`)**:
  - Permukaan gambar tangan di dalam kartu, mendukung mouse dan sentuh.
  - 4 pilihan warna, hapus goresan terakhir, bersihkan, dan hapus kartu.
  - Goresan disimpan sebagai titik di `Y.Map`, ikut sinkron, offline, dan undo per goresan.
- **Perpustakaan bentuk draw.io diperluas (`drawioShapes.generated.ts`)**:
  - Dari 100 menjadi 259 bentuk, dengan kategori baru Jaringan, BPMN, Mockup UI, Ikon Teknologi, dan Cloud & Server.
  - Id bentuk memakai prefix berkas set stencil agar unik antar set.
- **Bentuk UML dan ERD terkurasi (`shapeCatalog.tsx`)**:
  - Paket, Catatan UML, Interface, State awal, State akhir, Lifeline, Fork/join, Entitas lemah, Atribut multinilai, dan Relasi identifikasi.
- **Wiki-link antar kartu (`links/wikiLinks.ts`, `WikiEdge.tsx`)**:
  - Teks `[[Judul Kartu]]` otomatis menjadi garis putus-putus read-only di kanvas.
  - Panel kiri menampilkan tautan keluar dan backlink yang bisa diklik untuk fokus ke kartu tujuan.
  - Garis keluar-masuk dari sisi kartu yang menghadap lawannya (atas/bawah/kiri/kanan).
- **Ekstensi VS Code dihapus**: workspace, skrip build, job workflow rilis, dan dokumentasinya dibersihkan.

### Perbaikan
- Garis wiki mengikuti sisi kartu yang menghadap, bukan selalu dari atas.
- Test smart guides dibuat deterministik.

### Versi
- Nomor versi diselaraskan ke `1.6.0` di seluruh workspace npm, `tauri.conf.json`, `Cargo.toml`, `Cargo.lock`, serta konstanta `APP_RELEASE_VERSION`.

---

## [v1.5.0] - 2026-12-20

Rilis besar kanvas diagram: Mode Flow dengan perpustakaan bentuk draw.io, bentuk sejati (hit area, titik koneksi, label di dalam outline), rotasi bentuk, kartu Git dengan riwayat, pencarian item, serta alat tata letak seperti alignment, smart guides, grouping, copy-paste, dan export PNG.

### Fitur Baru & Peningkatan
- **Mode Flow (`ShapeLibraryPanel.tsx`, `FloatingDock.tsx`, `SporeCanvas.tsx`)**:
  - Tombol Flow menampilkan perpustakaan bentuk di kiri, meringkas dock bawah, dan menampilkan grid titik di kanvas. `Esc` keluar mode.
  - Panel gaya pindah ke kanan saat Mode Flow aktif.
- **Perpustakaan bentuk draw.io (`drawioShapes.generated.ts`, `scripts/import-drawio-stencils.mjs`)**:
  - 100 bentuk dari 3 set stencil draw.io: Umum, Diagram Alir, dan Panah, dikonversi dari XML mxStencil ke path SVG.
  - Tiap bentuk memakai viewBox aslinya sendiri dan ukuran kartu awal mengikuti proporsinya.
- **Bentuk sejati (`ShapeNode.tsx`, `shapeGeometry.ts`)**:
  - Hit area mengikuti jalur bentuk, outline seleksi mengikuti bentuk, bukan kotak.
  - Empat titik panah diambil dari titik koneksi stencil (N/S/E/W), atau titik ekstrem outline untuk bentuk tanpa data koneksi.
  - Label ditempatkan di titik yang benar-benar berada di dalam bentuk (uji poligon, fallback grid).
  - Rotasi bentuk lewat knob ikon di bawah kartu, dengan magnet ke kelipatan 90 derajat dan `Shift` untuk kelipatan 15 derajat. Titik panah dan label ikut berputar.
- **Shape pack inti (`shapeCatalog.tsx`)**: flowchart, UML, dan ERD dasar.
- **Tata letak (`alignment.ts`)**: alignment dan distribute untuk multi-seleksi, plus smart guides yang menempelkan tepi atau titik tengah saat item digeser.
- **Grouping dan frame (`FrameNode.tsx`)**: item bisa dikelompokkan ke frame berjudul; anak frame ikut bergeser saat frame digeser dan bisa dilepas kembali.
- **Copy/paste item umum (`doc.ts`)**: `Ctrl+C` / `Ctrl+V` untuk item apa pun, dengan kloning `Y.Text` dan `Y.Array` agar isi tidak saling terhubung.
- **Export PNG papan (`modern-screenshot`)**: seluruh isi papan diekspor menjadi PNG, disimpan lewat dialog native di desktop.
- **Kartu Git ringkas (`GitNode.tsx`, `project_files.rs`)**: branch, commit terakhir, hitungan perubahan, ahead/behind, plus riwayat sampai 60 commit dengan graf branch, penulis, dan tanggal.
- **Pencarian item (`SporeCanvas.tsx`)**: kotak cari di papan yang sedang dibuka, `Ctrl+F`, maksimal 8 hasil dengan cuplikan, klik hasil memusatkan kamera dan memilih item.
- **Struktur project (`FileTreeNode.tsx`)**: muat ulang struktur folder di desktop tanpa dialog, pemilih folder native Tauri, dan drag and drop berkas dari OS ke kanvas.

### Perbaikan
- Parser atribut stencil sekarang membaca nama seperti `x1`, `y1`, `x2` sehingga bentuk seperti Heart tidak lagi tampil sebagai garis.
- Koordinat `arc` stencil diperlakukan absolut sesuai format mxStencil.
- Titik sisi kartu menerima pointer di atas isi kartu dan kontrol resize.
- Garis panah menempel ke titik bentuk setelah posisi handle berubah.
- Drop berkas di desktop tidak lagi membuka berkas penuh layar (ditangani Tauri lalu dibaca Rust).
- Command dialog desktop (`pick_project_folder`, `save_export_file`) dijaga `#[cfg(desktop)]` agar build Android tetap kompilasi.

### Lisensi & Versi
- `modern-screenshot` (MIT) dan `tauri-plugin-dialog` (Apache-2.0 OR MIT) dicatat di `docs/LICENSE_AUDIT.md`, berikut atribusi stencil draw.io (Apache-2.0) dan kurva Excalidraw (MIT).
- Nomor versi diselaraskan ke `1.5.0` di seluruh workspace npm, `tauri.conf.json`, `Cargo.toml`, `Cargo.lock`, serta konstanta `APP_RELEASE_VERSION`.

---

## [v1.4.0] - 2026-12-19

Rilis fitur dokumentasi project: kartu struktur project, pemilih folder native di desktop, dan drag and drop berkas dari OS ke kanvas.

### Fitur Baru & Peningkatan
- **Kartu Struktur Project (`packages/board/src/items/FileTreeNode.tsx`, `fileTreeModel.ts`)**:
  - Tombol **Struktur** di dock menambah kartu file tree project.
  - Folder dipilih lewat input folder di web/IDE atau dialog folder native di desktop.
  - Tree bisa dibuka-tutup, ukuran berkas ditampilkan, folder build/dependency (`node_modules`, `.git`, `dist`, `target`, `build`, dan sejenisnya) dilewati, dan jumlah entri dibatasi 1200.
  - Klik berkas membuat kartu **Kode** berisi isinya dengan syntax highlighting sesuai ekstensi.
  - Struktur tersimpan di `Y.Map`, jadi kolaborator lain tetap bisa melihatnya.
  - Scroll di atas kartu langsung menggulir tree tanpa men-zoom kanvas.
- **Pemilih Folder Native Desktop (`apps/desktop/src-tauri/src/project_files.rs`)**:
  - Command Rust `pick_project_folder`, `scan_project_tree`, dan `read_project_file` dengan allowlist folder pilihan user serta validasi canonical path (anti path traversal).
  - Dipakai otomatis di desktop karena WebKitGTK tidak mendukung pemilih folder lewat HTML.
- **Drag and Drop Berkas dari OS**:
  - Di desktop, drop ditangkap Tauri lalu path dan posisinya dikirim ke frontend; bytes dibaca lewat Rust `read_dropped_file` (allowlist path hasil drop, maks 100 MB). Webview tidak lagi membuka berkas yang dijatuhkan.
  - Di web/IDE memakai drop HTML5 biasa.
  - Berkas yang dijatuhkan otomatis diunggah dan muncul sebagai kartu gambar, video, atau berkas di posisi drop, dengan indikator saat berkas diseret di atas kanvas.

### Perbaikan
- Titik sisi panah menerima pointer di atas isi kartu dan kontrol resize, sehingga tidak lagi menggeser kartu.
- Popover mode panah tepat berada di atas tombol Panah.
- Drop berkas di luar kanvas tidak lagi membuka berkas penuh layar.

### Lisensi & Versi
- `tauri-plugin-dialog` (Apache-2.0 OR MIT) dicatat di `docs/LICENSE_AUDIT.md`.
- Nomor versi diselaraskan ke `1.4.0` di seluruh workspace npm, `tauri.conf.json`, `Cargo.toml`, `Cargo.lock`, serta konstanta `APP_RELEASE_VERSION`.

---

## [v1.3.2] - 2026-12-19

Rilis penyempurnaan panah: pintasan keyboard titik panah, lapisan dan tautan, snap panah bebas ke kartu, rute siku yang menghindari kartu, serta copy/paste panah.

### Fitur Baru & Peningkatan
- **Pintasan Titik Panah (`useActivePointKeys.ts`)**:
  - Titik panah aktif bisa dihapus dengan `Delete`/`Backspace`, sedangkan `Enter`/`Escape` menyelesaikan edit.
  - `Escape` di kanvas juga membatalkan seleksi panah dan kartu.
- **Lapisan, Duplikat, dan Tautan Panah (`StylePanel.tsx`, `nodeReconcile.ts`)**:
  - Kontrol naik/turun lapisan untuk panah hifa dan panah bebas, diterapkan ke z-index edge dan node.
  - Tombol duplikat untuk panah bebas.
  - Field tautan per panah dengan tombol buka tautan.
- **Snap dan Konversi Panah Bebas (`ArrowNode.tsx`)**:
  - Ujung panah bebas yang dilepas di atas kartu menempel ke sisi terdekat.
  - Bila kedua ujung berada di kartu berbeda, panah bebas otomatis berubah menjadi panah hifa dengan bentuk dan gaya yang dipertahankan, dalam satu langkah undo.
- **Rute Siku Menghindari Kartu (`arrowGeometry.ts`)**:
  - Beberapa koridor kandidat dinilai berdasarkan tabrakan dengan kartu, panjang jalur, dan jumlah belokan.
- **Copy/Paste Panah (`SporeCanvas.tsx`, `doc.ts`)**:
  - `Ctrl+C` menyalin panah hifa dan panah bebas terpilih, `Ctrl+V` menempelkannya dengan offset dan lapisan baru.

### Perbaikan
- Titik edit panah selalu tersedia, termasuk untuk panah tanpa bentuk tersimpan.
- Guard target keyboard agar event non-elemen tidak memicu error.

### Versi
- Nomor versi diselaraskan ke `1.3.2` di seluruh workspace npm, `tauri.conf.json`, `Cargo.toml`, `Cargo.lock`, serta konstanta `APP_RELEASE_VERSION`.

---

## [v1.3.1] - 2026-12-18

Rilis besar kanvas dokumentasi: template papan dokumentasi, panah dua mode (Hifa dan Bebas), panel gaya di sisi kiri, titik panah yang bisa diedit, serta kurva panah ala Excalidraw.

### Fitur Baru & Peningkatan
- **Template Papan Dokumentasi (`packages/board/src/templates/`)**:
  - Galeri template saat papan kosong: Keputusan arsitektur (ADR), Peta arsitektur, Kontrak API, Onboarding tim, dan Kanvas kosong.
  - Seluruh kartu template ditanam dalam satu transaksi Yjs, jadi satu `Ctrl+Z` membatalkan semuanya.
  - `TodoNode` menerima `extra.todos` agar checklist template langsung terisi.
- **Panah Dua Mode (`packages/board/src/canvas/SporeCanvas.tsx`, `FloatingDock.tsx`)**:
  - Popover Hifa/Bebas di atas tombol Panah, dengan highlight titik sisi saat mode aktif.
  - Mode Hifa: klik titik sisi kartu asal, garis mengikuti kursor, lalu klik titik sisi kartu tujuan. Seret langsung antar titik juga didukung.
  - Mode Bebas: panah digambar bebas dan disimpan sebagai item kanvas `arrow` yang bisa dipilih, digeser, diberi gaya, dihapus, di-undo, dan tersinkron.
- **Panel Gaya Panah di Kiri (`StylePanel.tsx`, `ArrowStyleControls.tsx`)**:
  - Warna garis, lebar, gaya garis (penuh/putus-putus/titik-titik), jenis jalur (lurus/lengkung/siku), mata panah, opasitas, dan label teks.
  - Berlaku untuk panah hifa (termasuk multi-seleksi) dan panah bebas.
- **Edit Titik Panah (`HyphaEdge.tsx`, `ArrowNode.tsx`)**:
  - Seret titik untuk membentuk ulang panah, klik dua kali di jalur untuk menambah titik, klik dua kali atau `Ctrl`+klik pada titik untuk menghapus.
  - Preview lokal saat menyeret, disimpan sekali saat dilepas sehingga satu seret sama dengan satu langkah undo.
- **Kurva Panah ala Excalidraw (`edges/arrowGeometry.ts`)**:
  - Konversi Catmull-Rom ke cubic bezier mengikuti `curveToBezier` Excalidraw dengan sedikit titik kontrol, sehingga panah mudah diedit tanpa kehilangan bentuk loop.
  - Bentuk disimpan relatif terhadap pangkal lalu diputar dan diskalakan seragam saat kartu dipindah, supaya loop tidak melar liar.

### Perbaikan
- Titik sisi kartu kini menerima pointer di atas isi kartu dan kontrol resize, sehingga menarik panah dari titik sisi tidak lagi menggeser kartu.
- Panah tanpa bentuk tersimpan selalu menampilkan titik edit saat dipilih.
- Fungsi kurva menyaring titik kosong agar data panah lama tidak membuat aplikasi crash.
- Indeks titik edit tidak lagi bisa menulis di luar panjang array, sumber crash `p3.x` dan `points[i + 1].x`.

### Lisensi & Versi
- Atribusi kode MIT `curveToBezier` Excalidraw dicatat di `docs/LICENSE_AUDIT.md`.
- Nomor versi diselaraskan ke `1.3.1` di seluruh workspace npm, `tauri.conf.json`, `Cargo.toml`, `Cargo.lock`, serta konstanta `APP_RELEASE_VERSION`.

---

## [v1.2.1] - 2026-12-13

Rilis perbaikan ketajaman teks di Desktop Windows/Linux serta penyempurnaan tata letak, safe-area kamera/status bar, dan ikon adaptif di Android.

### Perbaikan & Penyempurnaan UI/UX
- **Ketajaman Teks & Anti-Blur Kanvas Windows/Linux (`packages/board/src/styles/board.css`)**:
  - Menghapus `will-change: transform` dan `backface-visibility: hidden` dari `.sb-canvas-shell .react-flow__viewport` serta melepas `-webkit-font-smoothing: antialiased` global agar WebView2 Windows dan WebKitGTK Linux merender teks secara tajam pada DPI native di tiap level zoom tanpa layer bitmap terkompresi.
  - Menaikkan kontras isi catatan (`.sb-cm-host` / `.cm-editor`) ke `--sb-text-primary` serta mempertegas `--sb-text-secondary` dan `--sb-text-muted` untuk mode terang dan gelap.
- **Tata Letak Mobile/Android, Safe-Area Kamera, & Ikon Adaptif (`apps/web`, `packages/board`, `.github/workflows/release.yml`)**:
  - Menambahkan sumber ikon khusus Android `apps/desktop/src-tauri/icons/app-icon-android.png` (safe-zone 62% agar pas di dalam mask Adaptive Icon 66%).
  - Memasang `ViewCompat.setOnApplyWindowInsetsListener` (`systemBars` + `displayCutout`) pada `MainActivity.kt` di pipeline build Android serta `viewport-fit=cover` + `env(safe-area-inset-*)` di CSS agar header dan kontrol tidak tertutup kamera depan maupun gesture bar bawah.
  - Merapikan topbar kanvas mobile (`BoardRoomScreen.tsx` + `app.css`) agar seluruh tombol tampil utuh tanpa terpotong ke kanan, memperbaiki celah kosong besar di sidebar `ColonyWorkspaceScreen` mobile, memberi jarak pada angka tab `Papan` / `Sampah`, serta menyembunyikan `MiniMap` dan mengangkat tombol zoom di atas `FloatingDock` pada layar sempit.
- Nomor versi diselaraskan ke `1.2.1` di seluruh workspace npm, `tauri.conf.json`, `Cargo.toml` dan `Cargo.lock`, serta konstanta `APP_RELEASE_VERSION`.

---

## [v1.2.0] - 2026-12-12

Rilis penambahan format teks tebal/miring di catatan melalui pintasan papan ketik dan penanda waktu penambahan serta penyuntingan item di kanvas.

### Fitur Baru & Peningkatan
- **Bold & Italic Live Preview Markdown di Catatan (`packages/board/src/editor/noteMarkdown.ts`, `CollaborativeNoteEditor.tsx`)**:
  - Mendukung pintasan `Ctrl/Cmd+B` (tebal `**...**`) dan `Ctrl/Cmd+I` (miring `*...*`) termasuk kombinasi `***...***` pada item **Catatan** (`NoteNode`) dan **Progres/Hambatan** (`ProgressNode`).
  - Simbol Markdown disembunyikan otomatis saat dibaca dan tampil halus saat kursor menyentuhnya di mode edit, sambil tetap menyimpan teks Markdown murni di `Y.Text` agar kompatibel dengan kolaborasi realtime dan MCP AI agent.
- **Tag Waktu & Tanggal Ditambahkan / Diedit (`packages/board/src/components/ItemTimestampTag.tsx`)**:
  - Menampilkan stempel waktu ringkas di footer kartu ber-bingkai (`NoteNode`, `ProgressNode`, `CodeNode`, `TodoNode`, `KanbanNode`, dan `MediaNode` dokumen) serta tampilan melayang saat hover pada foto/video murni dan `ShapeNode`, lengkap dengan tooltip waktu **Ditambahkan** dan **Diedit**.
  - Memperketat pembaruan `updatedAt` di [doc.ts](file:///var/www/papan-gabut/packages/board/src/yjs/doc.ts) dan `server/internal/mcp/server.go` agar hanya berubah saat isi/konten disunting (bukan saat menggeser posisi, mengubah ukuran, atau auto-size kartu) tanpa mengotori riwayat Undo lokal (`Ctrl/Cmd+Z`).
- Nomor versi diselaraskan ke `1.2.0` di seluruh workspace npm, `tauri.conf.json`, `Cargo.toml` dan `Cargo.lock`, serta konstanta `APP_RELEASE_VERSION`.

---

## [v1.1.3] - 2026-12-12

Rilis perbaikan performa kanvas dan pemulihan akselerasi GPU WebKitGTK di Desktop Linux agar panning, zoom, dan interaksi kartu kembali mulus dan responsif.

### Perbaikan & Optimasi Performa
- **Pulihkan GPU Compositing Desktop Linux (`apps/desktop/src-tauri/src/main.rs`)**: Menghapus pemaksaan `WEBKIT_DISABLE_DMABUF_RENDERER=1` sehingga WebKitGTK kembali menggunakan akselerasi GPU DMA-BUF alih-alih jatuh ke software/CPU compositing.
- **Throttle Reflow Saat Pan/Drag (`packages/board/src/canvas/SporeCanvas.tsx`)**: Men-throttle pemanggilan `rf.screenToFlowPosition` di `handlePointerMove` (`80ms` gerak biasa, `150ms` saat menekan klik/panning) agar tidak memicu layout reflow di setiap frame geser, serta menurunkan ambang virtualisasi `onlyRenderVisibleElements` ke `> 24` node.
- **Isolasi Layout Kartu (`packages/board/src/styles/board.css`)**: Menambahkan `contain: layout style` pada `.sb-node-card` untuk menekan biaya repaint saat pan dan zoom tanpa memotong 4 titik handle panah.
- Nomor versi diselaraskan ke `1.1.3` di seluruh workspace npm, `tauri.conf.json`, `Cargo.toml` dan `Cargo.lock`, serta konstanta `APP_RELEASE_VERSION`.

---

## [v1.1.2] - 2026-12-11

Rilis peningkatan besar pada MCP Server untuk tata letak kanvas AI agent, panah hifa 4 sisi, jaminan anti-tumpuk berbasis bounding box asli, serta Skill Sporeboard MCP.

### Fitur Baru & Peningkatan
- **MCP Spatial Layout & Anti-Tumpuk AABB (`server/internal/mcp/layout.go`)**:
  - Deteksi tabrakan kini memakai posisi dan ukuran aktual (`width` dan `height`) tiap kartu ditambah jarak napas (`48px`), menggantikan jarak grid tetap sebelumnya.
  - `create_note` mendukung parameter `direction` (`right`, `bottom`, `left`, `top`, `auto`) terhadap `near_item_id`, koordinat eksplisit `x`/`y` dengan auto-nudge otomatis (`adjusted: true` bila bertabrakan), serta ukuran `width`/`height` opsional.
  - `read_board` kini menyertakan `width`, `height`, ringkasan `bounds` area kanvas terpakai, serta `sourceHandle` dan `targetHandle` pada setiap panah.
- **Panah Hifa 4 Sisi untuk AI Agent (`connect_items` & `update_edge`)**:
  - `connect_items` mendukung `source_side` dan `target_side` (`top`, `right`, `bottom`, `left`, atau `auto` berdasarkan posisi pusat kedua kartu), menyimpan `sourceHandle`/`targetHandle` ke Y.Doc, dan mencegah duplikasi panah identik.
  - Tool baru `update_edge` memungkinkan agent memperbarui sisi pangkal/ujung maupun label pada panah yang sudah ada.
- **Tool Tata Letak & Rapikan Kolektif (`move_item` & `arrange_items`)**:
  - `move_item` untuk menggeser atau mengubah ukuran satu kartu dengan jaminan anti-tumpuk, auto-rapikan panah terkait, serta proteksi Awareness (ditolak bila sedang aktif diedit manusia).
  - `arrange_items` untuk menata sekumpulan item secara rapi dalam pola `row`, `column`, `grid`, atau `flow`/`tree` (horizontal maupun vertikal), menghindari tabrakan dengan item lain di luar grup, melewati item yang sedang diedit manusia (`skippedEditingIds`), dan merapikan ulang 4 sisi panah terkait.
- **MCP Server Instructions & Skill (`skills/sporeboard-mcp/SKILL.md`)**:
  - Menambahkan `mcp.ServerOptions.Instructions` di server MCP dan berkas Skill standar `skills/sporeboard-mcp/SKILL.md` sebagai panduan pola diagram dan tata letak kanvas untuk AI agent.

### Perbaikan & Stabilitas
- Penambahan unit test menyeluruh di `server/internal/mcp/layout_test.go` dan `server/internal/mcp/mcp_test.go`.
- Nomor versi diselaraskan ke `1.1.2` di seluruh workspace npm, `tauri.conf.json`, `Cargo.toml` dan `Cargo.lock`, serta konstanta `APP_RELEASE_VERSION`.

---

## [v1.1.1] - 2026-12-11

Rilis perbaikan dan penyempurnaan pengalaman kanvas, pengeditan dokumen langsung, penemuan server LAN otomatis, serta stabilitas aplikasi Desktop Linux dan Android.

### Fitur Baru & Peningkatan
- **Scroll Langsung Saat Hover di Semua Item Kanvas (`useHoverScrollRef`)**:
  - Catatan (`NoteNode`), Progres/Hambatan (`ProgressNode`), Kode (`CodeNode`), Daftar Kerja (`TodoNode`), Kanban (`KanbanNode`), dan Pratinjau Dokumen (`MediaNode`) kini bisa langsung di-scroll saat kursor berada di atas kartu tanpa harus double klik terlebih dahulu.
  - Editor CodeMirror memakai `Compartment` `EditorView.editable` serta isolasi pointer pada `.cm-content`/`.cm-gutters` saat mode baca sehingga drag kartu, seret scrollbar, double klik untuk edit, dan custom hardware cursor tetap mulus.
  - Item pendek tanpa overflow atau gestur `Ctrl/Cmd + Wheel` (pinch zoom) tetap meneruskan scroll ke zoom kanvas.
- **Editor Dokumen Fokus & Tool MCP File (`DocumentEditorModal`, `server/internal/mcp/files.go`)**:
  - Menyunting berkas unggahan `.md`/teks, `.docx`, dan `.xlsx`/`.csv` langsung dari kartu kanvas dengan riwayat 10 versi, deteksi konflik `fileHash`, serta dukungan tool MCP `read_board_file` dan `update_board_file`.
- **Discovery Server LAN Otomatis & Patch Android**:
  - Responder UDP LAN (`SPOREBOARD_DISCOVER_V1`) dan scanner desktop/mobile untuk mempermudah bergabung ke koloni di jaringan lokal, disertai izin trafik HTTP LAN pada konfigurasi keamanan jaringan Android.

### Perbaikan & Stabilitas
- **Desktop Linux WebKitGTK**: Otomatis menyetel `WEBKIT_DISABLE_DMABUF_RENDERER=1` di `apps/desktop/src-tauri/src/main.rs`, mengikat Vite dev server ke `127.0.0.1:5173`, dan menyelaraskan script `tauri:dev`/`tauri:build` di `apps/desktop/package.json`.
- Nomor versi diselaraskan ke `1.1.1` di seluruh workspace npm, `tauri.conf.json`, `Cargo.toml` dan `Cargo.lock`, serta konstanta `APP_RELEASE_VERSION`.

---

## [v1.1.0] - 2026-12-05

Rilis minor setelah 1.0.0 yang menambahkan item khusus menulis kode di kanvas kolaboratif, ikon launcher Android lengkap, dan penandatanganan APK rilis di pipeline CI.

### Fitur Baru & Peningkatan
- **Item Kode Kolaboratif (`CodeNode`, `CollaborativeCodeEditor`)**:
  - Jenis item baru di papan untuk menulis dan mengedit kode bersama secara real-time lewat editor CodeMirror yang terikat `Y.Text` dengan `yCollab` dan awareness, lengkap dengan judul dan pemilih bahasa di header kartu.
  - Registry `CODE_LANGUAGES` mendukung 13 bahasa: Plaintext, JavaScript, TypeScript, JSX, TSX, HTML, CSS, JSON, Python, Go, Rust, SQL, dan Bash. Bahasa default adalah JavaScript, dan nilai bahasa tak dikenal dari input agent dinormalisasi ke Plaintext agar highlight tidak salah.
  - Item kode yang dibuat AI agent tetap menampilkan badge pembuat agent seperti jenis item lain.
- **Ikon Launcher Android (`apps/desktop/src-tauri/icons/android`)**:
  - Ikon launcher Android ditambahkan lengkap untuk semua densitas mipmap (mdpi sampai xxxhdpi), termasuk varian foreground, background, monochrome, dan round.
- **APK Rilis Ditandatangani di CI (`.github/workflows/release.yml`)**:
  - APK Android kini di-zipalign dan ditandatangani memakai release keystore dari repository secrets dengan alias `sporeboard`, lalu diverifikasi dengan `apksigner verify` sebelum diunggah sebagai aset rilis.
  - Nama aset mengikuti pola baru `Sporeboard_<versi>_android.apk` (misalnya `Sporeboard_1.1.0_android.apk`), menggantikan `app-universal-release-unsigned.apk` pada rilis sebelumnya.

### Stabilitas
- Nomor versi diselaraskan ke `1.1.0` di seluruh workspace npm, `tauri.conf.json`, `Cargo.toml` dan `Cargo.lock`, serta konstanta `APP_RELEASE_VERSION`.

---

## [v1.0.0] - 2026-12-05

Rilis stabil pertama Sporeboard. Seluruh fitur inti papan koloni, sinkronisasi real-time, tempat sampah, dan integrasi MCP agent dinyatakan siap produksi.

### Fitur Baru & Peningkatan
- **Tempat Sampah Dua Lapis dengan Retensi 30 Hari (`server/internal/api/trash.go`)**:
  - Item, panah, dan papan yang dihapus disimpan di tempat sampah selama `TRASH_RETENTION_DAYS` (default 30 hari) sebelum dibuang permanen otomatis.
  - Sapuan latar berjalan tiap `TrashSweepIntervalMins` (default 60 menit) di dalam server, ditambah subperintah CLI `sporeboard cleanup-trash --data-dir --retention-days` untuk penyapuan terjadwal di sisi self-host.
  - Lapis papan memakai jalur purge yang sama dengan penghapusan manual (tombstone, `CloseBoard`, `ClearDocument`), sehingga klien offline menjawab `410 Gone` dan tidak membangkitkan papan zombie dari cache IndexedDB.
  - Lapis item dan panah membuang entri Y.Doc ber-flag `deleted` yang kedaluwarsa lewat `Hub.MutateBoard`, lalu mereplikasi diff ke semua peer.
- **Panel Pulihkan dan Hapus Permanen (`DeletedItemsPanel`)**:
  - Daftar item dan panah yang terhapus lengkap dengan hitungan hari sisa retensi, tombol **Pulihkan**, dan hapus permanen berbasis konfirmasi.
  - Hak akses hapus dan pulih tetap diperiksa di server Go dengan SQLite, bukan di client atau Yjs.
- **Penghapusan Koloni Penuh (`handleDeleteColony`)**:
  - Pemilik koloni dapat menghapus koloni beserta seluruh papan dan anggotanya dari satu titik, dengan pemeriksaan RBAC atomik di server serta penanganan galat iterasi baris yang lebih ketat.
- **Panah Hifa Berwarna dan Undo/Redo Presisi (`HyphaEdge`, `boardDoc`)**:
  - Warna panah tersimpan di Y.Doc (`color`), dinormalisasi lewat `normalizeHexColor`, dan otomatis mengikuti warna kursor pemiliknya.
  - Penghapusan multi-select panah, pemulihan item, dan penghapusan panah dirakit sebagai satu transaksi dengan `undoManager.stopCapturing()`, sehingga masing-masing menjadi tepat satu langkah undo atau redo.
- **Cursor Agent AI Meluncur di Kanvas (`glideCursor` di `server/internal/mcp/server.go`)**:
  - Perpindahan kursor agent disiarkan bertahap dengan easing dari posisi terakhir menuju jangkar item (`itemAnchorPos`), memakai mutex `cursorMu` dan peta `lastCursors` agar gerakan tampak mulus, bukan melompat.
- **Perbaikan Tombol dan Form Input**:
  - Penyesuaian keadaan fokus, jarak, dan validasi pada tombol serta kolom input di layar masuk, ruang kerja, dan papan.

### Dokumentasi
- Logo resmi, badge tech stack, panduan penggunaan, dan panduan pengembangan ditambahkan ke `README.md`.

### Stabilitas
- Nomor versi diselaraskan ke `1.0.0` di seluruh workspace npm, `tauri.conf.json`, `Cargo.toml`, dan konstanta `APP_RELEASE_VERSION`.

---

## [v0.3.2-beta] - 2026-12-03

### Fitur Baru & Peningkatan
- **Showcase Kanvas Sinematik 60 FPS (`JoinCanvasShowcase` & `showcaseStory`)**:
  - Sisi kanan layar masuk kini menampilkan panggung kanvas sinematik 29 detik yang berjalan 60 FPS (mutasi DOM ref langsung via `requestAnimationFrame`), mengisahkan kolaborasi nyata tim game indie (**Steve**, **Alex**, dan **Agent-Core**) dengan 6 kartu hidup (Ide Bos, Sketsa Arena Bos SVG, Checklist Demo, Hambatan Kritis + utas komentar, Kartu AI Agent, dan Milestone Voting `2/2`), 5 panah hifa organik, kamera pan & zoom fokus, serta dukungan `reduceMotion`.
- **Multi-Koloni Tersimpan & Switcher Sidebar (`ColonySwitcher` & `POST /api/colonies/{id}/leave`)**:
  - Pengguna dapat menyimpan banyak sesi koloni di satu perangkat (`sporeboard.sessions.v2`), berpindah koloni dari sidebar atau layar masuk, serta keluar sukarela dari koloni dengan konfirmasi aman bagi Pemilik.
- **Logo Resmi Atelier S & Ganti Nama Kanvas**:
  - Penerapan logo resmi Sporeboard (`Atelier S: Calligraphic Flow`) di Web, Desktop Tauri, dan Ekstensi IDE, serta fitur ganti nama kanvas inline (`PATCH /api/boards/{boardId}`).

---

## [v0.3.1-beta] - 2026-12-03

### Fitur Baru & Peningkatan
- **Smooth Native Hardware Cursor 4 Bentuk (`cursorDataUri` & `LocalCustomCursor`)**:
  - Mengganti overlay DOM cursor lokal menjadi Native Hardware OS Cursor (`0ms` lag, tetap mulus saat drag kanvas/kartu di `60Hz`-`240Hz`) dengan 4 bentuk seragam berwarna pilihan user dan garis tepi putih tipis: **Panah (`arrow`)**, **Ketik (`text` I-beam membulat)**, **Siap Geser (`grab` tangan terbuka)**, dan **Sedang Geser (`grabbing` tangan menggenggam)**.
  - Saat di dalam kanvas, label nama pemilik dibake langsung ke SVG hardware cursor (lebar maks `128px`) dengan fallback aman ke ikon saja.
  - Kotak Pratinjau pada `CursorColorCustomizer` kini menampilkan ketiga bentuk sekaligus (Panah + label nama, Ketik, dan Geser).
- **Gerakan Cursor Kolaborator 60fps (`SporeCursors`)**:
  - Menambahkan interpolasi `requestAnimationFrame` eksponensial sub-pixel pada cursor kolaborator dan AI agent (mematuhi preferensi `reduceMotion`).
- **Auto Update Lintas Platform & Verifikasi SHA-256**:
  - **Desktop (Windows & Linux)**: Pengecekan otomatis saat startup dan tombol **Cek pembaruan** di tab Pengaturan via GitHub Releases API (menyertakan rilis beta), banner konfirmasi (`UpdateBanner`) dengan progress bar unduh, verifikasi integritas **SHA-256** terhadap `SHA256SUMS.txt` dari CI, serta pemasangan otomatis (Windows `.exe`/`.msi`, Linux `.AppImage` auto-replace + restart, Linux `.deb` buka installer sistem) setelah mematikan sidecar & tunnel secara bersih.
  - **Android & Web**: Notifikasi pembaruan dengan tautan unduh APK / halaman rilis terbaru.

---

## [v0.3.0-beta] - 2026-12-03

### Fitur Baru
- **Custom Cursor Panah Warna Penuh Global (`LocalCustomCursor` & `CursorGraphic`)**:
  - Menggantikan cursor standar OS dengan panah sudut membulat berisi warna penuh, garis tepi putih tipis (`1.75px`), dan bayangan halus di seluruh layar aplikasi/web (Halaman Join, Workspace, Papan Kanvas, dan webview IDE).
  - Cursor lokal di halaman Join dan Workspace menampilkan panah saja agar tidak menghalangi interaksi tombol; saat berada di dalam papan kanvas, label nama pemilik tampil menempel dengan latar sesuai warna cursor dan teks putih (`#FFFFFF`).
  - Otomatis menampilkan cursor teks (I-beam) saat pointer berada di atas kolom input atau editor catatan, serta otomatis nonaktif pada perangkat layar sentuh (`pointer: coarse`).
- **Kustomisasi Warna Cursor Bebas & Kotak Live Preview (`CursorColorCustomizer`)**:
  - Menyediakan gabungan 10 warna preset kurasi, color picker visual bebas, dan input kode hex (`#RRGGBB`) yang disinkronkan dua arah, lengkap dengan kotak pratinjau cursor panah + label nama pemilik.
  - Dilengkapi peringatan kontras ringan (non-blocking) berdasarkan perhitungan kontras WCAG terhadap teks putih apabila warna terlalu terang.
  - Tersedia di 3 lokasi: halaman Join/Buat koloni (langsung mengubah cursor lokal secara live), tab Pengaturan di Workspace, dan tombol popover cepat di topbar kanan Papan Kanvas.
- **Keseragaman Cursor Kolaborator & AI Agent + Sinkronisasi Realtime**:
  - Seluruh cursor kolaborator manusia dan AI agent di kanvas kini memakai bentuk panah warna penuh + label bertulisan putih (AI agent dibedakan lewat label `agent: <nama> (<pemilik>)`).
  - Perubahan warna cursor langsung disiarkan lewat Yjs Awareness ke seluruh kolaborator yang terhubung di papan secara realtime dan disimpan ke server melalui endpoint `PATCH /api/colonies/{id}/members/me` (dengan validasi hex ketat di server Go + pembaruan sesi aktif di `Sync Hub`).

---

## [v0.2.0-beta] - 2026-12-02

### Fitur Baru
- **Sidecar Server Otomatis di Aplikasi Desktop (Linux & Windows)**:
  - Binary `sporeboard-server` sekarang dibundel langsung ke dalam installer desktop (`.deb`, `.AppImage`, `.msi`, `.exe`) dan otomatis menyala di latar belakang saat aplikasi dibuka (mencari port kosong mulai dari `8080`, menyimpan data di folder data aplikasi, tetap hidup saat diminimalkan ke system tray, dan berhenti bersih saat Keluar).
  - Pengguna desktop tidak perlu lagi menjalankan terminal atau mengetik URL server secara manual untuk membuat koloni.
- **Deteksi IP LAN Otomatis & Web UI Tertanam (`embedweb`)**:
  - Server Go mendeteksi alamat IP Wi-Fi/LAN lokal secara otomatis untuk tautan undangan dan menyajikan Web UI langsung dari satu binary, sehingga rekan satu jaringan bisa langsung bergabung lewat browser tanpa instalasi tambahan.
- **Berbagi ke Internet (Cloudflare Quick Tunnel & Tailscale)**:
  - Menambahkan panel **Akses Jaringan dan Bagikan ke Internet** pada tab Anggota untuk pemilik koloni di Desktop.
  - Mendukung Cloudflare Quick Tunnel (dengan unduhan otomatis binary resmi saat pertama kali diklik) serta deteksi otomatis Tailscale/MagicDNS.
  - Endpoint kontrol lokal `POST /api/local/public-url` diamankan dengan secret acak loopback-only dan validasi exact-host CORS/WebSocket Origin.
- **Layar Awal Ramah Pengguna Awam**:
  - Kolom `Alamat server` disembunyikan di balik toggle **Pengaturan server (Lanjutan)** dan diganti pill status server lokal yang ringkas.
  - Tab **Pakai kode undangan** memakai input pintar yang menerima tautan undangan lengkap (otomatis memecah alamat server dan kode 6 karakter) maupun kode 6 karakter saja.
- **Kanban Lengkap untuk Manusia dan AI Agent**:
  - Menambahkan aksi `move` (`Belum`, `Dikerjakan`, `Tinjau`, `Selesai`) dan `delete` di server Go serta tombol pindah kolom (`<`, `>`), hapus (`x`), dan drag-and-drop tugas antar kolom di UI Kanban.
  - Aturan keamanan AI Agent via `/mcp` tetap berlaku (klaim atomik dan hanya manusia yang dapat memindahkan tugas ke Selesai).
- **Pure Foto/Video & Pratinjau Inline Docs/Excel**:
  - Foto dan video yang selesai diunggah tampil murni tanpa kotak card, header, atau footer pembungkus, dengan rasio aspek otomatis dan tombol aksi melayang saat hover atau terpilih.
  - Pratinjau inline di dalam kanvas untuk berkas `.docx` (`mammoth` dengan sanitasi HTML anti-XSS), `.xlsx` multi-sheet (`read-excel-file`), `.csv`, `.txt`/`.md`, dan `.pdf` dengan ukuran kartu otomatis menyesuaikan isi.

### Perbaikan & Peningkatan Interaksi Kanvas
- **Perbaikan Tuntas Kedipan (Flicker) Saat Menggeser Item**:
  - Memindahkan pengelolaan node kanvas ke `useState` + `applyNodeChanges` dengan rekonsiliasi Yjs (`nodeReconcile.ts`) agar `measured`, dimensi node, dan `handleBounds` React Flow v12 tidak pernah terhapus menjadi `visibility: hidden` saat drag.
  - Menambahkan `arePeerListsEqual` di `usePresence.ts` dan stabilisasi callback di `BoardRoomScreen.tsx` serta ekstensi IDE agar gerakan kursor lokal tidak memicu re-render berulang.
- **Geser Kartu Gaya FigJam/Miro**:
  - Seluruh badan dan header 6 jenis kartu bisa langsung ditarik untuk menggeser posisi; klik ganda membuka mode edit teks/judul (`Esc` atau klik kanvas kosong untuk keluar).
- **Panah Hifa 4 Sisi Bebas, Preview Live, Hapus, & Pindah Ujung**:
  - Keempat sisi kartu (`top`, `right`, `bottom`, `left`) bebas dipakai sebagai asal maupun tujuan (`ConnectionMode.Loose`), lengkap dengan kurva preview yang mengikuti kursor secara live.
  - Menghapus tombol `+ Label` yang tidak diperlukan dan menyisakan tombol **Hapus** plus shortcut `Delete`/`Backspace`.
  - Menambahkan 2 titik pegangan terlihat di pangkal dan ujung panah terpilih untuk memindahkan panah ke sisi/item lain lewat klik maupun seret (otomatis batal aman ke posisi awal bila dilepas di area kosong).
- **Pembersihan Topbar**: Menghapus tombol `Animasi aktif/mati` dari topbar kanvas (preferensi `prefers-reduced-motion` OS tetap otomatis dipatuhi).

---

## [v0.1.0-beta.1] - 2026-12-02

### Rilis Perdana Beta
- Fondasi monorepo open source Sporeboard berlisensi AGPL-3.0 (`packages/shared`, `packages/board`, `apps/web`, `apps/desktop`, `apps/vscode`, `server/`).
- Server tunggal Go + SQLite WAL + CRDT Yjs (`Deln0r/ygo`), autentikasi kode undangan 6 karakter, matriks RBAC koloni, chunked upload hingga 100 MB, backup/restore `VACUUM INTO`, dan server MCP `/mcp` dengan komunikasi antar AI agent.
- Kanvas kolaboratif offline-first berbasis React Flow, CodeMirror 6 (`Y.Text`), `y-indexeddb`, cursor spora real-time, Dual Mode (`Quiet Stone Paper` & `Quiet Graphite Studio`), 6 tipe kartu modular, pembungkus Tauri 2 (Linux, Windows, Android WorkManager), serta ekstensi `.vsix` untuk VS Code dan Antigravity IDE.
