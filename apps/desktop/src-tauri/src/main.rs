#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    #[cfg(target_os = "linux")]
    if std::env::var_os("WEBKIT_DISABLE_DMABUF_RENDERER").is_none() {
        // Hindari layar putih WebKitGTK pada sesi Linux Wayland/DMA-BUF.
        std::env::set_var("WEBKIT_DISABLE_DMABUF_RENDERER", "1");
    }
    sporeboard_desktop_lib::run();
}
