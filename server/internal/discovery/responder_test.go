package discovery

import (
	"context"
	"encoding/json"
	"net"
	"testing"
	"time"

	"github.com/Great-YUDZZ/sporeboard/server/internal/config"
)

func TestResponderRepliesToValidProbeAndIgnoresInvalid(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	// Use an ephemeral UDP port by binding first, or pick a high test port.
	pc, err := net.ListenPacket("udp4", "127.0.0.1:0")
	if err != nil {
		t.Fatalf("failed to reserve ephemeral UDP port: %v", err)
	}
	udpPort := pc.LocalAddr().(*net.UDPAddr).Port
	_ = pc.Close()

	want := Announcement{
		App:      config.AppName,
		Hostname: "test-laptop",
		LANURL:   "http://192.168.1.50:48000",
		Port:     48000,
		Version:  "1.1.0",
	}

	if err := StartResponder(ctx, udpPort, want); err != nil {
		t.Fatalf("StartResponder failed: %v", err)
	}

	client, err := net.DialUDP("udp4", nil, &net.UDPAddr{IP: net.ParseIP("127.0.0.1"), Port: udpPort})
	if err != nil {
		t.Fatalf("DialUDP failed: %v", err)
	}
	defer client.Close()

	// Invalid probe should be ignored.
	if _, err := client.Write([]byte("OTHER_PROTO")); err != nil {
		t.Fatalf("write invalid probe failed: %v", err)
	}
	_ = client.SetReadDeadline(time.Now().Add(150 * time.Millisecond))
	buf := make([]byte, 512)
	if n, err := client.Read(buf); err == nil {
		t.Fatalf("expected no reply for invalid probe, got %q", string(buf[:n]))
	}

	// Valid probe should receive JSON Announcement.
	if _, err := client.Write([]byte(config.DiscoveryProbeToken)); err != nil {
		t.Fatalf("write valid probe failed: %v", err)
	}
	_ = client.SetReadDeadline(time.Now().Add(1 * time.Second))
	n, err := client.Read(buf)
	if err != nil {
		t.Fatalf("expected discovery reply, got error: %v", err)
	}

	var got Announcement
	if err := json.Unmarshal(buf[:n], &got); err != nil {
		t.Fatalf("unmarshal announcement failed: %v", err)
	}
	if got != want {
		t.Fatalf("announcement mismatch: got %+v, want %+v", got, want)
	}
}

func TestBuildAnnouncement(t *testing.T) {
	cfg := config.ServerConfig{
		ListenAddr:    "0.0.0.0:41234",
		LANURL:        "http://192.168.1.12:41234/",
		DiscoveryPort: config.DiscoveryUDPPort,
	}
	info, ok := BuildAnnouncement(cfg, "1.1.0")
	if !ok {
		t.Fatalf("expected BuildAnnouncement to succeed")
	}
	if info.Port != 41234 || info.LANURL != "http://192.168.1.12:41234" || info.App != config.AppName {
		t.Fatalf("unexpected announcement: %+v", info)
	}

	disabled := cfg
	disabled.DiscoveryPort = 0
	if _, ok := BuildAnnouncement(disabled, "1.1.0"); ok {
		t.Fatalf("expected BuildAnnouncement to return false when DiscoveryPort is 0")
	}
}
