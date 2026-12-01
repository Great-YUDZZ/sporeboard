use base64::{engine::general_purpose::STANDARD, Engine as _};
use serde::Serialize;
use std::fs;
use std::path::PathBuf;
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Manager};

const MAX_SYNC_PAYLOAD_BYTES: usize = 8 * 1024 * 1024;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncQueueStatus {
    pub pending_outbox_files: usize,
    pub pending_inbox_files: usize,
    pub data_dir: String,
}

fn sanitize_board_id(raw: &str) -> Result<String, String> {
    let clean: String = raw
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '_' || *c == '-')
        .collect();
    if clean.is_empty() || clean.len() > 80 {
        return Err("boardId tidak valid".to_string());
    }
    Ok(clean)
}

fn queue_dir(app: &AppHandle, kind: &str, board_id: &str) -> Result<PathBuf, String> {
    let base = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("gagal menentukan app_data_dir: {e}"))?;
    let safe_board = sanitize_board_id(board_id)?;
    let dir = base.join("sync").join(kind).join(safe_board);
    fs::create_dir_all(&dir).map_err(|e| format!("gagal membuat folder {kind}: {e}"))?;
    Ok(dir)
}

/// Menulis update Yjs biner tertunda ke outbox/ agar dikirim oleh Android WorkManager
/// atau background sync ketika jaringan kembali tersambung (batas 8 MB).
#[tauri::command]
fn enqueue_outbox_update(
    app: AppHandle,
    board_id: String,
    update_base64: String,
) -> Result<String, String> {
    let bytes = STANDARD
        .decode(update_base64.trim())
        .map_err(|e| format!("base64 tidak valid: {e}"))?;
    if bytes.is_empty() {
        return Err("payload update kosong".to_string());
    }
    if bytes.len() > MAX_SYNC_PAYLOAD_BYTES {
        return Err("ukuran update melampaui batas 8 MB; tunggu sinkronisasi WebSocket".to_string());
    }
    let dir = queue_dir(&app, "outbox", &board_id)?;
    let stamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    let file_name = format!("{stamp}.yjs");
    let path = dir.join(&file_name);
    fs::write(&path, bytes).map_err(|e| format!("gagal menyimpan file outbox: {e}"))?;
    Ok(file_name)
}

/// Membaca dan membersihkan seluruh file update biner dari inbox/ agar langsung
/// diterapkan ke dokumen Yjs saat aplikasi dibuka kembali.
#[tauri::command]
fn drain_inbox_updates(app: AppHandle, board_id: String) -> Result<Vec<String>, String> {
    let dir = queue_dir(&app, "inbox", &board_id)?;
    let mut entries: Vec<PathBuf> = fs::read_dir(&dir)
        .map_err(|e| format!("gagal membaca inbox: {e}"))?
        .filter_map(|e| e.ok().map(|v| v.path()))
        .filter(|p| p.extension().and_then(|ext| ext.to_str()) == Some("yjs"))
        .collect();
    entries.sort();

    let mut encoded = Vec::with_capacity(entries.len());
    for path in entries {
        if let Ok(bytes) = fs::read(&path) {
            if !bytes.is_empty() && bytes.len() <= MAX_SYNC_PAYLOAD_BYTES {
                encoded.push(STANDARD.encode(bytes));
            }
        }
        let _ = fs::remove_file(&path);
    }
    Ok(encoded)
}

/// Melaporkan jumlah file antrean outbox dan inbox saat ini untuk menu status tray.
#[tauri::command]
fn get_sync_queue_status(app: AppHandle) -> Result<SyncQueueStatus, String> {
    let base = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("gagal membaca app_data_dir: {e}"))?;
    let sync_root = base.join("sync");
    let count_dir = |sub: &str| -> usize {
        let root = sync_root.join(sub);
        fs::read_dir(root)
            .ok()
            .into_iter()
            .flatten()
            .filter_map(|e| e.ok())
            .filter_map(|board_entry| fs::read_dir(board_entry.path()).ok())
            .flatten()
            .filter_map(|f| f.ok())
            .count()
    };
    Ok(SyncQueueStatus {
        pending_outbox_files: count_dir("outbox"),
        pending_inbox_files: count_dir("inbox"),
        data_dir: sync_root.to_string_lossy().to_string(),
    })
}

#[cfg(desktop)]
fn setup_desktop_tray(app: &mut tauri::App) -> tauri::Result<()> {
    use tauri::menu::{Menu, MenuItem};
    use tauri::tray::TrayIconBuilder;

    let open_item = MenuItem::with_id(app, "open", "Buka Sporeboard", true, None::<&str>)?;
    let status_item = MenuItem::with_id(app, "status", "Status Sinkronisasi: Aktif", false, None::<&str>)?;
    let quit_item = MenuItem::with_id(app, "quit", "Keluar", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&open_item, &status_item, &quit_item])?;

    let mut builder = TrayIconBuilder::new()
        .menu(&menu)
        .tooltip("Sporeboard")
        .on_menu_event(|app_handle, event| match event.id().as_ref() {
            "open" => {
                if let Some(window) = app_handle.get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.set_focus();
                }
            }
            "quit" => {
                app_handle.exit(0);
            }
            _ => {}
        });

    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }
    builder.build(app)?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            enqueue_outbox_update,
            drain_inbox_updates,
            get_sync_queue_status
        ])
        .setup(|app| {
            #[cfg(desktop)]
            setup_desktop_tray(app)?;
            Ok(())
        });

    #[cfg(desktop)]
    let builder = builder.on_window_event(|window, event| {
        // Menutup jendela utama menyembunyikan ke system tray agar sinkronisasi tetap berjalan.
        if let tauri::WindowEvent::CloseRequested { api, .. } = event {
            let _ = window.hide();
            api.prevent_close();
        }
    });

    builder
        .run(tauri::generate_context!())
        .expect("gagal menjalankan aplikasi desktop Sporeboard");
}
