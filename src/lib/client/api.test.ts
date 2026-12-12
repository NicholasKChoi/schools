import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formatAuthHeader } from "@/lib/game/auth-header";
import { makeRoomView } from "@/components/room/room-view-fixture";
import type { Session, SubmitAnswerResult } from "@/lib/game/types";
import {
  advanceRoom,
  createRoom,
  draftAnswers,
  endGame,
  endRound,
  fetchRoomState,
  isAnswerStored,
  isAnswerSuggestion,
  isAnswerUnlisted,
  joinRoom,
  removePlayer,
  reviewRound,
  skipPrompt,
  submitAnswer,
  unlockPacks,
  type ApiResult,
} from "./api";

const host: Session = { role: "host", token: "hosttoken" };
const player: Session = {
  role: "player",
  playerId: "abcdefghjkmn",
  token: "playertoken",
};

const createReq = {
  password: "pw",
  timerSeconds: 30,
  prompts: [{ text: "A city", answers: [{ text: "Paris" }] }],
} as unknown as Parameters<typeof createRoom>[0];
const joinReq = { password: "pw", name: "Sam" };
const answerReq = { roundIndex: 0, text: "Paris" };
const advanceReq = {
  from: { phase: "lobby" as const, roundIndex: null },
};
const removeReq = { playerId: "pqrstuvwxyz2" };
const reviewReq = {
  roundIndex: 2,
  op: { type: "merge" as const, groups: [0, 3] },
};
const skipReq = { roundIndex: 3 };
const endReq = { from: { phase: "revealed" as const, roundIndex: 2 } };
const endRoundReq = { roundIndex: 4 };
const draftReq = { prompt: "Name a US state", regenerate: true };
const unlockReq = { password: "pack pass" };

const fetchMock = vi.fn();

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function lastCall(): { url: string; init: RequestInit } {
  const [url, init] = fetchMock.mock.calls.at(-1)!;
  return { url: String(url), init: init as RequestInit };
}

function headerOf(init: RequestInit, name: string): string | null {
  return new Headers(init.headers).get(name);
}

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(jsonResponse({}));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

type Call = {
  name: string;
  run: () => Promise<ApiResult<unknown>>;
  method: "GET" | "POST";
  path: string;
  body: unknown;
  session: Session | null;
};

const calls: Call[] = [
  {
    name: "createRoom",
    run: () => createRoom(createReq),
    method: "POST",
    path: "/api/rooms",
    body: createReq,
    session: null,
  },
  {
    name: "joinRoom",
    run: () => joinRoom("room1", joinReq),
    method: "POST",
    path: "/api/rooms/room1/join",
    body: joinReq,
    session: null,
  },
  {
    name: "fetchRoomState (host)",
    run: () => fetchRoomState("room1", host),
    method: "GET",
    path: "/api/rooms/room1/state",
    body: undefined,
    session: host,
  },
  {
    name: "fetchRoomState (player)",
    run: () => fetchRoomState("room1", player),
    method: "GET",
    path: "/api/rooms/room1/state",
    body: undefined,
    session: player,
  },
  {
    name: "submitAnswer (player)",
    run: () => submitAnswer("room1", player, answerReq),
    method: "POST",
    path: "/api/rooms/room1/answer",
    body: answerReq,
    session: player,
  },
  {
    name: "submitAnswer (host)",
    run: () => submitAnswer("room1", host, answerReq),
    method: "POST",
    path: "/api/rooms/room1/answer",
    body: answerReq,
    session: host,
  },
  {
    name: "advanceRoom (host)",
    run: () => advanceRoom("room1", host, advanceReq),
    method: "POST",
    path: "/api/rooms/room1/advance",
    body: advanceReq,
    session: host,
  },
  {
    name: "advanceRoom (player)",
    run: () => advanceRoom("room1", player, advanceReq),
    method: "POST",
    path: "/api/rooms/room1/advance",
    body: advanceReq,
    session: player,
  },
  {
    name: "removePlayer (host)",
    run: () => removePlayer("room1", host, removeReq),
    method: "POST",
    path: "/api/rooms/room1/remove",
    body: removeReq,
    session: host,
  },
  {
    name: "reviewRound (host)",
    run: () => reviewRound("room1", host, reviewReq),
    method: "POST",
    path: "/api/rooms/room1/review",
    body: reviewReq,
    session: host,
  },
  {
    name: "skipPrompt (host)",
    run: () => skipPrompt("room1", host, skipReq),
    method: "POST",
    path: "/api/rooms/room1/skip",
    body: skipReq,
    session: host,
  },
  {
    name: "endGame (host)",
    run: () => endGame("room1", host, endReq),
    method: "POST",
    path: "/api/rooms/room1/end",
    body: endReq,
    session: host,
  },
  {
    name: "endRound (host)",
    run: () => endRound("room1", host, endRoundReq),
    method: "POST",
    path: "/api/rooms/room1/end-round",
    body: endRoundReq,
    session: host,
  },
  {
    name: "draftAnswers",
    run: () => draftAnswers(draftReq),
    method: "POST",
    path: "/api/drafts",
    body: draftReq,
    session: null,
  },
  {
    name: "unlockPacks",
    run: () => unlockPacks(unlockReq),
    method: "POST",
    path: "/api/packs",
    body: unlockReq,
    session: null,
  },
  {
    name: "joinRoom with a reserved character in the room id",
    run: () => joinRoom("a/b c", joinReq),
    method: "POST",
    path: "/api/rooms/a%2Fb%20c/join",
    body: joinReq,
    session: null,
  },
  {
    name: "fetchRoomState with a reserved character in the room id",
    run: () => fetchRoomState("a/b", host),
    method: "GET",
    path: "/api/rooms/a%2Fb/state",
    body: undefined,
    session: host,
  },
];

describe("request shape", () => {
  it.each(calls)("$name", async (c) => {
    await c.run();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const { url, init } = lastCall();
    expect(url).toBe(c.path);
    expect(init.method).toBe(c.method);
    expect(headerOf(init, "Authorization")).toBe(
      c.session ? formatAuthHeader(c.session) : null,
    );
    if (c.method === "POST") {
      expect(headerOf(init, "Content-Type")).toBe("application/json");
      expect(JSON.parse(init.body as string)).toEqual(c.body);
    } else {
      expect(init.body).toBeUndefined();
    }
  });

  it("opts a state GET out of HTTP caching", async () => {
    await fetchRoomState("room1", host);
    expect(lastCall().init.cache).toBe("no-store");
  });
});

describe("responses", () => {
  it.each(calls)("$name resolves the parsed 2xx body", async (c) => {
    const body = { marker: c.name };
    fetchMock.mockResolvedValue(jsonResponse(body, 201));
    expect(await c.run()).toEqual({ ok: true, data: body });
  });

  it.each([
    [409, "name_taken", "That name is taken."],
    [503, "store_unavailable", "Store is down."],
  ])("maps a %i ApiError body to its code and message", async (status, code, message) => {
    fetchMock.mockResolvedValue(jsonResponse({ error: { code, message } }, status));
    expect(await joinRoom("room1", joinReq)).toEqual({
      ok: false,
      status,
      error: { code, message },
    });
  });

  it.each([
    [403, "player_removed", "You were removed."],
    [404, "player_not_found", "No such player."],
  ])("removePlayer maps a %i ApiError body to %s", async (status, code, message) => {
    fetchMock.mockResolvedValue(jsonResponse({ error: { code, message } }, status));
    expect(await removePlayer("room1", host, removeReq)).toEqual({
      ok: false,
      status,
      error: { code, message },
    });
  });

  it("ignores unknown extra keys in an error body", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ error: { code: "unauthorized", message: "no", x: 1 }, y: 2 }, 401),
    );
    expect(await fetchRoomState("room1", host)).toEqual({
      ok: false,
      status: 401,
      error: { code: "unauthorized", message: "no" },
    });
  });
});

describe("network_error", () => {
  const notJson = () => new Response("<html>oops</html>", { status: 502 });
  it.each<[string, () => Promise<Response>]>([
    ["a rejected fetch", () => Promise.reject(new TypeError("Failed to fetch"))],
    ["a 2xx non-JSON body", async () => new Response("ok", { status: 200 })],
    ["a non-2xx non-JSON body", async () => notJson()],
    ["an empty error object", async () => jsonResponse({}, 500)],
    ["a JSON string error body", async () => jsonResponse("boom", 500)],
    ["a JSON null error body", async () => jsonResponse(null, 500)],
    [
      "an unknown code",
      async () => jsonResponse({ error: { code: "not_a_real_code", message: "x" } }, 400),
    ],
    [
      "an inherited property name as the code",
      async () => jsonResponse({ error: { code: "toString", message: "x" } }, 400),
    ],
    [
      "a non-string message",
      async () => jsonResponse({ error: { code: "internal", message: 5 } }, 500),
    ],
  ])("%s resolves status 0 and network_error", async (_name, respond) => {
    fetchMock.mockImplementation(respond);
    const result = await fetchRoomState("room1", host);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.status).toBe(0);
    expect(result.error.code).toBe("network_error");
    expect(result.error.message).not.toBe("");
  });
});

describe("submitAnswer bodies", () => {
  it.each<[string, SubmitAnswerResult, { suggestion: boolean; unlisted: boolean; stored: boolean }]>([
    ["a suggestion", { suggestion: "Krillin" }, { suggestion: true, unlisted: false, stored: false }],
    ["an unlisted warning", { unlisted: true }, { suggestion: false, unlisted: true, stored: false }],
    ["a room view", makeRoomView(), { suggestion: false, unlisted: false, stored: true }],
  ])("passes %s through, and the guards tell it apart", async (_name, body, expected) => {
    fetchMock.mockResolvedValue(jsonResponse(body));
    const result = await submitAnswer("room1", player, answerReq);
    expect(result).toEqual({ ok: true, data: body });
    if (!result.ok) return;
    expect({
      suggestion: isAnswerSuggestion(result.data),
      unlisted: isAnswerUnlisted(result.data),
      stored: isAnswerStored(result.data),
    }).toEqual(expected);
  });
});

describe("skipPrompt and endGame errors", () => {
  it.each<[string, () => Promise<ApiResult<unknown>>]>([
    ["skipPrompt", () => skipPrompt("room1", host, skipReq)],
    ["endGame", () => endGame("room1", host, endReq)],
  ])("%s maps an error body to its code", async (_name, run) => {
    const error = { code: "stale_state", message: "Moved on." };
    fetchMock.mockResolvedValue(jsonResponse({ error }, 409));
    expect(await run()).toEqual({ ok: false, status: 409, error });
  });
});

describe("draftAnswers errors", () => {
  it.each([
    [429, "rate_limited"],
    [503, "draft_unavailable"],
  ])("maps a %i body to %s", async (status, code) => {
    const error = { code, message: "Not now." };
    fetchMock.mockResolvedValue(jsonResponse({ error }, status));
    expect(await draftAnswers(draftReq)).toEqual({ ok: false, status, error });
  });
});

describe("unlockPacks", () => {
  it("opts out of HTTP caching", async () => {
    await unlockPacks(unlockReq);
    expect(lastCall().init.cache).toBe("no-store");
  });

  it.each([
    [403, "wrong_password"],
    [503, "packs_unavailable"],
  ])("maps a %i body to %s", async (status, code) => {
    const error = { code, message: "Not now." };
    fetchMock.mockResolvedValue(jsonResponse({ error }, status));
    expect(await unlockPacks(unlockReq)).toEqual({ ok: false, status, error });
  });
});

describe("reviewRound", () => {
  it("maps an error body to its code", async () => {
    const error = { code: "stale_state", message: "Moved on." };
    fetchMock.mockResolvedValue(jsonResponse({ error }, 409));
    expect(await reviewRound("room1", host, reviewReq)).toEqual({ ok: false, status: 409, error });
  });

  it("resolves network_error when fetch rejects", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    expect(await reviewRound("room1", host, reviewReq)).toEqual({
      ok: false,
      status: 0,
      error: { code: "network_error", message: "Failed to fetch" },
    });
  });
});
