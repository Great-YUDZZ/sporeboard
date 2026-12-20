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
