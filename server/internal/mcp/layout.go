package mcpserver

import (
	"fmt"
	"math"
	"strings"

	"github.com/Deln0r/ygo"
)

const (
	defaultLayoutGap  = 48.0
	defaultNoteWidth  = 280.0
	defaultNoteHeight = 190.0
	minItemWidth      = 180.0
	minItemHeight     = 100.0
	maxItemWidth      = 1600.0
	maxItemHeight     = 1600.0
)

type itemBox struct {
	ID     string
	Type   string
	X      float64
	Y      float64
	Width  float64
	Height float64
}

type boardBounds struct {
	MinX  float64 `json:"minX"`
	MinY  float64 `json:"minY"`
	MaxX  float64 `json:"maxX"`
	MaxY  float64 `json:"maxY"`
	Count int     `json:"count"`
}

type edgeLink struct {
	From string
	To   string
}

func defaultItemDimensions(itemType string) (float64, float64) {
	switch strings.ToLower(strings.TrimSpace(itemType)) {
	case "code":
		return 360, 240
	case "todo":
		return 280, 220
	case "kanban":
		return 520, 300
	case "media", "file":
		return 300, 220
	case "shape":
		return 180, 120
	default:
		return defaultNoteWidth, defaultNoteHeight
	}
}

func clampDimensions(w, h float64, itemType string) (float64, float64) {
	defW, defH := defaultItemDimensions(itemType)
	if w <= 0 {
		w = defW
	}
	if h <= 0 {
		h = defH
	}
	if w < minItemWidth {
		w = minItemWidth
	}
	if h < minItemHeight {
		h = minItemHeight
	}
	if w > maxItemWidth {
		w = maxItemWidth
	}
	if h > maxItemHeight {
		h = maxItemHeight
	}
	return math.Round(w), math.Round(h)
}

func extractItemBox(id string, m *ygo.Map) itemBox {
	itemType := fmt.Sprint(m.Get("type"))
	defW, defH := defaultItemDimensions(itemType)
	w := toFloat(m.Get("width"))
	h := toFloat(m.Get("height"))
	if w <= 0 {
		w = defW
	}
	if h <= 0 {
		h = defH
	}
	return itemBox{
		ID:     id,
		Type:   itemType,
		X:      toFloat(m.Get("x")),
		Y:      toFloat(m.Get("y")),
		Width:  w,
		Height: h,
	}
}

func readActiveItemBoxes(doc *ygo.Doc) map[string]itemBox {
	items := ygo.NewMap(doc, "items")
	boxes := make(map[string]itemBox)
	rtxn := doc.ReadTxn()
	defer rtxn.Close()
	items.Range(func(key string, val any) bool {
		m, ok := val.(*ygo.Map)
		if !ok {
			return true
		}
		if del, _ := m.Get("deleted").(bool); del {
			return true
		}
		boxes[key] = extractItemBox(key, m)
		return true
	})
	return boxes
}

func computeBoardBounds(boxes map[string]itemBox) *boardBounds {
	if len(boxes) == 0 {
		return nil
	}
	first := true
	var b boardBounds
	for _, box := range boxes {
		if first {
			b.MinX = box.X
			b.MinY = box.Y
			b.MaxX = box.X + box.Width
			b.MaxY = box.Y + box.Height
			first = false
		} else {
			if box.X < b.MinX {
				b.MinX = box.X
			}
			if box.Y < b.MinY {
				b.MinY = box.Y
			}
			if box.X+box.Width > b.MaxX {
				b.MaxX = box.X + box.Width
			}
			if box.Y+box.Height > b.MaxY {
				b.MaxY = box.Y + box.Height
			}
		}
		b.Count++
	}
	return &b
}

func normalizeHandleSide(raw string) (string, bool) {
	switch strings.ToLower(strings.TrimSpace(raw)) {
	case "top":
		return "top", true
	case "right":
		return "right", true
	case "bottom":
		return "bottom", true
	case "left":
		return "left", true
	default:
		return "", false
	}
}

func normalizePlacementDirection(raw string) string {
	switch strings.ToLower(strings.TrimSpace(raw)) {
	case "top", "right", "bottom", "left":
		return strings.ToLower(strings.TrimSpace(raw))
	default:
		return "auto"
	}
}

// chooseAutoHandleSides memilih sisi pangkal dan ujung panah paling bersih
// berdasarkan posisi pusat kedua kartu di kanvas.
func chooseAutoHandleSides(fromBox, toBox itemBox) (string, string) {
	fx := fromBox.X + fromBox.Width/2
	fy := fromBox.Y + fromBox.Height/2
	tx := toBox.X + toBox.Width/2
	ty := toBox.Y + toBox.Height/2

	dx := tx - fx
	dy := ty - fy

	if absFloat(dx) >= absFloat(dy) {
		if dx >= 0 {
			return "right", "left"
		}
		return "left", "right"
	}
	if dy >= 0 {
		return "bottom", "top"
	}
	return "top", "bottom"
}

func resolveEdgeHandles(rawSource, rawTarget string, fromBox, toBox itemBox) (string, string, error) {
	autoSrc, autoTgt := chooseAutoHandleSides(fromBox, toBox)

	srcTrim := strings.ToLower(strings.TrimSpace(rawSource))
	tgtTrim := strings.ToLower(strings.TrimSpace(rawTarget))

	src := autoSrc
	if srcTrim != "" && srcTrim != "auto" {
		v, ok := normalizeHandleSide(srcTrim)
		if !ok {
			return "", "", fmt.Errorf("source_side tidak valid: %q (gunakan top, right, bottom, left, atau auto)", rawSource)
		}
		src = v
	}

	tgt := autoTgt
	if tgtTrim != "" && tgtTrim != "auto" {
		v, ok := normalizeHandleSide(tgtTrim)
		if !ok {
			return "", "", fmt.Errorf("target_side tidak valid: %q (gunakan top, right, bottom, left, atau auto)", rawTarget)
		}
		tgt = v
	}

	return src, tgt, nil
}

func boxesOverlap(a, b itemBox, pad float64) bool {
	return a.X < b.X+b.Width+pad &&
		a.X+a.Width+pad > b.X &&
		a.Y < b.Y+b.Height+pad &&
		a.Y+a.Height+pad > b.Y
}

func hasAnyOverlap(cand itemBox, occupied []itemBox, pad float64) bool {
	for _, o := range occupied {
		if boxesOverlap(cand, o, pad) {
			return true
		}
	}
	return false
}

func guaranteedClearFallback(occupied []itemBox, w, h, baseY, gap float64) (float64, float64) {
	if len(occupied) == 0 {
		return 120, 120
	}
	maxRight := occupied[0].X + occupied[0].Width
	for _, o := range occupied[1:] {
		if r := o.X + o.Width; r > maxRight {
			maxRight = r
		}
	}
	return math.Round(maxRight + gap), math.Round(baseY)
}

// findNonOverlappingPosition mencari koordinat (x, y) bebas tumpuk menggunakan AABB asli.
// Mengembalikan adjusted=true jika koordinat eksplisit harus digeser agar tidak menimpa item lain.
func findNonOverlappingPosition(
	occupied []itemBox,
	w, h float64,
	preferredX, preferredY *float64,
	anchor *itemBox,
	direction string,
	gap float64,
) (float64, float64, bool) {
	if gap <= 0 {
		gap = defaultLayoutGap
	}
	pad := gap * 0.75

	tryPos := func(cx, cy float64) bool {
		cand := itemBox{X: cx, Y: cy, Width: w, Height: h}
		return !hasAnyOverlap(cand, occupied, pad)
	}

	// Kasus 1: agent mengirim koordinat eksplisit x dan y.
	if preferredX != nil && preferredY != nil {
		px := math.Round(*preferredX)
		py := math.Round(*preferredY)
		if tryPos(px, py) {
			return px, py, false
		}
		// Auto-nudge: spiral melebar di sekitar koordinat tujuan agar tetap dekat tanpa menimpa.
		stepX := math.Round(w + gap)
		stepY := math.Round(h + gap)
		for ring := 1; ring <= 24; ring++ {
			rf := float64(ring)
			candidates := [][2]float64{
				{px + rf*stepX, py},
				{px, py + rf*stepY},
				{px - rf*stepX, py},
				{px, py - rf*stepY},
				{px + rf*stepX, py + rf*stepY},
				{px - rf*stepX, py + rf*stepY},
				{px + rf*stepX, py - rf*stepY},
				{px - rf*stepX, py - rf*stepY},
			}
			for _, c := range candidates {
				if tryPos(c[0], c[1]) {
					return c[0], c[1], true
				}
			}
		}
		fx, fy := guaranteedClearFallback(occupied, w, h, py, gap)
		return fx, fy, true
	}

	// Kasus 2: penempatan relatif terhadap near_item_id.
	if anchor != nil {
		dir := normalizePlacementDirection(direction)
		slotForDir := func(d string) (float64, float64) {
			switch d {
			case "left":
				return math.Round(anchor.X - w - gap), math.Round(anchor.Y)
			case "top":
				return math.Round(anchor.X), math.Round(anchor.Y - h - gap)
			case "bottom":
				return math.Round(anchor.X), math.Round(anchor.Y + anchor.Height + gap)
			default: // right
				return math.Round(anchor.X + anchor.Width + gap), math.Round(anchor.Y)
			}
		}

		order := []string{dir}
		if dir == "auto" {
			order = []string{"right", "bottom", "left", "top"}
		}

		for _, d := range order {
			cx, cy := slotForDir(d)
			if tryPos(cx, cy) {
				return cx, cy, false
			}
		}

		// Jika sisi utama penuh, susun sejajar di sumbu tegak lurus agar cabang/anak tetap rapi.
		primary := dir
		if primary == "auto" {
			primary = "right"
		}
		baseX, baseY := slotForDir(primary)
		stepX := math.Round(w + gap)
		stepY := math.Round(h + gap)
		for k := 1; k <= 16; k++ {
			kf := float64(k)
			if primary == "right" || primary == "left" {
				if tryPos(baseX, baseY+kf*stepY) {
					return baseX, baseY + kf*stepY, false
				}
				if tryPos(baseX, baseY-kf*stepY) {
					return baseX, baseY - kf*stepY, false
				}
			} else {
				if tryPos(baseX+kf*stepX, baseY) {
					return baseX + kf*stepX, baseY, false
				}
				if tryPos(baseX-kf*stepX, baseY) {
					return baseX - kf*stepX, baseY, false
				}
			}
		}

		// Fallback spiral di sekitar posisi primer.
		for ring := 1; ring <= 24; ring++ {
			rf := float64(ring)
			for _, c := range [][2]float64{
				{baseX + rf*stepX, baseY},
				{baseX, baseY + rf*stepY},
				{baseX + rf*stepX, baseY + rf*stepY},
				{baseX - rf*stepX, baseY + rf*stepY},
			} {
				if tryPos(c[0], c[1]) {
					return c[0], c[1], false
				}
			}
		}
		fx, fy := guaranteedClearFallback(occupied, w, h, anchor.Y, gap)
		return fx, fy, false
	}

	// Kasus 3: tanpa anchor dan tanpa x/y -> susun rapi di grid 4 kolom mulai dari (120, 120).
	baseX, baseY := 120.0, 120.0
	stepX := math.Round(w + gap)
	stepY := math.Round(h + gap)
	for row := 0; row < 60; row++ {
		for col := 0; col < 4; col++ {
			cx := baseX + float64(col)*stepX
			cy := baseY + float64(row)*stepY
			if tryPos(cx, cy) {
				return cx, cy, false
			}
		}
	}
	fx, fy := guaranteedClearFallback(occupied, w, h, baseY, gap)
	return fx, fy, false
}

// computeArrangePositions menyusun sekumpulan item dalam pola row, column, grid, atau flow/tree,
// lalu menggeser grup secara utuh bila bertabrakan dengan item lain di luar grup.
func computeArrangePositions(
	selected []itemBox,
	stationary []itemBox,
	edges []edgeLink,
	pattern string,
	flowDirection string,
	columns int,
	gap float64,
	originX, originY *float64,
) map[string][2]float64 {
	result := make(map[string][2]float64, len(selected))
	if len(selected) == 0 {
		return result
	}
	if gap <= 0 {
		gap = defaultLayoutGap
	}

	startX := selected[0].X
	startY := selected[0].Y
	for _, b := range selected[1:] {
		if b.X < startX {
			startX = b.X
		}
		if b.Y < startY {
			startY = b.Y
		}
	}
	if originX != nil {
		startX = *originX
	}
	if originY != nil {
		startY = *originY
	}
	startX = math.Round(startX)
	startY = math.Round(startY)

	p := strings.ToLower(strings.TrimSpace(pattern))
	if p == "tree" {
		p = "flow"
	}

	// Hitung posisi relatif terhadap (0, 0) dulu, lalu terapkan offset (startX, startY).
	rel := make(map[string][2]float64, len(selected))

	switch p {
	case "row":
		curX := 0.0
		for _, b := range selected {
			rel[b.ID] = [2]float64{curX, 0}
			curX += b.Width + gap
		}

	case "column":
		curY := 0.0
		for _, b := range selected {
			rel[b.ID] = [2]float64{0, curY}
			curY += b.Height + gap
		}

	case "flow":
		// Layered topological layout berdasarkan edge antar item yang dipilih.
		byID := make(map[string]itemBox, len(selected))
		orderIdx := make(map[string]int, len(selected))
		inDeg := make(map[string]int, len(selected))
		adj := make(map[string][]string, len(selected))
		for i, b := range selected {
			byID[b.ID] = b
			orderIdx[b.ID] = i
		}
		for _, e := range edges {
			if _, okFrom := byID[e.From]; !okFrom {
				continue
			}
			if _, okTo := byID[e.To]; !okTo {
				continue
			}
			if e.From == e.To {
				continue
			}
			adj[e.From] = append(adj[e.From], e.To)
			inDeg[e.To]++
		}

		layerOf := make(map[string]int, len(selected))
		visited := make(map[string]bool, len(selected))
		queue := make([]string, 0, len(selected))
		for _, b := range selected {
			if inDeg[b.ID] == 0 {
				queue = append(queue, b.ID)
				visited[b.ID] = true
				layerOf[b.ID] = 0
			}
		}
		if len(queue) == 0 {
			// Semua item membentuk siklus; mulai dari item pertama.
			queue = append(queue, selected[0].ID)
			visited[selected[0].ID] = true
			layerOf[selected[0].ID] = 0
		}

		for len(queue) > 0 {
			u := queue[0]
			queue = queue[1:]
			for _, v := range adj[u] {
				if !visited[v] {
					visited[v] = true
					layerOf[v] = layerOf[u] + 1
					queue = append(queue, v)
				}
			}
		}
		// Komponen terpisah yang belum terkunjungi.
		for _, b := range selected {
			if !visited[b.ID] {
				visited[b.ID] = true
				layerOf[b.ID] = 0
			}
		}

		maxLayer := 0
		layers := make(map[int][]itemBox)
		for _, b := range selected {
			l := layerOf[b.ID]
			if l > maxLayer {
				maxLayer = l
			}
			layers[l] = append(layers[l], b)
		}

		vertical := strings.EqualFold(strings.TrimSpace(flowDirection), "vertical")
		if vertical {
			curY := 0.0
			for l := 0; l <= maxLayer; l++ {
				nodes := layers[l]
				if len(nodes) == 0 {
					continue
				}
				curX := 0.0
				maxH := 0.0
				for _, b := range nodes {
					rel[b.ID] = [2]float64{curX, curY}
					curX += b.Width + gap
					if b.Height > maxH {
						maxH = b.Height
					}
				}
				curY += maxH + gap
			}
		} else {
			curX := 0.0
			for l := 0; l <= maxLayer; l++ {
				nodes := layers[l]
				if len(nodes) == 0 {
					continue
				}
				curY := 0.0
				maxW := 0.0
				for _, b := range nodes {
					rel[b.ID] = [2]float64{curX, curY}
					curY += b.Height + gap
					if b.Width > maxW {
						maxW = b.Width
					}
				}
				curX += maxW + gap
			}
		}

	default: // grid
		cols := columns
		if cols <= 0 {
			cols = int(math.Ceil(math.Sqrt(float64(len(selected)))))
			if cols < 2 && len(selected) > 1 {
				cols = 2
			}
			if cols > 4 {
				cols = 4
			}
		}
		if cols < 1 {
			cols = 1
		}
		rows := (len(selected) + cols - 1) / cols
		colW := make([]float64, cols)
		rowH := make([]float64, rows)
		for i, b := range selected {
			r := i / cols
			c := i % cols
			if b.Width > colW[c] {
				colW[c] = b.Width
			}
			if b.Height > rowH[r] {
				rowH[r] = b.Height
			}
		}
		colX := make([]float64, cols)
		for c := 1; c < cols; c++ {
			colX[c] = colX[c-1] + colW[c-1] + gap
		}
		rowY := make([]float64, rows)
		for r := 1; r < rows; r++ {
			rowY[r] = rowY[r-1] + rowH[r-1] + gap
		}
		for i, b := range selected {
			r := i / cols
			c := i % cols
			rel[b.ID] = [2]float64{colX[c], rowY[r]}
		}
	}

	// Cek apakah grup hasil tata letak bertabrakan dengan item lain di luar grup.
	pad := gap * 0.75
	groupCollides := func(offX, offY float64) bool {
		for _, b := range selected {
			pos := rel[b.ID]
			cand := itemBox{X: offX + pos[0], Y: offY + pos[1], Width: b.Width, Height: b.Height}
			if hasAnyOverlap(cand, stationary, pad) {
				return true
			}
		}
		return false
	}

	finalOffX, finalOffY := startX, startY
	if len(stationary) > 0 && groupCollides(finalOffX, finalOffY) {
		// Hitung batas item stasioner agar grup utuh bisa digeser ke area kosong terdekat.
		stMaxX := stationary[0].X + stationary[0].Width
		stMaxY := stationary[0].Y + stationary[0].Height
		for _, s := range stationary[1:] {
			if r := s.X + s.Width; r > stMaxX {
				stMaxX = r
			}
			if bm := s.Y + s.Height; bm > stMaxY {
				stMaxY = bm
			}
		}
		candRightX, candRightY := math.Round(stMaxX+gap), startY
		candBelowX, candBelowY := startX, math.Round(stMaxY+gap)
		distRight := math.Hypot(candRightX-startX, candRightY-startY)
		distBelow := math.Hypot(candBelowX-startX, candBelowY-startY)

		if distBelow <= distRight && !groupCollides(candBelowX, candBelowY) {
			finalOffX, finalOffY = candBelowX, candBelowY
		} else if !groupCollides(candRightX, candRightY) {
			finalOffX, finalOffY = candRightX, candRightY
		} else {
			finalOffX, finalOffY = candBelowX, candBelowY
		}
	}

	for _, b := range selected {
		pos := rel[b.ID]
		result[b.ID] = [2]float64{math.Round(finalOffX + pos[0]), math.Round(finalOffY + pos[1])}
	}
	return result
}
