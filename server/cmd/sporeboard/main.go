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
	"github.com/Great-YUDZZ/sporeboard/server/internal/config"
	"github.com/Great-YUDZZ/sporeboard/server/internal/db"
)

func main() {
	if len(os.Args) > 1 {
		switch os.Args[1] {
		case "recover-owner":
			runRecoverOwner(os.Args[2:])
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

	// Jalankan background sweeper untuk auto-release klaim Kanban macet >= 30 menit.
	app.Kanban.StartClaimSweeper(ctx, time.Minute, time.Duration(config.AgentTaskClaimTimeoutMins)*time.Minute)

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

func runRecoverOwner(args []string) {
	fs := flag.NewFlagSet("recover-owner", flag.ExitOnError)
	colonyID := fs.String("colony", "", "ID koloni yang kepemilikannya akan dipulihkan")
	dataDir := fs.String("data-dir", config.LoadFromEnv().DataDir, "direktori data server")
	_ = fs.Parse(args)

	if *colonyID == "" {
		fmt.Fprintln(os.Stderr, "wajib menyertakan --colony <id>")
		os.Exit(1)
	}

	dbPath := filepath.Join(*dataDir, "sporeboard.sqlite")
	conn, err := db.Open(dbPath)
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

func printVersion() {
	fmt.Printf("%s Server (%s) - %s\n", config.AppName, config.AppLicense, config.SourceRepoURL)
}
