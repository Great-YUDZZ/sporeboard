package auth

import (
	"net"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/Great-YUDZZ/sporeboard/server/internal/config"
)

// InviteRateLimiter tracks failed invite code attempts per client IP in a 1-minute sliding window.
type InviteRateLimiter struct {
	mu          sync.Mutex
	maxFailures int
	window      time.Duration
	nowFn       func() time.Time
	attempts    map[string][]time.Time
}

// NewInviteRateLimiter constructs a rate limiter enforcing InviteRateLimitPerMinute (10/min).
func NewInviteRateLimiter(maxFailures int, window time.Duration) *InviteRateLimiter {
	if maxFailures <= 0 {
		maxFailures = config.InviteRateLimitPerMinute
	}
	if window <= 0 {
		window = time.Minute
	}
	return &InviteRateLimiter{
		maxFailures: maxFailures,
		window:      window,
		nowFn:       time.Now,
		attempts:    make(map[string][]time.Time),
	}
}

// Allow returns false when ip has already reached maxFailures failed attempts inside window.
func (l *InviteRateLimiter) Allow(ip string) bool {
	l.mu.Lock()
	defer l.mu.Unlock()
	kept := l.pruneLocked(ip, l.nowFn())
	return len(kept) < l.maxFailures
}

// RecordFailure records a failed invite attempt for ip and returns whether ip is now blocked.
func (l *InviteRateLimiter) RecordFailure(ip string) bool {
	l.mu.Lock()
	defer l.mu.Unlock()
	now := l.nowFn()
	kept := l.pruneLocked(ip, now)
	kept = append(kept, now)
	l.attempts[ip] = kept
	return len(kept) > l.maxFailures
}

func (l *InviteRateLimiter) pruneLocked(ip string, now time.Time) []time.Time {
	cutoff := now.Add(-l.window)
	list := l.attempts[ip]
	idx := 0
	for idx < len(list) && list[idx].Before(cutoff) {
		idx++
	}
	if idx > 0 {
		list = append([]time.Time(nil), list[idx:]...)
	}
	if len(list) == 0 {
		delete(l.attempts, ip)
		return nil
	}
	l.attempts[ip] = list
	return list
}

// ClientIP extracts the client IP address, honoring X-Forwarded-For only when trustedProxy is true.
func ClientIP(r *http.Request, trustedProxy bool) string {
	if trustedProxy {
		if xff := strings.TrimSpace(r.Header.Get("X-Forwarded-For")); xff != "" {
			parts := strings.Split(xff, ",")
			if ip := strings.TrimSpace(parts[0]); ip != "" {
				return ip
			}
		}
		if xri := strings.TrimSpace(r.Header.Get("X-Real-IP")); xri != "" {
			return xri
		}
	}
	host, _, err := net.SplitHostPort(strings.TrimSpace(r.RemoteAddr))
	if err == nil && host != "" {
		return host
	}
	return strings.TrimSpace(r.RemoteAddr)
}
