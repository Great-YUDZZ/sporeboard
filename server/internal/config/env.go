package config

import (
	"fmt"
	"net/url"
	"os"
	"strconv"
	"strings"
)

// AccessMode defines the network exposure mode for CORS and WebSocket Origin checks.
type AccessMode string

const (
	AccessModeLocal   AccessMode = "local"
	AccessModePrivate AccessMode = "private"
	AccessModePublic  AccessMode = "public"
)

// ServerConfig holds runtime environment configuration for the Sporeboard server.
type ServerConfig struct {
	ListenAddr          string
	PublicURL           string
	DataDir             string
	StaticDir           string
	AccessMode          AccessMode
	TrustedProxy        bool
	BackupIntervalHours int
}

// LoadFromEnv reads runtime settings from environment variables with safe defaults.
func LoadFromEnv() ServerConfig {
	listenAddr := strings.TrimSpace(os.Getenv("LISTEN_ADDR"))
	if listenAddr == "" {
		listenAddr = ":8080"
	}

	publicURL := strings.TrimRight(strings.TrimSpace(os.Getenv("PUBLIC_URL")), "/")
	if publicURL == "" {
		if strings.HasPrefix(listenAddr, ":") {
			publicURL = "http://localhost" + listenAddr
		} else {
			publicURL = "http://" + listenAddr
		}
	}

	dataDir := strings.TrimSpace(os.Getenv("DATA_DIR"))
	if dataDir == "" {
		dataDir = "./data"
	}

	mode := AccessMode(strings.ToLower(strings.TrimSpace(os.Getenv("ACCESS_MODE"))))
	switch mode {
	case AccessModeLocal, AccessModePrivate, AccessModePublic:
	default:
		mode = AccessModeLocal
	}

	trustedProxy := strings.EqualFold(strings.TrimSpace(os.Getenv("TRUSTED_PROXY")), "true") ||
		strings.TrimSpace(os.Getenv("TRUSTED_PROXY")) == "1"

	backupHours := 0
	if raw := strings.TrimSpace(os.Getenv("BACKUP_INTERVAL_HOURS")); raw != "" {
		if parsed, err := strconv.Atoi(raw); err == nil && parsed > 0 {
			backupHours = parsed
		}
	}

	return ServerConfig{
		ListenAddr:          listenAddr,
		PublicURL:           publicURL,
		DataDir:             dataDir,
		StaticDir:           strings.TrimSpace(os.Getenv("STATIC_DIR")),
		AccessMode:          mode,
		TrustedProxy:        trustedProxy,
		BackupIntervalHours: backupHours,
	}
}

// InviteJoinURL builds a shareable join URL anchored on PUBLIC_URL.
func (c ServerConfig) InviteJoinURL(inviteCode string) string {
	base := strings.TrimRight(c.PublicURL, "/")
	if base == "" {
		base = "http://localhost:8080"
	}
	return fmt.Sprintf("%s/?code=%s", base, url.QueryEscape(strings.ToUpper(strings.TrimSpace(inviteCode))))
}

// AllowedOriginPatterns returns WebSocket Origin patterns matching the active AccessMode.
func (c ServerConfig) AllowedOriginPatterns() []string {
	patterns := []string{
		"tauri.localhost",
		"localhost",
		"localhost:*",
		"127.0.0.1",
		"127.0.0.1:*",
	}
	if u, err := url.Parse(c.PublicURL); err == nil && u.Host != "" {
		patterns = append(patterns, u.Host)
	}
	switch c.AccessMode {
	case AccessModeLocal:
		return append(patterns, "192.168.*", "10.*", "172.*")
	case AccessModePrivate:
		return append(patterns, "192.168.*", "10.*", "172.*", "100.*", "*.ts.net")
	case AccessModePublic:
		out := []string{"tauri.localhost"}
		if u, err := url.Parse(c.PublicURL); err == nil && u.Host != "" {
			out = append(out, u.Host)
		}
		return out
	default:
		return patterns
	}
}

// IsOriginAllowed verifies whether an HTTP Origin header is permitted under AccessMode.
func (c ServerConfig) IsOriginAllowed(origin string) bool {
	if origin == "" {
		return true
	}
	if strings.HasPrefix(origin, "tauri://") || strings.HasPrefix(origin, "vscode-webview://") {
		return true
	}
	parsedOrigin, err := url.Parse(origin)
	if err != nil || parsedOrigin.Host == "" {
		return false
	}
	host := strings.ToLower(parsedOrigin.Host)
	hostname := strings.ToLower(parsedOrigin.Hostname())

	if u, err := url.Parse(c.PublicURL); err == nil && strings.EqualFold(u.Host, host) {
		return true
	}

	switch c.AccessMode {
	case AccessModePublic:
		return false
	case AccessModePrivate:
		if isLocalHostname(hostname) || isPrivateHostname(hostname) {
			return true
		}
		return false
	case AccessModeLocal:
		return isLocalHostname(hostname) || isPrivateHostname(hostname)
	default:
		return isLocalHostname(hostname)
	}
}

func isLocalHostname(h string) bool {
	return h == "localhost" || h == "127.0.0.1" || h == "::1" || h == "tauri.localhost"
}

func isPrivateHostname(h string) bool {
	return strings.HasPrefix(h, "192.168.") ||
		strings.HasPrefix(h, "10.") ||
		strings.HasPrefix(h, "172.") ||
		strings.HasPrefix(h, "100.") ||
		strings.HasSuffix(h, ".ts.net") ||
		strings.HasSuffix(h, ".local")
}
