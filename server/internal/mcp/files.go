package mcpserver

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"path/filepath"
	"strings"
	"time"

	"github.com/Deln0r/ygo"
	"github.com/modelcontextprotocol/go-sdk/mcp"

	"github.com/Great-YUDZZ/sporeboard/server/internal/auth"
	"github.com/Great-YUDZZ/sporeboard/server/internal/config"
)

const (
	maxMCPFileReadBytes  = 512 * 1024
	maxMCPFileWriteBytes = 2 * 1024 * 1024
	maxFileVersionKeep   = 10
)

func isEditableTextFile(fileName, fileMime string) bool {
	ext := strings.ToLower(filepath.Ext(strings.TrimSpace(fileName)))
	switch ext {
	case ".md", ".txt", ".csv", ".json", ".yml", ".yaml", ".xml", ".log":
		return true
	}
	lowerMime := strings.ToLower(strings.TrimSpace(fileMime))
	return strings.HasPrefix(lowerMime, "text/") || lowerMime == "application/json"
}

func (s *Service) registerFileTools() {
	type readBoardFileIn struct {
		BoardID string `json:"board_id" jsonschema:"ID papan tempat berkas berada"`
		ItemID  string `json:"item_id" jsonschema:"ID item berkas pada papan"`
	}
	type readBoardFileOut struct {
		SecurityNotice string `json:"securityNotice"`
		BoardID        string `json:"boardId"`
		ItemID         string `json:"itemId"`
		FileName       string `json:"fileName"`
		FileHash       string `json:"fileHash"`
		FileSize       int64  `json:"fileSize"`
		FileMime       string `json:"fileMime"`
		Truncated      bool   `json:"truncated"`
		Content        string `json:"content"`
	}

	mcp.AddTool(s.server, &mcp.Tool{
		Name:        "read_board_file",
		Description: "Membaca isi berkas teks (.md, .txt, .csv, .json, .yaml, .xml, .log) pada papan, dibungkus sebagai data referensi aman.",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in readBoardFileIn) (*mcp.CallToolResult, readBoardFileOut, error) {
		p, err := principalFromCtx(ctx)
		if err != nil {
			return nil, readBoardFileOut{}, err
		}
		if s.fileStore == nil {
			return nil, readBoardFileOut{}, errors.New("penyimpanan berkas belum diaktifkan di server")
		}
		if err := s.assertBoardInColony(ctx, p.ColonyID, in.BoardID); err != nil {
			return nil, readBoardFileOut{}, err
		}

		doc, err := s.hub.ReadBoardDoc(ctx, in.BoardID)
		if err != nil {
			return nil, readBoardFileOut{}, err
		}

		itemsMap := ygo.NewMap(doc, "items")
		rtxn := doc.ReadTxn()
		rawItem, ok := itemsMap.Get(in.ItemID).(*ygo.Map)
		if !ok {
			rtxn.Close()
			return nil, readBoardFileOut{}, errors.New("item berkas tidak ditemukan")
		}
		if del, _ := rawItem.Get("deleted").(bool); del {
			rtxn.Close()
			return nil, readBoardFileOut{}, errors.New("item berkas sudah dihapus")
		}
		if fmt.Sprint(rawItem.Get("type")) != "file" {
			rtxn.Close()
			return nil, readBoardFileOut{}, errors.New("item yang dipilih bukan bertipe file")
		}

		fileName := fmt.Sprint(rawItem.Get("fileName"))
		fileMime := fmt.Sprint(rawItem.Get("fileMime"))
		fileHash := fmt.Sprint(rawItem.Get("fileHash"))
		authorName := fmt.Sprint(rawItem.Get("createdByName"))
		isAg, _ := rawItem.Get("isAgent").(bool)
		rtxn.Close()

		if !isEditableTextFile(fileName, fileMime) {
			return nil, readBoardFileOut{}, fmt.Errorf("berkas %q bukan berkas teks yang didukung MCP", fileName)
		}
		if fileHash == "" {
			return nil, readBoardFileOut{}, errors.New("berkas belum memiliki blob SHA-256")
		}

		reader, sizeBytes, err := s.fileStore.Open(fileHash)
		if err != nil {
			return nil, readBoardFileOut{}, fmt.Errorf("gagal membuka berkas: %w", err)
		}
		defer reader.Close()

		limited := io.LimitReader(reader, maxMCPFileReadBytes+1)
		rawBytes, err := io.ReadAll(limited)
		if err != nil {
			return nil, readBoardFileOut{}, fmt.Errorf("gagal membaca berkas: %w", err)
		}
		truncated := len(rawBytes) > maxMCPFileReadBytes
		if truncated {
			rawBytes = rawBytes[:maxMCPFileReadBytes]
		}

		out := readBoardFileOut{
			SecurityNotice: UntrustedDataHeader,
			BoardID:        in.BoardID,
			ItemID:         in.ItemID,
			FileName:       fileName,
			FileHash:       fileHash,
			FileSize:       sizeBytes,
			FileMime:       fileMime,
			Truncated:      truncated,
			Content:        WrapUntrustedData(authorName, isAg, string(rawBytes)),
		}
		return nil, out, nil
	})

	type updateBoardFileIn struct {
		BoardID          string `json:"board_id" jsonschema:"ID papan tempat berkas berada"`
		ItemID           string `json:"item_id" jsonschema:"ID item berkas pada papan"`
		Content          string `json:"content" jsonschema:"Isi teks baru untuk berkas"`
		ExpectedFileHash string `json:"expected_file_hash,omitempty" jsonschema:"Opsional: hash SHA-256 terakhir untuk deteksi konflik versi"`
	}
	type updateBoardFileOut struct {
		OK           bool   `json:"ok"`
		ItemID       string `json:"itemId"`
		FileName     string `json:"fileName"`
		FileHash     string `json:"fileHash"`
		PreviousHash string `json:"previousHash"`
		FileSize     int64  `json:"fileSize"`
	}

	mcp.AddTool(s.server, &mcp.Tool{
		Name:        "update_board_file",
		Description: "Memperbarui isi berkas teks (.md, .txt, .csv, .json, .yaml, .xml, .log) di papan sebagai versi baru dengan riwayat versi.",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in updateBoardFileIn) (*mcp.CallToolResult, updateBoardFileOut, error) {
		p, err := principalFromCtx(ctx)
		if err != nil {
			return nil, updateBoardFileOut{}, err
		}
		if err := s.requireWrite(p); err != nil {
			return nil, updateBoardFileOut{}, err
		}
		if s.fileStore == nil {
			return nil, updateBoardFileOut{}, errors.New("penyimpanan berkas belum diaktifkan di server")
		}
		if err := s.assertBoardInColony(ctx, p.ColonyID, in.BoardID); err != nil {
			return nil, updateBoardFileOut{}, err
		}

		payload := []byte(in.Content)
		if len(payload) == 0 {
			return nil, updateBoardFileOut{}, errors.New("isi berkas tidak boleh kosong")
		}
		if len(payload) > maxMCPFileWriteBytes {
			return nil, updateBoardFileOut{}, errors.New("isi berkas melebihi batas maksimal 2 MB untuk pembaruan MCP")
		}

		doc, err := s.hub.ReadBoardDoc(ctx, in.BoardID)
		if err != nil {
			return nil, updateBoardFileOut{}, err
		}
		itemsMap := ygo.NewMap(doc, "items")
		rtxn := doc.ReadTxn()
		rawItem, ok := itemsMap.Get(in.ItemID).(*ygo.Map)
		if !ok {
			rtxn.Close()
			return nil, updateBoardFileOut{}, errors.New("item berkas tidak ditemukan")
		}
		if del, _ := rawItem.Get("deleted").(bool); del {
			rtxn.Close()
			return nil, updateBoardFileOut{}, errors.New("item berkas sudah dihapus")
		}
		if fmt.Sprint(rawItem.Get("type")) != "file" {
			rtxn.Close()
			return nil, updateBoardFileOut{}, errors.New("item yang dipilih bukan bertipe file")
		}

		fileName := fmt.Sprint(rawItem.Get("fileName"))
		fileMime := fmt.Sprint(rawItem.Get("fileMime"))
		prevHash := fmt.Sprint(rawItem.Get("fileHash"))
		rtxn.Close()
		if !isEditableTextFile(fileName, fileMime) {
			return nil, updateBoardFileOut{}, fmt.Errorf("berkas %q bukan berkas teks yang didukung MCP", fileName)
		}
		if expected := strings.TrimSpace(in.ExpectedFileHash); expected != "" && prevHash != "" && expected != prevHash {
			return nil, updateBoardFileOut{}, fmt.Errorf("konflik versi: expected_file_hash %s tidak cocok dengan versi saat ini %s", expected, prevHash)
		}

		sum := sha256.Sum256(payload)
		expectedHex := hex.EncodeToString(sum[:])
		uploadID := auth.GenerateID("mcpf")

		if _, err := s.fileStore.PutChunk(uploadID, 0, bytes.NewReader(payload), config.UploadChunkBytes); err != nil {
			return nil, updateBoardFileOut{}, fmt.Errorf("gagal menulis blob berkas: %w", err)
		}
		actualHash, actualSize, err := s.fileStore.Assemble(uploadID, 1, expectedHex)
		if err != nil {
			_ = s.fileStore.CleanupSession(uploadID)
			return nil, updateBoardFileOut{}, fmt.Errorf("gagal menyimpan blob berkas: %w", err)
		}

		now := time.Now().UnixMilli()
		if _, err := s.db.ExecContext(
			ctx,
			`INSERT INTO uploaded_files (sha256, colony_id, board_id, original_name, mime_type, size_bytes, created_at, unreferenced_since)
			 VALUES (?, ?, ?, ?, ?, ?, ?, NULL)
			 ON CONFLICT(sha256, colony_id) DO UPDATE SET unreferenced_since = NULL, original_name = excluded.original_name, mime_type = excluded.mime_type`,
			actualHash, p.ColonyID, in.BoardID, fileName, fileMime, actualSize, now,
		); err != nil {
			return nil, updateBoardFileOut{}, fmt.Errorf("gagal mencatat metadata berkas: %w", err)
		}

		if x, y, ok := s.itemAnchorPos(ctx, in.BoardID, in.ItemID); ok {
			s.glideCursor(ctx, in.BoardID, p, x+24, y+24)
		}

		_, err = s.hub.MutateBoard(ctx, in.BoardID, func(_ *ygo.Doc, txn *ygo.TransactionMut) error {
			im := ygo.MapIn(txn, "items")
			m, ok := im.Get(in.ItemID).(*ygo.Map)
			if !ok {
				return errors.New("item berkas tidak ditemukan saat mutasi")
			}

			if prevHash != "" && prevHash != actualHash {
				prevSize := int64(0)
				if sz, ok := m.Get("fileSize").(float64); ok {
					prevSize = int64(sz)
				}
				prevUpdatedAt := now
				if ua, ok := m.Get("updatedAt").(float64); ok {
					prevUpdatedAt = int64(ua)
				}
				prevBy := fmt.Sprint(m.Get("updatedBy"))
				if prevBy == "" || prevBy == "<nil>" {
					prevBy = fmt.Sprint(m.Get("createdBy"))
				}
				prevByName := fmt.Sprint(m.Get("updatedByName"))
				if prevByName == "" || prevByName == "<nil>" {
					prevByName = fmt.Sprint(m.Get("createdByName"))
				}

				nextHistory := []any{
					map[string]any{
						"fileHash":    prevHash,
						"fileName":    fileName,
						"fileSize":    prevSize,
						"fileMime":    fileMime,
						"savedAt":     prevUpdatedAt,
						"savedBy":     prevBy,
						"savedByName": prevByName,
					},
				}
				if rawHist, ok := m.Get("fileHistory").([]any); ok {
					for _, item := range rawHist {
						if len(nextHistory) >= maxFileVersionKeep {
							break
						}
						if entryMap, ok := item.(map[string]any); ok {
							if fmt.Sprint(entryMap["fileHash"]) != prevHash {
								nextHistory = append(nextHistory, entryMap)
							}
						}
					}
				}
				m.Set(txn, "fileHistory", nextHistory)
			}

			m.Set(txn, "fileHash", actualHash)
			m.Set(txn, "fileSize", actualSize)
			m.Set(txn, "uploadStatus", "ready")
			m.Set(txn, "uploadProgress", 100)
			m.Set(txn, "updatedAt", now)
			m.Set(txn, "updatedBy", p.AgentID)
			m.Set(txn, "updatedByName", p.Username)
			return nil
		})
		if err != nil {
			return nil, updateBoardFileOut{}, err
		}

		return nil, updateBoardFileOut{
			OK:           true,
			ItemID:       in.ItemID,
			FileName:     fileName,
			FileHash:     actualHash,
			PreviousHash: prevHash,
			FileSize:     actualSize,
		}, nil
	})
}
