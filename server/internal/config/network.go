package config

import (
	"net"
	"strings"
)

// DetectPrimaryLANIP finds the most likely LAN IPv4 address for local Wi-Fi/Ethernet sharing.
func DetectPrimaryLANIP() string {
	// Preferred: ask OS routing table which local address reaches external networks without sending packets.
	if conn, err := net.Dial("udp4", "1.1.1.1:80"); err == nil {
		defer conn.Close()
		if addr, ok := conn.LocalAddr().(*net.UDPAddr); ok && addr.IP != nil {
			ip4 := addr.IP.To4()
			if ip4 != nil && !ip4.IsLoopback() && isPreferredPrivateIPv4(ip4) {
				return ip4.String()
			}
		}
	}

	ifaces, err := net.Interfaces()
	if err != nil {
		return ""
	}
	var fallback string
	for _, iface := range ifaces {
		if iface.Flags&net.FlagUp == 0 || iface.Flags&net.FlagLoopback != 0 {
			continue
		}
		nameLower := strings.ToLower(iface.Name)
		if strings.HasPrefix(nameLower, "docker") ||
			strings.HasPrefix(nameLower, "veth") ||
			strings.HasPrefix(nameLower, "br-") ||
			strings.HasPrefix(nameLower, "virbr") {
			continue
		}
		addrs, err := iface.Addrs()
		if err != nil {
			continue
		}
		for _, raw := range addrs {
			ipNet, ok := raw.(*net.IPNet)
			if !ok || ipNet.IP == nil {
				continue
			}
			ip4 := ipNet.IP.To4()
			if ip4 == nil || ip4.IsLoopback() || ip4.IsLinkLocalUnicast() {
				continue
			}
			if isPreferredPrivateIPv4(ip4) {
				return ip4.String()
			}
			if fallback == "" {
				fallback = ip4.String()
			}
		}
	}
	return fallback
}

func isPreferredPrivateIPv4(ip net.IP) bool {
	ip4 := ip.To4()
	if ip4 == nil {
		return false
	}
	if ip4[0] == 10 {
		return true
	}
	if ip4[0] == 172 && ip4[1] >= 16 && ip4[1] <= 31 {
		return true
	}
	if ip4[0] == 192 && ip4[1] == 168 {
		return true
	}
	return false
}
