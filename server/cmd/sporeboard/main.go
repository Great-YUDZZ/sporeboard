package main

import (
	"fmt"
	"os"

	"github.com/Great-YUDZZ/sporeboard/server/internal/config"
)

func main() {
	if len(os.Args) > 1 && os.Args[1] == "--version" {
		fmt.Printf("%s server (dev) | License: %s | Source: %s\n", config.AppName, config.AppLicense, config.SourceRepoURL)
		return
	}
	fmt.Printf("%s server initialized (%s). Source: %s\n", config.AppName, config.AppLicense, config.SourceRepoURL)
}
