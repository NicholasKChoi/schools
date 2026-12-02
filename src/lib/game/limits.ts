/** Players in a room; the host is not counted. */
export const MAX_PLAYERS = 50;
/** Players needed to start; the host is not counted. */
export const MIN_PLAYERS_TO_START = 2;
export const MAX_PROMPTS = 7;
export const PROMPT_MAX_LEN = 200;
export const ANSWER_MAX_LEN = 80;
export const MAX_ACCEPTED_PER_PROMPT = 250;
export const MAX_ALIASES_PER_ENTRY = 5;
export const NAME_MAX_LEN = 20;
export const MAX_SAVED_PACKS = 20;
export const SAVED_PACK_NAME_MAX_LEN = 30;
export const PASSWORD_MAX_LEN = 64;
export const TIMER_OPTIONS = [30, 45, 60, 90, 120] as const;
export const DEFAULT_TIMER_SECONDS = 60;
export const ROUND_GRACE_MS = 1000;
export const ROOM_TTL_SECONDS = 86400;
export const POLL_INTERVAL_MS = 2000;
/** Bounds both roomId generation on create and playerId generation on join. */
export const ROOM_ID_ATTEMPTS = 5;
export const STORE_TIMEOUT_MS = 5000;
/** Tested against the lowercased id. */
export const ROOM_ID_PATTERN = /^[a-hjkmnp-z2-9]{10}$/;
export const PLAYER_ID_PATTERN = /^[a-hjkmnp-z2-9]{12}$/;
export const HOST_AUTH_ID = "host";
/** Draft requests the create form keeps in flight at once. */
export const DRAFT_CONCURRENCY = 4;
/** Entries kept from one draft; never above MAX_ACCEPTED_PER_PROMPT so a draft always fits a create request. */
export const DRAFT_MAX_ENTRIES = MAX_ACCEPTED_PER_PROMPT;
/** Uncached draft calls per client key per clock hour; cache hits are not counted. */
export const DRAFT_RATE_PER_HOUR = 60;
export const DRAFT_TTL_SECONDS = 2592000;
/** One deadline over the whole Claude call, retries included. */
export const DRAFT_TIMEOUT_MS = 120000;
export const DRAFT_MAX_TOKENS = 16384;
