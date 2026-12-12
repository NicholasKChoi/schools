import { z } from "zod";
import { formatAuthHeader } from "@/lib/game/auth-header";
import { ERROR_STATUS, type ErrorCode } from "@/lib/game/errors";
import type {
  AdvanceRequest,
  CreateRoomRequest,
  DraftAnswersRequest,
  EndRequest,
  EndRoundRequest,
  JoinRoomRequest,
  RemovePlayerRequest,
  ReviewRequest,
  SkipRequest,
  SubmitAnswerRequest,
  UnlockPacksRequest,
  UnlockPacksResponse,
} from "@/lib/game/schemas";
import type {
  AnswerSuggestion,
  AnswerUnlisted,
  CreateRoomResponse,
  DraftAnswersResponse,
  JoinRoomResponse,
  RoomView,
  Session,
  SubmitAnswerResult,
} from "@/lib/game/types";

export type ClientErrorCode = ErrorCode | "network_error";

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: { code: ClientErrorCode; message: string } };

const ErrorBodySchema = z.object({
  error: z.object({
    code: z.enum(Object.keys(ERROR_STATUS) as [ErrorCode, ...ErrorCode[]]),
    message: z.string(),
  }),
});

function networkError<T>(message: string): ApiResult<T> {
  return { ok: false, status: 0, error: { code: "network_error", message } };
}

async function request<T>(
  method: "GET" | "POST",
  path: string,
  session: Session | null,
  body?: unknown,
): Promise<ApiResult<T>> {
  const headers: Record<string, string> = {};
  if (session) headers.Authorization = formatAuthHeader(session);
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let res: Response;
  let json: unknown;
  try {
    res = await fetch(path, {
      method,
      headers,
      cache: "no-store",
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
    json = await res.json();
  } catch (err) {
    return networkError(err instanceof Error ? err.message : "Request failed.");
  }

  if (res.ok) return { ok: true, data: json as T };

  const parsed = ErrorBodySchema.safeParse(json);
  if (!parsed.success) {
    return networkError(`Unexpected error response (HTTP ${res.status}).`);
  }
  return { ok: false, status: res.status, error: parsed.data.error };
}

function roomPath(roomId: string, action: string): string {
  return `/api/rooms/${encodeURIComponent(roomId)}/${action}`;
}

export function createRoom(
  req: CreateRoomRequest,
): Promise<ApiResult<CreateRoomResponse>> {
  return request("POST", "/api/rooms", null, req);
}

export function joinRoom(
  roomId: string,
  req: JoinRoomRequest,
): Promise<ApiResult<JoinRoomResponse>> {
  return request("POST", roomPath(roomId, "join"), null, req);
}

export function fetchRoomState(
  roomId: string,
  session: Session,
): Promise<ApiResult<RoomView>> {
  return request("GET", roomPath(roomId, "state"), session);
}

export function submitAnswer(
  roomId: string,
  session: Session,
  req: SubmitAnswerRequest,
): Promise<ApiResult<SubmitAnswerResult>> {
  return request("POST", roomPath(roomId, "answer"), session, req);
}

export function isAnswerSuggestion(data: SubmitAnswerResult): data is AnswerSuggestion {
  return "suggestion" in data;
}

export function isAnswerUnlisted(data: SubmitAnswerResult): data is AnswerUnlisted {
  return "unlisted" in data;
}

/** Whether an /answer success stored the answer, rather than returning a suggestion or a warning. */
export function isAnswerStored(data: SubmitAnswerResult): data is RoomView {
  return !isAnswerSuggestion(data) && !isAnswerUnlisted(data);
}

export function advanceRoom(
  roomId: string,
  session: Session,
  req: AdvanceRequest,
): Promise<ApiResult<RoomView>> {
  return request("POST", roomPath(roomId, "advance"), session, req);
}

export function reviewRound(
  roomId: string,
  session: Session,
  req: ReviewRequest,
): Promise<ApiResult<RoomView>> {
  return request("POST", roomPath(roomId, "review"), session, req);
}

export function removePlayer(
  roomId: string,
  session: Session,
  req: RemovePlayerRequest,
): Promise<ApiResult<RoomView>> {
  return request("POST", roomPath(roomId, "remove"), session, req);
}

export function skipPrompt(
  roomId: string,
  session: Session,
  req: SkipRequest,
): Promise<ApiResult<RoomView>> {
  return request("POST", roomPath(roomId, "skip"), session, req);
}

export function endRound(
  roomId: string,
  session: Session,
  req: EndRoundRequest,
): Promise<ApiResult<RoomView>> {
  return request("POST", roomPath(roomId, "end-round"), session, req);
}

export function endGame(
  roomId: string,
  session: Session,
  req: EndRequest,
): Promise<ApiResult<RoomView>> {
  return request("POST", roomPath(roomId, "end"), session, req);
}

export function draftAnswers(
  req: DraftAnswersRequest,
): Promise<ApiResult<DraftAnswersResponse>> {
  return request("POST", "/api/drafts", null, req);
}

export function unlockPacks(
  req: UnlockPacksRequest,
): Promise<ApiResult<UnlockPacksResponse>> {
  return request("POST", "/api/packs", null, req);
}
