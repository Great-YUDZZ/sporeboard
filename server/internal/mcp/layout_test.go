package mcpserver

import (
	"testing"
)

func TestChooseAutoHandleSidesAllFourDirections(t *testing.T) {
	center := itemBox{ID: "c", X: 400, Y: 400, Width: 280, Height: 190}
	cases := []struct {
		name    string
		target  itemBox
		wantSrc string
		wantTgt string
	}{
		{
			name:    "to the right",
			target:  itemBox{ID: "r", X: 800, Y: 400, Width: 280, Height: 190},
			wantSrc: "right",
			wantTgt: "left",
		},
		{
			name:    "to the left",
			target:  itemBox{ID: "l", X: 40, Y: 400, Width: 280, Height: 190},
			wantSrc: "left",
			wantTgt: "right",
		},
		{
			name:    "below",
			target:  itemBox{ID: "b", X: 400, Y: 720, Width: 280, Height: 190},
			wantSrc: "bottom",
			wantTgt: "top",
		},
		{
			name:    "above",
			target:  itemBox{ID: "t", X: 400, Y: 60, Width: 280, Height: 190},
			wantSrc: "top",
			wantTgt: "bottom",
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			src, tgt := chooseAutoHandleSides(center, tc.target)
			if src != tc.wantSrc || tgt != tc.wantTgt {
				t.Fatalf("got (%s -> %s), want (%s -> %s)", src, tgt, tc.wantSrc, tc.wantTgt)
			}
		})
	}
}

func TestFindNonOverlappingPositionRespectsLargeItemsAndAutoNudges(t *testing.T) {
	// Satu kartu Kanban besar berukuran 600x420 di (100, 100).
	occupied := []itemBox{
		{ID: "kanban_big", Type: "kanban", X: 100, Y: 100, Width: 600, Height: 420},
	}

	// Agent meminta koordinat eksplisit yang menimpa bagian dalam kartu Kanban besar.
	px, py := 350.0, 260.0
	x, y, adjusted := findNonOverlappingPosition(occupied, 280, 190, &px, &py, nil, "", defaultLayoutGap)
	if !adjusted {
		t.Fatalf("expected adjusted=true when explicit coords collide with large item")
	}
	cand := itemBox{X: x, Y: y, Width: 280, Height: 190}
	if hasAnyOverlap(cand, occupied, defaultLayoutGap*0.75) {
		t.Fatalf("nudged position (%.0f, %.0f) still overlaps large item %+v", x, y, occupied[0])
	}

	// Penempatan relatif di sebelah kanan kartu besar harus memperhitungkan lebar 600.
	rx, ry, rAdj := findNonOverlappingPosition(occupied, 280, 190, nil, nil, &occupied[0], "right", defaultLayoutGap)
	if rAdj {
		t.Fatalf("expected adjusted=false for directional anchor placement")
	}
	if rx < occupied[0].X+occupied[0].Width+defaultLayoutGap {
		t.Fatalf("expected rx >= %.0f, got %.0f", occupied[0].X+occupied[0].Width+defaultLayoutGap, rx)
	}
	if ry != occupied[0].Y {
		t.Fatalf("expected ry == %.0f, got %.0f", occupied[0].Y, ry)
	}
}

func TestComputeArrangePositionsFlowAndStationaryAvoidance(t *testing.T) {
	selected := []itemBox{
		{ID: "a", X: 500, Y: 500, Width: 280, Height: 190},
		{ID: "b", X: 100, Y: 900, Width: 280, Height: 190},
		{ID: "c", X: 900, Y: 100, Width: 280, Height: 190},
	}
	edges := []edgeLink{
		{From: "a", To: "b"},
		{From: "a", To: "c"},
	}
	stationary := []itemBox{
		{ID: "fixed", X: 100, Y: 100, Width: 400, Height: 300},
	}

	ox, oy := 100.0, 100.0
	pos := computeArrangePositions(selected, stationary, edges, "flow", "vertical", 0, 48, &ox, &oy)
	if len(pos) != 3 {
		t.Fatalf("expected 3 arranged positions, got %d", len(pos))
	}

	// Pastikan node layer 1 (b dan c) berada di bawah root (a) secara vertikal.
	if !(pos["b"][1] > pos["a"][1] && pos["c"][1] > pos["a"][1]) {
		t.Fatalf("expected vertical flow children below root, got a=%v b=%v c=%v", pos["a"], pos["b"], pos["c"])
	}

	// Pastikan tidak ada satupun item yang menimpa stationary box maupun sesama item terpilih.
	placed := make([]itemBox, 0, len(selected))
	for _, b := range selected {
		p := pos[b.ID]
		cand := itemBox{ID: b.ID, X: p[0], Y: p[1], Width: b.Width, Height: b.Height}
		if hasAnyOverlap(cand, stationary, 48*0.75) {
			t.Fatalf("arranged item %s at %v overlaps stationary %+v", b.ID, p, stationary[0])
		}
		if hasAnyOverlap(cand, placed, 48*0.75) {
			t.Fatalf("arranged item %s at %v overlaps sibling in %+v", b.ID, p, placed)
		}
		placed = append(placed, cand)
	}
}
