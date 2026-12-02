//go:build embedweb

package webui

import (
	"embed"
	"io/fs"
)

//go:embed all:dist
var distFiles embed.FS

// EmbeddedFS returns the embedded frontend build directory when compiled with -tags embedweb.
func EmbeddedFS() (fs.FS, bool) {
	sub, err := fs.Sub(distFiles, "dist")
	if err != nil {
		return nil, false
	}
	return sub, true
}
