// Konstanta identitas terpusat agar nama aplikasi dan metadata mudah diubah dari satu tempat.
export const APP_NAME = "Sporeboard" as const;
export const ROOM_TERM = "Koloni" as const;
export const APP_LICENSE = "AGPL-3.0" as const;
export const GITHUB_REPO_SLUG = "Great-YUDZZ/sporeboard" as const;
export const SOURCE_REPO_URL = `https://github.com/${GITHUB_REPO_SLUG}` as const;
export const APP_RELEASE_VERSION = "0.3.2-beta" as const;

// ID paket Android sementara; wajib dikunci final sebelum APK pertama dibagikan.
export const ANDROID_PACKAGE_ID = "id.sporeboard.app" as const;

// Batasan sistem sesuai PRD versi 1.
export const MAX_USERS_PER_COLONY = 10 as const;
export const INVITE_CODE_LENGTH = 6 as const;
export const INVITE_CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ" as const;
export const INVITE_RATE_LIMIT_PER_MINUTE = 10 as const;
export const CURSOR_MAX_HZ = 10 as const;
export const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;
export const UPLOAD_CHUNK_BYTES = 5 * 1024 * 1024;
export const MAX_ANDROID_SYNC_BYTES = 8 * 1024 * 1024;
export const AGENT_TASK_CLAIM_TIMEOUT_MINUTES = 30 as const;
export const DOC_SCHEMA_VERSION = 1 as const;

// Masa inap tempat sampah: item, panah, dan papan yang dihapus disimpan selama 30 hari
// sebelum dihapus permanen otomatis. User dapat menghapus lebih cepat dari panel sampah.
export const TRASH_RETENTION_DAYS = 30 as const;
