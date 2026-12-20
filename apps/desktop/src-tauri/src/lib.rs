use base64::{engine::general_purpose::STANDARD, Engine as _};
use serde::Serialize;
use std::fs;
use std::path::PathBuf;
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Manager};

mod discovery;
mod project_files;
#[cfg(desktop)]
mod sidecar;
#[cfg(desktop)]
mod tunnel;
#[cfg(desktop)]
mod updater;

#[cfg(desktop)]
use sidecar::{LocalServerStatus, SidecarManager};
#[cfg(desktop)]
use tunnel::{TunnelCapabilities, TunnelManager};
#[cfg(desktop)]
use updater::{AppUpdateInfo, AppUpdateInstallResult, AppVersionInfo};

#[cfg(desktop)]
pub struct DesktopHostState {
    pub sidecar: SidecarManager,
    pub tunnel: TunnelManager,
}

#[cfg(not(desktop))]
#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LocalServerStatus {
    pub supported: bool,
    pub status: String,
}

#[cfg(not(desktop))]
#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TunnelCapabilities {
    pub supported: bool,
    pub cloudflared_installed: bool,
    pub tailscale_installed: bool,
    pub tailscale_running: bool,
}

#[cfg(not(desktop))]
#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppVersionInfo {
    pub current_version: String,
    pub platform: String,
    pub install_kind: String,
    pub auto_install_supported: bool,
}

#[cfg(not(desktop))]
#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppUpdateInfo {
    pub current_version: String,
    pub latest_version: String,
    pub update_available: bool,
    pub prerelease: bool,
    pub release_url: String,
    pub release_notes: String,
    pub install_kind: String,
    pub can_auto_install: bool,
}

#[cfg(not(desktop))]
#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppUpdateInstallResult {
    pub launched: bool,
    pub will_restart: bool,
    pub verified_sha256: bool,
    pub downloaded_path: String,
    pub message: String,
}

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

#[tauri::command]
fn get_local_server_status(app: AppHandle) -> LocalServerStatus {
    #[cfg(desktop)]
    {
        if let Some(state) = app.try_state::<DesktopHostState>() {
            return state.sidecar.status();
        }
        return LocalServerStatus::starting();
    }
    #[cfg(not(desktop))]
    {
        let _ = app;
        LocalServerStatus {
            supported: false,
            status: "unsupported".to_string(),
        }
    }
}

#[tauri::command]
async fn restart_local_server(app: AppHandle) -> Result<LocalServerStatus, String> {
    #[cfg(desktop)]
    {
        let app_clone = app.clone();
        tauri::async_runtime::spawn_blocking(move || {
            let state = app_clone.state::<DesktopHostState>();
            state.tunnel.stop_child();
            state.sidecar.start(&app_clone)
        })
        .await
        .map_err(|e| format!("Gagal memulai ulang server: {e}"))
    }
    #[cfg(not(desktop))]
    {
        let _ = app;
        Err("Server lokal tidak didukung di perangkat mobile.".to_string())
    }
}

#[tauri::command]
fn get_tunnel_capabilities(app: AppHandle) -> TunnelCapabilities {
    #[cfg(desktop)]
    {
        let state = app.state::<DesktopHostState>();
        let port = state.sidecar.status().port;
        return state.tunnel.capabilities(&app, port);
    }
    #[cfg(not(desktop))]
    {
        let _ = app;
        TunnelCapabilities {
            supported: false,
            cloudflared_installed: false,
            tailscale_installed: false,
            tailscale_running: false,
        }
    }
}

#[tauri::command]
async fn start_cloudflare_tunnel(app: AppHandle) -> Result<LocalServerStatus, String> {
    #[cfg(desktop)]
    {
        let app_clone = app.clone();
        tauri::async_runtime::spawn_blocking(move || {
            let state = app_clone.state::<DesktopHostState>();
            state.tunnel.start_cloudflare(&app_clone, &state.sidecar)
        })
        .await
        .map_err(|e| format!("Gagal menyalakan Cloudflare Tunnel: {e}"))?
    }
    #[cfg(not(desktop))]
    {
        let _ = app;
        Err("Tunnel tidak didukung di perangkat mobile.".to_string())
    }
}

#[tauri::command]
async fn start_tailscale_share(app: AppHandle) -> Result<LocalServerStatus, String> {
    #[cfg(desktop)]
    {
        let app_clone = app.clone();
        tauri::async_runtime::spawn_blocking(move || {
            let state = app_clone.state::<DesktopHostState>();
            state.tunnel.start_tailscale(&app_clone, &state.sidecar)
        })
        .await
        .map_err(|e| format!("Gagal mengaktifkan Tailscale: {e}"))?
    }
    #[cfg(not(desktop))]
    {
        let _ = app;
        Err("Tailscale share tidak didukung di perangkat mobile.".to_string())
    }
}

#[tauri::command]
async fn stop_internet_tunnel(app: AppHandle) -> Result<LocalServerStatus, String> {
    #[cfg(desktop)]
    {
        let app_clone = app.clone();
        tauri::async_runtime::spawn_blocking(move || {
            let state = app_clone.state::<DesktopHostState>();
            state.tunnel.stop(&app_clone, &state.sidecar)
        })
        .await
        .map_err(|e| format!("Gagal mematikan tunnel: {e}"))?
    }
    #[cfg(not(desktop))]
    {
        let _ = app;
        Err("Tunnel tidak didukung di perangkat mobile.".to_string())
    }
}

#[tauri::command]
fn open_tailscale_download() -> Result<(), String> {
    #[cfg(desktop)]
    {
        return tunnel::open_tailscale_download_page();
    }
    #[cfg(not(desktop))]
    {
        Err("Hanya tersedia di aplikasi desktop.".to_string())
    }
}

#[tauri::command]
fn get_app_version_info() -> AppVersionInfo {
    #[cfg(desktop)]
    {
        return updater::version_info();
    }
    #[cfg(not(desktop))]
    {
        AppVersionInfo {
            current_version: env!("CARGO_PKG_VERSION").to_string(),
            platform: "mobile".to_string(),
            install_kind: "android-apk".to_string(),
            auto_install_supported: false,
        }
    }
}

#[tauri::command]
async fn check_for_app_update() -> Result<AppUpdateInfo, String> {
    #[cfg(desktop)]
    {
        tauri::async_runtime::spawn_blocking(updater::check_for_update)
            .await
            .map_err(|e| format!("Gagal memeriksa pembaruan: {e}"))?
    }
    #[cfg(not(desktop))]
    {
        Err("Pengecekan pembaruan native hanya tersedia di desktop.".to_string())
    }
}

#[tauri::command]
async fn download_and_install_update(
    app: AppHandle,
    asset_url: String,
    asset_name: String,
    checksum_url: Option<String>,
) -> Result<AppUpdateInstallResult, String> {
    #[cfg(desktop)]
    {
        let app_clone = app.clone();
        tauri::async_runtime::spawn_blocking(move || {
            let state = app_clone.state::<DesktopHostState>();
            updater::download_and_install_update(
                &app_clone,
                &state.sidecar,
                &state.tunnel,
                &asset_url,
                &asset_name,
                checksum_url.as_deref(),
            )
        })
        .await
        .map_err(|e| format!("Gagal memasang pembaruan: {e}"))?
    }
    #[cfg(not(desktop))]
    {
        let _ = (app, asset_url, asset_name, checksum_url);
        Err("Pemasangan otomatis hanya didukung di aplikasi desktop.".to_string())
    }
}

#[tauri::command]
fn open_release_url(url: String) -> Result<(), String> {
    #[cfg(desktop)]
    {
        return updater::open_release_url(&url);
    }
    #[cfg(not(desktop))]
    {
        let _ = url;
        Err("Hanya tersedia di aplikasi desktop.".to_string())
    }
}

#[cfg(desktop)]
fn setup_desktop_tray(app: &mut tauri::App) -> tauri::Result<()> {
    use tauri::menu::{Menu, MenuItem};
    use tauri::tray::TrayIconBuilder;

    let open_item = MenuItem::with_id(app, "open", "Buka Sporeboard", true, None::<&str>)?;
    let status_item = MenuItem::with_id(app, "status", "Server Lokal & Sinkronisasi: Aktif", false, None::<&str>)?;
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
                if let Some(state) = app_handle.try_state::<DesktopHostState>() {
                    state.tunnel.stop_child();
                    state.sidecar.shutdown();
                }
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

#[tauri::command]
async fn discover_lan_servers(
    timeout_ms: Option<u64>,
) -> Result<Vec<discovery::DiscoveredLanServer>, String> {
    let wait = timeout_ms.unwrap_or(1200);
    tauri::async_runtime::spawn_blocking(move || discovery::discover_servers(wait))
        .await
        .map_err(|e| format!("Pemindaian LAN gagal: {e}"))?
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            enqueue_outbox_update,
            drain_inbox_updates,
            get_sync_queue_status,
            discover_lan_servers,
            get_local_server_status,
            restart_local_server,
            get_tunnel_capabilities,
            start_cloudflare_tunnel,
            start_tailscale_share,
            stop_internet_tunnel,
            open_tailscale_download,
            get_app_version_info,
            check_for_app_update,
            download_and_install_update,
            open_release_url,
            project_files::pick_project_folder,
            project_files::scan_project_tree,
            project_files::read_project_file,
            project_files::read_dropped_file,
            project_files::read_git_status,
            project_files::save_export_file
        ])
        .setup(|app| {
            // State folder project dipakai command di semua target; isinya hanya
            // relevan di desktop, tapi tipe harus tersedia agar handler bisa dikompilasi.
            app.manage(project_files::ProjectRootState::default());
            app.manage(project_files::DroppedPathsState::default());
            #[cfg(desktop)]
            {
                app.manage(DesktopHostState {
                    sidecar: SidecarManager::new(),
                    tunnel: TunnelManager::new(),
                });
                setup_desktop_tray(app)?;
                let app_handle = app.handle().clone();
                std::thread::spawn(move || {
                    let state = app_handle.state::<DesktopHostState>();
                    let _ = state.sidecar.start(&app_handle);
                });
            }
            Ok(())
        });

    #[cfg(desktop)]
    let builder = builder.on_window_event(|window, event| {
        use tauri::Emitter;
        match event {
            // Menutup jendela utama menyembunyikan ke system tray agar sinkronisasi tetap berjalan.
            tauri::WindowEvent::CloseRequested { api, .. } => {
                let _ = window.hide();
                api.prevent_close();
            }
            // Drop berkas dari OS: daftarkan path di allowlist lalu kirim ke frontend.
            // Webview tidak pernah menerima drop ini, jadi berkas tidak terbuka penuh layar.
            tauri::WindowEvent::DragDrop(tauri::DragDropEvent::Drop { paths, position }) => {
                if let Some(state) = window.app_handle().try_state::<project_files::DroppedPathsState>() {
                    state.allow_paths(paths);
                }
                let payload = serde_json::json!({
                    "paths": paths
                        .iter()
                        .map(|p| p.to_string_lossy().to_string())
                        .collect::<Vec<_>>(),
                    "position": { "x": position.x, "y": position.y },
                });
                let _ = window.emit("desktop://file-drop", payload);
            }
            _ => {}
        }
    });

    builder
        .run(tauri::generate_context!())
        .expect("gagal menjalankan aplikasi desktop Sporeboard");
}
