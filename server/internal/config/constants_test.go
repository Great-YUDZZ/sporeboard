package config

import (
	"strings"
	"testing"
)

func TestConstantsIntegrity(t *testing.T) {
	if AppName == "" {
		t.Fatal("AppName must not be empty")
	}
	if AppLicense != "AGPL-3.0" {
		t.Fatalf("expected AGPL-3.0 license, got %s", AppLicense)
	}
	if InviteCodeLength != 6 {
		t.Fatalf("expected InviteCodeLength 6, got %d", InviteCodeLength)
	}
	for _, forbidden := range []string{"0", "1", "I", "O"} {
		if strings.Contains(InviteCodeAlphabet, forbidden) {
			t.Fatalf("InviteCodeAlphabet must not contain ambiguous character %q", forbidden)
		}
	}
	if MaxUsersPerColony != 10 {
		t.Fatalf("expected MaxUsersPerColony 10, got %d", MaxUsersPerColony)
	}
}
