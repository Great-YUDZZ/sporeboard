package filestore

import (
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"strings"
)

var (
	sha256Pattern   = regexp.MustCompile(`^[0-9a-f]{64}$`)
	uploadIDPattern = regexp.MustCompile(`^[a-zA-Z0-9_-]{4,80}$`)
)

// ErrInvalidHash indicates a malformed SHA-256 identifier.
var ErrInvalidHash = errors.New("filestore: invalid sha256 hash")

// ErrHashMismatch indicates the assembled file digest did not match the expected SHA-256.
var ErrHashMismatch = errors.New("filestore: sha256 checksum mismatch")

// ErrChunkTooLarge indicates a single chunk exceeded the 5 MB limit.
var ErrChunkTooLarge = errors.New("filestore: chunk exceeds maximum allowed bytes")

// FileStore defines the storage abstraction for chunked media and content-addressed blobs.
type FileStore interface {
	PutChunk(uploadID string, index int, r io.Reader, maxChunkBytes int64) (int64, error)
	UploadedChunks(uploadID string) ([]int, error)
	Assemble(uploadID string, totalChunks int, expectedSHA256 string) (sha256Hex string, sizeBytes int64, err error)
	Open(sha256Hex string) (io.ReadSeekCloser, int64, error)
	Delete(sha256Hex string) error
	Stat(sha256Hex string) (int64, bool, error)
	CleanupSession(uploadID string) error
	BaseDir() string
}

// LocalFileStore persists blobs strictly under SHA-256 hex paths without ever
// using user-provided filenames on disk.
type LocalFileStore struct {
	baseDir string
}

// NewLocalFileStore initializes the local directory hierarchy (<baseDir>/blobs & chunks).
func NewLocalFileStore(baseDir string) (*LocalFileStore, error) {
	if strings.TrimSpace(baseDir) == "" {
		return nil, errors.New("filestore: baseDir is required")
	}
	clean := filepath.Clean(baseDir)
	for _, sub := range []string{"blobs", "chunks"} {
		if err := os.MkdirAll(filepath.Join(clean, sub), 0o750); err != nil {
			return nil, fmt.Errorf("filestore: mkdir %s: %w", sub, err)
		}
	}
	return &LocalFileStore{baseDir: clean}, nil
}

func (s *LocalFileStore) BaseDir() string {
	return s.baseDir
}

func (s *LocalFileStore) validateUploadID(uploadID string) error {
	if !uploadIDPattern.MatchString(uploadID) {
		return errors.New("filestore: invalid uploadId")
	}
	return nil
}

// ValidateSHA256 verifies a lowercase 64-character hex SHA-256 digest.
func ValidateSHA256(hash string) (string, error) {
	norm := strings.ToLower(strings.TrimSpace(hash))
	if !sha256Pattern.MatchString(norm) {
		return "", ErrInvalidHash
	}
	return norm, nil
}

func (s *LocalFileStore) blobPath(validHash string) string {
	return filepath.Join(s.baseDir, "blobs", validHash[:2], validHash)
}

func (s *LocalFileStore) chunkDir(uploadID string) string {
	return filepath.Join(s.baseDir, "chunks", uploadID)
}

func (s *LocalFileStore) PutChunk(uploadID string, index int, r io.Reader, maxChunkBytes int64) (int64, error) {
	if err := s.validateUploadID(uploadID); err != nil {
		return 0, err
	}
	if index < 0 {
		return 0, errors.New("filestore: negative chunk index")
	}
	dir := s.chunkDir(uploadID)
	if err := os.MkdirAll(dir, 0o750); err != nil {
		return 0, err
	}

	tmpPath := filepath.Join(dir, fmt.Sprintf("%d.part.tmp", index))
	finalPath := filepath.Join(dir, fmt.Sprintf("%d.part", index))
	f, err := os.OpenFile(tmpPath, os.O_CREATE|os.O_WRONLY|os.O_TRUNC, 0o640)
	if err != nil {
		return 0, err
	}

	limited := io.LimitReader(r, maxChunkBytes+1)
	written, copyErr := io.Copy(f, limited)
	closeErr := f.Close()
	if copyErr != nil {
		_ = os.Remove(tmpPath)
		return 0, copyErr
	}
	if closeErr != nil {
		_ = os.Remove(tmpPath)
		return 0, closeErr
	}
	if written > maxChunkBytes {
		_ = os.Remove(tmpPath)
		return 0, ErrChunkTooLarge
	}

	if err := os.Rename(tmpPath, finalPath); err != nil {
		_ = os.Remove(tmpPath)
		return 0, err
	}
	return written, nil
}

func (s *LocalFileStore) UploadedChunks(uploadID string) ([]int, error) {
	if err := s.validateUploadID(uploadID); err != nil {
		return nil, err
	}
	entries, err := os.ReadDir(s.chunkDir(uploadID))
	if errors.Is(err, os.ErrNotExist) {
		return []int{}, nil
	}
	if err != nil {
		return nil, err
	}
	indices := make([]int, 0, len(entries))
	for _, e := range entries {
		name := e.Name()
		if !strings.HasSuffix(name, ".part") {
			continue
		}
		numStr := strings.TrimSuffix(name, ".part")
		idx, err := strconv.Atoi(numStr)
		if err == nil && idx >= 0 {
			indices = append(indices, idx)
		}
	}
	sort.Ints(indices)
	return indices, nil
}

func (s *LocalFileStore) Assemble(uploadID string, totalChunks int, expectedSHA256 string) (string, int64, error) {
	if err := s.validateUploadID(uploadID); err != nil {
		return "", 0, err
	}
	if totalChunks <= 0 {
		return "", 0, errors.New("filestore: totalChunks must be positive")
	}
	expectedNorm := ""
	if strings.TrimSpace(expectedSHA256) != "" {
		var err error
		expectedNorm, err = ValidateSHA256(expectedSHA256)
		if err != nil {
			return "", 0, err
		}
	}

	dir := s.chunkDir(uploadID)
	tmpFile, err := os.CreateTemp(filepath.Join(s.baseDir, "blobs"), "assemble-*.tmp")
	if err != nil {
		return "", 0, err
	}
	tmpPath := tmpFile.Name()
	cleanupTmp := true
	defer func() {
		if cleanupTmp {
			_ = os.Remove(tmpPath)
		}
	}()

	hasher := sha256.New()
	mw := io.MultiWriter(tmpFile, hasher)
	var totalBytes int64

	for i := 0; i < totalChunks; i++ {
		partPath := filepath.Join(dir, fmt.Sprintf("%d.part", i))
		pf, err := os.Open(partPath)
		if err != nil {
			_ = tmpFile.Close()
			return "", 0, fmt.Errorf("filestore: missing chunk %d: %w", i, err)
		}
		n, copyErr := io.Copy(mw, pf)
		_ = pf.Close()
		if copyErr != nil {
			_ = tmpFile.Close()
			return "", 0, copyErr
		}
		totalBytes += n
	}

	if err := tmpFile.Close(); err != nil {
		return "", 0, err
	}

	actualHash := hex.EncodeToString(hasher.Sum(nil))
	if expectedNorm != "" && actualHash != expectedNorm {
		return "", 0, fmt.Errorf("%w: expected %s got %s", ErrHashMismatch, expectedNorm, actualHash)
	}

	finalPath := s.blobPath(actualHash)
	if err := os.MkdirAll(filepath.Dir(finalPath), 0o750); err != nil {
		return "", 0, err
	}
	if _, err := os.Stat(finalPath); err == nil {
		// Content-addressed blob already exists; remove temp copy.
		_ = os.Remove(tmpPath)
		cleanupTmp = false
	} else {
		if err := os.Rename(tmpPath, finalPath); err != nil {
			return "", 0, err
		}
		cleanupTmp = false
	}

	_ = s.CleanupSession(uploadID)
	return actualHash, totalBytes, nil
}

func (s *LocalFileStore) Open(sha256Hex string) (io.ReadSeekCloser, int64, error) {
	valid, err := ValidateSHA256(sha256Hex)
	if err != nil {
		return nil, 0, err
	}
	f, err := os.Open(s.blobPath(valid))
	if err != nil {
		return nil, 0, err
	}
	info, err := f.Stat()
	if err != nil {
		_ = f.Close()
		return nil, 0, err
	}
	return f, info.Size(), nil
}

func (s *LocalFileStore) Stat(sha256Hex string) (int64, bool, error) {
	valid, err := ValidateSHA256(sha256Hex)
	if err != nil {
		return 0, false, err
	}
	info, err := os.Stat(s.blobPath(valid))
	if errors.Is(err, os.ErrNotExist) {
		return 0, false, nil
	}
	if err != nil {
		return 0, false, err
	}
	return info.Size(), true, nil
}

func (s *LocalFileStore) Delete(sha256Hex string) error {
	valid, err := ValidateSHA256(sha256Hex)
	if err != nil {
		return err
	}
	err = os.Remove(s.blobPath(valid))
	if errors.Is(err, os.ErrNotExist) {
		return nil
	}
	return err
}

func (s *LocalFileStore) CleanupSession(uploadID string) error {
	if err := s.validateUploadID(uploadID); err != nil {
		return err
	}
	return os.RemoveAll(s.chunkDir(uploadID))
}

// IsDangerousInlineFile returns true for active web formats (.html, .svg, .js, etc.)
// that MUST be served with Content-Disposition: attachment to block stored XSS.
func IsDangerousInlineFile(filename, mimeType string) bool {
	ext := strings.ToLower(filepath.Ext(strings.TrimSpace(filename)))
	switch ext {
	case ".html", ".htm", ".svg", ".svgz", ".xhtml", ".xml", ".js", ".mjs", ".swf":
		return true
	}
	m := strings.ToLower(strings.TrimSpace(mimeType))
	if idx := strings.IndexByte(m, ';'); idx >= 0 {
		m = strings.TrimSpace(m[:idx])
	}
	switch m {
	case "text/html", "image/svg+xml", "application/xhtml+xml", "text/xml", "application/xml",
		"application/javascript", "text/javascript":
		return true
	}
	return false
}

// SanitizeDownloadFilename removes control characters, quotes, and path separators for HTTP headers.
func SanitizeDownloadFilename(raw string) string {
	base := filepath.Base(strings.ReplaceAll(raw, "\\", "/"))
	base = strings.Map(func(r rune) rune {
		if r < 32 || r == '"' || r == '\\' || r == ';' || r == '/' {
			return '_'
		}
		return r
	}, base)
	base = strings.TrimSpace(base)
	if base == "" || base == "." || base == ".." {
		return "lampiran.bin"
	}
	return base
}

var _ FileStore = (*LocalFileStore)(nil)
