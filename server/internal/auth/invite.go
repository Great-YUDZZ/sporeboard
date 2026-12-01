package auth

import (
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/base64"
	"encoding/hex"
	"fmt"
	"math/big"
	"strings"

	"github.com/Great-YUDZZ/sporeboard/server/internal/config"
)

// GenerateInviteCode generates a cryptographically random 6-character code from
// InviteCodeAlphabet (excluding ambiguous 0, 1, I, O).
func GenerateInviteCode() (string, error) {
	alphabet := config.InviteCodeAlphabet
	max := big.NewInt(int64(len(alphabet)))
	out := make([]byte, config.InviteCodeLength)
	for i := range out {
		n, err := rand.Int(rand.Reader, max)
		if err != nil {
			return "", fmt.Errorf("auth: rand invite code: %w", err)
		}
		out[i] = alphabet[n.Int64()]
	}
	return string(out), nil
}

// NormalizeInviteCode trims whitespace and uppercases user-provided invite codes.
func NormalizeInviteCode(raw string) string {
	return strings.ToUpper(strings.TrimSpace(raw))
}

// GenerateToken produces a random bearer token and its SHA-256 hex digest.
// Only the hash is stored in SQLite; the raw token is returned once to the caller.
func GenerateToken() (raw string, hash string, err error) {
	buf := make([]byte, 32)
	if _, err = rand.Read(buf); err != nil {
		return "", "", fmt.Errorf("auth: rand token: %w", err)
	}
	raw = "sb_" + base64.RawURLEncoding.EncodeToString(buf)
	hash = HashToken(raw)
	return raw, hash, nil
}

// HashToken hashes a raw token with SHA-256 hex.
func HashToken(raw string) string {
	sum := sha256.Sum256([]byte(raw))
	return hex.EncodeToString(sum[:])
}

// VerifyTokenHash compares a raw token against a stored SHA-256 hex digest in constant time.
func VerifyTokenHash(raw, expectedHash string) bool {
	actual := HashToken(raw)
	return subtle.ConstantTimeCompare([]byte(actual), []byte(expectedHash)) == 1
}

// GenerateID creates a prefixed random hex identifier.
func GenerateID(prefix string) string {
	buf := make([]byte, 12)
	if _, err := rand.Read(buf); err != nil {
		panic(fmt.Errorf("auth: crypto/rand failed: %w", err))
	}
	return prefix + "_" + hex.EncodeToString(buf)
}
