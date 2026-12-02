use reqwest::blocking::Client;
use serde::{Deserialize, Serialize};
use std::fs;
use std::net::TcpListener;
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::Mutex;
use std::thread;
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter, Manager};

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LocalServerStatus {
    pub supported: bool,
    pub status: String,
    pub port: Option<u16>,
    pub local_url: Option<String>,
    pub lan_url: Option<String>,
    pub public_url: Option<String>,
    pub tunnel_kind: Option<String>,
    pub error: Option<String>,
}

impl LocalServerStatus {
    pub fn starting() -> Self {
        Self {
            supported: true,
            status: "starting".to_string(),
            port: None,
            local_url: None,
            lan_url: None,
            public_url: None,
            tunnel_kind: Some("none".to_string()),
            error: None,
        }
    }

    pub fn failed(msg: String) -> Self {
        Self {
            supported: true,
            status: "error".to_string(),
            port: None,
            local_url: None,
            lan_url: None,
            public_url: None,
            tunnel_kind: Some("none".to_string()),
            error: Some(msg),
        }
    }
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct HealthResponse {
    status: String,
    lan_url: Option<String>,
    public_url: Option<String>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct UpdatePublicUrlResponse {
    public_url: String,
}

struct SidecarInner {
    child: Option<Child>,
    status: LocalServerStatus,
    admin_secret: String,
    port: Option<u16>,
}

pub struct SidecarManager {
    inner: Mutex<SidecarInner>,
}

impl SidecarManager {
    pub fn new() -> Self {
        Self {
            inner: Mutex::new(SidecarInner {
                child: None,
                status: LocalServerStatus::starting(),
                admin_secret: String::new(),
                port: None,
            }),
        }
    }

    pub fn status(&self) -> LocalServerStatus {
        self.inner
            .lock()
            .map(|g| g.status.clone())
            .unwrap_or_else(|_| LocalServerStatus::failed("State server terkunci.".to_string()))
    }

    pub fn app_data_dir(app: &AppHandle) -> Result<PathBuf, String> {
        app.path()
            .app_data_dir()
            .map_err(|e| format!("Gagal menentukan folder data aplikasi: {e}"))
    }

    pub fn start(&self, app: &AppHandle) -> LocalServerStatus {
        {
            if let Ok(mut guard) = self.inner.lock() {
                if let Some(mut child) = guard.child.take() {
                    let _ = child.kill();
                    let _ = child.wait();
                }
                guard.status = LocalServerStatus::starting();
                guard.port = None;
            }
        }
        let _ = app.emit("local-server-status", LocalServerStatus::starting());

        let result = self.start_inner(app);
        let final_status = match result {
            Ok(status) => status,
            Err(err) => LocalServerStatus::failed(err),
        };

        if let Ok(mut guard) = self.inner.lock() {
            guard.status = final_status.clone();
        }
        let _ = app.emit("local-server-status", final_status.clone());
        final_status
    }

    fn start_inner(&self, app: &AppHandle) -> Result<LocalServerStatus, String> {
        let base_dir = Self::app_data_dir(app)?;
        let server_data_dir = base_dir.join("server-data");
        fs::create_dir_all(&server_data_dir)
            .map_err(|e| format!("Gagal membuat folder data server: {e}"))?;

        let port = pick_available_port(&base_dir)?;
        let binary_path = resolve_sidecar_binary()?;
        let secret = generate_admin_secret()?;

        let mut cmd = Command::new(&binary_path);
        cmd.env("LISTEN_ADDR", format!("0.0.0.0:{port}"))
            .env("DATA_DIR", &server_data_dir)
            .env("ACCESS_MODE", "local")
            .env("LOCAL_ADMIN_SECRET", &secret)
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null());

        #[cfg(target_os = "windows")]
        {
            const CREATE_NO_WINDOW: u32 = 0x0800_0000;
            cmd.creation_flags(CREATE_NO_WINDOW);
        }

        let mut child = cmd.spawn().map_err(|e| {
            format!(
                "Gagal menyalakan server lokal ({}): {e}",
                binary_path.display()
            )
        })?;

        let health_url = format!("http://127.0.0.1:{port}/api/health");
        let client = loopback_http_client()?;
        let deadline = Instant::now() + Duration::from_secs(10);

        let mut health_data: Option<HealthResponse> = None;
        while Instant::now() < deadline {
            if let Ok(Some(exit)) = child.try_wait() {
                return Err(format!("Server lokal berhenti lebih awal (kode {exit})."));
            }
            if let Ok(resp) = client.get(&health_url).send() {
                if resp.status().is_success() {
                    if let Ok(body) = resp.text() {
                        if let Ok(parsed) = serde_json::from_str::<HealthResponse>(&body) {
                            if parsed.status == "ok" {
                                health_data = Some(parsed);
                                break;
                            }
                        }
                    }
                }
            }
            thread::sleep(Duration::from_millis(120));
        }

        let health = match health_data {
            Some(h) => h,
            None => {
                let _ = child.kill();
                let _ = child.wait();
                return Err("Server lokal tidak merespons health check dalam 10 detik.".to_string());
            }
        };

        let local_url = format!("http://127.0.0.1:{port}");
        let status = LocalServerStatus {
            supported: true,
            status: "running".to_string(),
            port: Some(port),
            local_url: Some(local_url),
            lan_url: health.lan_url.filter(|v| !v.trim().is_empty()),
            public_url: health.public_url.filter(|v| !v.trim().is_empty()),
            tunnel_kind: Some("none".to_string()),
            error: None,
        };

        if let Ok(mut guard) = self.inner.lock() {
            guard.child = Some(child);
            guard.admin_secret = secret;
            guard.port = Some(port);
            guard.status = status.clone();
        }

        Ok(status)
    }

    pub fn update_public_url(
        &self,
        app: &AppHandle,
        public_url: Option<&str>,
        tunnel_kind: &str,
    ) -> Result<LocalServerStatus, String> {
        let (port, secret) = {
            let guard = self
                .inner
                .lock()
                .map_err(|_| "State server terkunci.".to_string())?;
            let port = guard
                .port
                .ok_or_else(|| "Server lokal belum aktif.".to_string())?;
            (port, guard.admin_secret.clone())
        };

        let payload = serde_json::json!({ "publicUrl": public_url.unwrap_or("") }).to_string();
        let client = loopback_http_client()?;
        let endpoint = format!("http://127.0.0.1:{port}/api/local/public-url");
        let resp = client
            .post(&endpoint)
            .header("Content-Type", "application/json")
            .header("X-Sporeboard-Admin-Secret", &secret)
            .body(payload)
            .send()
            .map_err(|e| format!("Gagal memperbarui alamat publik server: {e}"))?;

        if !resp.status().is_success() {
            let code = resp.status();
            let body = resp.text().unwrap_or_default();
            return Err(format!("Server menolak pembaruan alamat ({code}): {body}"));
        }

        let body = resp
            .text()
            .map_err(|e| format!("Gagal membaca respons server: {e}"))?;
        let updated: UpdatePublicUrlResponse = serde_json::from_str(&body)
            .map_err(|e| format!("Respons server tidak valid: {e}"))?;

        let status = {
            let mut guard = self
                .inner
                .lock()
                .map_err(|_| "State server terkunci.".to_string())?;
            guard.status.public_url = Some(updated.public_url);
            guard.status.tunnel_kind = Some(tunnel_kind.to_string());
            guard.status.clone()
        };

        let _ = app.emit("local-server-status", status.clone());
        Ok(status)
    }

    pub fn shutdown(&self) {
        if let Ok(mut guard) = self.inner.lock() {
            if let Some(mut child) = guard.child.take() {
                let _ = child.kill();
                let _ = child.wait();
            }
            guard.port = None;
        }
    }
}

impl Drop for SidecarManager {
    fn drop(&mut self) {
        self.shutdown();
    }
}

pub fn loopback_http_client() -> Result<Client, String> {
    Client::builder()
        .no_proxy()
        .timeout(Duration::from_secs(3))
        .build()
        .map_err(|e| format!("Gagal membuat HTTP client lokal: {e}"))
}

fn generate_admin_secret() -> Result<String, String> {
    let mut bytes = [0u8; 32];
    getrandom::getrandom(&mut bytes)
        .map_err(|e| format!("Gagal membuat secret acak: {e}"))?;
    let mut hex = String::with_capacity(64);
    for b in bytes {
        use std::fmt::Write;
        let _ = write!(&mut hex, "{b:02x}");
    }
    Ok(hex)
}

fn is_port_available(port: u16) -> bool {
    TcpListener::bind(("0.0.0.0", port)).is_ok()
}

fn pick_available_port(base_dir: &Path) -> Result<u16, String> {
    let port_file = base_dir.join("server-port.txt");
    if let Ok(raw) = fs::read_to_string(&port_file) {
        if let Ok(saved) = raw.trim().parse::<u16>() {
            if saved >= 1024 && is_port_available(saved) {
                return Ok(saved);
            }
        }
    }

    for candidate in 8080..=8100 {
        if is_port_available(candidate) {
            let _ = fs::write(&port_file, candidate.to_string());
            return Ok(candidate);
        }
    }

    let listener = TcpListener::bind(("0.0.0.0", 0))
        .map_err(|e| format!("Tidak ada port jaringan lokal yang tersedia: {e}"))?;
    let port = listener
        .local_addr()
        .map_err(|e| format!("Gagal membaca port lokal: {e}"))?
        .port();
    drop(listener);
    let _ = fs::write(&port_file, port.to_string());
    Ok(port)
}

fn resolve_sidecar_binary() -> Result<PathBuf, String> {
    let bin_name = if cfg!(target_os = "windows") {
        "sporeboard-server.exe"
    } else {
        "sporeboard-server"
    };

    let mut candidates: Vec<PathBuf> = Vec::new();
    if let Ok(exe_path) = std::env::current_exe() {
        if let Some(dir) = exe_path.parent() {
            candidates.push(dir.join(bin_name));
            if cfg!(target_os = "linux") {
                candidates.push(dir.join("sporeboard-server-x86_64-unknown-linux-gnu"));
            } else if cfg!(target_os = "windows") {
                candidates.push(dir.join("sporeboard-server-x86_64-pc-windows-msvc.exe"));
            }
        }
    }

    let manifest_dir = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
    if cfg!(target_os = "linux") {
        candidates.push(manifest_dir.join("binaries/sporeboard-server-x86_64-unknown-linux-gnu"));
        candidates.push(manifest_dir.join("../../../server/bin/sporeboard-server-linux-amd64"));
    } else if cfg!(target_os = "windows") {
        candidates.push(manifest_dir.join("binaries/sporeboard-server-x86_64-pc-windows-msvc.exe"));
        candidates.push(manifest_dir.join("../../../server/bin/sporeboard-server-windows-amd64.exe"));
    }

    for path in &candidates {
        if path.is_file() {
            return Ok(path.clone());
        }
    }

    Err("Binary server Sporeboard tidak ditemukan di paket aplikasi.".to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn generates_64_char_hex_secret() {
        let s = generate_admin_secret().expect("secret");
        assert_eq!(s.len(), 64);
        assert!(s.chars().all(|c| c.is_ascii_hexdigit()));
    }

    #[test]
    fn picks_free_port_and_persists_it() {
        let temp = std::env::temp_dir().join(format!("sporeboard-port-test-{}", std::process::id()));
        let _ = fs::remove_dir_all(&temp);
        fs::create_dir_all(&temp).expect("mkdir");
        let port = pick_available_port(&temp).expect("port");
        assert!(port >= 1024);
        let saved = fs::read_to_string(temp.join("server-port.txt")).expect("read");
        assert_eq!(saved, port.to_string());
        let _ = fs::remove_dir_all(&temp);
    }
}
