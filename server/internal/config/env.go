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
	LANURL              string
	DataDir             string
	StaticDir           string
	AccessMode          AccessMode
	TrustedProxy        bool
	BackupIntervalHours int
	TrashRetentionDays  int
	LocalAdminSecret    string
	AllowDynamicTunnel  bool
	DiscoveryPort       int
}

// LoadFromEnv reads runtime settings from environment variables with safe defaults.
func LoadFromEnv() ServerConfig {
	listenAddr := strings.TrimSpace(os.Getenv("LISTEN_ADDR"))
	if listenAddr == "" {
		listenAddr = ":8080"
	}

	rawPublicURL := strings.TrimRight(strings.TrimSpace(os.Getenv("PUBLIC_URL")), "/")
	publicURL := rawPublicURL
	if publicURL == "" {
		if strings.HasPrefix(listenAddr, ":") {
			publicURL = "http://localhost" + listenAddr
		} else if strings.HasPrefix(listenAddr, "0.0.0.0:") {
			publicURL = "http://localhost:" + strings.TrimPrefix(listenAddr, "0.0.0.0:")
		} else {
			publicURL = "http://" + listenAddr
		}
	}

	lanURL := ""
	if strings.HasPrefix(listenAddr, ":") || strings.HasPrefix(listenAddr, "0.0.0.0:") {
		port := strings.TrimPrefix(strings.TrimPrefix(listenAddr, "0.0.0.0"), ":")
		if port != "" {
			if lanIP := DetectPrimaryLANIP(); lanIP != "" {
				lanURL = "http://" + lanIP + ":" + port
			}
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

	// Masa inap tempat sampah default 30 hari; TRASH_RETENTION_DAYS=0 berarti kedaluwarsa seketika
	// (berguna untuk pengujian end-to-end).
	trashDays := TrashRetentionDays
	if raw := strings.TrimSpace(os.Getenv("TRASH_RETENTION_DAYS")); raw != "" {
		if parsed, err := strconv.Atoi(raw); err == nil && parsed >= 0 {
			trashDays = parsed
		}
	}

	localAdminSecret := strings.TrimSpace(os.Getenv("LOCAL_ADMIN_SECRET"))

	discoveryPort := DiscoveryUDPPort
	if mode == AccessModePublic {
		discoveryPort = 0
	}
	if raw := strings.TrimSpace(os.Getenv("DISCOVERY_PORT")); raw != "" {
		if parsed, err := strconv.Atoi(raw); err == nil && parsed >= 0 && parsed <= 65535 {
			discoveryPort = parsed
		}
	}

	return ServerConfig{
		ListenAddr:          listenAddr,
		PublicURL:           publicURL,
		LANURL:              lanURL,
		DataDir:             dataDir,
		StaticDir:           strings.TrimSpace(os.Getenv("STATIC_DIR")),
		AccessMode:          mode,
		TrustedProxy:        trustedProxy,
		BackupIntervalHours: backupHours,
		TrashRetentionDays:  trashDays,
		LocalAdminSecret:    localAdminSecret,
		AllowDynamicTunnel:  localAdminSecret != "",
		DiscoveryPort:       discoveryPort,
	}
}

// InviteJoinURL builds a shareable join URL anchored on PUBLIC_URL (or LANURL if set).
func (c ServerConfig) InviteJoinURL(inviteCode string) string {
	base := c.DefaultInviteBaseURL()
	return InviteJoinURLForBase(base, inviteCode)
}

// DefaultInviteBaseURL returns the preferred shareable base URL (PUBLIC_URL or LANURL).
func (c ServerConfig) DefaultInviteBaseURL() string {
	base := strings.TrimRight(c.PublicURL, "/")
	if (base == "" || strings.HasPrefix(base, "http://localhost:")) && c.LANURL != "" {
		return strings.TrimRight(c.LANURL, "/")
	}
	if base == "" {
		return "http://localhost:8080"
	}
	return base
}

// InviteJoinURLForBase formats a join URL for an explicit base URL and invite code.
func InviteJoinURLForBase(base string, inviteCode string) string {
	clean := strings.TrimRight(strings.TrimSpace(base), "/")
	if clean == "" {
		clean = "http://localhost:8080"
	}
	return fmt.Sprintf("%s/?code=%s", clean, url.QueryEscape(strings.ToUpper(strings.TrimSpace(inviteCode))))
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
	if u, err := url.Parse(c.LANURL); err == nil && u.Host != "" {
		patterns = append(patterns, u.Host)
	}
	switch c.AccessMode {
	case AccessModeLocal:
		patterns = append(patterns, "192.168.*", "10.*", "172.*")
	case AccessModePrivate:
		patterns = append(patterns, "192.168.*", "10.*", "172.*", "100.*", "*.ts.net")
	case AccessModePublic:
		out := []string{"tauri.localhost"}
		if u, err := url.Parse(c.PublicURL); err == nil && u.Host != "" {
			out = append(out, u.Host)
		}
		if c.AllowDynamicTunnel {
			out = append(out, "*.trycloudflare.com", "*.ts.net", "*.ts.net:*")
		}
		return out
	}
	if c.AllowDynamicTunnel {
		// Exact host matching is enforced in authorizeBoardWS via IsOriginAllowedForPublicURL.
		patterns = append(patterns, "*.trycloudflare.com", "*.ts.net", "*.ts.net:*")
	}
	return patterns
}

// IsOriginAllowed verifies whether an HTTP Origin header is permitted under AccessMode.
func (c ServerConfig) IsOriginAllowed(origin string) bool {
	return c.IsOriginAllowedForPublicURL(origin, c.PublicURL)
}

// IsOriginAllowedForPublicURL verifies an HTTP Origin against AccessMode and an active dynamic public URL.
func (c ServerConfig) IsOriginAllowedForPublicURL(origin string, activePublicURL string) bool {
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

	if u, err := url.Parse(activePublicURL); err == nil && u.Host != "" && strings.EqualFold(u.Host, host) {
		return true
	}
	if u, err := url.Parse(c.PublicURL); err == nil && u.Host != "" && strings.EqualFold(u.Host, host) {
		return true
	}
	if u, err := url.Parse(c.LANURL); err == nil && u.Host != "" && strings.EqualFold(u.Host, host) {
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
