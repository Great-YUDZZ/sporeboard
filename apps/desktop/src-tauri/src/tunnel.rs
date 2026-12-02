use crate::sidecar::{LocalServerStatus, SidecarManager};
use reqwest::blocking::Client;
use serde::{Deserialize, Serialize};
use std::fs::{self, File};
use std::io::{BufRead, BufReader, Read, Write};
use std::path::PathBuf;
use std::process::{Child, Command, Stdio};
use std::sync::{mpsc, Mutex};
use std::thread;
use std::time::Duration;
use tauri::{AppHandle, Emitter};

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TunnelCapabilities {
    pub supported: bool,
    pub cloudflared_installed: bool,
    pub cloudflared_path: Option<String>,
    pub tailscale_installed: bool,
    pub tailscale_running: bool,
    pub tailscale_url: Option<String>,
    pub tailscale_error: Option<String>,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TunnelProgressEvent {
    pub stage: String,
    pub downloaded_bytes: u64,
    pub total_bytes: Option<u64>,
    pub message: String,
}

#[derive(Deserialize)]
struct TailscaleStatusJSON {
    #[serde(rename = "BackendState")]
    backend_state: Option<String>,
    #[serde(rename = "Self")]
    self_node: Option<TailscaleSelfJSON>,
}

#[derive(Deserialize)]
struct TailscaleSelfJSON {
    #[serde(rename = "DNSName")]
    dns_name: Option<String>,
    #[serde(rename = "TailscaleIPs")]
    tailscale_ips: Option<Vec<String>>,
}

pub struct TunnelManager {
    cloudflared_child: Mutex<Option<Child>>,
}

impl TunnelManager {
    pub fn new() -> Self {
        Self {
            cloudflared_child: Mutex::new(None),
        }
    }

    pub fn capabilities(&self, app: &AppHandle, port: Option<u16>) -> TunnelCapabilities {
        let cloudflared_path = find_cloudflared_binary(app);
        let (ts_installed, ts_running, ts_url, ts_err) = inspect_tailscale(port);
        TunnelCapabilities {
            supported: true,
            cloudflared_installed: cloudflared_path.is_some(),
            cloudflared_path: cloudflared_path.map(|p| p.to_string_lossy().to_string()),
            tailscale_installed: ts_installed,
            tailscale_running: ts_running,
            tailscale_url: ts_url,
            tailscale_error: ts_err,
        }
    }

    pub fn start_cloudflare(
        &self,
        app: &AppHandle,
        sidecar: &SidecarManager,
    ) -> Result<LocalServerStatus, String> {
        let status = sidecar.status();
        let port = status
            .port
            .ok_or_else(|| "Server lokal belum aktif.".to_string())?;

        self.stop_child();

        let bin = match find_cloudflared_binary(app) {
            Some(path) => path,
            None => download_cloudflared(app)?,
        };

        emit_progress(
            app,
            "starting",
            0,
            None,
            "Membuka terowongan Cloudflare Quick Tunnel...",
        );

        let mut cmd = Command::new(&bin);
        cmd.args([
            "tunnel",
            "--url",
            &format!("http://127.0.0.1:{port}"),
            "--no-autoupdate",
        ])
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::piped());

        #[cfg(target_os = "windows")]
        {
            const CREATE_NO_WINDOW: u32 = 0x0800_0000;
            cmd.creation_flags(CREATE_NO_WINDOW);
        }

        let mut child = cmd
            .spawn()
            .map_err(|e| format!("Gagal menjalankan cloudflared: {e}"))?;

        let stderr = child
            .stderr
            .take()
            .ok_or_else(|| "Gagal membaca output cloudflared.".to_string())?;

        let (tx, rx) = mpsc::channel::<String>();
        thread::spawn(move || {
            let reader = BufReader::new(stderr);
            for line in reader.lines().map_while(Result::ok) {
                if let Some(found) = extract_trycloudflare_url(&line) {
                    let _ = tx.send(found);
                    break;
                }
            }
        });

        let tunnel_url = match rx.recv_timeout(Duration::from_secs(20)) {
            Ok(url) => url,
            Err(_) => {
                let _ = child.kill();
                let _ = child.wait();
                return Err(
                    "Waktu habis menunggu URL publik Cloudflare Quick Tunnel (20 detik)."
                        .to_string(),
                );
            }
        };

        if let Ok(mut guard) = self.cloudflared_child.lock() {
            *guard = Some(child);
        }

        let next = sidecar.update_public_url(app, Some(&tunnel_url), "cloudflare")?;
        emit_progress(app, "ready", 0, None, "Terowongan Cloudflare aktif.");
        Ok(next)
    }

    pub fn start_tailscale(
        &self,
        app: &AppHandle,
        sidecar: &SidecarManager,
    ) -> Result<LocalServerStatus, String> {
        let status = sidecar.status();
        let port = status
            .port
            .ok_or_else(|| "Server lokal belum aktif.".to_string())?;

        self.stop_child();
        let (installed, running, url, err) = inspect_tailscale(Some(port));
        if !installed {
            return Err("Tailscale belum terpasang di perangkat ini.".to_string());
        }
        if !running {
            return Err(err.unwrap_or_else(|| {
                "Tailscale belum aktif atau belum login. Silakan buka Tailscale terlebih dahulu."
                    .to_string()
            }));
        }
        let ts_url = url.ok_or_else(|| "Alamat Tailscale tidak ditemukan.".to_string())?;
        sidecar.update_public_url(app, Some(&ts_url), "tailscale")
    }

    pub fn stop(
        &self,
        app: &AppHandle,
        sidecar: &SidecarManager,
    ) -> Result<LocalServerStatus, String> {
        self.stop_child();
        sidecar.update_public_url(app, None, "none")
    }

    pub fn stop_child(&self) {
        if let Ok(mut guard) = self.cloudflared_child.lock() {
            if let Some(mut child) = guard.take() {
                let _ = child.kill();
                let _ = child.wait();
            }
        }
    }
}

impl Drop for TunnelManager {
    fn drop(&mut self) {
        self.stop_child();
    }
}

fn emit_progress(
    app: &AppHandle,
    stage: &str,
    downloaded_bytes: u64,
    total_bytes: Option<u64>,
    message: &str,
) {
    let _ = app.emit(
        "tunnel-progress",
        TunnelProgressEvent {
            stage: stage.to_string(),
            downloaded_bytes,
            total_bytes,
            message: message.to_string(),
        },
    );
}

fn find_cloudflared_binary(app: &AppHandle) -> Option<PathBuf> {
    let bin_name = if cfg!(target_os = "windows") {
        "cloudflared.exe"
    } else {
        "cloudflared"
    };

    if let Ok(base) = SidecarManager::app_data_dir(app) {
        let local = base.join("bin").join(bin_name);
        if local.is_file() {
            return Some(local);
        }
    }
    find_in_path(bin_name)
}

fn find_in_path(name: &str) -> Option<PathBuf> {
    let path_var = std::env::var_os("PATH")?;
    for dir in std::env::split_paths(&path_var) {
        let candidate = dir.join(name);
        if candidate.is_file() {
            return Some(candidate);
        }
    }
    None
}

fn cloudflared_download_spec() -> Result<(&'static str, &'static str), String> {
    if cfg!(all(target_os = "linux", target_arch = "x86_64")) {
        Ok((
            "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64",
            "cloudflared",
        ))
    } else if cfg!(all(target_os = "linux", target_arch = "aarch64")) {
        Ok((
            "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-arm64",
            "cloudflared",
        ))
    } else if cfg!(all(target_os = "windows", target_arch = "x86_64")) {
        Ok((
            "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe",
            "cloudflared.exe",
        ))
    } else {
        Err("Platform ini belum mendukung unduhan otomatis cloudflared.".to_string())
    }
}

fn download_cloudflared(app: &AppHandle) -> Result<PathBuf, String> {
    let (download_url, file_name) = cloudflared_download_spec()?;
    let bin_dir = SidecarManager::app_data_dir(app)?.join("bin");
    fs::create_dir_all(&bin_dir)
        .map_err(|e| format!("Gagal membuat folder binary lokal: {e}"))?;

    let target_path = bin_dir.join(file_name);
    let tmp_path = bin_dir.join(format!("{file_name}.tmp"));

    emit_progress(
        app,
        "downloading",
        0,
        None,
        "Mengunduh komponen Cloudflare Tunnel resmi (sekali saja)...",
    );

    let client = Client::builder()
        .timeout(Duration::from_secs(180))
        .build()
        .map_err(|e| format!("Gagal menyiapkan pengunduh: {e}"))?;

    let mut resp = client
        .get(download_url)
        .send()
        .map_err(|e| format!("Gagal mengunduh cloudflared: {e}"))?;

    if !resp.status().is_success() {
        return Err(format!(
            "Unduhan cloudflared gagal dengan status HTTP {}.",
            resp.status()
        ));
    }

    let total = resp.content_length();
    let mut out = File::create(&tmp_path)
        .map_err(|e| format!("Gagal menulis file sementara cloudflared: {e}"))?;

    let mut buf = [0u8; 32 * 1024];
    let mut downloaded: u64 = 0;
    let mut last_reported: u64 = 0;

    loop {
        let n = resp
            .read(&mut buf)
            .map_err(|e| format!("Koneksi terputus saat mengunduh cloudflared: {e}"))?;
        if n == 0 {
            break;
        }
        out.write_all(&buf[..n])
            .map_err(|e| format!("Gagal menyimpan cloudflared: {e}"))?;
        downloaded += n as u64;
        if downloaded - last_reported >= 256 * 1024 || Some(downloaded) == total {
            last_reported = downloaded;
            emit_progress(
                app,
                "downloading",
                downloaded,
                total,
                "Mengunduh komponen Cloudflare Tunnel resmi...",
            );
        }
    }
    drop(out);

    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        let perms = fs::Permissions::from_mode(0o755);
        fs::set_permissions(&tmp_path, perms)
            .map_err(|e| format!("Gagal mengatur izin eksekusi cloudflared: {e}"))?;
    }

    fs::rename(&tmp_path, &target_path)
        .map_err(|e| format!("Gagal menyelesaikan pemasangan cloudflared: {e}"))?;

    Ok(target_path)
}

fn find_tailscale_binary() -> Option<PathBuf> {
    let bin_name = if cfg!(target_os = "windows") {
        "tailscale.exe"
    } else {
        "tailscale"
    };
    if let Some(p) = find_in_path(bin_name) {
        return Some(p);
    }
    #[cfg(target_os = "windows")]
    {
        let standard = Path::new(r"C:\Program Files\Tailscale\tailscale.exe");
        if standard.is_file() {
            return Some(standard.to_path_buf());
        }
    }
    None
}

fn inspect_tailscale(port: Option<u16>) -> (bool, bool, Option<String>, Option<String>) {
    let Some(bin) = find_tailscale_binary() else {
        return (false, false, None, None);
    };

    let mut cmd = Command::new(&bin);
    cmd.args(["status", "--json"])
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());

    #[cfg(target_os = "windows")]
    {
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        cmd.creation_flags(CREATE_NO_WINDOW);
    }

    let output = match cmd.output() {
        Ok(out) => out,
        Err(e) => return (true, false, None, Some(format!("Gagal membaca status Tailscale: {e}"))),
    };

    if !output.status.success() {
        return (
            true,
            false,
            None,
            Some("Layanan Tailscale belum berjalan atau belum login.".to_string()),
        );
    }

    let parsed: TailscaleStatusJSON = match serde_json::from_slice(&output.stdout) {
        Ok(v) => v,
        Err(_) => return (true, false, None, Some("Output status Tailscale tidak terbaca.".to_string())),
    };

    if parsed.backend_state.as_deref() != Some("Running") {
        return (
            true,
            false,
            None,
            Some("Tailscale terpasang tetapi belum terhubung ke jaringan.".to_string()),
        );
    }

    let host = parsed
        .self_node
        .as_ref()
        .and_then(|s| {
            s.dns_name
                .as_deref()
                .map(|d| d.trim_end_matches('.').to_string())
                .filter(|d| !d.is_empty())
                .or_else(|| s.tailscale_ips.as_ref().and_then(|ips| ips.first().cloned()))
        });

    let full_url = match (host, port) {
        (Some(h), Some(p)) => Some(format!("http://{h}:{p}")),
        _ => None,
    };

    (true, full_url.is_some(), full_url, None)
}

pub fn open_tailscale_download_page() -> Result<(), String> {
    let target_url = if cfg!(target_os = "windows") {
        "https://tailscale.com/download/windows"
    } else {
        "https://tailscale.com/download/linux"
    };

    #[cfg(target_os = "windows")]
    {
        Command::new("cmd")
            .args(["/C", "start", "", target_url])
            .spawn()
            .map_err(|e| format!("Gagal membuka browser: {e}"))?;
        return Ok(());
    }

    #[cfg(not(target_os = "windows"))]
    {
        Command::new("xdg-open")
            .arg(target_url)
            .spawn()
            .map_err(|e| format!("Gagal membuka browser: {e}"))?;
        Ok(())
    }
}

pub fn extract_trycloudflare_url(line: &str) -> Option<String> {
    let start = line.find("https://")?;
    let rest = &line[start..];
    let end = rest
        .find(|c: char| c.is_whitespace() || c == '|' || c == '"' || c == '\'')
        .unwrap_or(rest.len());
    let candidate = rest[..end].trim_end_matches('/');
    let parsed = url::Url::parse(candidate).ok()?;
    if parsed.scheme() == "https"
        && parsed
            .host_str()
            .is_some_and(|h| h.ends_with(".trycloudflare.com"))
    {
        Some(format!("https://{}", parsed.host_str()?))
    } else {
        None
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn extracts_trycloudflare_url_from_log_line() {
        let line = "2026-12-02T08:00:00Z INF |  https://quiet-moss-spore.trycloudflare.com  |";
        assert_eq!(
            extract_trycloudflare_url(line).as_deref(),
            Some("https://quiet-moss-spore.trycloudflare.com")
        );
    }

    #[test]
    fn ignores_non_trycloudflare_urls() {
        let line = "INF Connecting to https://example.com/path";
        assert_eq!(extract_trycloudflare_url(line), None);
    }
}
