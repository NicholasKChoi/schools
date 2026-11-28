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
