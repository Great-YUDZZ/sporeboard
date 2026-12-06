use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::net::{SocketAddr, UdpSocket};
use std::time::{Duration, Instant};

const DISCOVERY_UDP_PORT: u16 = 48910;
const DISCOVERY_PROBE: &[u8] = b"SPOREBOARD_DISCOVER_V1";

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct RawAnnouncement {
    app: String,
    hostname: String,
    lan_url: String,
    port: u16,
    #[serde(default)]
    version: String,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DiscoveredLanServer {
    pub app: String,
    pub hostname: String,
    pub lan_url: String,
    pub port: u16,
    pub version: String,
    pub source_ip: String,
}

fn is_valid_lan_url(raw: &str) -> bool {
    let trimmed = raw.trim();
    trimmed.starts_with("http://") || trimmed.starts_with("https://")
}

pub fn discover_servers(timeout_ms: u64) -> Result<Vec<DiscoveredLanServer>, String> {
    let clamped_ms = timeout_ms.clamp(300, 5000);
    let socket = UdpSocket::bind("0.0.0.0:0")
        .map_err(|e| format!("Gagal membuka soket discovery UDP: {e}"))?;
    socket
        .set_broadcast(true)
        .map_err(|e| format!("Gagal mengaktifkan broadcast UDP: {e}"))?;
    socket
        .set_read_timeout(Some(Duration::from_millis(160)))
        .map_err(|e| format!("Gagal mengatur timeout baca UDP: {e}"))?;

    let target: SocketAddr = format!("255.255.255.255:{DISCOVERY_UDP_PORT}")
        .parse()
        .map_err(|e| format!("Alamat broadcast tidak valid: {e}"))?;

    // Kirim probe dua kali untuk mengurangi risiko paket UDP hilang di Wi-Fi.
    let _ = socket.send_to(DISCOVERY_PROBE, target);

    let deadline = Instant::now() + Duration::from_millis(clamped_ms);
    let second_probe_at = Instant::now() + Duration::from_millis(220);
    let mut second_sent = false;
    let mut found: HashMap<String, DiscoveredLanServer> = HashMap::new();
    let mut buf = [0u8; 1024];

    while Instant::now() < deadline {
        if !second_sent && Instant::now() >= second_probe_at {
            let _ = socket.send_to(DISCOVERY_PROBE, target);
            second_sent = true;
        }

        match socket.recv_from(&mut buf) {
            Ok((n, src)) => {
                if let Ok(parsed) = serde_json::from_slice::<RawAnnouncement>(&buf[..n]) {
                    let clean_url = parsed.lan_url.trim().trim_end_matches('/').to_string();
                    if parsed.app == "Sporeboard" && parsed.port > 0 && is_valid_lan_url(&clean_url)
                    {
                        let hostname = if parsed.hostname.trim().is_empty() {
                            src.ip().to_string()
                        } else {
                            parsed.hostname.trim().to_string()
                        };
                        found.entry(clean_url.clone()).or_insert(DiscoveredLanServer {
                            app: parsed.app,
                            hostname,
                            lan_url: clean_url,
                            port: parsed.port,
                            version: parsed.version,
                            source_ip: src.ip().to_string(),
                        });
                    }
                }
            }
            Err(err)
                if err.kind() == std::io::ErrorKind::WouldBlock
                    || err.kind() == std::io::ErrorKind::TimedOut =>
            {
                continue;
            }
            Err(_) => break,
        }
    }

    let mut list: Vec<DiscoveredLanServer> = found.into_values().collect();
    list.sort_by(|a, b| a.hostname.cmp(&b.hostname).then(a.lan_url.cmp(&b.lan_url)));
    Ok(list)
}
