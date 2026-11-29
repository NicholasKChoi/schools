import { ZodError } from "zod";

export type ErrorCode =
  | "invalid_request"
  | "answer_empty"
  | "unauthorized"
  | "wrong_password"
  | "not_host"
  | "room_not_found"
  | "name_taken"
  | "room_full"
  | "game_ended"
  | "round_closed"
  | "already_answered"
  | "not_in_round"
  | "stale_state"
  | "not_enough_players"
  | "player_removed"
  | "player_not_found"
  | "store_unavailable"
  | "draft_unavailable"
  | "rate_limited"
  | "packs_unavailable"
  | "internal";

export const ERROR_STATUS: Record<ErrorCode, number> = {
  invalid_request: 400,
  answer_empty: 400,
  unauthorized: 401,
  wrong_password: 403,
  not_host: 403,
  room_not_found: 404,
  name_taken: 409,
  room_full: 409,
  game_ended: 409,
  round_closed: 409,
  already_answered: 409,
  not_in_round: 409,
  stale_state: 409,
  not_enough_players: 409,
  player_removed: 403,
  player_not_found: 404,
  store_unavailable: 503,
  draft_unavailable: 503,
  rate_limited: 429,
  packs_unavailable: 503,
  internal: 500,
};

export type ApiError = { error: { code: ErrorCode; message: string } };

export class GameError extends Error {
  readonly code: ErrorCode;

  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = "GameError";
    this.code = code;
  }
}

function jsonError(code: ErrorCode, message: string): Response {
  const body: ApiError = { error: { code, message } };
  return Response.json(body, {
    status: ERROR_STATUS[code],
    headers: { "Cache-Control": "no-store" },
  });
}

export function errorResponse(err: unknown): Response {
  if (err instanceof GameError) return jsonError(err.code, err.message);
  if (err instanceof ZodError) {
    return jsonError("invalid_request", "The request body is not valid.");
  }
  console.error(err);
  return jsonError("internal", "Something went wrong.");
}
