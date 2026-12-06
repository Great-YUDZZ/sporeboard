package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"syscall"
	"time"

	"github.com/Great-YUDZZ/sporeboard/server/internal/api"
	"github.com/Great-YUDZZ/sporeboard/server/internal/backup"
	"github.com/Great-YUDZZ/sporeboard/server/internal/config"
	"github.com/Great-YUDZZ/sporeboard/server/internal/db"
	"github.com/Great-YUDZZ/sporeboard/server/internal/discovery"
)

func main() {
	if len(os.Args) > 1 {
		switch os.Args[1] {
		case "recover-owner":
			runRecoverOwner(os.Args[2:])
			return
		case "backup":
			runBackup(os.Args[2:])
			return
		case "restore":
			runRestore(os.Args[2:])
			return
		case "cleanup-files":
			runCleanupFiles(os.Args[2:])
			return
		case "cleanup-trash":
			runCleanupTrash(os.Args[2:])
			return
		case "--version", "-version", "version":
			printVersion()
			return
		}
	}

	showVersion := flag.Bool("version", false, "tampilkan versi dan informasi lisensi server")
	flag.Parse()
	if *showVersion {
		printVersion()
		return
	}

	cfg := config.LoadFromEnv()
	dbPath := filepath.Join(cfg.DataDir, "sporeboard.sqlite")
	conn, err := db.Open(dbPath)
	if err != nil {
		log.Fatalf("gagal membuka database SQLite: %v", err)
	}
	defer conn.Close()

	app, err := api.NewApp(cfg, conn)
	if err != nil {
		log.Fatalf("gagal menginisialisasi server %s: %v", config.AppName, err)
	}

	srv := &http.Server{
		Addr:              cfg.ListenAddr,
		Handler:           app.Handler(),
		ReadHeaderTimeout: 10 * time.Second,
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	// Background sweeper auto-release klaim Kanban macet >= 30 menit.
	app.Kanban.StartClaimSweeper(ctx, time.Minute, time.Duration(config.AgentTaskClaimTimeoutMins)*time.Minute)

	// Background sweeper tempat sampah: hapus permanen papan, item, dan panah
	// yang sudah melewati masa inap TRASH_RETENTION_DAYS (default 30 hari).
	go app.StartTrashSweeper(
		ctx,
		time.Duration(config.TrashSweepIntervalMins)*time.Minute,
		time.Duration(cfg.TrashRetentionDays)*24*time.Hour,
	)

	// Opsional scheduler backup harian via BACKUP_INTERVAL_HOURS (misal 24).
	if cfg.BackupIntervalHours > 0 {
		go startBackupScheduler(ctx, cfg, app)
	}

	if info, ok := discovery.BuildAnnouncement(cfg, config.AppLicense); ok {
		if err := discovery.StartResponder(ctx, cfg.DiscoveryPort, info); err != nil {
			log.Printf("discovery LAN UDP (port %d) tidak aktif: %v", cfg.DiscoveryPort, err)
		} else {
			log.Printf("discovery LAN UDP aktif pada port %d (%s)", cfg.DiscoveryPort, info.LANURL)
		}
	}

	go func() {
		log.Printf("%s server berjalan pada %s (mode=%s, public=%s)", config.AppName, cfg.ListenAddr, cfg.AccessMode, cfg.PublicURL)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("server berhenti dengan error: %v", err)
		}
	}()

	<-ctx.Done()
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	_ = srv.Shutdown(shutdownCtx)
	_ = app.Close(shutdownCtx)
}

func startBackupScheduler(ctx context.Context, cfg config.ServerConfig, app *api.App) {
	ticker := time.NewTicker(time.Duration(cfg.BackupIntervalHours) * time.Hour)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case now := <-ticker.C:
			outDir := filepath.Join(cfg.DataDir, "backups", "backup-"+now.Format("20060102-150405"))
			if _, err := backup.CreateBackup(ctx, app.DB, app.FileStore, outDir); err != nil {
				log.Printf("backup terjadwal gagal: %v", err)
			} else {
				log.Printf("backup terjadwal selesai di %s", outDir)
			}
		}
	}
}

func runRecoverOwner(args []string) {
	fs := flag.NewFlagSet("recover-owner", flag.ExitOnError)
	colonyID := fs.String("colony", "", "ID koloni yang kepemilikannya akan dipulihkan")
	dataDir := fs.String("data-dir", config.LoadFromEnv().DataDir, "direktori data server")
	_ = fs.Parse(args)

	if *colonyID == "" {
		fmt.Fprintln(os.Stderr, "wajib menyertakan --colony <id>")
		os.Exit(1)
	}

	conn, err := db.Open(filepath.Join(*dataDir, "sporeboard.sqlite"))
	if err != nil {
		log.Fatalf("gagal membuka database: %v", err)
	}
	defer conn.Close()

	ownerID, token, err := api.RecoverOwner(context.Background(), conn, *colonyID)
	if err != nil {
		log.Fatalf("gagal memulihkan pemilik koloni: %v", err)
	}
	fmt.Printf("Pemilik koloni %s (%s) dipulihkan.\nToken baru (simpan aman, hanya ditampilkan sekali):\n%s\n", *colonyID, ownerID, token)
}

func runBackup(args []string) {
	fs := flag.NewFlagSet("backup", flag.ExitOnError)
	dataDir := fs.String("data-dir", config.LoadFromEnv().DataDir, "direktori data server sumber")
	outDir := fs.String("out", "", "direktori tujuan backup")
	_ = fs.Parse(args)

	if *outDir == "" {
		*outDir = filepath.Join(*dataDir, "backups", "backup-"+time.Now().Format("20060102-150405"))
	}
	conn, err := db.Open(filepath.Join(*dataDir, "sporeboard.sqlite"))
	if err != nil {
		log.Fatalf("gagal membuka database: %v", err)
	}
	defer conn.Close()

	cfg := config.ServerConfig{DataDir: *dataDir, AccessMode: config.AccessModeLocal}
	app, err := api.NewApp(cfg, conn)
	if err != nil {
		log.Fatalf("gagal inisialisasi penyimpanan: %v", err)
	}
	defer app.Close(context.Background())

	manifest, err := backup.CreateBackup(context.Background(), conn, app.FileStore, *outDir)
	if err != nil {
		log.Fatalf("backup gagal: %v", err)
	}
	fmt.Printf("Backup berhasil disimpan di %s (sqlite=%d byte, blob=%d file)\n", *outDir, manifest.DatabaseBytes, len(manifest.Blobs))
}

func runRestore(args []string) {
	fs := flag.NewFlagSet("restore", flag.ExitOnError)
	fromDir := fs.String("from", "", "direktori backup sumber")
	dataDir := fs.String("data-dir", "", "direktori data tujuan pemulihan")
	_ = fs.Parse(args)

	if *fromDir == "" || *dataDir == "" {
		fmt.Fprintln(os.Stderr, "wajib menyertakan --from <dir-backup> dan --data-dir <dir-tujuan>")
		os.Exit(1)
	}
	manifest, err := backup.RestoreBackup(context.Background(), *fromDir, *dataDir)
	if err != nil {
		log.Fatalf("restore gagal: %v", err)
	}
	fmt.Printf("Restore terverifikasi SHA-256 selesai ke %s (sqlite=%d byte, blob=%d file)\n", *dataDir, manifest.DatabaseBytes, len(manifest.Blobs))
}

func runCleanupFiles(args []string) {
	fs := flag.NewFlagSet("cleanup-files", flag.ExitOnError)
	dataDir := fs.String("data-dir", config.LoadFromEnv().DataDir, "direktori data server")
	minAgeDays := fs.Int("min-age-days", 30, "masa tunggu minimum hari sebelum file yatim dihapus")
	_ = fs.Parse(args)

	conn, err := db.Open(filepath.Join(*dataDir, "sporeboard.sqlite"))
	if err != nil {
		log.Fatalf("gagal membuka database: %v", err)
	}
	defer conn.Close()

	cfg := config.ServerConfig{DataDir: *dataDir, AccessMode: config.AccessModeLocal}
	app, err := api.NewApp(cfg, conn)
	if err != nil {
		log.Fatalf("gagal inisialisasi server: %v", err)
	}
	defer app.Close(context.Background())

	report, err := backup.CleanupOrphanFiles(context.Background(), conn, app.FileStore, app.Hub, time.Duration(*minAgeDays)*24*time.Hour)
	if err != nil {
		log.Fatalf("cleanup gagal: %v", err)
	}
	fmt.Printf("Cleanup selesai: referenced=%d, ditandai_yatim=%d, dihapus=%d\n", report.ReferencedHashes, report.MarkedOrphan, report.DeletedFiles)
}

func runCleanupTrash(args []string) {
	fs := flag.NewFlagSet("cleanup-trash", flag.ExitOnError)
	dataDir := fs.String("data-dir", config.LoadFromEnv().DataDir, "direktori data server")
	retentionDays := fs.Int("retention-days", config.TrashRetentionDays, "masa inap hari sebelum sampah dihapus permanen")
	_ = fs.Parse(args)

	conn, err := db.Open(filepath.Join(*dataDir, "sporeboard.sqlite"))
	if err != nil {
		log.Fatalf("gagal membuka database: %v", err)
	}
	defer conn.Close()

	cfg := config.ServerConfig{DataDir: *dataDir, AccessMode: config.AccessModeLocal, TrashRetentionDays: *retentionDays}
	app, err := api.NewApp(cfg, conn)
	if err != nil {
		log.Fatalf("gagal inisialisasi server: %v", err)
	}
	defer app.Close(context.Background())

	report, err := app.SweepExpiredTrash(context.Background(), time.Duration(*retentionDays)*24*time.Hour)
	if err != nil {
		log.Fatalf("cleanup trash gagal: %v", err)
	}
	fmt.Printf("Cleanup trash selesai: papan=%d, item=%d, panah=%d\n", report.PurgedBoards, report.PurgedItems, report.PurgedEdges)
}

func printVersion() {
	fmt.Printf("%s Server (%s) - %s\n", config.AppName, config.AppLicense, config.SourceRepoURL)
}
