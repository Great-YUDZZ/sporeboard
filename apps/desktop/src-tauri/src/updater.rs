use crate::sidecar::SidecarManager;
use crate::tunnel::TunnelManager;
use reqwest::blocking::Client;
use serde::{Deserialize, Serialize};
use std::cmp::Ordering;
use std::fs::{self, File};
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::time::Duration;
use tauri::{AppHandle, Emitter, Manager};
use url::Url;

const GITHUB_REPO_SLUG: &str = "Great-YUDZZ/sporeboard";
const GITHUB_RELEASES_API: &str = "https://api.github.com/repos/Great-YUDZZ/sporeboard/releases?per_page=10";
const USER_AGENT: &str = "Sporeboard-Desktop-Updater";
const MAX_UPDATE_BYTES: u64 = 350 * 1024 * 1024; // 350 MB batas aman

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppVersionInfo {
    pub current_version: String,
    pub platform: String,
    pub install_kind: String,
    pub auto_install_supported: bool,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppUpdateInfo {
    pub current_version: String,
    pub latest_version: String,
    pub update_available: bool,
    pub prerelease: bool,
    pub release_url: String,
    pub release_notes: String,
    pub published_at: Option<String>,
    pub asset_name: Option<String>,
    pub asset_url: Option<String>,
    pub asset_size: Option<u64>,
    pub checksum_url: Option<String>,
    pub install_kind: String,
    pub can_auto_install: bool,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppUpdateProgressEvent {
    pub stage: String,
    pub downloaded_bytes: u64,
    pub total_bytes: Option<u64>,
    pub message: String,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppUpdateInstallResult {
    pub launched: bool,
    pub will_restart: bool,
    pub verified_sha256: bool,
    pub downloaded_path: String,
    pub message: String,
}

#[derive(Deserialize)]
struct GithubReleaseDTO {
    tag_name: String,
    html_url: String,
    draft: bool,
    prerelease: bool,
    body: Option<String>,
    published_at: Option<String>,
    assets: Vec<GithubAssetDTO>,
}

#[derive(Clone, Deserialize)]
struct GithubAssetDTO {
    name: String,
    browser_download_url: String,
    size: u64,
}

pub fn current_app_version() -> String {
    if let Some(tag) = option_env!("SPOREBOARD_RELEASE_TAG") {
        let trimmed = tag.trim();
        if !trimmed.is_empty() && trimmed.starts_with('v') {
            return trimmed.trim_start_matches('v').to_string();
        }
    }
    // Selaraskan default lokal dengan pre-release aktif saat ini.
    let pkg = env!("CARGO_PKG_VERSION");
    if pkg == "0.3.2" {
        "0.3.2-beta".to_string()
    } else {
        pkg.to_string()
    }
}

pub fn detect_install_kind() -> (&'static str, &'static str, bool) {
    #[cfg(target_os = "windows")]
    {
        ("windows", "windows-installer", true)
    }
    #[cfg(target_os = "linux")]
    {
        if std::env::var_os("APPIMAGE").is_some() {
            ("linux", "linux-appimage", true)
        } else {
            ("linux", "linux-deb", true)
        }
    }
    #[cfg(not(any(target_os = "windows", target_os = "linux")))]
    {
        ("other", "manual", false)
    }
}

pub fn version_info() -> AppVersionInfo {
    let (platform, install_kind, auto_install_supported) = detect_install_kind();
    AppVersionInfo {
        current_version: current_app_version(),
        platform: platform.to_string(),
        install_kind: install_kind.to_string(),
        auto_install_supported,
    }
}

fn emit_progress(
    app: &AppHandle,
    stage: &str,
    downloaded_bytes: u64,
    total_bytes: Option<u64>,
    message: impl Into<String>,
) {
    let _ = app.emit(
        "app-update-progress",
        AppUpdateProgressEvent {
            stage: stage.to_string(),
            downloaded_bytes,
            total_bytes,
            message: message.into(),
        },
    );
}

fn build_http_client(timeout_secs: u64) -> Result<Client, String> {
    Client::builder()
        .timeout(Duration::from_secs(timeout_secs))
        .user_agent(USER_AGENT)
        .build()
        .map_err(|e| format!("Gagal membuat klien HTTP updater: {e}"))
}

pub fn is_trusted_github_asset_url(raw: &str) -> bool {
    let Ok(parsed) = Url::parse(raw.trim()) else {
        return false;
    };
    if parsed.scheme() != "https" {
        return false;
    }
    let Some(host) = parsed.host_str() else {
        return false;
    };
    matches!(
        host.to_ascii_lowercase().as_str(),
        "github.com"
            | "objects.githubusercontent.com"
            | "release-assets.githubusercontent.com"
            | "github-releases.githubusercontent.com"
    )
}

pub fn is_trusted_release_page_url(raw: &str) -> bool {
    let Ok(parsed) = Url::parse(raw.trim()) else {
        return false;
    };
    if parsed.scheme() != "https" {
        return false;
    }
    let Some(host) = parsed.host_str() else {
        return false;
    };
    host.eq_ignore_ascii_case("github.com")
        && parsed
            .path()
            .to_ascii_lowercase()
            .starts_with(&format!("/{}/", GITHUB_REPO_SLUG.to_ascii_lowercase()))
}

fn sanitize_asset_filename(raw: &str) -> Result<String, String> {
    let base = Path::new(raw)
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("");
    let clean: String = base
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || matches!(*c, '.' | '_' | '-'))
        .collect();
    if clean.is_empty() || clean.contains("..") || clean.starts_with('.') {
        return Err("Nama berkas pembaruan tidak valid.".to_string());
    }
    Ok(clean)
}

#[derive(Debug, PartialEq, Eq)]
struct ParsedSemver {
    major: u64,
    minor: u64,
    patch: u64,
    prerelease: Vec<String>,
}

fn parse_semver(raw: &str) -> Option<ParsedSemver> {
    let trimmed = raw.trim().trim_start_matches(['v', 'V']);
    let without_build = trimmed.split('+').next()?;
    let (core, pre) = match without_build.split_once('-') {
        Some((c, p)) => (c, p),
        None => (without_build, ""),
    };
    let parts: Vec<&str> = core.split('.').collect();
    if parts.len() < 2 || parts.len() > 3 {
        return None;
    }
    let major = parts[0].parse::<u64>().ok()?;
    let minor = parts[1].parse::<u64>().ok()?;
    let patch = if parts.len() == 3 {
        parts[2].parse::<u64>().ok()?
    } else {
        0
    };
    let prerelease = if pre.is_empty() {
        Vec::new()
    } else {
        pre.split('.')
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .collect()
    };
    Some(ParsedSemver {
        major,
        minor,
        patch,
        prerelease,
    })
}

pub fn compare_semver(a_raw: &str, b_raw: &str) -> Ordering {
    let (Some(a), Some(b)) = (parse_semver(a_raw), parse_semver(b_raw)) else {
        return Ordering::Equal;
    };
    match (a.major, a.minor, a.patch).cmp(&(b.major, b.minor, b.patch)) {
        Ordering::Equal => {}
        ord => return ord,
    }
    match (a.prerelease.is_empty(), b.prerelease.is_empty()) {
        (true, true) => Ordering::Equal,
        (true, false) => Ordering::Greater,
        (false, true) => Ordering::Less,
        (false, false) => {
            let max_len = a.prerelease.len().max(b.prerelease.len());
            for i in 0..max_len {
                match (a.prerelease.get(i), b.prerelease.get(i)) {
                    (None, Some(_)) => return Ordering::Less,
                    (Some(_), None) => return Ordering::Greater,
                    (Some(left), Some(right)) => {
                        let cmp = match (left.parse::<u64>(), right.parse::<u64>()) {
                            (Ok(ln), Ok(rn)) => ln.cmp(&rn),
                            (Ok(_), Err(_)) => Ordering::Less,
                            (Err(_), Ok(_)) => Ordering::Greater,
                            (Err(_), Err(_)) => left.cmp(right),
                        };
                        if cmp != Ordering::Equal {
                            return cmp;
                        }
                    }
                    (None, None) => break,
                }
            }
            Ordering::Equal
        }
    }
}

fn select_platform_asset<'a>(
    assets: &'a [GithubAssetDTO],
    install_kind: &str,
) -> Option<&'a GithubAssetDTO> {
    let find_matching = |pred: &dyn Fn(&str) -> bool| -> Option<&'a GithubAssetDTO> {
        assets.iter().find(|a| {
            let lower = a.name.to_ascii_lowercase();
            pred(&lower) && is_trusted_github_asset_url(&a.browser_download_url)
        })
    };

    match install_kind {
        "windows-installer" => find_matching(&|n| n.ends_with("-setup.exe") && !n.contains("server"))
            .or_else(|| find_matching(&|n| n.ends_with(".msi")))
            .or_else(|| find_matching(&|n| n.ends_with(".exe") && !n.contains("server"))),
        "linux-appimage" => find_matching(&|n| n.ends_with(".appimage")),
        "linux-deb" => find_matching(&|n| n.ends_with(".deb"))
            .or_else(|| find_matching(&|n| n.ends_with(".appimage"))),
        _ => None,
    }
}

fn find_checksum_asset(assets: &[GithubAssetDTO]) -> Option<&GithubAssetDTO> {
    assets.iter().find(|a| {
        let lower = a.name.to_ascii_lowercase();
        (lower == "sha256sums.txt" || lower == "checksums.txt")
            && is_trusted_github_asset_url(&a.browser_download_url)
    })
}

pub fn check_for_update() -> Result<AppUpdateInfo, String> {
    let client = build_http_client(15)?;
    let resp = client
        .get(GITHUB_RELEASES_API)
        .header("Accept", "application/vnd.github+json")
        .send()
        .map_err(|e| format!("Gagal menghubungi GitHub Releases: {e}"))?;

    if !resp.status().is_success() {
        return Err(format!(
            "GitHub Releases mengembalikan status HTTP {}.",
            resp.status().as_u16()
        ));
    }

    let body = resp
        .text()
        .map_err(|e| format!("Gagal membaca respons rilis GitHub: {e}"))?;
    let releases: Vec<GithubReleaseDTO> = serde_json::from_str(&body)
        .map_err(|e| format!("Gagal mengurai daftar rilis GitHub: {e}"))?;

    let current = current_app_version();
    let (_, install_kind, auto_supported) = detect_install_kind();

    let latest = releases
        .into_iter()
        .filter(|r| !r.draft && parse_semver(&r.tag_name).is_some())
        .max_by(|a, b| compare_semver(&a.tag_name, &b.tag_name))
        .ok_or_else(|| "Belum ada rilis tersedia di GitHub.".to_string())?;

    let latest_clean = latest.tag_name.trim().trim_start_matches(['v', 'V']).to_string();
    let update_available = compare_semver(&current, &latest_clean) == Ordering::Less;
    let selected_asset = select_platform_asset(&latest.assets, install_kind);
    let checksum_asset = find_checksum_asset(&latest.assets);

    let notes = latest
        .body
        .unwrap_or_default()
        .lines()
        .take(12)
        .collect::<Vec<_>>()
        .join("\n")
        .trim()
        .to_string();

    Ok(AppUpdateInfo {
        current_version: current,
        latest_version: latest_clean,
        update_available,
        prerelease: latest.prerelease,
        release_url: latest.html_url,
        release_notes: notes,
        published_at: latest.published_at,
        asset_name: selected_asset.map(|a| a.name.clone()),
        asset_url: selected_asset.map(|a| a.browser_download_url.clone()),
        asset_size: selected_asset.map(|a| a.size),
        checksum_url: checksum_asset.map(|a| a.browser_download_url.clone()),
        install_kind: install_kind.to_string(),
        can_auto_install: auto_supported && selected_asset.is_some(),
    })
}

pub fn parse_sha256_for_asset(checksums_text: &str, asset_name: &str) -> Option<String> {
    let target_lower = asset_name.trim().to_ascii_lowercase();
    for line in checksums_text.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() || trimmed.starts_with('#') {
            continue;
        }
        let mut parts = trimmed.split_whitespace();
        let Some(hash) = parts.next() else {
            continue;
        };
        let Some(file_col) = parts.next() else {
            continue;
        };
        if hash.len() != 64 || !hash.bytes().all(|b| b.is_ascii_hexdigit()) {
            continue;
        }
        let clean_col = file_col.trim_start_matches('*');
        let basename = Path::new(clean_col)
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or(clean_col);
        if basename.eq_ignore_ascii_case(&target_lower)
            || clean_col.eq_ignore_ascii_case(&target_lower)
        {
            return Some(hash.to_ascii_lowercase());
        }
    }
    None
}

pub fn download_and_install_update(
    app: &AppHandle,
    sidecar: &SidecarManager,
    tunnel: &TunnelManager,
    asset_url: &str,
    asset_name: &str,
    checksum_url: Option<&str>,
) -> Result<AppUpdateInstallResult, String> {
    if !is_trusted_github_asset_url(asset_url) {
        return Err("URL aset pembaruan ditolak karena bukan berasal dari GitHub resmi.".to_string());
    }
    if let Some(cs_url) = checksum_url {
        if !cs_url.trim().is_empty() && !is_trusted_github_asset_url(cs_url) {
            return Err("URL berkas checksum ditolak karena bukan berasal dari GitHub resmi.".to_string());
        }
    }

    let safe_name = sanitize_asset_filename(asset_name)?;
    let updates_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Gagal menentukan direktori data aplikasi: {e}"))?
        .join("updates");
    fs::create_dir_all(&updates_dir)
        .map_err(|e| format!("Gagal membuat folder updates: {e}"))?;

    let target_path = updates_dir.join(&safe_name);
    let tmp_path = updates_dir.join(format!("{safe_name}.downloading"));

    emit_progress(app, "downloading", 0, None, format!("Mengunduh {safe_name}..."));

    let client = build_http_client(300)?;
    let mut resp = client
        .get(asset_url)
        .send()
        .map_err(|e| format!("Gagal mengunduh pembaruan: {e}"))?;
    if !resp.status().is_success() {
        return Err(format!(
            "Unduhan pembaruan gagal dengan status HTTP {}.",
            resp.status().as_u16()
        ));
    }

    let total_bytes = resp.content_length();
    if let Some(len) = total_bytes {
        if len > MAX_UPDATE_BYTES {
            return Err("Ukuran berkas pembaruan melebihi batas aman.".to_string());
        }
    }

    let mut out_file = File::create(&tmp_path)
        .map_err(|e| format!("Gagal membuat berkas sementara pembaruan: {e}"))?;
    let mut hasher = Sha256::new();
    let mut buf = [0u8; 32 * 1024];
    let mut downloaded: u64 = 0;
    let mut last_emitted: u64 = 0;

    loop {
        let n = resp
            .read(&mut buf)
            .map_err(|e| format!("Koneksi terputus saat mengunduh pembaruan: {e}"))?;
        if n == 0 {
            break;
        }
        downloaded += n as u64;
        if downloaded > MAX_UPDATE_BYTES {
            let _ = fs::remove_file(&tmp_path);
            return Err("Ukuran berkas pembaruan melebihi batas aman.".to_string());
        }
        out_file
            .write_all(&buf[..n])
            .map_err(|e| format!("Gagal menulis berkas pembaruan: {e}"))?;
        hasher.update(&buf[..n]);

        if downloaded - last_emitted >= 256 * 1024 || total_bytes == Some(downloaded) {
            last_emitted = downloaded;
            let mb = downloaded as f64 / (1024.0 * 1024.0);
            let msg = match total_bytes {
                Some(total) if total > 0 => {
                    let pct = ((downloaded as f64 / total as f64) * 100.0).min(100.0);
                    format!("Mengunduh {safe_name}... {pct:.0}% ({mb:.1} MB)")
                }
                _ => format!("Mengunduh {safe_name}... ({mb:.1} MB)"),
            };
            emit_progress(app, "downloading", downloaded, total_bytes, msg);
        }
    }
    drop(out_file);

    let computed_sha256 = hasher.finalize_hex();
    let mut verified_sha256 = false;

    if let Some(cs_url) = checksum_url.filter(|s| !s.trim().is_empty()) {
        emit_progress(
            app,
            "verifying",
            downloaded,
            total_bytes,
            "Memverifikasi integritas SHA-256...",
        );
        let cs_resp = client
            .get(cs_url)
            .send()
            .map_err(|e| format!("Gagal mengambil berkas SHA256SUMS.txt: {e}"))?;
        if !cs_resp.status().is_success() {
            let _ = fs::remove_file(&tmp_path);
            return Err(format!(
                "Gagal memverifikasi checksum (HTTP {}).",
                cs_resp.status().as_u16()
            ));
        }
        let cs_text = cs_resp
            .text()
            .map_err(|e| format!("Gagal membaca isi SHA256SUMS.txt: {e}"))?;
        if let Some(expected) = parse_sha256_for_asset(&cs_text, &safe_name) {
            if expected != computed_sha256 {
                let _ = fs::remove_file(&tmp_path);
                return Err(
                    "Verifikasi SHA-256 gagal: berkas unduhan tidak cocok dengan checksum rilis resmi."
                        .to_string(),
                );
            }
            verified_sha256 = true;
        }
    }

    if target_path.exists() {
        let _ = fs::remove_file(&target_path);
    }
    fs::rename(&tmp_path, &target_path)
        .map_err(|e| format!("Gagal memindahkan berkas pembaruan: {e}"))?;

    emit_progress(
        app,
        "installing",
        downloaded,
        total_bytes,
        "Menyiapkan pemasangan pembaruan...",
    );

    install_downloaded_package(app, sidecar, tunnel, &target_path, &safe_name, verified_sha256)
}

fn install_downloaded_package(
    app: &AppHandle,
    sidecar: &SidecarManager,
    tunnel: &TunnelManager,
    downloaded_path: &Path,
    safe_name: &str,
    verified_sha256: bool,
) -> Result<AppUpdateInstallResult, String> {
    let lower = safe_name.to_ascii_lowercase();
    let path_str = downloaded_path.to_string_lossy().to_string();

    #[cfg(target_os = "windows")]
    {
        tunnel.stop_child();
        sidecar.shutdown();

        let spawn_result = if lower.ends_with(".msi") {
            Command::new("msiexec")
                .args(["/i", &path_str])
                .stdin(Stdio::null())
                .stdout(Stdio::null())
                .stderr(Stdio::null())
                .spawn()
        } else {
            Command::new(downloaded_path)
                .stdin(Stdio::null())
                .stdout(Stdio::null())
                .stderr(Stdio::null())
                .spawn()
        };

        spawn_result.map_err(|e| format!("Gagal menjalankan installer pembaruan: {e}"))?;

        emit_progress(
            app,
            "ready",
            0,
            None,
            "Installer pembaruan dijalankan. Aplikasi akan ditutup sementara.",
        );

        let app_handle = app.clone();
        std::thread::spawn(move || {
            std::thread::sleep(Duration::from_millis(600));
            app_handle.exit(0);
        });

        return Ok(AppUpdateInstallResult {
            launched: true,
            will_restart: true,
            verified_sha256,
            downloaded_path: path_str,
            message: "Installer pembaruan dijalankan. Ikuti jendela pemasangan untuk menyelesaikan pembaruan.".to_string(),
        });
    }

    #[cfg(target_os = "linux")]
    {
        use std::os::unix::fs::PermissionsExt;

        if lower.ends_with(".appimage") {
            let perms = fs::Permissions::from_mode(0o755);
            fs::set_permissions(downloaded_path, perms)
                .map_err(|e| format!("Gagal mengatur izin eksekusi AppImage: {e}"))?;

            if let Some(current_appimage) = std::env::var_os("APPIMAGE") {
                let current_path = PathBuf::from(current_appimage);
                if let Some(parent) = current_path.parent() {
                    let staged = parent.join(format!(
                        ".{}.new",
                        current_path
                            .file_name()
                            .and_then(|n| n.to_str())
                            .unwrap_or("Sporeboard.AppImage")
                    ));
                    if fs::copy(downloaded_path, &staged).is_ok() {
                        let _ = fs::set_permissions(&staged, fs::Permissions::from_mode(0o755));
                        if fs::rename(&staged, &current_path).is_ok() {
                            let _ = fs::remove_file(downloaded_path);
                            tunnel.stop_child();
                            sidecar.shutdown();

                            Command::new(&current_path)
                                .stdin(Stdio::null())
                                .stdout(Stdio::null())
                                .stderr(Stdio::null())
                                .spawn()
                                .map_err(|e| format!("Gagal menjalankan ulang AppImage baru: {e}"))?;

                            emit_progress(
                                app,
                                "ready",
                                0,
                                None,
                                "Pembaruan selesai. Membuka ulang Sporeboard...",
                            );

                            let app_handle = app.clone();
                            std::thread::spawn(move || {
                                std::thread::sleep(Duration::from_millis(450));
                                app_handle.exit(0);
                            });

                            return Ok(AppUpdateInstallResult {
                                launched: true,
                                will_restart: true,
                                verified_sha256,
                                downloaded_path: current_path.to_string_lossy().to_string(),
                                message: "AppImage berhasil diperbarui dan sedang dimuat ulang.".to_string(),
                            });
                        }
                        let _ = fs::remove_file(&staged);
                    }
                }
            }

            // Fallback bila AppImage asal read-only: jalankan AppImage baru dari direktori updates.
            tunnel.stop_child();
            sidecar.shutdown();
            Command::new(downloaded_path)
                .stdin(Stdio::null())
                .stdout(Stdio::null())
                .stderr(Stdio::null())
                .spawn()
                .map_err(|e| format!("Gagal menjalankan AppImage baru: {e}"))?;

            let app_handle = app.clone();
            std::thread::spawn(move || {
                std::thread::sleep(Duration::from_millis(450));
                app_handle.exit(0);
            });

            return Ok(AppUpdateInstallResult {
                launched: true,
                will_restart: true,
                verified_sha256,
                downloaded_path: path_str,
                message: "Versi AppImage terbaru dijalankan.".to_string(),
            });
        }

        if lower.ends_with(".deb") {
            let launched = Command::new("xdg-open")
                .arg(downloaded_path)
                .stdin(Stdio::null())
                .stdout(Stdio::null())
                .stderr(Stdio::null())
                .spawn()
                .is_ok();

            emit_progress(
                app,
                "ready",
                0,
                None,
                if launched {
                    "Paket .deb dibuka di pengelola paket sistem."
                } else {
                    "Paket .deb selesai diunduh dan siap dipasang."
                },
            );

            return Ok(AppUpdateInstallResult {
                launched,
                will_restart: false,
                verified_sha256,
                downloaded_path: path_str.clone(),
                message: if launched {
                    format!("Paket .deb telah diunduh dan dibuka. Konfirmasi pemasangan atau jalankan: sudo apt install \"{path_str}\"")
                } else {
                    format!("Paket .deb tersimpan di {path_str}. Jalankan sudo apt install untuk memasang.")
                },
            });
        }

        let _ = (sidecar, tunnel);
        return Ok(AppUpdateInstallResult {
            launched: false,
            will_restart: false,
            verified_sha256,
            downloaded_path: path_str.clone(),
            message: format!("Berkas pembaruan tersimpan di {path_str}."),
        });
    }

    #[cfg(not(any(target_os = "windows", target_os = "linux")))]
    {
        let _ = (app, sidecar, tunnel, lower);
        Ok(AppUpdateInstallResult {
            launched: false,
            will_restart: false,
            verified_sha256,
            downloaded_path: path_str.clone(),
            message: format!("Berkas pembaruan tersimpan di {path_str}."),
        })
    }
}

pub fn open_release_url(url: &str) -> Result<(), String> {
    if !is_trusted_release_page_url(url) {
        return Err("Tautan rilis ditolak karena bukan berasal dari repositori resmi Sporeboard.".to_string());
    }
    #[cfg(target_os = "windows")]
    {
        Command::new("cmd")
            .args(["/C", "start", "", url])
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()
            .map_err(|e| format!("Gagal membuka browser: {e}"))?;
        return Ok(());
    }
    #[cfg(target_os = "linux")]
    {
        Command::new("xdg-open")
            .arg(url)
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()
            .map_err(|e| format!("Gagal membuka browser: {e}"))?;
        return Ok(());
    }
    #[cfg(not(any(target_os = "windows", target_os = "linux")))]
    {
        let _ = url;
        Err("Membuka tautan belum didukung pada platform ini.".to_string())
    }
}

/// Implementasi murni SHA-256 (FIPS 180-4) untuk verifikasi integritas berkas rilis tanpa dependensi eksternal.
pub struct Sha256 {
    state: [u32; 8],
    buffer: [u8; 64],
    buffer_len: usize,
    total_bits: u64,
}

const SHA256_K: [u32; 64] = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

impl Sha256 {
    pub fn new() -> Self {
        Self {
            state: [
                0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
                0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
            ],
            buffer: [0u8; 64],
            buffer_len: 0,
            total_bits: 0,
        }
    }

    pub fn update(&mut self, mut data: &[u8]) {
        self.total_bits = self.total_bits.wrapping_add((data.len() as u64) * 8);
        if self.buffer_len > 0 {
            let take = (64 - self.buffer_len).min(data.len());
            self.buffer[self.buffer_len..self.buffer_len + take].copy_from_slice(&data[..take]);
            self.buffer_len += take;
            data = &data[take..];
            if self.buffer_len == 64 {
                let block = self.buffer;
                self.compress(&block);
                self.buffer_len = 0;
            }
        }
        while data.len() >= 64 {
            let mut block = [0u8; 64];
            block.copy_from_slice(&data[..64]);
            self.compress(&block);
            data = &data[64..];
        }
        if !data.is_empty() {
            self.buffer[..data.len()].copy_from_slice(data);
            self.buffer_len = data.len();
        }
    }

    pub fn finalize_hex(mut self) -> String {
        let total_bits = self.total_bits;
        self.buffer[self.buffer_len] = 0x80;
        self.buffer_len += 1;
        if self.buffer_len > 56 {
            for b in &mut self.buffer[self.buffer_len..64] {
                *b = 0;
            }
            let block = self.buffer;
            self.compress(&block);
            self.buffer_len = 0;
        }
        for b in &mut self.buffer[self.buffer_len..56] {
            *b = 0;
        }
        self.buffer[56..64].copy_from_slice(&total_bits.to_be_bytes());
        let block = self.buffer;
        self.compress(&block);

        let mut out = String::with_capacity(64);
        for word in self.state {
            out.push_str(&format!("{word:08x}"));
        }
        out
    }

    fn compress(&mut self, block: &[u8; 64]) {
        let mut w = [0u32; 64];
        for i in 0..16 {
            let j = i * 4;
            w[i] = u32::from_be_bytes([block[j], block[j + 1], block[j + 2], block[j + 3]]);
        }
        for i in 16..64 {
            let s0 = w[i - 15].rotate_right(7) ^ w[i - 15].rotate_right(18) ^ (w[i - 15] >> 3);
            let s1 = w[i - 2].rotate_right(17) ^ w[i - 2].rotate_right(19) ^ (w[i - 2] >> 10);
            w[i] = w[i - 16]
                .wrapping_add(s0)
                .wrapping_add(w[i - 7])
                .wrapping_add(s1);
        }

        let [mut a, mut b, mut c, mut d, mut e, mut f, mut g, mut h] = self.state;
        for i in 0..64 {
            let s1 = e.rotate_right(6) ^ e.rotate_right(11) ^ e.rotate_right(25);
            let ch = (e & f) ^ ((!e) & g);
            let temp1 = h
                .wrapping_add(s1)
                .wrapping_add(ch)
                .wrapping_add(SHA256_K[i])
                .wrapping_add(w[i]);
            let s0 = a.rotate_right(2) ^ a.rotate_right(13) ^ a.rotate_right(22);
            let maj = (a & b) ^ (a & c) ^ (b & c);
            let temp2 = s0.wrapping_add(maj);

            h = g;
            g = f;
            f = e;
            e = d.wrapping_add(temp1);
            d = c;
            c = b;
            b = a;
            a = temp1.wrapping_add(temp2);
        }

        self.state[0] = self.state[0].wrapping_add(a);
        self.state[1] = self.state[1].wrapping_add(b);
        self.state[2] = self.state[2].wrapping_add(c);
        self.state[3] = self.state[3].wrapping_add(d);
        self.state[4] = self.state[4].wrapping_add(e);
        self.state[5] = self.state[5].wrapping_add(f);
        self.state[6] = self.state[6].wrapping_add(g);
        self.state[7] = self.state[7].wrapping_add(h);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sha256_matches_nist_vectors() {
        let h_empty = Sha256::new().finalize_hex();
        assert_eq!(
            h_empty,
            "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
        );

        let mut h_abc = Sha256::new();
        h_abc.update(b"abc");
        assert_eq!(
            h_abc.finalize_hex(),
            "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
        );
    }

    #[test]
    fn semver_compares_betas_and_stable() {
        assert_eq!(compare_semver("0.3.0-beta", "v0.3.0-beta"), Ordering::Equal);
        assert_eq!(compare_semver("0.3.0-beta", "0.3.1-beta"), Ordering::Less);
        assert_eq!(compare_semver("0.3.0-beta", "0.3.0"), Ordering::Less);
        assert_eq!(compare_semver("0.3.0-beta.1", "0.3.0-beta.2"), Ordering::Less);
        assert_eq!(compare_semver("0.4.0-beta", "0.3.9"), Ordering::Greater);
    }

    #[test]
    fn checksum_parser_and_url_allowlist() {
        let sample = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad  desktop-ubuntu-22.04/Sporeboard_0.4.0_amd64.AppImage\n";
        assert_eq!(
            parse_sha256_for_asset(sample, "Sporeboard_0.4.0_amd64.AppImage").as_deref(),
            Some("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad")
        );
        assert!(is_trusted_github_asset_url(
            "https://github.com/Great-YUDZZ/sporeboard/releases/download/v0.4.0-beta/Sporeboard_0.4.0_amd64.AppImage"
        ));
        assert!(!is_trusted_github_asset_url("http://github.com/Great-YUDZZ/sporeboard/a.exe"));
        assert!(!is_trusted_github_asset_url("https://evil.example.com/a.exe"));
        assert!(is_trusted_release_page_url(
            "https://github.com/Great-YUDZZ/sporeboard/releases/tag/v0.4.0-beta"
        ));
        assert!(!is_trusted_release_page_url(
            "https://github.com/other/repo/releases/tag/v1.0.0"
        ));
    }
}
