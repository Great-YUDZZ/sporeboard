package config
 
// Konstanta identitas dan batas sistem terpusat untuk server Sporeboard.
const (
	AppName                    = "Sporeboard"
	RoomTerm                   = "Koloni"
	AppLicense                 = "AGPL-3.0"
	SourceRepoURL              = "https://github.com/Great-YUDZZ/sporeboard"
	AndroidPackageID           = "id.sporeboard.app"
	MaxUsersPerColony          = 10
	InviteCodeLength           = 6
	InviteCodeAlphabet         = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"
	InviteRateLimitPerMinute   = 10
	CursorMaxHz                = 10
	MaxUploadBytes             = 100 * 1024 * 1024
	UploadChunkBytes           = 5 * 1024 * 1024
	MaxAndroidSyncBytes        = 8 * 1024 * 1024
	AgentTaskClaimTimeoutMins  = 30
	DocSchemaVersion           = 1
	TrashRetentionDays         = 30
	TrashSweepIntervalMins     = 60
	DiscoveryUDPPort           = 48910
	DiscoveryProbeToken        = "SPOREBOARD_DISCOVER_V1"
)
