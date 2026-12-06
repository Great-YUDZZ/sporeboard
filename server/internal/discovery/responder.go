package discovery

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net"
	"os"
	"strconv"
	"strings"

	"github.com/Great-YUDZZ/sporeboard/server/internal/config"
)

// Announcement describes a Sporeboard server visible on the local network.
// It intentionally excludes invite codes, tokens, and colony identifiers.
type Announcement struct {
	App      string `json:"app"`
	Hostname string `json:"hostname"`
	LANURL   string `json:"lanUrl"`
	Port     int    `json:"port"`
	Version  string `json:"version"`
}

// BuildAnnouncement constructs non-sensitive LAN discovery metadata from ServerConfig.
func BuildAnnouncement(cfg config.ServerConfig, version string) (Announcement, bool) {
	if cfg.DiscoveryPort <= 0 || strings.TrimSpace(cfg.LANURL) == "" {
		return Announcement{}, false
	}

	port := extractPort(cfg.ListenAddr)
	if port <= 0 {
		return Announcement{}, false
	}

	hostname, err := os.Hostname()
	if err != nil || strings.TrimSpace(hostname) == "" {
		hostname = "Laptop Server"
	}

	return Announcement{
		App:      config.AppName,
		Hostname: strings.TrimSpace(hostname),
		LANURL:   strings.TrimRight(cfg.LANURL, "/"),
		Port:     port,
		Version:  strings.TrimSpace(version),
	}, true
}

func extractPort(listenAddr string) int {
	_, rawPort, err := net.SplitHostPort(strings.TrimSpace(listenAddr))
	if err != nil {
		rawPort = strings.TrimPrefix(strings.TrimSpace(listenAddr), ":")
	}
	port, err := strconv.Atoi(rawPort)
	if err != nil || port <= 0 || port > 65535 {
		return 0
	}
	return port
}

// StartResponder listens for UDP LAN discovery probes and replies unicast with server metadata.
func StartResponder(ctx context.Context, udpPort int, info Announcement) error {
	if udpPort <= 0 {
		return nil
	}

	pc, err := net.ListenPacket("udp4", fmt.Sprintf(":%d", udpPort))
	if err != nil {
		return err
	}

	payload, err := json.Marshal(info)
	if err != nil {
		_ = pc.Close()
		return err
	}

	go func() {
		<-ctx.Done()
		_ = pc.Close()
	}()

	go func() {
		buf := make([]byte, 512)
		for {
			n, remoteAddr, err := pc.ReadFrom(buf)
			if err != nil {
				if ctx.Err() != nil || errors.Is(err, net.ErrClosed) {
					return
				}
				log.Printf("discovery UDP read error: %v", err)
				continue
			}

			probe := strings.TrimSpace(string(buf[:n]))
			if probe != config.DiscoveryProbeToken {
				continue
			}

			if _, writeErr := pc.WriteTo(payload, remoteAddr); writeErr != nil && ctx.Err() == nil {
				log.Printf("discovery UDP reply error ke %s: %v", remoteAddr.String(), writeErr)
			}
		}
	}()

	return nil
}
