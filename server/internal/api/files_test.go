package api_test

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"io"
	"net/http"
	"strings"
	"testing"

	"github.com/Great-YUDZZ/sporeboard/server/internal/config"
)

func TestChunkedUploadResumeAndDangerousFileAttachment(t *testing.T) {
	_, ts := setupTestServer(t, ":memory:")

	resp, created := doJSON(t, http.MethodPost, ts.URL+"/api/colonies", "", map[string]string{
		"name":     "Koloni Media",
		"username": "Yuda",
		"color":    "#26684E",
	})
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("create colony status %d", resp.StatusCode)
	}
	token := created["token"].(string)
	boardID := created["defaultBoardId"].(string)

	// Reject upload > 100 MB with HTTP 413.
	resp, _ = doJSON(t, http.MethodPost, ts.URL+"/api/boards/"+boardID+"/uploads", token, map[string]any{
		"fileName": "terlalu-besar.bin",
		"fileSize": config.MaxUploadBytes + 1,
		"mimeType": "application/octet-stream",
	})
	if resp.StatusCode != http.StatusRequestEntityTooLarge {
		t.Fatalf("expected 413 for >100MB upload, got %d", resp.StatusCode)
	}

	// Build a 6 MB file (2 chunks: 5 MB + 1 MB) and simulate network disconnect + resume.
	payload := bytes.Repeat([]byte("SPORE"), 1258292) // ~6.29 MB
	sum := sha256.Sum256(payload)
	digest := hex.EncodeToString(sum[:])

	resp, initRes := doJSON(t, http.MethodPost, ts.URL+"/api/boards/"+boardID+"/uploads", token, map[string]any{
		"fileName": "../../etc/passwd/../../../dokumen.bin",
		"fileSize": len(payload),
		"mimeType": "application/octet-stream",
		"sha256":   digest,
	})
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("init upload expected 201, got %d: %v", resp.StatusCode, initRes)
	}
	uploadID := initRes["uploadId"].(string)
	if int(initRes["totalChunks"].(float64)) != 2 {
		t.Fatalf("expected 2 chunks, got %v", initRes["totalChunks"])
	}

	// Upload chunk 0 only.
	putChunk := func(idx int, data []byte) *http.Response {
		req, _ := http.NewRequest(
			http.MethodPut,
			fmt.Sprintf("%s/api/uploads/%s/chunks/%d", ts.URL, uploadID, idx),
			bytes.NewReader(data),
		)
		req.Header.Set("Authorization", "Bearer "+token)
		r, err := http.DefaultClient.Do(req)
		if err != nil {
			t.Fatalf("put chunk %d: %v", idx, err)
		}
		return r
	}

	r0 := putChunk(0, payload[:config.UploadChunkBytes])
	r0.Body.Close()
	if r0.StatusCode != http.StatusOK {
		t.Fatalf("chunk 0 expected 200, got %d", r0.StatusCode)
	}

	// Simulate reconnect/resume: re-initializing same sha256 reports uploadedChunks = [0].
	resp, resumeRes := doJSON(t, http.MethodPost, ts.URL+"/api/boards/"+boardID+"/uploads", token, map[string]any{
		"fileName": "dokumen.bin",
		"fileSize": len(payload),
		"mimeType": "application/octet-stream",
		"sha256":   digest,
	})
	if resp.StatusCode != http.StatusOK || resumeRes["resumed"] != true {
		t.Fatalf("expected resume=true, got %d %v", resp.StatusCode, resumeRes)
	}
	uploaded := resumeRes["uploadedChunks"].([]any)
	if len(uploaded) != 1 || int(uploaded[0].(float64)) != 0 {
		t.Fatalf("expected uploadedChunks=[0], got %v", uploaded)
	}

	// Upload chunk 1 and assemble.
	r1 := putChunk(1, payload[config.UploadChunkBytes:])
	r1.Body.Close()
	if r1.StatusCode != http.StatusOK {
		t.Fatalf("chunk 1 expected 200, got %d", r1.StatusCode)
	}

	resp, completeRes := doJSON(t, http.MethodPost, ts.URL+"/api/uploads/"+uploadID+"/complete", token, nil)
	if resp.StatusCode != http.StatusOK || completeRes["sha256"] != digest {
		t.Fatalf("complete upload failed: %d %v", resp.StatusCode, completeRes)
	}

	// Download assembled file and check byte-for-byte identity.
	dlReq, _ := http.NewRequest(http.MethodGet, ts.URL+"/api/files/"+digest, nil)
	dlReq.Header.Set("Authorization", "Bearer "+token)
	dlResp, err := http.DefaultClient.Do(dlReq)
	if err != nil {
		t.Fatalf("download file: %v", err)
	}
	gotBytes, _ := io.ReadAll(dlResp.Body)
	dlResp.Body.Close()
	if !bytes.Equal(gotBytes, payload) {
		t.Fatalf("downloaded bytes mismatch: got %d expected %d", len(gotBytes), len(payload))
	}

	// Upload .svg and .html and verify Content-Disposition: attachment + nosniff.
	for _, tc := range []struct {
		name string
		mime string
		body string
	}{
		{"diagram.svg", "image/svg+xml", `<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>`},
		{"page.html", "text/html", `<html><body><script>alert(1)</script></body></html>`},
	} {
		data := []byte(tc.body)
		h := sha256.Sum256(data)
		hHex := hex.EncodeToString(h[:])

		_, initF := doJSON(t, http.MethodPost, ts.URL+"/api/boards/"+boardID+"/uploads", token, map[string]any{
			"fileName": tc.name,
			"fileSize": len(data),
			"mimeType": tc.mime,
			"sha256":   hHex,
		})
		uid := initF["uploadId"].(string)
		req, _ := http.NewRequest(http.MethodPut, ts.URL+"/api/uploads/"+uid+"/chunks/0", bytes.NewReader(data))
		req.Header.Set("Authorization", "Bearer "+token)
		cResp, _ := http.DefaultClient.Do(req)
		cResp.Body.Close()

		resp, _ = doJSON(t, http.MethodPost, ts.URL+"/api/uploads/"+uid+"/complete", token, nil)
		if resp.StatusCode != http.StatusOK {
			t.Fatalf("complete %s status %d", tc.name, resp.StatusCode)
		}

		fReq, _ := http.NewRequest(http.MethodGet, ts.URL+"/api/files/"+hHex, nil)
		fReq.Header.Set("Authorization", "Bearer "+token)
		fResp, err := http.DefaultClient.Do(fReq)
		if err != nil {
			t.Fatalf("get %s: %v", tc.name, err)
		}
		fResp.Body.Close()
		cd := fResp.Header.Get("Content-Disposition")
		if !strings.HasPrefix(cd, "attachment;") {
			t.Fatalf("expected attachment Content-Disposition for %s, got %q", tc.name, cd)
		}
		if fResp.Header.Get("X-Content-Type-Options") != "nosniff" {
			t.Fatalf("expected nosniff for %s", tc.name)
		}
	}
}
