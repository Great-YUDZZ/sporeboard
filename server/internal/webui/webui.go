//go:build !embedweb

package webui

import "io/fs"

// EmbeddedFS returns nil when built without -tags embedweb (for fast Go unit tests).
func EmbeddedFS() (fs.FS, bool) {
	return nil, false
}
