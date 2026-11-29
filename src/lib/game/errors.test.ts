// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ERROR_STATUS,
  GameError,
  errorResponse,
  type ApiError,
  type ErrorCode,
} from "./errors";
import { AdvanceRequestSchema } from "./schemas";

const designStatus: Record<ErrorCode, number> = {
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

const codes = Object.keys(designStatus) as ErrorCode[];

async function bodyOf(res: Response): Promise<ApiError> {
  return (await res.json()) as ApiError;
}

describe("errorResponse", () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    errorSpy.mockRestore();
  });

  it(`covers exactly the ${codes.length} codes of the design`, () => {
    expect(Object.keys(ERROR_STATUS)).toHaveLength(codes.length);
    expect(Object.keys(ERROR_STATUS).sort()).toEqual([...codes].sort());
  });

  it.each(codes)("maps GameError %s to its status and wire body", async (code) => {
    const res = errorResponse(new GameError(code, `msg for ${code}`));
    expect(res.status).toBe(designStatus[code]);
    expect(await bodyOf(res)).toEqual({
      error: { code, message: `msg for ${code}` },
    });
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(res.headers.get("Content-Type")).toContain("application/json");
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("maps a ZodError from a real schema parse to 400 invalid_request", async () => {
    const parsed = AdvanceRequestSchema.safeParse({
      from: { phase: "answering", roundIndex: 0 },
    });
    expect(parsed.success).toBe(false);
    if (parsed.success) return;
    const res = errorResponse(parsed.error);
    expect(res.status).toBe(400);
    const body = await bodyOf(res);
    expect(body.error.code).toBe("invalid_request");
    expect(body.error.message).not.toBe("");
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it.each<[string, unknown]>([
    ["a plain Error", new Error("boom")],
    ["a thrown string", "boom"],
    ["a thrown null", null],
  ])("maps %s to 500 internal and logs it", async (_name, thrown) => {
    const res = errorResponse(thrown);
    expect(res.status).toBe(500);
    const body = await bodyOf(res);
    expect(body.error.code).toBe("internal");
    expect(body.error.message).not.toContain("boom");
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(errorSpy).toHaveBeenCalledWith(thrown);
  });

  it("GameError exposes its code and message and is an Error", () => {
    const err = new GameError("room_full", "full");
    expect(err).toBeInstanceOf(Error);
    expect(err.code).toBe("room_full");
    expect(err.message).toBe("full");
  });
});
