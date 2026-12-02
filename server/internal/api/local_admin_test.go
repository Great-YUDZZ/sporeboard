package api

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"

	"github.com/Great-YUDZZ/sporeboard/server/internal/config"
	"github.com/Great-YUDZZ/sporeboard/server/internal/db"
)

func TestLocalPublicURLDisabledWithoutSecret(t *testing.T) {
	conn, err := db.Open(filepath.Join(t.TempDir(), "test.sqlite"))
	if err != nil {
		t.Fatalf("open db: %v", err)
	}
	defer conn.Close()

	cfg := config.ServerConfig{
		ListenAddr: ":8080",
		PublicURL:  "http://localhost:8080",
		DataDir:    t.TempDir(),
		AccessMode: config.AccessModeLocal,
	}
	app, err := NewApp(cfg, conn)
	if err != nil {
		t.Fatalf("new app: %v", err)
	}
	defer app.Close(context.Background())

	req := httptest.NewRequest(http.MethodPost, "/api/local/public-url", strings.NewReader(`{"publicUrl":"https://demo.trycloudflare.com"}`))
	req.RemoteAddr = "127.0.0.1:54321"
	rec := httptest.NewRecorder()
	app.Handler().ServeHTTP(rec, req)

	if rec.Code != http.StatusNotFound {
		t.Fatalf("expected 404 when LOCAL_ADMIN_SECRET is unset, got %d", rec.Code)
	}
}

func TestLocalPublicURLUpdateAndOriginChecks(t *testing.T) {
	conn, err := db.Open(filepath.Join(t.TempDir(), "test.sqlite"))
	if err != nil {
		t.Fatalf("open db: %v", err)
	}
	defer conn.Close()

	cfg := config.ServerConfig{
		ListenAddr:         ":8080",
		PublicURL:          "http://localhost:8080",
		LANURL:             "http://192.168.1.20:8080",
		DataDir:            t.TempDir(),
		AccessMode:         config.AccessModeLocal,
		LocalAdminSecret:   "super-secret-token",
		AllowDynamicTunnel: true,
	}
	app, err := NewApp(cfg, conn)
	if err != nil {
		t.Fatalf("new app: %v", err)
	}
	defer app.Close(context.Background())

	handler := app.Handler()

	// 1. Secret salah ditolak 403.
	badSecretReq := httptest.NewRequest(http.MethodPost, "/api/local/public-url", strings.NewReader(`{"publicUrl":"https://demo-spore.trycloudflare.com"}`))
	badSecretReq.RemoteAddr = "127.0.0.1:12345"
	badSecretReq.Header.Set("X-Sporeboard-Admin-Secret", "wrong")
	badSecretRec := httptest.NewRecorder()
	handler.ServeHTTP(badSecretRec, badSecretReq)
	if badSecretRec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for wrong secret, got %d", badSecretRec.Code)
	}

	// 2. Non-loopback ditolak 403 walau secret benar.
	nonLoopReq := httptest.NewRequest(http.MethodPost, "/api/local/public-url", strings.NewReader(`{"publicUrl":"https://demo-spore.trycloudflare.com"}`))
	nonLoopReq.RemoteAddr = "192.168.1.50:12345"
	nonLoopReq.Header.Set("X-Sporeboard-Admin-Secret", "super-secret-token")
	nonLoopRec := httptest.NewRecorder()
	handler.ServeHTTP(nonLoopRec, nonLoopReq)
	if nonLoopRec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for non-loopback request, got %d", nonLoopRec.Code)
	}

	// 3. Permintaan valid memperbarui publicUrl.
	okReq := httptest.NewRequest(http.MethodPost, "/api/local/public-url", strings.NewReader(`{"publicUrl":"https://demo-spore.trycloudflare.com/"}`))
	okReq.RemoteAddr = "127.0.0.1:12345"
	okReq.Header.Set("X-Sporeboard-Admin-Secret", "super-secret-token")
	okRec := httptest.NewRecorder()
	handler.ServeHTTP(okRec, okReq)
	if okRec.Code != http.StatusOK {
		t.Fatalf("expected 200 for valid update, got %d: %s", okRec.Code, okRec.Body.String())
	}

	// 4. Buat koloni memakai URL tunnel aktif pada inviteUrl.
	createBody, _ := json.Marshal(map[string]string{
		"name":     "Koloni Tunnel",
		"username": "Yuda",
		"color":    "#26684E",
	})
	createReq := httptest.NewRequest(http.MethodPost, "/api/colonies", bytes.NewReader(createBody))
	createReq.Header.Set("Origin", "https://demo-spore.trycloudflare.com")
	createRec := httptest.NewRecorder()
	handler.ServeHTTP(createRec, createReq)
	if createRec.Code != http.StatusCreated {
		t.Fatalf("expected 201 create colony from active tunnel origin, got %d: %s", createRec.Code, createRec.Body.String())
	}
	var created map[string]any
	if err := json.Unmarshal(createRec.Body.Bytes(), &created); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	colony := created["colony"].(map[string]any)
	inviteURL := colony["inviteUrl"].(string)
	if !strings.HasPrefix(inviteURL, "https://demo-spore.trycloudflare.com/?code=") {
		t.Fatalf("expected inviteUrl to use tunnel URL, got %s", inviteURL)
	}

	// 5. Origin trycloudflare lain wajib ditolak 403.
	evilReq := httptest.NewRequest(http.MethodGet, "/api/health", nil)
	evilReq.Header.Set("Origin", "https://evil.trycloudflare.com")
	evilRec := httptest.NewRecorder()
	handler.ServeHTTP(evilRec, evilReq)
	if evilRec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for unrelated trycloudflare origin, got %d", evilRec.Code)
	}

	// 6. Reset publicUrl kosong mengembalikan ke LANURL.
	resetReq := httptest.NewRequest(http.MethodPost, "/api/local/public-url", strings.NewReader(`{"publicUrl":""}`))
	resetReq.RemoteAddr = "[::1]:12345"
	resetReq.Header.Set("X-Sporeboard-Admin-Secret", "super-secret-token")
	resetRec := httptest.NewRecorder()
	handler.ServeHTTP(resetRec, resetReq)
	if resetRec.Code != http.StatusOK {
		t.Fatalf("expected 200 on reset, got %d", resetRec.Code)
	}
	if got := app.ActivePublicURL(); got != "http://192.168.1.20:8080" {
		t.Fatalf("expected fallback to LANURL after reset, got %s", got)
	}
}
