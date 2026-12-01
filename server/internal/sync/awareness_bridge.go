package sync

import (
	"context"
	"encoding/json"
	"fmt"
	"hash/fnv"
	"sync"

	"github.com/Deln0r/ygo"
	"github.com/Deln0r/ygo/server/backplane"
)

const (
	backplaneKindUpdate    byte = 0
	backplaneKindAwareness byte = 1
)

// PresenceUser mirrors packages/shared/src/types.ts PresenceUser.
type PresenceUser struct {
	UserID    string `json:"userId"`
	Name      string `json:"name"`
	Color     string `json:"color"`
	IsAgent   bool   `json:"isAgent"`
	OwnerName string `json:"ownerName,omitempty"`
}

// PresenceCursor stores canvas coordinates for a live peer or AI agent.
type PresenceCursor struct {
	X float64 `json:"x"`
	Y float64 `json:"y"`
}

// PresenceState mirrors packages/shared/src/types.ts PresenceState.
type PresenceState struct {
	User          PresenceUser    `json:"user"`
	Cursor        *PresenceCursor `json:"cursor"`
	EditingItemID *string         `json:"editingItemId"`
}

// AwarenessTapBackplane implements ygo/server/backplane.Backplane in-process so
// the Sporeboard server can observe live human editing state (for online color
// checks and MCP edit conflict avoidance) and inject ephemeral AI agent cursors
// directly into resident rooms.
type AwarenessTapBackplane struct {
	mu        sync.RWMutex
	closed    bool
	subs      map[string]map[uint64]func([]byte)
	nextSubID uint64
	mirrors   map[string]*ygo.Awareness
	agents    map[string]*ygo.Awareness
}

// NewAwarenessTapBackplane constructs an in-process backplane bridge.
func NewAwarenessTapBackplane() *AwarenessTapBackplane {
	return &AwarenessTapBackplane{
		subs:    make(map[string]map[uint64]func([]byte)),
		mirrors: make(map[string]*ygo.Awareness),
		agents:  make(map[string]*ygo.Awareness),
	}
}

// Publish receives local frames published by ygo/server. We tap awareness frames
// into our in-memory mirror without echoing them back to ygo/server.
func (b *AwarenessTapBackplane) Publish(ctx context.Context, docName string, update []byte) error {
	if err := ctx.Err(); err != nil {
		return err
	}
	b.mu.Lock()
	defer b.mu.Unlock()
	if b.closed {
		return backplane.ErrClosed
	}
	if len(update) > 1 && update[0] == backplaneKindAwareness {
		mirror, ok := b.mirrors[docName]
		if !ok {
			mirror = ygo.NewAwareness(0)
			b.mirrors[docName] = mirror
		}
		_, _ = mirror.Apply(update[1:], "local-ws")
	}
	return nil
}

// Subscribe registers ygo/server to receive server-injected awareness frames
// (such as ephemeral AI agent cursors).
func (b *AwarenessTapBackplane) Subscribe(docName string, onUpdate func(update []byte)) (func(), error) {
	b.mu.Lock()
	defer b.mu.Unlock()
	if b.closed {
		return nil, backplane.ErrClosed
	}
	b.nextSubID++
	subID := b.nextSubID
	if b.subs[docName] == nil {
		b.subs[docName] = make(map[uint64]func([]byte))
	}
	b.subs[docName][subID] = onUpdate

	unsub := func() {
		b.mu.Lock()
		defer b.mu.Unlock()
		if docSubs, ok := b.subs[docName]; ok {
			delete(docSubs, subID)
			if len(docSubs) == 0 {
				delete(b.subs, docName)
			}
		}
	}
	return unsub, nil
}

// Close shuts down the backplane cleanly.
func (b *AwarenessTapBackplane) Close() error {
	b.mu.Lock()
	defer b.mu.Unlock()
	b.closed = true
	b.subs = make(map[string]map[uint64]func([]byte))
	return nil
}

// ActiveStates returns all parsed live PresenceState entries for a board.
func (b *AwarenessTapBackplane) ActiveStates(boardID string) []PresenceState {
	b.mu.RLock()
	mirror, ok := b.mirrors[boardID]
	b.mu.RUnlock()
	if !ok {
		return nil
	}

	rawStates := mirror.States()
	result := make([]PresenceState, 0, len(rawStates))
	for _, raw := range rawStates {
		var st PresenceState
		if err := json.Unmarshal(raw, &st); err != nil {
			continue
		}
		if st.User.UserID == "" && st.User.Name == "" {
			continue
		}
		result = append(result, st)
	}
	return result
}

// IsItemBeingEditedByHuman checks if any non-agent user currently has the given
// item open for editing via Awareness editingItemId.
func (b *AwarenessTapBackplane) IsItemBeingEditedByHuman(boardID, itemID string) bool {
	if itemID == "" {
		return false
	}
	for _, st := range b.ActiveStates(boardID) {
		if !st.User.IsAgent && st.EditingItemID != nil && *st.EditingItemID == itemID {
			return true
		}
	}
	return false
}

// ClearBoard removes cached awareness mirror state when a board is deleted.
func (b *AwarenessTapBackplane) ClearBoard(boardID string) {
	b.mu.Lock()
	defer b.mu.Unlock()
	delete(b.mirrors, boardID)
}

// BroadcastAgentCursor injects an AI agent's ephemeral presence state into the
// board room so connected clients see the concentric agent cursor ring.
func (b *AwarenessTapBackplane) BroadcastAgentCursor(boardID string, state PresenceState) error {
	state.User.IsAgent = true
	agentKey := boardID + ":" + state.User.UserID
	clientID := deterministicAgentClientID(agentKey)

	b.mu.Lock()
	if b.closed {
		b.mu.Unlock()
		return backplane.ErrClosed
	}
	aw, ok := b.agents[agentKey]
	if !ok {
		aw = ygo.NewAwareness(clientID)
		b.agents[agentKey] = aw
	}
	if err := aw.SetLocalStateJSON(state); err != nil {
		b.mu.Unlock()
		return fmt.Errorf("sync: marshal agent awareness: %w", err)
	}
	wire := aw.Encode([]uint64{clientID})
	payload := make([]byte, 1+len(wire))
	payload[0] = backplaneKindAwareness
	copy(payload[1:], wire)

	mirror, ok := b.mirrors[boardID]
	if !ok {
		mirror = ygo.NewAwareness(0)
		b.mirrors[boardID] = mirror
	}
	_, _ = mirror.Apply(wire, "agent-server")

	callbacks := make([]func([]byte), 0, len(b.subs[boardID]))
	for _, fn := range b.subs[boardID] {
		callbacks = append(callbacks, fn)
	}
	b.mu.Unlock()

	for _, fn := range callbacks {
		fn(payload)
	}
	return nil
}

// RemoveAgentCursor broadcasts a removal tombstone for a server AI agent cursor.
func (b *AwarenessTapBackplane) RemoveAgentCursor(boardID, agentID string) {
	agentKey := boardID + ":" + agentID
	clientID := deterministicAgentClientID(agentKey)

	b.mu.Lock()
	aw, ok := b.agents[agentKey]
	if !ok || b.closed {
		b.mu.Unlock()
		return
	}
	aw.RemoveLocalState()
	wire := aw.Encode([]uint64{clientID})
	payload := make([]byte, 1+len(wire))
	payload[0] = backplaneKindAwareness
	copy(payload[1:], wire)

	if mirror, exists := b.mirrors[boardID]; exists {
		_, _ = mirror.Apply(wire, "agent-server")
	}

	callbacks := make([]func([]byte), 0, len(b.subs[boardID]))
	for _, fn := range b.subs[boardID] {
		callbacks = append(callbacks, fn)
	}
	b.mu.Unlock()

	for _, fn := range callbacks {
		fn(payload)
	}
}

func deterministicAgentClientID(key string) uint64 {
	h := fnv.New64a()
	_, _ = h.Write([]byte("sporeboard-agent:" + key))
	// Keep within safe 53-bit JavaScript integer range for Yjs clientID compatibility.
	id := (h.Sum64() & ((1 << 52) - 1)) | (1 << 50)
	return id
}

var _ backplane.Backplane = (*AwarenessTapBackplane)(nil)
