package api_test

import (
	"net/http"
	"testing"
)

func TestUpdateMyProfileColorValidationAndRBAC(t *testing.T) {
	_, ts := setupTestServer(t, ":memory:")

	// 1. Tolak warna hex tidak valid saat membuat koloni.
	badCreateResp, _ := doJSON(t, http.MethodPost, ts.URL+"/api/colonies", "", map[string]string{
		"name":     "Tim Uji",
		"username": "Owner",
		"color":    "javascript:alert(1)",
	})
	if badCreateResp.StatusCode != http.StatusBadRequest {
		t.Fatalf("expected 400 on invalid color in createColony, got %d", badCreateResp.StatusCode)
	}

	// 2. Buat koloni dengan warna hex 3-digit yang akan dinormalisasi menjadi #RRGGBB.
	createResp, created := doJSON(t, http.MethodPost, ts.URL+"/api/colonies", "", map[string]string{
		"name":     "Tim Warna",
		"username": "Yuda",
		"color":    "#5b21b6",
	})
	if createResp.StatusCode != http.StatusCreated {
		t.Fatalf("expected 201 on createColony, got %d", createResp.StatusCode)
	}
	ownerToken := created["token"].(string)
	colonyMap := created["colony"].(map[string]any)
	colonyID := colonyMap["id"].(string)
	ownerUser := created["user"].(map[string]any)
	if ownerUser["color"] != "#5B21B6" {
		t.Fatalf("expected normalized uppercase hex #5B21B6, got %v", ownerUser["color"])
	}

	// 3. Perbarui warna cursor lewat PATCH /api/colonies/{id}/members/me.
	patchResp, patchBody := doJSON(
		t,
		http.MethodPatch,
		ts.URL+"/api/colonies/"+colonyID+"/members/me",
		ownerToken,
		map[string]string{"color": "#e11d48"},
	)
	if patchResp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200 on PATCH members/me, got %d", patchResp.StatusCode)
	}
	updatedUser := patchBody["user"].(map[string]any)
	if updatedUser["color"] != "#E11D48" {
		t.Fatalf("expected updated color #E11D48, got %v", updatedUser["color"])
	}

	// 4. Pastikan warna tersimpan persisten saat getColony dipanggil.
	getResp, colBody := doJSON(t, http.MethodGet, ts.URL+"/api/colonies/"+colonyID, ownerToken, nil)
	if getResp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200 on GET colony, got %d", getResp.StatusCode)
	}
	members := colBody["members"].([]any)
	firstMember := members[0].(map[string]any)
	if firstMember["color"] != "#E11D48" {
		t.Fatalf("expected persisted member color #E11D48, got %v", firstMember["color"])
	}

	// 5. Tolak format warna tidak valid pada PATCH members/me.
	badPatchResp, _ := doJSON(
		t,
		http.MethodPatch,
		ts.URL+"/api/colonies/"+colonyID+"/members/me",
		ownerToken,
		map[string]string{"color": "not-a-color"},
	)
	if badPatchResp.StatusCode != http.StatusBadRequest {
		t.Fatalf("expected 400 on invalid color in PATCH members/me, got %d", badPatchResp.StatusCode)
	}

	// 6. Tolak akses lintas koloni (403 Forbidden).
	crossResp, _ := doJSON(
		t,
		http.MethodPatch,
		ts.URL+"/api/colonies/col_other/members/me",
		ownerToken,
		map[string]string{"color": "#0D9488"},
	)
	if crossResp.StatusCode != http.StatusForbidden {
		t.Fatalf("expected 403 on cross-colony PATCH members/me, got %d", crossResp.StatusCode)
	}
}
