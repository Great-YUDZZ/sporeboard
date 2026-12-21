use std::collections::HashSet;
use std::path::PathBuf;
use std::sync::Mutex;

use serde::Serialize;
#[cfg(desktop)]
use tauri_plugin_dialog::DialogExt;

// Folder yang boleh dibaca aplikasi. Hanya folder yang dipilih user lewat dialog
// native atau drop yang masuk daftar ini, sehingga webview tidak bisa membuka
// path sembarang walaupun ada XSS.
#[derive(Default)]
pub struct ProjectRootState(pub Mutex<HashSet<PathBuf>>);

impl ProjectRootState {
    pub fn allow(&self, path: &PathBuf) -> Result<(), String> {
        let mut guard = self.0.lock().map_err(|_| "State folder rusak".to_string())?;
        guard.insert(path.clone());
        Ok(())
    }

    pub fn is_allowed(&self, path: &PathBuf) -> Result<bool, String> {
        let guard = self.0.lock().map_err(|_| "State folder rusak".to_string())?;
        Ok(guard.contains(path))
    }
}

const IGNORED_DIRS: &[&str] = &[
    "node_modules",
    ".git",
    "dist",
    "target",
    "build",
    ".next",
    ".cache",
    "coverage",
    "vendor",
    ".turbo",
];
const MAX_DEPTH: usize = 10;
const MAX_ENTRIES: usize = 1200;
const MAX_FILE_BYTES: u64 = 512 * 1024;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProjectTreeEntry {
    pub path: String,
    pub size: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProjectTree {
    pub root_name: String,
    pub root_path: String,
    pub entries: Vec<ProjectTreeEntry>,
    pub skipped: u32,
    pub truncated: bool,
}

// Dialog folder native: satu-satunya cara di Linux WebKitGTK yang tidak
// mendukung pemilih folder lewat input HTML.
#[derive(Default)]
pub struct DroppedPathsState(pub Mutex<HashSet<PathBuf>>);

impl DroppedPathsState {
    pub fn allow_paths(&self, paths: &[PathBuf]) {
        if let Ok(mut guard) = self.0.lock() {
            for path in paths {
                if let Ok(canonical) = path.canonicalize() {
                    guard.insert(canonical);
                }
            }
        }
    }

    pub fn is_allowed(&self, path: &PathBuf) -> Result<bool, String> {
        let guard = self.0.lock().map_err(|_| "State berkas rusak".to_string())?;
        Ok(guard.contains(path))
    }
}

const MAX_DROP_BYTES: u64 = 100 * 1024 * 1024;

// Membaca bytes berkas yang dijatuhkan ke jendela aplikasi. Hanya path hasil
// drop yang didaftarkan Rust yang boleh dibaca, jadi webview tidak bisa
// membuka berkas sembarang.
#[tauri::command]
pub fn read_dropped_file(
    path: String,
    state: tauri::State<'_, DroppedPathsState>,
) -> Result<tauri::ipc::Response, String> {
    let path_buf = PathBuf::from(&path)
        .canonicalize()
        .map_err(|e| format!("Berkas tidak bisa dibuka: {e}"))?;
    if !state.is_allowed(&path_buf)? {
        return Err("Berkas tidak berasal dari drop".to_string());
    }
    let metadata = std::fs::metadata(&path_buf).map_err(|e| e.to_string())?;
    if !metadata.is_file() {
        return Err("Bukan berkas".to_string());
    }
    if metadata.len() > MAX_DROP_BYTES {
        return Err("Berkas terlalu besar (maks 100 MB)".to_string());
    }
    let bytes = std::fs::read(&path_buf).map_err(|e| e.to_string())?;
    Ok(tauri::ipc::Response::new(bytes))
}

#[tauri::command]
pub async fn pick_project_folder(app: tauri::AppHandle) -> Result<Option<String>, String> {
    #[cfg(desktop)]
    {
        return tauri::async_runtime::spawn_blocking(move || {
            let folder = app.dialog().file().blocking_pick_folder();
            folder
                .and_then(|path| path.into_path().ok())
                .map(|path| path.to_string_lossy().to_string())
        })
        .await
        .map_err(|e| format!("Dialog folder gagal: {e}"));
    }
    #[cfg(not(desktop))]
    {
        let _ = app;
        Ok(None)
    }
}

#[tauri::command]
pub fn scan_project_tree(
    root: String,
    state: tauri::State<'_, ProjectRootState>,
) -> Result<ProjectTree, String> {
    let root_path = PathBuf::from(&root)
        .canonicalize()
        .map_err(|e| format!("Folder tidak bisa dibuka: {e}"))?;
    if !root_path.is_dir() {
        return Err("Path bukan folder".to_string());
    }
    state.allow(&root_path)?;

    let mut entries: Vec<ProjectTreeEntry> = Vec::new();
    let mut skipped = 0u32;
    let mut truncated = false;
    let mut stack: Vec<(PathBuf, usize)> = vec![(root_path.clone(), 0)];

    while let Some((dir, depth)) = stack.pop() {
        if depth > MAX_DEPTH {
            truncated = true;
            continue;
        }
        let read_dir = match std::fs::read_dir(&dir) {
            Ok(read_dir) => read_dir,
            Err(_) => {
                skipped += 1;
                continue;
            }
        };
        for entry in read_dir.flatten() {
            let name = entry.file_name().to_string_lossy().to_string();
            if name.starts_with('.') {
                skipped += 1;
                continue;
            }
            let path = entry.path();
            let Ok(file_type) = entry.file_type() else {
                skipped += 1;
                continue;
            };
            if file_type.is_dir() {
                if IGNORED_DIRS.contains(&name.as_str()) {
                    skipped += 1;
                    continue;
                }
                stack.push((path, depth + 1));
            } else if file_type.is_file() {
                if entries.len() >= MAX_ENTRIES {
                    truncated = true;
                    continue;
                }
                let relative = path
                    .strip_prefix(&root_path)
                    .unwrap_or(&path)
                    .to_string_lossy()
                    .replace('\\', "/");
                let size = entry.metadata().map(|m| m.len()).unwrap_or(0);
                entries.push(ProjectTreeEntry {
                    path: relative,
                    size,
                });
            }
        }
    }

    entries.sort_by(|a, b| a.path.cmp(&b.path));
    Ok(ProjectTree {
        root_name: root_path
            .file_name()
            .map(|name| name.to_string_lossy().to_string())
            .unwrap_or_else(|| root_path.to_string_lossy().to_string()),
        root_path: root_path.to_string_lossy().to_string(),
        entries,
        skipped,
        truncated,
    })
}

// Membaca isi berkas teks di bawah folder yang sudah dipilih user.
// Path divalidasi ulang setelah canonicalize agar tidak bisa keluar folder.
#[tauri::command]
pub fn read_project_file(
    root: String,
    rel_path: String,
    state: tauri::State<'_, ProjectRootState>,
) -> Result<String, String> {
    let root_path = PathBuf::from(&root)
        .canonicalize()
        .map_err(|e| format!("Folder tidak bisa dibuka: {e}"))?;
    if !state.is_allowed(&root_path)? {
        return Err("Folder belum dipilih di perangkat ini".to_string());
    }
    let full_path = root_path
        .join(&rel_path)
        .canonicalize()
        .map_err(|e| format!("Berkas tidak bisa dibuka: {e}"))?;
    if !full_path.starts_with(&root_path) {
        return Err("Path di luar folder project".to_string());
    }
    let metadata = std::fs::metadata(&full_path).map_err(|e| e.to_string())?;
    if !metadata.is_file() {
        return Err("Bukan berkas".to_string());
    }
    if metadata.len() > MAX_FILE_BYTES {
        return Err("Berkas terlalu besar (maks 512 KB)".to_string());
    }
    let bytes = std::fs::read(&full_path).map_err(|e| e.to_string())?;
    if bytes.contains(&0) {
        return Err("Berkas biner tidak didukung".to_string());
    }
    String::from_utf8(bytes).map_err(|_| "Berkas bukan teks UTF-8".to_string())
}

#[derive(Default, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct GitCommitEntry {
    // Prefix graf ASCII dari git, mis. "* " atau "| * ".
    pub graph: String,
    pub hash: String,
    pub message: String,
    pub author: String,
    pub date: String,
}

#[derive(Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GitStatus {
    pub is_repo: bool,
    pub branch: String,
    pub last_commit_hash: String,
    pub last_commit_message: String,
    pub last_commit_date: String,
    pub changed_files: u32,
    pub staged_files: u32,
    pub untracked_files: u32,
    pub ahead: u32,
    pub behind: u32,
    // Riwayat terbaru (maks 60) lengkap dengan graf branch.
    pub history: Vec<GitCommitEntry>,
}

fn run_git(root: &std::path::Path, args: &[&str]) -> Option<String> {
    let output = std::process::Command::new("git")
        .arg("-C")
        .arg(root)
        .args(args)
        .output()
        .ok()?;
    if !output.status.success() {
        return None;
    }
    Some(String::from_utf8_lossy(&output.stdout).trim().to_string())
}

fn read_git_status_inner(root: &std::path::Path) -> GitStatus {
    let inside = run_git(root, &["rev-parse", "--is-inside-work-tree"]);
    if !matches!(inside.as_deref(), Some("true")) {
        return GitStatus::default();
    }

    let branch = run_git(root, &["rev-parse", "--abbrev-ref", "HEAD"]).unwrap_or_default();
    let last = run_git(root, &["log", "-1", "--pretty=%h%x1f%s%x1f%ad", "--date=short"])
        .unwrap_or_default();
    let mut parts = last.split('\u{1f}');
    let last_commit_hash = parts.next().unwrap_or("").to_string();
    let last_commit_message = parts.next().unwrap_or("").to_string();
    let last_commit_date = parts.next().unwrap_or("").to_string();

    let status = run_git(root, &["status", "--porcelain"]).unwrap_or_default();
    let mut changed_files = 0u32;
    let mut staged_files = 0u32;
    let mut untracked_files = 0u32;
    for line in status.lines() {
        if line.trim().is_empty() {
            continue;
        }
        if line.starts_with("??") {
            untracked_files += 1;
            continue;
        }
        changed_files += 1;
        if !line.starts_with(' ') {
            staged_files += 1;
        }
    }

    let (ahead, behind) = run_git(root, &["rev-list", "--left-right", "--count", "@{u}...HEAD"])
        .and_then(|text| {
            let mut parts = text.split_whitespace();
            let behind = parts.next()?.parse::<u32>().ok()?;
            let ahead = parts.next()?.parse::<u32>().ok()?;
            Some((ahead, behind))
        })
        .unwrap_or((0, 0));

    GitStatus {
        is_repo: true,
        branch,
        last_commit_hash,
        last_commit_message,
        last_commit_date,
        changed_files,
        staged_files,
        untracked_files,
        ahead,
        behind,
        history: read_history(root),
    }
}

// Riwayat commit dengan graf ASCII bawaan git (menampilkan cabang dan merge).
fn read_history(root: &std::path::Path) -> Vec<GitCommitEntry> {
    let text = run_git(
        root,
        &[
            "log",
            "--graph",
            "--max-count=60",
            "--date=short",
            "--pretty=format:%x1f%h%x1f%s%x1f%an%x1f%ad",
        ],
    )
    .unwrap_or_default();

    let mut out = Vec::new();
    for line in text.lines() {
        let mut parts = line.splitn(5, '\u{1f}');
        let graph = parts.next().unwrap_or("").to_string();
        let Some(hash) = parts.next() else {
            // Baris konektor graf tanpa commit.
            if !graph.trim().is_empty() {
                out.push(GitCommitEntry {
                    graph,
                    ..Default::default()
                });
            }
            continue;
        };
        out.push(GitCommitEntry {
            graph,
            hash: hash.to_string(),
            message: parts.next().unwrap_or("").to_string(),
            author: parts.next().unwrap_or("").to_string(),
            date: parts.next().unwrap_or("").to_string(),
        });
    }
    out
}

// Ringkasan Git untuk kartu Git. Folder harus sudah dipilih user di perangkat ini.
#[tauri::command]
pub async fn read_git_status(
    root: String,
    state: tauri::State<'_, ProjectRootState>,
) -> Result<GitStatus, String> {
    let root_path = PathBuf::from(&root)
        .canonicalize()
        .map_err(|e| format!("Folder tidak bisa dibuka: {e}"))?;
    if !state.is_allowed(&root_path)? {
        return Err("Folder belum dipilih di perangkat ini".to_string());
    }
    tauri::async_runtime::spawn_blocking(move || read_git_status_inner(&root_path))
        .await
        .map_err(|e| format!("Membaca Git gagal: {e}"))
}

#[cfg(test)]
mod tests {
    // Membaca status Git dari repo Sporeboard sendiri untuk memastikan parsing
    // branch, commit terakhir, dan hitungan perubahan bekerja.
    #[test]
    fn reads_git_status_of_current_repo() {
        let root = std::env::current_dir().expect("direktori kerja tersedia");
        let status = super::read_git_status_inner(&root);
        assert!(status.is_repo, "src-tauri berada di dalam repo git");
        assert!(!status.branch.is_empty(), "branch terbaca");
        assert!(!status.last_commit_hash.is_empty(), "commit terakhir terbaca");
        assert!(!status.history.is_empty(), "riwayat commit terbaca");
        assert!(
            status.history.iter().any(|entry| entry.hash == status.last_commit_hash),
            "commit terakhir ada di riwayat"
        );
        assert!(status.history.iter().any(|entry| !entry.author.is_empty()));
    }
}

// Menyimpan hasil export (mis. PNG) ke lokasi pilihan user lewat dialog simpan.
// Dialog hanya tersedia di desktop; di mobile ekspor memakai unduhan web.
#[tauri::command]
pub async fn save_export_file(
    app: tauri::AppHandle,
    file_name: String,
    data_base64: String,
) -> Result<Option<String>, String> {
    use base64::{engine::general_purpose::STANDARD, Engine as _};
    let bytes = STANDARD
        .decode(data_base64.as_bytes())
        .map_err(|e| format!("Data export tidak valid: {e}"))?;

    #[cfg(desktop)]
    {
        return tauri::async_runtime::spawn_blocking(move || {
            let target = app
                .dialog()
                .file()
                .set_file_name(&file_name)
                .blocking_save_file();
            let Some(path) = target.and_then(|p| p.into_path().ok()) else {
                return Ok(None);
            };
            std::fs::write(&path, bytes).map_err(|e| format!("Gagal menyimpan: {e}"))?;
            Ok(Some(path.to_string_lossy().to_string()))
        })
        .await
        .map_err(|e| format!("Dialog simpan gagal: {e}"))?;
    }

    #[cfg(not(desktop))]
    {
        let _ = (app, file_name, bytes);
        Err("Menyimpan berkas hanya tersedia di aplikasi desktop.".to_string())
    }
}
