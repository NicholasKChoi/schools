// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formatAuthHeader } from "@/lib/game/auth-header";
import { ERROR_STATUS, GameError, type ErrorCode } from "@/lib/game/errors";
import { ROUND_GRACE_MS } from "@/lib/game/limits";
import type { CreateRoomRequest } from "@/lib/game/schemas";
import type { GameDeps } from "@/lib/game/service";
import type { GamePhase, RoomView, Session } from "@/lib/game/types";
import { createMemoryRoomStore } from "@/lib/store/memory";
import type { RoomStore } from "@/lib/store/types";
import { POST as answerPOST } from "./[roomId]/answer/route";
import { POST as advancePOST } from "./[roomId]/advance/route";
import { POST as endPOST } from "./[roomId]/end/route";
import { POST as endRoundPOST } from "./[roomId]/end-round/route";
import { POST as joinPOST } from "./[roomId]/join/route";
import { POST as removePOST } from "./[roomId]/remove/route";
import { POST as reviewPOST } from "./[roomId]/review/route";
import { POST as skipPOST } from "./[roomId]/skip/route";
import { GET as stateGET } from "./[roomId]/state/route";
import { POST as createPOST } from "./route";

const { getGameDeps } = vi.hoisted(() => ({ getGameDeps: vi.fn<() => GameDeps>() }));
vi.mock("@/lib/game/deps", () => ({ getGameDeps }));

const T0 = 1_800_000_000_000;
const TIMER_SECONDS = 60;

const prompts = [
  { text: "Name a US state", answers: [{ text: "New York" }, { text: "California" }] },
  { text: "Name a fruit you peel", answers: [{ text: "Mango" }, { text: "Papaya" }] },
];
const createReq: CreateRoomRequest = {
  password: "pizza",
  timerSeconds: TIMER_SECONDS,
  prompts,
};
const UNKNOWN_ROOM_ID = "k3m7pq2xya";
const UNKNOWN_PLAYER_ID = "abcdefghjkmn";

let clock: { now: number };
let store: RoomStore;

beforeEach(() => {
  clock = { now: T0 };
  const now = () => clock.now;
  store = createMemoryRoomStore(now);
  getGameDeps.mockImplementation(() => ({ store, now }));
});

afterEach(() => {
  getGameDeps.mockReset();
  vi.restoreAllMocks();
});

type Route = "create" | "join" | "state" | "answer" | "advance" | "remove" | "review" | "skip" | "end" | "end-round";
type SendOptions = { roomId?: string; body?: unknown; rawBody?: string; auth?: string };
type Sent = { status: number; text: string; body: unknown };

const roomHandlers = {
  join: joinPOST,
  state: stateGET,
  answer: answerPOST,
  advance: advancePOST,
  remove: removePOST,
  review: reviewPOST,
  skip: skipPOST,
  end: endPOST,
  "end-round": endRoundPOST,
};
const REVIEW_BODY = { roundIndex: 0, op: { type: "reject", playerId: UNKNOWN_PLAYER_ID } };
const SKIP_BODY = { roundIndex: 0 };
const END_BODY = { from: { phase: "answering", roundIndex: 0 } };
const END_ROUND_BODY = { roundIndex: 0 };

async function send(route: Route, opts: SendOptions = {}): Promise<Sent> {
  const { roomId = UNKNOWN_ROOM_ID, body, rawBody, auth } = opts;
  const headers = new Headers();
  if (auth !== undefined) headers.set("authorization", auth);
  const payload = rawBody ?? (body === undefined ? undefined : JSON.stringify(body));
  const method = route === "state" ? "GET" : "POST";
  const url = route === "create" ? "http://localhost/api/rooms" : `http://localhost/api/rooms/${roomId}/${route}`;
  const request = new Request(url, { method, headers, body: payload });
  const res =
    route === "create"
      ? await createPOST(request)
      : await roomHandlers[route](request, { params: Promise.resolve({ roomId }) });
  expect(res.headers.get("cache-control")).toBe("no-store");
  const text = await res.text();
  return { status: res.status, text, body: JSON.parse(text) };
}

function expectError(res: Sent, code: ErrorCode) {
  expect({ status: res.status, body: res.body }).toEqual({
    status: ERROR_STATUS[code],
    body: { error: { code, message: expect.any(String) } },
  });
}

function view(res: Sent): RoomView {
  expect(res.status).toBe(200);
  return res.body as RoomView;
}

const bearer = (s: Session) => formatAuthHeader(s);

async function newRoom(req: object = createReq) {
  const res = await send("create", { body: req });
  expect(res.status).toBe(201);
  const { roomId, hostToken } = res.body as { roomId: string; hostToken: string };
  return { roomId, hostToken, host: bearer({ role: "host", token: hostToken }) };
}

async function join(roomId: string, name: string) {
  const res = await send("join", { roomId, body: { password: "pizza", name } });
  expect(res.status).toBe(201);
  const { playerId, token } = res.body as { playerId: string; token: string };
  return { playerId, token, auth: bearer({ role: "player", playerId, token }) };
}

async function startedRoom() {
  const room = await newRoom();
  const ann = await join(room.roomId, "Ann");
  const ben = await join(room.roomId, "Ben");
  const started = await send("advance", {
    roomId: room.roomId,
    auth: room.host,
    body: { from: { phase: "lobby", roundIndex: null } },
  });
  expect(view(started).phase).toBe("answering");
  return { ...room, ann, ben };
}

describe("wire statuses and bodies", () => {
  it("create returns 201 with the room id and host token", async () => {
    const res = await send("create", { body: createReq });
    expect(res.status).toBe(201);
    expect(Object.keys(res.body as object).sort()).toEqual(["hostToken", "roomId"]);
    const { roomId } = res.body as { roomId: string };
    expect((await store.getRoom(roomId))?.roomId).toBe(roomId);
  });

  it("join returns 201 with a player id and token", async () => {
    const { roomId } = await newRoom();
    const res = await send("join", { roomId, body: { password: "pizza", name: "Ann" } });
    expect(res.status).toBe(201);
    expect(Object.keys(res.body as object).sort()).toEqual(["playerId", "token"]);
    const { playerId } = res.body as { playerId: string };
    expect((await store.listPlayers(roomId)).map((p) => p.playerId)).toEqual([playerId]);
  });

  it("state returns 200 with a host view for the host token and a player view for a player token", async () => {
    const { roomId, host } = await newRoom();
    const ann = await join(roomId, "Ann");

    const hostView = view(await send("state", { roomId, auth: host }));
    const annView = view(await send("state", { roomId, auth: ann.auth }));

    expect(hostView.viewer).toEqual({ role: "host" });
    expect(annView.viewer).toEqual({ role: "player", playerId: ann.playerId, name: "Ann" });
  });

  it("state gives every player in the view a color from 0 to 4", async () => {
    const { roomId, host } = await newRoom();
    for (const name of ["Ann", "Ben", "Cy", "Di", "Ed", "Flo"]) {
      clock.now += 1_000;
      await join(roomId, name);
    }

    const { players } = view(await send("state", { roomId, auth: host }));

    expect(players.map((p) => p.color)).toEqual([0, 1, 2, 3, 4, 0]);
  });

  it("answer returns 200 with the trimmed text as myAnswer", async () => {
    const { roomId, ann } = await startedRoom();
    const res = await send("answer", {
      roomId,
      auth: ann.auth,
      body: { roundIndex: 0, text: "  Quokka   Vermont  ", confirmUnlisted: true },
    });
    expect(view(res).round?.myAnswer).toBe("Quokka Vermont");
  });

  it("answer returns 200 with only the suggestion for a close answer and stores nothing", async () => {
    const { roomId, ann } = await startedRoom();
    const res = await send("answer", { roomId, auth: ann.auth, body: { roundIndex: 0, text: "new yrok" } });
    expect({ status: res.status, body: res.body }).toEqual({ status: 200, body: { suggestion: "New York" } });
    expect(await store.listAnswers(roomId, 0)).toEqual({});
  });

  it("answer returns 200 with only the unlisted warning for an unlisted answer, then stores it confirmed", async () => {
    const { roomId, ann } = await startedRoom();
    const warned = await send("answer", { roomId, auth: ann.auth, body: { roundIndex: 0, text: "Idaho" } });
    expect({ status: warned.status, body: warned.body }).toEqual({ status: 200, body: { unlisted: true } });
    expect(await store.listAnswers(roomId, 0)).toEqual({});
    const stored = await send("answer", { roomId, auth: ann.auth, body: { roundIndex: 0, text: "Idaho", confirmUnlisted: true } });
    expect(view(stored).round?.myAnswer).toBe("Idaho");
  });

  it("advance returns 200 with the next phase", async () => {
    const { roomId, host } = await newRoom();
    await join(roomId, "Ann");
    await join(roomId, "Ben");
    const res = await send("advance", {
      roomId,
      auth: host,
      body: { from: { phase: "lobby", roundIndex: null } },
    });
    const v = view(res);
    expect(v.phase).toBe("answering");
    expect(v.round?.index).toBe(0);
  });
});

describe("body validation precedes auth and room lookup", () => {
  const NOT_JSON = "{not json";
  const rows: [string, Route, { rawBody?: string; body?: unknown }][] = [
    ["create, not JSON", "create", { rawBody: NOT_JSON }],
    ["create, empty", "create", { rawBody: "" }],
    ["create, no prompts", "create", { body: { ...createReq, prompts: [] } }],
    ["join, not JSON", "join", { rawBody: NOT_JSON }],
    ["join, empty", "join", { rawBody: "" }],
    ["join, numeric name", "join", { body: { password: "pizza", name: 42 } }],
    ["answer, not JSON", "answer", { rawBody: NOT_JSON }],
    ["answer, empty", "answer", { rawBody: "" }],
    ["answer, non-integer round", "answer", { body: { roundIndex: 0.5, text: "Idaho" } }],
    ["advance, not JSON", "advance", { rawBody: NOT_JSON }],
    ["advance, empty", "advance", { rawBody: "" }],
    ["advance, from answering", "advance", { body: { from: { phase: "answering", roundIndex: 0 } } }],
    ["remove, not JSON", "remove", { rawBody: NOT_JSON }],
    ["remove, empty", "remove", { rawBody: "" }],
    ["remove, a malformed player id", "remove", { body: { playerId: "not-an-id" } }],
    ["review, not JSON", "review", { rawBody: NOT_JSON }],
    ["review, empty", "review", { rawBody: "" }],
    ["review, a merge of one group", "review", { body: { roundIndex: 0, op: { type: "merge", groups: [0] } } }],
    ["skip, not JSON", "skip", { rawBody: NOT_JSON }],
    ["skip, empty", "skip", { rawBody: "" }],
    ["skip, a negative round index", "skip", { body: { roundIndex: -1 } }],
    ["end, not JSON", "end", { rawBody: NOT_JSON }],
    ["end, empty", "end", { rawBody: "" }],
    ["end, from the lobby", "end", { body: { from: { phase: "lobby", roundIndex: null } } }],
    ["end, from ended", "end", { body: { from: { phase: "ended", roundIndex: 0 } } }],
    ["end-round, not JSON", "end-round", { rawBody: NOT_JSON }],
    ["end-round, empty", "end-round", { rawBody: "" }],
    ["end-round, a negative round index", "end-round", { body: { roundIndex: -1 } }],
    ["end-round, a non-integer round index", "end-round", { body: { roundIndex: 0.5 } }],
  ];

  it.each(rows)("%s gives 400 for an unknown room, an existing room, and no header", async (_name, route, bad) => {
    const { roomId, ann } = await startedRoom();
    const targets: SendOptions[] = [
      { ...bad, roomId: UNKNOWN_ROOM_ID, auth: ann.auth },
      { ...bad, roomId, auth: ann.auth },
      { ...bad, roomId },
    ];
    for (const target of targets) {
      expectError(await send(route, target), "invalid_request");
    }
  });
});

describe("create strips unknown keys", () => {
  it("accepts a stale hostName and stores no host name", async () => {
    const { roomId } = await newRoom({ ...createReq, hostName: "Zebulon" });

    const doc = await store.getRoom(roomId);
    expect(doc).not.toBeNull();
    expect(JSON.stringify(doc)).not.toContain("Zebulon");
  });
});

describe("the password gate at the HTTP level", () => {
  const routeBodies: [Route, unknown][] = [
    ["state", undefined],
    ["answer", { roundIndex: 0, text: "Idaho" }],
    ["advance", { from: { phase: "lobby", roundIndex: null } }],
    ["review", REVIEW_BODY],
  ];
  type Room = Awaited<ReturnType<typeof newRoom>> & { ann: Awaited<ReturnType<typeof join>> };
  const credentials: [string, (r: Room) => string | undefined][] = [
    ["no header", () => undefined],
    ["Bearer abc", () => "Bearer abc"],
    ["lowercase bearer scheme with the host token", (r) => `bearer host.${r.hostToken}`],
    ["a player id not in the room", (r) => bearer({ role: "player", playerId: UNKNOWN_PLAYER_ID, token: r.ann.token })],
    ["a player id with a wrong token", (r) => bearer({ role: "player", playerId: r.ann.playerId, token: r.hostToken })],
    ["the host id with a wrong token", (r) => bearer({ role: "host", token: r.ann.token })],
  ];
  const cases = routeBodies.flatMap(([route, body]) =>
    credentials.map(([name, auth]) => [route, name, body, auth] as const),
  );

  it.each(cases)("%s with %s is 401 with no view", async (route, _name, body, auth) => {
    const room = await newRoom();
    const ann = await join(room.roomId, "Ann");
    const res = await send(route, { roomId: room.roomId, body, auth: auth({ ...room, ann }) });
    expectError(res, "unauthorized");
  });

  it.each(credentials)("answer with close text and %s is 401 with no suggestion", async (_name, auth) => {
    const room = await startedRoom();
    const res = await send("answer", { roomId: room.roomId, body: { roundIndex: 0, text: "new yrok" }, auth: auth(room) });
    expectError(res, "unauthorized");
  });

  it.each<[string, ErrorCode, { password: string; name: string }]>([
    ["a wrong password", "wrong_password", { password: "pasta", name: "Ann" }],
    ["the right password and a blank name", "invalid_request", { password: "pizza", name: "   " }],
    ["a wrong password and a blank name", "wrong_password", { password: "pasta", name: "   " }],
  ])("join with %s gives %s", async (_name, code, body) => {
    const { roomId } = await newRoom();
    expectError(await send("join", { roomId, body }), code);
  });

  it.each<[string, ErrorCode, { password: string; name: string }, string]>([
    ["a wrong password", "wrong_password", { password: "pasta", name: "Cy" }, "Wrong password. The host knows it."],
    [
      "a name taken in another case and spacing",
      "name_taken",
      { password: "pizza", name: "  aNN " },
      "Someone here already has that name. Pick another.",
    ],
  ])("join with %s gives %s with its message", async (_name, code, body, message) => {
    const { roomId } = await newRoom();
    await join(roomId, "Ann");
    const res = await send("join", { roomId, body });
    expectError(res, code);
    expect(res.body).toEqual({ error: { code, message } });
  });
});

describe("room id handling stays in the service", () => {
  it("reaches the room through an upper-case id", async () => {
    const { roomId, host } = await newRoom();
    const v = view(await send("state", { roomId: roomId.toUpperCase(), auth: host }));
    expect(v.roomId).toBe(roomId);
  });

  const bodies: Partial<Record<Route, unknown>> = {
    join: { password: "pizza", name: "Cy" },
    answer: { roundIndex: 0, text: "Idaho" },
    advance: { from: { phase: "lobby", roundIndex: null } },
    remove: { playerId: UNKNOWN_PLAYER_ID },
    review: REVIEW_BODY,
    skip: SKIP_BODY,
    end: END_BODY,
    "end-round": END_ROUND_BODY,
  };
  const rows = (["join", "state", "answer", "advance", "remove", "review", "skip", "end", "end-round"] as const).flatMap((route) =>
    [
      ["an id that fails the pattern", "bad-id!"],
      ["a well-formed id with no room", UNKNOWN_ROOM_ID],
    ].map(([name, id]) => [route, name, id] as const),
  );

  it.each(rows)("%s to %s is room_not_found", async (route, _name, id) => {
    const { ann } = await startedRoom();
    const res = await send(route, { roomId: id, body: bodies[route], auth: ann.auth });
    expectError(res, "room_not_found");
  });
});

describe("service errors map to their status", () => {
  const scenarios: [ErrorCode, () => Promise<Sent>][] = [
    [
      "not_host",
      async () => {
        const { roomId } = await newRoom();
        const ann = await join(roomId, "Ann");
        await join(roomId, "Ben");
        return send("advance", { roomId, auth: ann.auth, body: { from: { phase: "lobby", roundIndex: null } } });
      },
    ],
    [
      "name_taken",
      async () => {
        const { roomId } = await newRoom();
        await join(roomId, "Bob");
        return send("join", { roomId, body: { password: "pizza", name: " bob" } });
      },
    ],
    [
      "already_answered",
      async () => {
        const { roomId, ann } = await startedRoom();
        const body = { roundIndex: 0, text: "Idaho", confirmUnlisted: true };
        expect((await send("answer", { roomId, auth: ann.auth, body })).status).toBe(200);
        return send("answer", { roomId, auth: ann.auth, body: { roundIndex: 0, text: "Ohio", confirmUnlisted: true } });
      },
    ],
    [
      "round_closed",
      async () => {
        const { roomId, ann } = await startedRoom();
        return send("answer", { roomId, auth: ann.auth, body: { roundIndex: 1, text: "Idaho" } });
      },
    ],
    [
      "stale_state",
      async () => {
        const { roomId, host } = await startedRoom();
        return send("advance", { roomId, auth: host, body: { from: { phase: "revealed", roundIndex: 0 } } });
      },
    ],
    [
      "not_enough_players",
      async () => {
        const { roomId, host } = await newRoom();
        await join(roomId, "Ann");
        return send("advance", { roomId, auth: host, body: { from: { phase: "lobby", roundIndex: null } } });
      },
    ],
  ];

  it.each(scenarios)("%s", async (code, run) => {
    expectError(await run(), code);
  });
});

describe("failure paths", () => {
  const validBodies: [Route, unknown, unknown][] = [
    ["create", createReq, { ...createReq, prompts: [] }],
    ["join", { password: "pizza", name: "Ann" }, { password: "pizza", name: 42 }],
    ["state", undefined, undefined],
    ["answer", { roundIndex: 0, text: "Idaho" }, { roundIndex: -1, text: "Idaho" }],
    ["advance", { from: { phase: "lobby", roundIndex: null } }, { from: { phase: "ended" } }],
    ["remove", { playerId: UNKNOWN_PLAYER_ID }, { playerId: 42 }],
    ["review", REVIEW_BODY, { roundIndex: 0, op: { type: "undo" } }],
    ["skip", SKIP_BODY, { roundIndex: "0" }],
    ["end", END_BODY, { from: { phase: "lobby", roundIndex: null } }],
    ["end-round", END_ROUND_BODY, { roundIndex: -1 }],
  ];
  const host = bearer({ role: "host", token: "tok" });

  it.each(validBodies)("%s returns 503 when the store is unavailable", async (route, body) => {
    getGameDeps.mockImplementation(() => {
      throw new GameError("store_unavailable", "The room store is not configured.");
    });
    const res = await send(route, { body, auth: host });
    expect(res.body).toEqual({
      error: { code: "store_unavailable", message: "The room store is not configured." },
    });
    expect(res.status).toBe(ERROR_STATUS.store_unavailable);
  });

  it.each(validBodies.filter(([route]) => route !== "state"))(
    "%s validates the body before touching the store",
    async (route, _valid, invalid) => {
      getGameDeps.mockImplementation(() => {
        throw new GameError("store_unavailable", "The room store is not configured.");
      });
      expectError(await send(route, { body: invalid, auth: host }), "invalid_request");
    },
  );

  it.each(validBodies)("%s returns 500 internal without the error's message", async (route, body) => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const secret = "redis exploded at secret-host:6379";
    const failing = () => Promise.reject(new Error(secret));
    const broken = Object.fromEntries(
      Object.keys(createMemoryRoomStore()).map((name) => [name, failing]),
    ) as unknown as RoomStore;
    getGameDeps.mockImplementation(() => ({ store: broken, now: () => clock.now }));

    const res = await send(route, { body, auth: host });

    expectError(res, "internal");
    expect(res.text).not.toContain("secret-host");
    expect(errorSpy).toHaveBeenCalled();
  });
});

describe("the remove endpoint", () => {
  type Started = Awaited<ReturnType<typeof startedRoom>>;
  const removeAs = (r: Started, auth: string, playerId: string) =>
    send("remove", { roomId: r.roomId, auth, body: { playerId } });

  async function endedRoom(): Promise<Started> {
    const r = await startedRoom();
    for (const p of [r.ann, r.ben]) {
      await send("answer", { roomId: r.roomId, auth: p.auth, body: { roundIndex: 0, text: p.playerId, confirmUnlisted: true } });
    }
    const second = view(await send("advance", { roomId: r.roomId, auth: r.host, body: { from: { phase: "revealed", roundIndex: 0 } } }));
    clock.now = (second.round?.deadline ?? 0) + ROUND_GRACE_MS;
    const ended = await send("advance", { roomId: r.roomId, auth: r.host, body: { from: { phase: "revealed", roundIndex: 1 } } });
    expect(view(ended).phase).toBe("ended");
    return r;
  }

  it("returns 200 with a view without the removed player", async () => {
    const r = await startedRoom();
    const v = view(await removeAs(r, r.host, r.ann.playerId));
    expect(v.players.map((p) => p.playerId)).toEqual([r.ben.playerId]);
  });

  it.each<[string, ErrorCode, () => Promise<Sent>]>([
    [
      "a removed player's token",
      "player_removed",
      async () => {
        const r = await startedRoom();
        expect((await removeAs(r, r.host, r.ann.playerId)).status).toBe(200);
        return removeAs(r, r.ann.auth, r.ben.playerId);
      },
    ],
    [
      "a removed player's state read",
      "player_removed",
      async () => {
        const r = await startedRoom();
        expect((await removeAs(r, r.host, r.ann.playerId)).status).toBe(200);
        return send("state", { roomId: r.roomId, auth: r.ann.auth });
      },
    ],
    [
      "an id not in the room",
      "player_not_found",
      async () => {
        const r = await startedRoom();
        return removeAs(r, r.host, UNKNOWN_PLAYER_ID);
      },
    ],
    [
      "an ended game",
      "game_ended",
      async () => {
        const r = await endedRoom();
        return removeAs(r, r.host, r.ann.playerId);
      },
    ],
    [
      "a store that loses every swap",
      "stale_state",
      async () => {
        const r = await startedRoom();
        vi.spyOn(store, "swapRoom").mockResolvedValue(false);
        return removeAs(r, r.host, r.ann.playerId);
      },
    ],
    [
      "a player's token",
      "not_host",
      async () => {
        const r = await startedRoom();
        return removeAs(r, r.ann.auth, r.ben.playerId);
      },
    ],
  ])("%s gives %s", async (_name, code, run) => {
    expectError(await run(), code);
  });
});

describe("the review endpoint", () => {
  type Started = Awaited<ReturnType<typeof startedRoom>>;
  const reviewAs = (r: Started, auth: string, body: unknown) => send("review", { roomId: r.roomId, auth, body });

  /** Ann and Ben give the same answer, which reveals round 0 with one schooled group. */
  async function revealedRoom(): Promise<Started> {
    const r = await startedRoom();
    await send("answer", { roomId: r.roomId, auth: r.ann.auth, body: { roundIndex: 0, text: "Pizza", confirmUnlisted: true } });
    const res = await send("answer", { roomId: r.roomId, auth: r.ben.auth, body: { roundIndex: 0, text: "pizza", confirmUnlisted: true } });
    expect(view(res).phase).toBe("revealed");
    return r;
  }

  it("returns 200 with the host's view showing the edit", async () => {
    const r = await revealedRoom();
    const v = view(await reviewAs(r, r.host, { roundIndex: 0, op: { type: "reject", playerId: r.ann.playerId } }));
    expect(v.reveal?.entries.find((e) => e.playerId === r.ann.playerId)).toMatchObject({ rejected: true });
  });

  it.each<[string, ErrorCode, (r: Started) => Promise<Sent>]>([
    ["a player's token", "not_host", (r) => reviewAs(r, r.ann.auth, { roundIndex: 0, op: { type: "reject", playerId: r.ann.playerId } })],
    ["a stale round index", "stale_state", (r) => reviewAs(r, r.host, { roundIndex: 1, op: { type: "reject", playerId: r.ann.playerId } })],
    ["a group that is no raw group", "invalid_request", (r) => reviewAs(r, r.host, { roundIndex: 0, op: { type: "split", group: 7 } })],
    ["a player not in the reveal", "invalid_request", (r) => reviewAs(r, r.host, REVIEW_BODY)],
  ])("%s gives %s", async (_name, code, run) => {
    const r = await revealedRoom();
    expectError(await run(r), code);
  });
});

describe("the skip, end, and end-round endpoints", () => {
  type Started = Awaited<ReturnType<typeof startedRoom>>;

  it.each<[string, Route, unknown, GamePhase, number]>([
    ["skip starts the next round", "skip", SKIP_BODY, "answering", 1],
    ["end from answering ends the game", "end", END_BODY, "ended", 0],
    ["end-round reveals the round", "end-round", END_ROUND_BODY, "revealed", 0],
  ])("%s and returns 200 with the host's view", async (_name, route, body, phase, index) => {
    const r = await startedRoom();
    const v = view(await send(route, { roomId: r.roomId, auth: r.host, body }));
    expect(v.viewer).toEqual({ role: "host" });
    expect(v.phase).toBe(phase);
    expect(v.round?.index).toBe(index);
    expect((await store.getRoom(r.roomId))?.phase).toBe(phase);
  });

  const cases: [string, ErrorCode, (r: Started) => Promise<string>][] = [
    ["a player's token", "not_host", async (r) => r.ann.auth],
    ["a wrong host token", "unauthorized", async (r) => bearer({ role: "host", token: r.ann.token })],
    ["no header", "unauthorized", async () => ""],
    [
      "a removed player's token",
      "player_removed",
      async (r) => {
        expect((await send("remove", { roomId: r.roomId, auth: r.host, body: { playerId: r.ann.playerId } })).status).toBe(200);
        return r.ann.auth;
      },
    ],
    [
      "a room that has moved on",
      "stale_state",
      async (r) => {
        expect((await send("skip", { roomId: r.roomId, auth: r.host, body: SKIP_BODY })).status).toBe(200);
        return r.host;
      },
    ],
  ];
  const bodies = { skip: SKIP_BODY, end: END_BODY, "end-round": END_ROUND_BODY };
  const rows = (["skip", "end", "end-round"] as const).flatMap((route) =>
    cases.map(([name, code, prepare]) => [route, name, code, prepare] as const),
  );

  it.each(rows)("%s with %s gives %s", async (route, _name, code, prepare) => {
    const r = await startedRoom();
    const auth = await prepare(r);
    expectError(await send(route, { roomId: r.roomId, auth: auth || undefined, body: bodies[route] }), code);
  });
});

describe("a whole game through the handlers", () => {
  const VIEW_KEYS = ["phase", "players", "promptCount", "reveal", "roomId", "round", "serverNow", "timerSeconds", "viewer"];
  const ROUND_KEYS = ["answeredPlayerIds", "deadline", "index", "myAnswer", "playerIds", "prompt"];
  const ACCEPTED = prompts.flatMap((p) => p.answers.map((a) => a.text));
  const ANN_ANSWER = "Quokka Vermont";
  const BEN_ANSWER = "Narwhal Idaho";

  it("plays from create to ended without leaking secrets", async () => {
    const { roomId, host, hostToken } = await newRoom();
    const ann = await join(roomId, "Ann");
    const ben = await join(roomId, "Ben");
    const secrets = async () => {
      const doc = await store.getRoom(roomId);
      const players = await store.listPlayers(roomId);
      if (doc === null) throw new Error("room is gone");
      return [
        "passwordHash",
        "hostTokenHash",
        "tokenHash",
        doc.passwordHash,
        doc.hostTokenHash,
        hostToken,
        ...players.map((p) => p.tokenHash),
        ...ACCEPTED,
      ];
    };

    const check = async (res: Sent, phase: GamePhase, roundIndex: number | null): Promise<RoomView> => {
      const v = view(res);
      expect(Object.keys(v).sort()).toEqual(VIEW_KEYS);
      expect(v.phase).toBe(phase);
      expect(v.round?.index ?? null).toBe(roundIndex);
      if (v.round !== null) expect(Object.keys(v.round).sort()).toEqual(ROUND_KEYS);
      expect(v.reveal !== null).toBe(phase === "revealed" || phase === "ended");
      for (const secret of await secrets()) expect(res.text).not.toContain(secret);
      prompts.forEach((p, i) => {
        if (i !== roundIndex) expect(res.text).not.toContain(p.text);
      });
      return v;
    };
    const stateOf = (auth: string) => send("state", { roomId, auth });
    const advance = (from: object) => send("advance", { roomId, auth: host, body: { from } });

    await check(await stateOf(host), "lobby", null);
    await check(await stateOf(ann.auth), "lobby", null);

    const started = await check(await advance({ phase: "lobby", roundIndex: null }), "answering", 0);
    expect(started.round?.prompt).toBe(prompts[0].text);

    const annAnswered = await check(
      await send("answer", { roomId, auth: ann.auth, body: { roundIndex: 0, text: ANN_ANSWER, confirmUnlisted: true } }),
      "answering",
      0,
    );
    expect(annAnswered.round?.myAnswer).toBe(ANN_ANSWER);
    const benWhileAnswering = await stateOf(ben.auth);
    await check(benWhileAnswering, "answering", 0);
    expect(benWhileAnswering.text).not.toContain(ANN_ANSWER);
    expect((await stateOf(host)).text).not.toContain(ANN_ANSWER);

    const revealed = await check(
      await send("answer", { roomId, auth: ben.auth, body: { roundIndex: 0, text: BEN_ANSWER, confirmUnlisted: true } }),
      "revealed",
      0,
    );
    expect(revealed.reveal?.roundIndex).toBe(0);
    expect(revealed.reveal?.entries.map((e) => e.answer).sort()).toEqual([BEN_ANSWER, ANN_ANSWER]);
    await check(await stateOf(ann.auth), "revealed", 0);

    const second = await check(await advance({ phase: "revealed", roundIndex: 0 }), "answering", 1);
    if (second.round === null) throw new Error("the second round has no round view");
    expect(second.round.prompt).toBe(prompts[1].text);

    clock.now = second.round.deadline + ROUND_GRACE_MS;
    const closed = await check(await stateOf(ann.auth), "revealed", 1);
    expect(closed.reveal?.entries.every((e) => e.answer === null)).toBe(true);
    await check(await stateOf(host), "revealed", 1);

    await check(await advance({ phase: "revealed", roundIndex: 1 }), "ended", 1);
    await check(await stateOf(ben.auth), "ended", 1);

    expectError(await send("join", { roomId, body: { password: "pizza", name: "Late" } }), "game_ended");
  });
});
