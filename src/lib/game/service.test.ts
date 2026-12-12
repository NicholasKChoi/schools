// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { createMemoryRoomStore } from "@/lib/store/memory";
import type { RoomStore } from "@/lib/store/types";
import { hashToken, verifyPassword } from "./auth";
import { GameError, type ErrorCode } from "./errors";
import { fallbackFishColor, type FishColor } from "./fish-color";
import {
  HOST_AUTH_ID,
  MAX_PLAYERS,
  MIN_PLAYERS_TO_START,
  NAME_MAX_LEN,
  PLAYER_ID_PATTERN,
  ROOM_ID_ATTEMPTS,
  ROOM_ID_PATTERN,
  ROOM_TTL_SECONDS,
  ROUND_GRACE_MS,
} from "./limits";
import { computeReveal } from "./match";
import { endGame, markRevealed, startRound } from "./rules";
import type { AdvanceRequest, CreateRoomRequest, EndRequest, ReviewOp, SubmitAnswerRequest } from "./schemas";
import {
  advanceRoom,
  createRoom,
  endGameEarly,
  endRound,
  getRoomView,
  joinRoom,
  removePlayer,
  reviewRound,
  skipPrompt,
  submitAnswer,
  type AuthInput,
  type GameDeps,
} from "./service";
import type { GamePhase, Prompt, RoomDoc, RoomView, RoundReveal, Session, SubmitAnswerResult } from "./types";

const nextRoomIds = vi.hoisted(() => ({ queue: [] as string[] }));
vi.mock("./auth", async (importOriginal) => {
  const original = await importOriginal<typeof import("./auth")>();
  return { ...original, newRoomId: () => nextRoomIds.queue.shift() ?? original.newRoomId() };
});

const T0 = 1_800_000_000_000;

const prompt: Prompt = {
  text: "Name a US state",
  answers: [{ text: "New York" }, { text: "California" }],
};
const createReq: CreateRoomRequest = {
  password: "pizza",
  timerSeconds: 45,
  prompts: [prompt, { text: "Name a fruit", answers: [{ text: "Mango" }] }],
};
const promptSecrets = ["Name a US state", "New York", "California", "Name a fruit", "Mango"];

type Overrides = (inner: RoomStore) => Partial<RoomStore>;

function setup(overrides: Overrides = () => ({})) {
  const clock = { now: T0 };
  const now = () => clock.now;
  const inner = createMemoryRoomStore(now);
  const replaced = overrides(inner);
  const calls: Record<string, number> = {};
  const store = Object.fromEntries(
    Object.entries(inner).map(([name, method]) => {
      const impl = (replaced[name as keyof RoomStore] ?? method) as (
        ...args: unknown[]
      ) => unknown;
      const counted = (...args: unknown[]) => {
        calls[name] = (calls[name] ?? 0) + 1;
        return impl(...args);
      };
      return [name, counted];
    }),
  ) as unknown as RoomStore;
  const deps: GameDeps = { store, now };
  return { clock, inner, calls, deps };
}

type Env = ReturnType<typeof setup>;

async function expectGameError(promise: Promise<unknown>, code: ErrorCode) {
  const err = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(GameError);
  expect((err as GameError).code).toBe(code);
}

async function storedDoc(env: Env, roomId: string): Promise<RoomDoc> {
  const doc = await env.inner.getRoom(roomId);
  if (doc === null) throw new Error(`room ${roomId} is not stored`);
  return doc;
}

async function newRoom(env: Env) {
  const created = await createRoom(env.deps, createReq);
  const host: Session = { role: "host", token: created.hostToken };
  return { ...created, host };
}

async function join(env: Env, roomId: string, name: string): Promise<Session> {
  const joined = await joinRoom(env.deps, roomId, { password: "pizza", name });
  return { role: "player", playerId: joined.playerId, token: joined.token };
}

async function swap(env: Env, roomId: string, change: (doc: RoomDoc) => RoomDoc) {
  const doc = await storedDoc(env, roomId);
  const next = change(doc);
  expect(await env.inner.swapRoom(roomId, doc.version, { ...next, version: doc.version + 1 })).toBe(true);
}

async function beginRound(env: Env, roomId: string, index: number) {
  const players = await env.inner.listPlayers(roomId);
  const p = await env.inner.getPrompt(roomId, index);
  if (p === null) throw new Error(`no prompt ${index}`);
  await swap(env, roomId, (doc) => startRound(doc, players, p, index, env.clock.now));
}

async function revealRound(env: Env, roomId: string, reveal: RoundReveal | null) {
  if (reveal !== null) await env.inner.putReveal(roomId, reveal, 0);
  await swap(env, roomId, markRevealed);
}

const playerId = (s: Session) => (s.role === "player" ? s.playerId : "host");

describe("createRoom", () => {
  it("stores a lobby doc, the prompts, and no players, and returns the host token", async () => {
    const env = setup();

    const { roomId, hostToken } = await createRoom(env.deps, createReq);

    expect(roomId).toMatch(ROOM_ID_PATTERN);
    expect(hostToken.length).toBeGreaterThan(0);
    const doc = await storedDoc(env, roomId);
    expect(doc).toEqual({
      roomId,
      version: 1,
      createdAt: T0,
      expiresAt: T0 + ROOM_TTL_SECONDS * 1000,
      passwordHash: doc.passwordHash,
      hostTokenHash: hashToken(hostToken),
      timerSeconds: 45,
      promptCount: 2,
      phase: "lobby",
      round: null,
    });
    expect(JSON.stringify(doc)).not.toContain(hostToken);
    expect(doc.passwordHash).not.toContain("pizza");
    expect(await verifyPassword("pizza", doc.passwordHash)).toBe(true);
    expect(await verifyPassword("  PiZZa ", doc.passwordHash)).toBe(true);
    expect(await env.inner.listPlayers(roomId)).toEqual([]);
    for (const [i, p] of createReq.prompts.entries()) {
      expect(await env.inner.getPrompt(roomId, i)).toEqual(p);
    }
  });

  it("gives two creates distinct host tokens", async () => {
    const env = setup();
    const a = await createRoom(env.deps, createReq);
    const b = await createRoom(env.deps, createReq);
    expect(a.hostToken).not.toBe(b.hostToken);
  });

  // Succeeds only when the last allowed attempt is made, so one attempt too few rejects.
  it("retries a taken id with a new one and returns the id it stored under", async () => {
    const tried: string[] = [];
    const env = setup((inner) => ({
      createRoom: async (doc, prompts) => {
        tried.push(doc.roomId);
        if (tried.length < ROOM_ID_ATTEMPTS) return "id_taken";
        return inner.createRoom(doc, prompts);
      },
    }));

    const { roomId } = await createRoom(env.deps, createReq);

    expect(new Set(tried).size).toBe(ROOM_ID_ATTEMPTS);
    expect(roomId).toBe(tried.at(-1));
  });

  it("gives up with store_unavailable after ROOM_ID_ATTEMPTS taken ids", async () => {
    const env = setup(() => ({ createRoom: async () => "id_taken" }));
    await expectGameError(createRoom(env.deps, createReq), "store_unavailable");
    expect(env.calls.createRoom).toBe(ROOM_ID_ATTEMPTS);
  });
});

describe("joinRoom ordering", () => {
  const badName = "   ";

  it.each<[string, { password: string; name: string }, ErrorCode]>([
    ["a wrong password beats a bad name", { password: "pasta", name: badName }, "wrong_password"],
    ["an empty password", { password: "", name: "Ann" }, "wrong_password"],
    ["a whitespace-only name", { password: "pizza", name: badName }, "invalid_request"],
    ["a name over NAME_MAX_LEN", { password: "pizza", name: "x".repeat(NAME_MAX_LEN + 1) }, "invalid_request"],
  ])("%s gives %s", async (_name, req, code) => {
    const env = setup();
    const { roomId } = await newRoom(env);
    await expectGameError(joinRoom(env.deps, roomId, req), code);
  });

  it("joins with a differently cased, padded password", async () => {
    const env = setup();
    const { roomId } = await newRoom(env);
    await joinRoom(env.deps, roomId, { password: " PIZZA  ", name: "Ann" });
    expect(await env.inner.listPlayers(roomId)).toHaveLength(1);
  });

  it("gives room_not_found for an unknown room id", async () => {
    const env = setup();
    await expectGameError(joinRoom(env.deps, "abcdefghjk", { password: "pizza", name: "Ann" }), "room_not_found");
  });

  it("gives room_not_found for an id failing the pattern, without a store call", async () => {
    const env = setup();
    await expectGameError(joinRoom(env.deps, "abcdefghj!", { password: "pizza", name: "Ann" }), "room_not_found");
    expect(env.calls).toEqual({});
  });

  it("joins a room given its id uppercased", async () => {
    const env = setup();
    const { roomId } = await newRoom(env);
    await joinRoom(env.deps, roomId.toUpperCase(), { password: "pizza", name: "Ann" });
    expect(await env.inner.listPlayers(roomId)).toHaveLength(1);
  });

  it("gives game_ended, not wrong_password, for a wrong password once the game ended", async () => {
    const env = setup();
    const { roomId } = await newRoom(env);
    await join(env, roomId, "Ann");
    for (const index of [0, 1]) {
      await beginRound(env, roomId, index);
      await revealRound(env, roomId, { roundIndex: index, entries: [] });
    }
    await swap(env, roomId, endGame);

    await expectGameError(joinRoom(env.deps, roomId, { password: "pasta", name: "Bob" }), "game_ended");
  });
});

describe("joinRoom results", () => {
  it("stores the normalized name, the token hash, and the join time", async () => {
    const env = setup();
    const { roomId } = await newRoom(env);
    env.clock.now = T0 + 5_000;

    const joined = await joinRoom(env.deps, roomId, { password: "pizza", name: "  Bob   Smith " });

    expect(joined.playerId).toMatch(PLAYER_ID_PATTERN);
    const players = await env.inner.listPlayers(roomId);
    expect(players).toEqual([
      {
        playerId: joined.playerId,
        name: "Bob Smith",
        nameKey: "bob smith",
        joinedAt: T0 + 5_000,
        tokenHash: hashToken(joined.token),
        color: 0,
      },
    ]);
  });

  it("assigns colors in join order, repeating after five records", async () => {
    const env = setup();
    const { roomId } = await newRoom(env);
    for (let i = 0; i < 6; i++) {
      env.clock.now += 1_000;
      await join(env, roomId, `p${i}`);
    }

    const players = await env.inner.listPlayers(roomId);
    expect(players.map((p) => p.color)).toEqual([0, 1, 2, 3, 4, 0]);
  });

  it("does not reuse a removed player's slot and keeps every player's color across views", async () => {
    const env = setup();
    const { roomId, host } = await newRoom(env);
    const joinLater = async (name: string) => {
      env.clock.now += 1_000;
      return join(env, roomId, name);
    };
    const [ann, bob, cy] = [await joinLater("Ann"), await joinLater("Bob"), await joinLater("Cy")];
    const colorsOf = async () =>
      Object.fromEntries(
        (await getRoomView(env.deps, roomId, host)).players.map((p) => [p.playerId, p.color]),
      );
    expect(await colorsOf()).toEqual({ [playerId(ann)]: 0, [playerId(bob)]: 1, [playerId(cy)]: 2 });

    await removePlayer(env.deps, roomId, host, { playerId: playerId(bob) });
    const dee = await joinLater("Dee");

    expect(await colorsOf()).toEqual({ [playerId(ann)]: 0, [playerId(cy)]: 2, [playerId(dee)]: 3 });
  });

  it("serves a record stored without a color the fallback color, and a stored color as is", async () => {
    const env = setup();
    const { roomId, host } = await newRoom(env);
    const doc = await storedDoc(env, roomId);
    const base = { joinedAt: T0, tokenHash: "h" };
    const stored = ((fallbackFishColor("bbbbbbbbbbbb") + 1) % 5) as FishColor;
    await env.inner.addPlayer(roomId, { ...base, playerId: "aaaaaaaaaaaa", name: "Old", nameKey: "old" }, 50, doc.expiresAt, []);
    await env.inner.addPlayer(roomId, { ...base, playerId: "bbbbbbbbbbbb", name: "New", nameKey: "new", color: stored }, 50, doc.expiresAt, []);

    const view = await getRoomView(env.deps, roomId, host);

    expect(fallbackFishColor("aaaaaaaaaaaa")).not.toBe(0);
    expect(view.players.map((p) => p.color)).toEqual([fallbackFishColor("aaaaaaaaaaaa"), stored]);
  });

  it.each<[string, string, ErrorCode | null]>([
    ["bob ", "Bob", "name_taken"],
    ["Ann", "aNN", "name_taken"],
    ["Ann", "Anne", null],
  ])("joining %j then %j", async (first, second, code) => {
    const env = setup();
    const { roomId } = await newRoom(env);
    await join(env, roomId, first);
    const attempt = joinRoom(env.deps, roomId, { password: "pizza", name: second });
    if (code === null) {
      await attempt;
      expect(await env.inner.listPlayers(roomId)).toHaveLength(2);
    } else {
      await expectGameError(attempt, code);
    }
  });

  it("accepts MAX_PLAYERS players and gives the next one room_full", async () => {
    const env = setup();
    const { roomId } = await newRoom(env);
    for (let i = 0; i < MAX_PLAYERS; i++) await join(env, roomId, `p${i}`);

    const players = await env.inner.listPlayers(roomId);
    const { hostTokenHash } = await storedDoc(env, roomId);
    expect(players.map((p) => p.tokenHash)).not.toContain(hostTokenHash);
    expect(players).toHaveLength(MAX_PLAYERS);

    await expectGameError(joinRoom(env.deps, roomId, { password: "pizza", name: "late" }), "room_full");
  });

  it.each<["answering" | "revealed"]>([["answering"], ["revealed"]])(
    "accepts a join in %s, outside the running round",
    async (phase) => {
      const env = setup();
      const { roomId } = await newRoom(env);
      await join(env, roomId, "Ann");
      await beginRound(env, roomId, 0);
      if (phase === "revealed") await revealRound(env, roomId, null);
      expect((await storedDoc(env, roomId)).phase).toBe(phase);

      const late = await join(env, roomId, "Bob");

      const doc = await storedDoc(env, roomId);
      expect(doc.round?.playerIds).not.toContain(playerId(late));
      expect((await env.inner.listPlayers(roomId)).map((p) => p.playerId)).toContain(playerId(late));
    },
  );

  // A failed attempt that claimed the name would make the next attempt name_taken.
  it("retries a taken player id with a new one and claims the name once", async () => {
    let existingId = "";
    const tried: string[] = [];
    const env = setup((inner) => ({
      addPlayer: async (roomId, p, max, expiresAt, removed) => {
        if (existingId === "") return inner.addPlayer(roomId, p, max, expiresAt, removed);
        tried.push(p.playerId);
        const collide = tried.length < ROOM_ID_ATTEMPTS;
        return inner.addPlayer(roomId, collide ? { ...p, playerId: existingId } : p, max, expiresAt, removed);
      },
    }));
    const { roomId } = await newRoom(env);
    existingId = playerId(await join(env, roomId, "Ann"));

    const joined = await joinRoom(env.deps, roomId, { password: "pizza", name: "Bob" });

    expect(new Set(tried).size).toBe(ROOM_ID_ATTEMPTS);
    expect(joined.playerId).toBe(tried.at(-1));
  });

  it("gives up with store_unavailable after ROOM_ID_ATTEMPTS taken player ids", async () => {
    const env = setup(() => ({ addPlayer: async () => "id_taken" }));
    const { roomId } = await newRoom(env);
    await expectGameError(joinRoom(env.deps, roomId, { password: "pizza", name: "Ann" }), "store_unavailable");
    expect(env.calls.addPlayer).toBe(ROOM_ID_ATTEMPTS);
  });

  it("lets one of two concurrent joins with the same name win", async () => {
    const env = setup();
    const { roomId } = await newRoom(env);
    const results = await Promise.allSettled([
      joinRoom(env.deps, roomId, { password: "pizza", name: "Ann" }),
      joinRoom(env.deps, roomId, { password: "pizza", name: "ann" }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const rejected = results.find((r) => r.status === "rejected");
    expect((rejected?.reason as GameError).code).toBe("name_taken");
  });
});

describe("getRoomView auth", () => {
  it.each<[string, (roomId: string) => string, number]>([
    ["an id failing the pattern", (id) => `${id}!`, 0],
    ["an unknown room", () => "abcdefghjk", 0],
    ["an expired room", (id) => id, ROOM_TTL_SECONDS * 1000 + 1],
  ])("gives room_not_found for %s even with no session", async (_name, idFor, later) => {
    const env = setup();
    const { roomId } = await newRoom(env);
    env.clock.now = T0 + later;
    await expectGameError(getRoomView(env.deps, idFor(roomId), null), "room_not_found");
  });

  it("gives unauthorized with no session on an existing room", async () => {
    const env = setup();
    const { roomId } = await newRoom(env);
    await expectGameError(getRoomView(env.deps, roomId, null), "unauthorized");
  });

  async function twoRooms() {
    const env = setup();
    const a = await newRoom(env);
    const b = await newRoom(env);
    const ann = await join(env, a.roomId, "Ann");
    return { env, a, b, ann, annId: playerId(ann) };
  }
  type TwoRooms = Awaited<ReturnType<typeof twoRooms>>;

  it.each<[string, (r: TwoRooms) => [string, AuthInput]]>([
    ["a host session with another token", (r) => [r.a.roomId, { role: "host", token: r.b.hostToken }]],
    ["a player session with a wrong token", (r) => [r.a.roomId, { role: "player", playerId: r.annId, token: r.b.hostToken }]],
    ["a player id not in the room", (r) => [r.a.roomId, { role: "player", playerId: "abcdefghjkmn", token: r.ann.token }]],
    ["the host token as a player session", (r) => [r.a.roomId, { role: "player", playerId: r.annId, token: r.a.hostToken }]],
    ["room A's host session at room B", (r) => [r.b.roomId, r.a.host]],
    ["room A's player session at room B", (r) => [r.b.roomId, r.ann]],
  ])("gives unauthorized for %s", async (_name, pick) => {
    const r = await twoRooms();
    const [roomId, auth] = pick(r);
    await expectGameError(getRoomView(r.env.deps, roomId, auth), "unauthorized");
  });

  it("accepts the host's and a player's own tokens", async () => {
    const { env, a, ann, annId } = await twoRooms();
    expect((await getRoomView(env.deps, a.roomId, a.host)).viewer).toEqual({ role: "host" });
    expect((await getRoomView(env.deps, a.roomId, ann)).viewer).toEqual({ role: "player", playerId: annId, name: "Ann" });
  });
});

describe("getRoomView in the lobby", () => {
  it("lists players in join order and carries the room settings", async () => {
    const env = setup();
    const { roomId, host } = await newRoom(env);
    env.clock.now = T0 + 1_000;
    const zed = await join(env, roomId, "Zed");
    env.clock.now = T0 + 2_000;
    const amy = await join(env, roomId, "Amy");
    env.clock.now = T0 + 3_000;

    const views = [
      [await getRoomView(env.deps, roomId, host), { role: "host" }],
      [await getRoomView(env.deps, roomId, amy), { role: "player", playerId: playerId(amy), name: "Amy" }],
    ] as const;

    for (const [view, viewer] of views) {
      expect(view).toEqual({
        roomId,
        serverNow: T0 + 3_000,
        viewer,
        players: [
          { playerId: playerId(zed), name: "Zed", drinks: 0, color: 0 },
          { playerId: playerId(amy), name: "Amy", drinks: 0, color: 1 },
        ],
        promptCount: 2,
        timerSeconds: 45,
        phase: "lobby",
        round: null,
        reveal: null,
      });
    }
  });

  it("leaks no hash, name key, prompt, or accepted answer", async () => {
    const env = setup();
    const { roomId, host } = await newRoom(env);
    const ann = await join(env, roomId, "Ann Lee");
    const doc = await storedDoc(env, roomId);
    const [record] = await env.inner.listPlayers(roomId);
    const secrets = [doc.passwordHash, doc.hostTokenHash, record.tokenHash, record.nameKey, ...promptSecrets];

    for (const auth of [host, ann]) {
      const serialized = JSON.stringify(await getRoomView(env.deps, roomId, auth));
      expect(serialized).toContain("Ann Lee");
      for (const secret of secrets) expect(serialized).not.toContain(secret);
    }
  });
});

async function answeringRoom() {
  const env = setup();
  const { roomId, host } = await newRoom(env);
  const ann = await join(env, roomId, "Ann");
  const bob = await join(env, roomId, "Bob");
  env.clock.now = T0 + 10;
  const cy = await join(env, roomId, "Cy");
  await beginRound(env, roomId, 0);
  const late = await join(env, roomId, "Late");
  const answers: [Session, string][] = [
    [cy, "cy-answer-secret"],
    [ann, "  PiZza!! "],
    [late, "late-answer-secret"],
  ];
  for (const [s, text] of answers) await env.inner.submitAnswer(roomId, 0, playerId(s), text, 0);
  const round = (await storedDoc(env, roomId)).round;
  expect(round?.playerIds).toHaveLength(3);
  expect(round?.playerIds).not.toContain(playerId(late));
  return { env, roomId, host, ann, bob, cy, late, roundIds: round?.playerIds ?? [] };
}

describe("getRoomView while answering", () => {
  it("gives answered ids in round order and only the viewer's own answer", async () => {
    const r = await answeringRoom();
    // The store holds Cy's answer first; round order puts Ann first.
    const expectedAnswered = r.roundIds.filter((id) => id === playerId(r.ann) || id === playerId(r.cy));
    expect(expectedAnswered).toEqual([playerId(r.ann), playerId(r.cy)]);

    const cases: [Session, string | null, string[]][] = [
      [r.host, null, ["PiZza", "cy-answer-secret", "late-answer-secret"]],
      [r.ann, "  PiZza!! ", ["cy-answer-secret", "late-answer-secret"]],
      [r.bob, null, ["PiZza", "cy-answer-secret", "late-answer-secret"]],
      [r.late, null, ["PiZza", "cy-answer-secret", "late-answer-secret"]],
    ];
    for (const [auth, myAnswer, hidden] of cases) {
      const view = await getRoomView(r.env.deps, r.roomId, auth);
      const serialized = JSON.stringify(view);
      for (const text of [...hidden, "Name a fruit", "Mango", "New York", "California"]) {
        expect(serialized, playerId(auth)).not.toContain(text);
      }
      expect(view.round?.answeredPlayerIds).toEqual(expectedAnswered);
      expect(view.round?.myAnswer, playerId(auth)).toBe(myAnswer);
      expect(view.round?.prompt).toBe(prompt.text);
    }
  });

  it.each<[string, (r: Awaited<ReturnType<typeof answeringRoom>>) => Session]>([
    ["the host", (r) => r.host],
    ["the unanswered player", (r) => r.bob],
  ])(
    "is read-only before the deadline plus grace, and %s's view closes the round at it",
    async (_name, viewer) => {
      const r = await answeringRoom();
      const before = await storedDoc(r.env, r.roomId);
      const answersBefore = await r.env.inner.listAnswers(r.roomId, 0);
      r.env.clock.now = (before.round?.deadline ?? 0) + ROUND_GRACE_MS - 1;

      for (const auth of [r.host, r.ann, r.bob]) await getRoomView(r.env.deps, r.roomId, auth);

      expect(await storedDoc(r.env, r.roomId)).toEqual(before);
      expect(await r.env.inner.listAnswers(r.roomId, 0)).toEqual(answersBefore);

      r.env.clock.now += 1;
      const view = await getRoomView(r.env.deps, r.roomId, viewer(r));

      expect(view.phase).toBe("revealed");
      expect(await storedDoc(r.env, r.roomId)).toEqual({ ...before, phase: "revealed", version: before.version + 1 });
      const bobEntry = view.reveal?.entries.find((e) => e.playerId === playerId(r.bob));
      expect(bobEntry).toMatchObject({ answer: null, group: null, schooled: true });
    },
  );
});

async function revealPhaseRoom(phase: "revealed" | "ended", stored: boolean) {
  const env = setup();
  const { roomId, host } = await newRoom(env);
  const ann = await join(env, roomId, "Ann");
  env.clock.now = T0 + 10;
  const bob = await join(env, roomId, "Bob");
  const last = phase === "ended" ? 1 : 0;
  let reveal: RoundReveal | null = null;
  for (let index = 0; index <= last; index++) {
    await beginRound(env, roomId, index);
    await env.inner.submitAnswer(roomId, index, playerId(bob), "answers-hash-secret-bob", 0);
    await env.inner.submitAnswer(roomId, index, playerId(ann), "answers-hash-secret-ann", 0);
    reveal = {
      roundIndex: index,
      entries: [
        { playerId: playerId(bob), name: "Bob", answer: `Bob shown ${index}`, group: 0, schooled: false },
        { playerId: playerId(ann), name: "Ann", answer: null, group: null, schooled: false },
      ],
    };
    await revealRound(env, roomId, stored || index < last ? reveal : null);
  }
  if (phase === "ended") await swap(env, roomId, endGame);
  expect((await storedDoc(env, roomId)).phase).toBe(phase);
  return { env, roomId, host, ann, bob, reveal: reveal as RoundReveal };
}

describe("getRoomView after a reveal", () => {
  it.each<["revealed" | "ended"]>([["revealed"], ["ended"]])(
    "%s gives the stored reveal and reads no answers",
    async (phase) => {
      const r = await revealPhaseRoom(phase, true);
      const shown = `Bob shown ${r.reveal.roundIndex}`;
      const cases: [Session, string | null][] = [
        [r.host, null],
        [r.ann, null],
        [r.bob, shown],
      ];
      for (const [auth, myAnswer] of cases) {
        const view = await getRoomView(r.env.deps, r.roomId, auth);
        expect(JSON.stringify(view)).not.toContain("answers-hash-secret");
        expect(view.reveal).toEqual(r.reveal);
        expect(view.round?.answeredPlayerIds).toEqual([playerId(r.bob)]);
        expect(view.round?.myAnswer, playerId(auth)).toBe(myAnswer);
      }
      expect(r.env.calls.listAnswers).toBeUndefined();
    },
  );

  it.each<["revealed" | "ended"]>([["revealed"], ["ended"]])(
    "%s with no stored reveal gives internal",
    async (phase) => {
      const r = await revealPhaseRoom(phase, false);
      await expectGameError(getRoomView(r.env.deps, r.roomId, r.host), "internal");
    },
  );
});

const fromLobby: AdvanceRequest = { from: { phase: "lobby", roundIndex: null } };
const fromRevealed = (roundIndex: number): AdvanceRequest => ({ from: { phase: "revealed", roundIndex } });
const wrongHost: Session = { role: "host", token: "not-the-host-token" };

async function lobbyRoom(playerCount: number, env: Env = setup()) {
  const { roomId, host } = await newRoom(env);
  const players: Session[] = [];
  for (let i = 0; i < playerCount; i++) {
    env.clock.now = T0 + i * 10;
    players.push(await join(env, roomId, `P${i}`));
  }
  return { env, roomId, host, players };
}

/** Ann, Bob, then `extraNames` join; the host starts round 0; Late joins after the start. */
async function roundRoom(env: Env = setup(), extraNames: string[] = []) {
  const { roomId, host } = await newRoom(env);
  const ann = await join(env, roomId, "Ann");
  env.clock.now = T0 + 10;
  const bob = await join(env, roomId, "Bob");
  const extra: Session[] = [];
  for (const name of extraNames) {
    env.clock.now += 10;
    extra.push(await join(env, roomId, name));
  }
  env.clock.now += 10;
  await advanceRoom(env.deps, roomId, host, fromLobby);
  const late = await join(env, roomId, "Late");
  const doc = await storedDoc(env, roomId);
  expect(doc.phase).toBe("answering");
  expect(doc.round?.playerIds).not.toContain(playerId(late));
  return { env, roomId, host, ann, bob, extra, late, deadline: doc.round?.deadline ?? Number.NaN };
}
type RoundRoom = Awaited<ReturnType<typeof roundRoom>>;

/** The view of a submit that stored its answer; a suggestion or an unlisted warning fails the test. */
async function storedView(result: Promise<SubmitAnswerResult>): Promise<RoomView> {
  const settled = await result;
  if ("suggestion" in settled) throw new Error(`Expected a stored answer, got the suggestion ${settled.suggestion}`);
  if ("unlisted" in settled) throw new Error("Expected a stored answer, got the unlisted warning");
  return settled;
}
/** Submits `text` confirmed, so an unlisted answer is stored without the warning round trip. */
const answer = (r: RoundRoom, auth: AuthInput, text: string, roundIndex = 0) =>
  storedView(submitAnswer(r.env.deps, r.roomId, auth, { roundIndex, text, confirmUnlisted: true }));
const view = (r: HostRoom, auth: AuthInput) => getRoomView(r.env.deps, r.roomId, auth);
const advance = (r: RoundRoom, req: AdvanceRequest) => advanceRoom(r.env.deps, r.roomId, r.host, req);

/** Ann and Bob answer round 0, which closes it. */
async function revealFirstRound(r: RoundRoom) {
  await answer(r, r.ann, "a0");
  await answer(r, r.bob, "b0");
}

/** Closes round 0, plays round 1 with Ann, Bob, and Late, and ends the game. */
async function playToEnd(r: RoundRoom) {
  await revealFirstRound(r);
  await advance(r, fromRevealed(0));
  for (const s of [r.ann, r.bob, r.late]) await answer(r, s, `${playerId(s)} 1`, 1);
  await advance(r, fromRevealed(1));
}
const storeAnswer = (r: RoundRoom, id: string, text: string, roundIndex = 0) =>
  r.env.inner.submitAnswer(r.roomId, roundIndex, id, text, 0);
const pastGrace = (r: RoundRoom) => {
  r.env.clock.now = r.deadline + ROUND_GRACE_MS;
};

/** What computeReveal gives for the current round's stored answers, round players, and prompt. */
async function expectedReveal(r: RoundRoom, computeRoomId = r.roomId): Promise<RoundReveal> {
  const round = (await storedDoc(r.env, r.roomId)).round;
  if (round === null) throw new Error("the room has no round");
  const players = (await r.env.inner.listPlayers(r.roomId)).filter((p) => round.playerIds.includes(p.playerId));
  const roundPrompt = await r.env.inner.getPrompt(r.roomId, round.index);
  if (roundPrompt === null) throw new Error(`no prompt ${round.index}`);
  const answers = await r.env.inner.listAnswers(r.roomId, round.index);
  return computeReveal({ roomId: computeRoomId, roundIndex: round.index, prompt: roundPrompt, players, answers });
}

async function snapshot(r: HostRoom) {
  const doc = await storedDoc(r.env, r.roomId);
  return { doc, reveal: await r.env.inner.getReveal(r.roomId, doc.round?.index ?? 0) };
}

function settledCodes(results: PromiseSettledResult<unknown>[]) {
  return results.map((x) => (x.status === "fulfilled" ? "ok" : (x.reason as GameError).code)).sort();
}

describe("submitAnswer ordering", () => {
  it.each<[string, ErrorCode, (r: RoundRoom) => [string, AuthInput, SubmitAnswerRequest], GamePhase]>([
    ["no session with a wrong round index", "unauthorized", (r) => [r.roomId, null, { roundIndex: 5, text: "x" }], "answering"],
    [
      "a wrong token with a wrong round index",
      "unauthorized",
      (r) => [r.roomId, { role: "player", playerId: playerId(r.ann), token: r.host.token }, { roundIndex: 5, text: "x" }],
      "answering",
    ],
    ["an unknown room with no session", "room_not_found", () => ["abcdefghjk", null, { roundIndex: 5, text: "x" }], "answering"],
    [
      "the host session past the deadline with an empty text",
      "not_in_round",
      (r) => {
        pastGrace(r);
        return [r.roomId, r.host, { roundIndex: 0, text: "?!" }];
      },
      "answering",
    ],
    [
      "a mid-round joiner past the deadline with an empty text",
      "not_in_round",
      (r) => {
        pastGrace(r);
        return [r.roomId, r.late, { roundIndex: 0, text: "?!" }];
      },
      "answering",
    ],
    ["a mid-round joiner with another round index", "round_closed", (r) => [r.roomId, r.late, { roundIndex: 1, text: "x" }], "answering"],
    [
      "an empty text past the deadline",
      "round_closed",
      (r) => {
        pastGrace(r);
        return [r.roomId, r.ann, { roundIndex: 0, text: "?!" }];
      },
      "revealed",
    ],
  ])("%s gives %s", async (_name, code, pick, phaseAfter) => {
    const r = await roundRoom();
    const [roomId, auth, req] = pick(r);
    await expectGameError(submitAnswer(r.env.deps, roomId, auth, req), code);
    expect((await storedDoc(r.env, r.roomId)).phase).toBe(phaseAfter);
  });

  it.each<[GamePhase, () => Promise<[GameDeps, string, Session, number]>]>([
    [
      "lobby",
      async () => {
        const l = await lobbyRoom(2);
        return [l.env.deps, l.roomId, l.players[0], 0];
      },
    ],
    [
      "revealed",
      async () => {
        const r = await roundRoom();
        await revealFirstRound(r);
        return [r.env.deps, r.roomId, r.ann, 0];
      },
    ],
    [
      "ended",
      async () => {
        const r = await roundRoom();
        await playToEnd(r);
        return [r.env.deps, r.roomId, r.ann, 1];
      },
    ],
  ])("gives round_closed in %s for the current round index", async (phase, prepare) => {
    const [deps, roomId, auth, roundIndex] = await prepare();
    expect((await deps.store.getRoom(roomId))?.phase).toBe(phase);
    await expectGameError(submitAnswer(deps, roomId, auth, { roundIndex, text: "?!" }), "round_closed");
  });

  it("gives answer_empty for a text with no letters or digits, stores nothing, and still takes an answer", async () => {
    const r = await roundRoom();
    await expectGameError(answer(r, r.ann, "?!"), "answer_empty");
    expect(await r.env.inner.listAnswers(r.roomId, 0)).toEqual({});

    expect((await answer(r, r.ann, "Utah")).round?.myAnswer).toBe("Utah");
  });

  it("gives already_answered to a second submit and keeps the first text", async () => {
    const r = await roundRoom();
    await answer(r, r.ann, "Utah");
    await expectGameError(answer(r, r.ann, "Ohio"), "already_answered");
    expect(await r.env.inner.listAnswers(r.roomId, 0)).toEqual({ [playerId(r.ann)]: "Utah" });
  });

  it.each<[number, ErrorCode | null, GamePhase]>([
    [-1, null, "answering"],
    [0, "round_closed", "revealed"],
  ])("a submit %i ms from deadline + grace gives %s and leaves the room %s", async (offset, code, phase) => {
    const r = await roundRoom();
    r.env.clock.now = r.deadline + ROUND_GRACE_MS + offset;
    const attempt = answer(r, r.ann, "Utah");
    if (code === null) expect((await attempt).round?.myAnswer).toBe("Utah");
    else await expectGameError(attempt, code);
    expect((await storedDoc(r.env, r.roomId)).phase).toBe(phase);
  });
});

describe("submitAnswer results", () => {
  it("stores and reveals the text trimmed with inner whitespace collapsed", async () => {
    const r = await roundRoom();
    const annId = playerId(r.ann);

    const own = await answer(r, r.ann, "  Deep \t  Dish  ");

    expect(await r.env.inner.listAnswers(r.roomId, 0)).toEqual({ [annId]: "Deep Dish" });
    expect(own.round?.myAnswer).toBe("Deep Dish");
    expect(own.round?.answeredPlayerIds).toEqual([annId]);
    const closed = await answer(r, r.bob, "Ohio");
    expect(closed.reveal?.entries.find((e) => e.playerId === annId)?.answer).toBe("Deep Dish");
  });

  it("gives one of two concurrent submits by one player success and the other already_answered", async () => {
    const r = await roundRoom();
    const results = await Promise.allSettled([answer(r, r.ann, "Utah"), answer(r, r.ann, "Ohio")]);
    expect(settledCodes(results)).toEqual(["already_answered", "ok"]);
  });
});

describe("submitAnswer correction", () => {
  const dragonBall: Prompt = {
    text: "Name a Dragon Ball character",
    answers: [{ text: "Krillin", aliases: ["Kuririn"] }, { text: "Goku", aliases: ["Kakarot"] }],
  };

  /** A started round whose every prompt is `served.prompt`; set it to null to make the prompt missing. */
  async function correctionRoom(promptServed: Prompt | null = dragonBall) {
    const served = { prompt: promptServed };
    const r = await roundRoom(setup(() => ({ getPrompt: async () => served.prompt })));
    return { ...r, served };
  }
  type CorrectionRoom = Awaited<ReturnType<typeof correctionRoom>>;
  const submit = (r: RoundRoom, auth: AuthInput, text: string, roundIndex = 0) =>
    submitAnswer(r.env.deps, r.roomId, auth, { roundIndex, text });
  /** The result, or the error code it rejects with, so a wrong outcome fails the assertion instead of throwing. */
  const outcome = (result: Promise<SubmitAnswerResult>) =>
    result.then(
      (value) => value,
      (err: unknown) => (err instanceof GameError ? err.code : err),
    );
  /** A stored view's own answer; any other outcome as is. */
  const myAnswerOf = (result: unknown) =>
    typeof result === "object" && result !== null && "round" in result ? (result as RoomView).round?.myAnswer : result;
  const STORE_OR_FINALIZE_CALLS = ["submitAnswer", "listAnsweredIds", "closeRound", "putReveal", "swapRoom"];
  const storeOrFinalizeCalls = (r: RoundRoom) => STORE_OR_FINALIZE_CALLS.map((name) => r.env.calls[name] ?? 0);

  it("returns the suggestion for a close answer, stores nothing, and does not close the round on the last answer", async () => {
    const r = await correctionRoom();
    await answer(r, r.ann, "Yamcha");
    const before = storeOrFinalizeCalls(r);

    expect(await submit(r, r.bob, "krillion")).toEqual({ suggestion: "Krillin" });

    const after = {
      calls: storeOrFinalizeCalls(r),
      answers: await r.env.inner.listAnswers(r.roomId, 0),
      phase: (await storedDoc(r.env, r.roomId)).phase,
      answeredPlayerIds: (await view(r, r.host)).round?.answeredPlayerIds,
    };
    expect(after).toEqual({
      calls: before,
      answers: { [playerId(r.ann)]: "Yamcha" },
      phase: "answering",
      answeredPlayerIds: [playerId(r.ann)],
    });
  });

  it("gives the same suggestion to a repeated text, then stores the entry name sent next", async () => {
    const r = await correctionRoom();
    const repeated = [await outcome(submit(r, r.ann, "krillion")), await outcome(submit(r, r.ann, "krillion"))];
    expect({ repeated, answers: await r.env.inner.listAnswers(r.roomId, 0) }).toEqual({
      repeated: [{ suggestion: "Krillin" }, { suggestion: "Krillin" }],
      answers: {},
    });

    const stored = await outcome(submit(r, r.ann, "Krillin"));

    expect({ myAnswer: myAnswerOf(stored), answers: await r.env.inner.listAnswers(r.roomId, 0) }).toEqual({
      myAnswer: "Krillin",
      answers: { [playerId(r.ann)]: "Krillin" },
    });
  });

  it("returns only the unlisted warning for a text matching no form, stores nothing, and does not close the round on the last answer", async () => {
    const r = await correctionRoom();
    await answer(r, r.ann, "Yamcha");
    const before = storeOrFinalizeCalls(r);

    const warned = await submit(r, r.bob, "Vegeta");

    const after = {
      calls: storeOrFinalizeCalls(r),
      answers: await r.env.inner.listAnswers(r.roomId, 0),
      phase: (await storedDoc(r.env, r.roomId)).phase,
    };
    expect({ warned, after }).toEqual({
      warned: { unlisted: true },
      after: { calls: before, answers: { [playerId(r.ann)]: "Yamcha" }, phase: "answering" },
    });
  });

  it("stores the warned text when it is sent again with confirmUnlisted, closing the round on the last answer", async () => {
    const r = await correctionRoom();
    await answer(r, r.ann, "Yamcha");
    expect(await submit(r, r.bob, "Vegeta")).toEqual({ unlisted: true });

    const stored = await storedView(
      submitAnswer(r.env.deps, r.roomId, r.bob, { roundIndex: 0, text: "Vegeta", confirmUnlisted: true }),
    );

    expect({ phase: stored.phase, answers: await r.env.inner.listAnswers(r.roomId, 0) }).toEqual({
      phase: "revealed",
      answers: { [playerId(r.ann)]: "Yamcha", [playerId(r.bob)]: "Vegeta" },
    });
  });

  it.each<[string, string, unknown]>([
    ["an alias", "Kakarot", { suggestion: "Goku" }],
    ["a close text", "krillion", { suggestion: "Krillin" }],
  ])("gives %s its suggestion even with confirmUnlisted", async (_name, text, expected) => {
    const r = await correctionRoom();
    expect(await submitAnswer(r.env.deps, r.roomId, r.ann, { roundIndex: 0, text, confirmUnlisted: true })).toEqual(expected);
  });

  it("checks an edited text again from scratch", async () => {
    const r = await correctionRoom();
    const results = [];
    for (const text of ["krillion", "Kakarot", "Yamcha"]) results.push(myAnswerOf(await outcome(submit(r, r.ann, text))));
    expect(results).toEqual([{ suggestion: "Krillin" }, { suggestion: "Goku" }, { unlisted: true }]);
  });

  it.each<[string, Prompt, string, boolean]>([
    ["a prompt with no entries", { text: "Name anything", answers: [] }, "krillion", false],
    ["a prompt whose entries all normalize to empty", { text: "Name anything", answers: [{ text: "?!" }] }, "Yamcha", false],
    ["a listed entry name", dragonBall, "krillin", false],
    ["a confirmed text close to no form", dragonBall, "Yamcha", true],
  ])("stores as typed for %s", async (_name, prompt, text, confirmUnlisted) => {
    const r = await correctionRoom(prompt);
    const stored = await outcome(submitAnswer(r.env.deps, r.roomId, r.ann, { roundIndex: 0, text, confirmUnlisted }));
    expect({ myAnswer: myAnswerOf(stored), answers: await r.env.inner.listAnswers(r.roomId, 0) }).toEqual({
      myAnswer: text,
      answers: { [playerId(r.ann)]: text },
    });
  });

  it.each<[string, ErrorCode, (r: CorrectionRoom) => [AuthInput, string, number]]>([
    ["a wrong round index", "round_closed", (r) => [r.ann, "krillion", 1]],
    ["the host", "not_in_round", (r) => [r.host, "krillion", 0]],
    ["a mid-round joiner", "not_in_round", (r) => [r.late, "krillion", 0]],
    [
      "past the deadline",
      "round_closed",
      (r) => {
        pastGrace(r);
        return [r.ann, "krillion", 0];
      },
    ],
    [
      "no letters or digits with the prompt missing",
      "answer_empty",
      (r) => {
        r.served.prompt = null;
        return [r.ann, "?!", 0];
      },
    ],
  ])("%s gives %s before the prompt is checked", async (_name, code, pick) => {
    const r = await correctionRoom();
    const [auth, text, roundIndex] = pick(r);
    await expectGameError(submit(r, auth, text, roundIndex), code);
  });

  it("gives a player who already answered the suggestion, then already_answered for the entry name", async () => {
    const r = await correctionRoom();
    await answer(r, r.ann, "Yamcha");

    const results = [await outcome(submit(r, r.ann, "krillion")), await outcome(submit(r, r.ann, "Krillin"))];
    expect(results).toEqual([{ suggestion: "Krillin" }, "already_answered"]);
  });

  it.each([["krillion"], ["Yamcha"]])("gives internal for %s when the prompt is missing", async (text) => {
    const r = await correctionRoom();
    r.served.prompt = null;
    await expectGameError(submit(r, r.ann, text), "internal");
  });

  it("reveals one entry name in a suggestion and no accepted answer in a stored view", async () => {
    const r = await correctionRoom();
    const others = ["Kuririn", "Goku", "Kakarot"];

    const suggestion = await submit(r, r.ann, "krillion");
    const suggestionBody = JSON.stringify(suggestion);
    for (const form of others) expect(suggestionBody).not.toContain(form);
    expect(suggestion).toEqual({ suggestion: "Krillin" });

    const stored = await answer(r, r.ann, "Yamcha");
    expect(stored.round?.prompt).toBe(dragonBall.text);
    const viewBody = JSON.stringify(stored);
    for (const form of ["Krillin", ...others]) expect(viewBody).not.toContain(form);
  });
});

describe("closing a round", () => {
  it("closes on the last round player's submit without waiting for the host or a mid-round joiner", async () => {
    const r = await roundRoom();
    expect((await answer(r, r.ann, "Utah")).phase).toBe("answering");

    const last = await answer(r, r.bob, "Ohio");

    expect(last.phase).toBe("revealed");
    expect(last.reveal?.entries.map((e) => e.playerId)).toEqual([playerId(r.ann), playerId(r.bob)]);
  });

  it.each<[string, (r: RoundRoom) => string]>([
    ["the host", () => HOST_AUTH_ID],
    ["a mid-round joiner", (r) => playerId(r.late)],
  ])("does not count a stray answer stored for %s", async (_name, strayId) => {
    const r = await roundRoom();
    await answer(r, r.ann, "Utah");
    expect(await storeAnswer(r, strayId(r), "stray")).toBe("ok");
    r.env.clock.now = r.deadline + ROUND_GRACE_MS - 1;

    expect((await view(r, r.host)).phase).toBe("answering");

    const closed = await answer(r, r.bob, "Ohio");
    expect(closed.phase).toBe("revealed");
    expect(closed.reveal?.entries.map((e) => e.playerId)).not.toContain(strayId(r));
  });
});

describe("reveal content", () => {
  it("groups answers with computeReveal and its normalization, over round players only", async () => {
    const r = await roundRoom(setup(), ["Cy"]);
    const [cy] = r.extra;
    const rounds: [number, Session[], string[]][] = [
      [0, [r.ann, r.bob, cy], ["New York", "new york", "Texas"]],
      [1, [r.ann, r.bob, r.late, cy], ["The Beatles", "beatles", "Queen", "Glasses"]],
    ];

    for (const [index, sessions, texts] of rounds) {
      if (index > 0) await advance(r, fromRevealed(index - 1));
      for (const [i, s] of sessions.entries()) await answer(r, s, texts[i], index);

      const { doc, reveal } = await snapshot(r);
      expect(doc.phase).toBe("revealed");
      expect(reveal).toEqual(await expectedReveal(r));
      expect(reveal?.entries.filter((e) => e.schooled).map((e) => e.playerId)).toEqual([playerId(r.ann), playerId(r.bob)]);
      expect(reveal?.entries.find((e) => e.playerId === playerId(cy))).toMatchObject({ answer: texts.at(-1), schooled: false });
    }
  });
});

describe("reveal phrases", () => {
  const ROOM_A = "k3m7pq2xya";
  const ROOM_B = "k3m7pq2xyb";

  async function closedRoom(roomId: string) {
    nextRoomIds.queue.push(roomId);
    const r = await roundRoom();
    expect(r.roomId).toBe(roomId);
    await answer(r, r.ann, "Pizza");
    await answer(r, r.bob, "pizza");
    return r;
  }

  const phrasesOf = (reveal: RoundReveal | null) => reveal?.entries.map((e) => e.phrase);

  it("passes the room's own id to computeReveal", async () => {
    const a = await closedRoom(ROOM_A);
    const b = await closedRoom(ROOM_B);

    const asRoom = async (r: RoundRoom, roomId: string) => phrasesOf(await expectedReveal(r, roomId));
    expect(await asRoom(a, ROOM_A)).not.toEqual(await asRoom(a, ROOM_B));

    const storedA = (await snapshot(a)).reveal;
    const storedB = (await snapshot(b)).reveal;
    expect(phrasesOf(storedA)).toEqual(await asRoom(a, ROOM_A));
    expect(phrasesOf(storedB)).toEqual(await asRoom(b, ROOM_B));
    expect(phrasesOf(storedA)).not.toEqual(phrasesOf(storedB));
  });

  it("gives the host and a player the same stored phrases on every read, without recomputing", async () => {
    const r = await closedRoom(ROOM_A);
    const listed = r.env.calls.listAnswers;
    const stored = (await snapshot(r)).reveal;
    expect(stored?.entries.every((e) => typeof e.phrase === "string")).toBe(true);

    for (const auth of [r.host, r.ann, r.host, r.bob, r.ann]) {
      expect(phrasesOf((await view(r, auth)).reveal)).toEqual(phrasesOf(stored));
    }
    expect(r.env.calls.listAnswers).toBe(listed);
  });
});

describe("answers after the close", () => {
  it("closes the round before reading answers, so a write right after the read is rejected", async () => {
    const late = { armed: false, writerId: "", result: "" };
    const env = setup((inner) => ({
      listAnswers: async (roomId, roundIndex) => {
        const answers = await inner.listAnswers(roomId, roundIndex);
        if (late.armed) {
          late.armed = false;
          late.result = await inner.submitAnswer(roomId, roundIndex, late.writerId, "Ohio", 0);
        }
        return answers;
      },
    }));
    const r = await roundRoom(env);
    await answer(r, r.ann, "Utah");
    pastGrace(r);
    Object.assign(late, { armed: true, writerId: playerId(r.bob) });

    expect((await view(r, r.host)).phase).toBe("revealed");

    expect(late.result).toBe("round_closed");
    await expectGameError(answer(r, r.bob, "Ohio"), "round_closed");
  });

  it("runs the finalize step when the store reports the round closed during a submit", async () => {
    let armed = false;
    let deadline = 0;
    const env = setup((inner) => ({
      submitAnswer: async (roomId, roundIndex, id, text, expiresAt) => {
        if (armed) {
          armed = false;
          await inner.closeRound(roomId, roundIndex, expiresAt);
          env.clock.now = deadline + ROUND_GRACE_MS;
        }
        return inner.submitAnswer(roomId, roundIndex, id, text, expiresAt);
      },
    }));
    const r = await roundRoom(env);
    deadline = r.deadline;
    await answer(r, r.ann, "Utah");
    armed = true;

    await expectGameError(answer(r, r.bob, "Ohio"), "round_closed");

    expect((await storedDoc(r.env, r.roomId)).phase).toBe("revealed");
  });
});

describe("finalize step idempotence", () => {
  it("converges concurrent requests on one stored reveal and one swap", async () => {
    // The views start right after the last answer lands, so each one meets a due round.
    let startViews: (() => void) | null = null;
    const views: Promise<RoomView>[] = [];
    const env = setup((inner) => ({
      submitAnswer: async (...args) => {
        const result = await inner.submitAnswer(...args);
        startViews?.();
        startViews = null;
        return result;
      },
    }));
    const r = await roundRoom(env);
    await answer(r, r.ann, "Utah");
    const before = await storedDoc(r.env, r.roomId);
    startViews = () => {
      for (const auth of [r.host, r.ann, r.bob, r.late]) views.push(view(r, auth));
    };

    const submitted = await Promise.allSettled([answer(r, r.bob, "Ohio")]);
    const results = [...submitted, ...(await Promise.allSettled(views))];
    expect(results).toHaveLength(5);

    const stored = await r.env.inner.getReveal(r.roomId, 0);
    expect(stored?.roundIndex).toBe(0);
    for (const result of results) {
      expect(result.status).toBe("fulfilled");
      const v = result.status === "fulfilled" ? result.value : null;
      expect(v?.phase).toBe("revealed");
      expect(v?.reveal).toEqual(stored);
    }
    expect(await storedDoc(r.env, r.roomId)).toEqual({ ...before, phase: "revealed", version: before.version + 1 });
  });

  it("stops without a second swap when another writer won the swap", async () => {
    let armed = false;
    const env = setup((inner) => ({
      swapRoom: async (roomId, expected, next) => {
        if (!armed) return inner.swapRoom(roomId, expected, next);
        armed = false;
        expect(await inner.swapRoom(roomId, expected, next)).toBe(true);
        return false;
      },
    }));
    const r = await roundRoom(env);
    await answer(r, r.ann, "Utah");
    pastGrace(r);
    const swapsBefore = env.calls.swapRoom;
    armed = true;

    const closed = await view(r, r.host);

    expect(env.calls.swapRoom - swapsBefore).toBe(1);
    expect(closed.phase).toBe("revealed");
    expect(closed.reveal?.roundIndex).toBe(0);
  });

  it("changes nothing and reads no answers on views after the close", async () => {
    const r = await roundRoom();
    await answer(r, r.ann, "Utah");
    await answer(r, r.bob, "Ohio");
    const before = await snapshot(r);
    expect(before.reveal?.roundIndex).toBe(0);
    const listAnswersBefore = r.env.calls.listAnswers;

    for (const auth of [r.host, r.ann, r.late]) expect((await view(r, auth)).reveal).toEqual(before.reveal);

    expect(await snapshot(r)).toEqual(before);
    expect(r.env.calls.listAnswers).toBe(listAnswersBefore);
  });

  it("returns an answering view after 3 lost swaps, and the next view closes the round", async () => {
    let losing = false;
    const env = setup((inner) => ({
      swapRoom: async (roomId, expected, next) => (losing ? false : inner.swapRoom(roomId, expected, next)),
    }));
    const r = await roundRoom(env);
    await answer(r, r.ann, "Utah");
    pastGrace(r);
    const swapsBefore = env.calls.swapRoom;
    losing = true;

    expect((await view(r, r.host)).phase).toBe("answering");
    expect(env.calls.swapRoom - swapsBefore).toBe(3);

    losing = false;
    expect((await view(r, r.host)).phase).toBe("revealed");
  });

  it("recovers from a crash right after putReveal with the reveal of the stored answers", async () => {
    let crash = false;
    const env = setup((inner) => ({
      putReveal: async (roomId, reveal, expiresAt) => {
        const stored = await inner.putReveal(roomId, reveal, expiresAt);
        if (crash) {
          crash = false;
          throw new Error("crash after putReveal");
        }
        return stored;
      },
    }));
    const r = await roundRoom(env);
    await answer(r, r.ann, "Utah");
    pastGrace(r);
    crash = true;

    await expect(view(r, r.host)).rejects.toThrow("crash after putReveal");
    expect((await storedDoc(env, r.roomId)).phase).toBe("answering");

    const recovered = await view(r, r.bob);
    expect(recovered.phase).toBe("revealed");
    expect(recovered.reveal).toEqual(await expectedReveal(r));
  });

  it("shows the reveal putReveal returns, not the one it computed", async () => {
    const otherWriters = (reveal: RoundReveal): RoundReveal => ({
      ...reveal,
      entries: reveal.entries.map((e) => ({ ...e, name: `${e.name} by another writer` })),
    });
    const env = setup((inner) => ({
      putReveal: async (roomId, reveal, expiresAt) => {
        await inner.putReveal(roomId, otherWriters(reveal), expiresAt);
        return inner.putReveal(roomId, reveal, expiresAt);
      },
    }));
    const r = await roundRoom(env);
    await answer(r, r.ann, "Utah");

    const closed = await answer(r, r.bob, "Ohio");

    expect(closed.reveal).toEqual(otherWriters(await expectedReveal(r)));
  });
});

function setupVanishing() {
  const state = { armed: false, lost: false };
  const env = setup((inner) => ({
    swapRoom: async (roomId, expected, next) => {
      if (!state.armed) return inner.swapRoom(roomId, expected, next);
      state.lost = true;
      return false;
    },
    getRoom: async (roomId) => (state.lost ? null : inner.getRoom(roomId)),
  }));
  return { env, state };
}

describe("a room gone after a lost swap", () => {
  it("gives room_not_found from the finalize step", async () => {
    const { env, state } = setupVanishing();
    const r = await roundRoom(env);
    pastGrace(r);
    state.armed = true;
    await expectGameError(view(r, r.host), "room_not_found");
  });

  it("gives room_not_found from advanceRoom", async () => {
    const { env, state } = setupVanishing();
    const l = await lobbyRoom(2, env);
    state.armed = true;
    await expectGameError(advanceRoom(l.env.deps, l.roomId, l.host, fromLobby), "room_not_found");
  });
});

describe("auth and role checks on a round due to close", () => {
  it.each<[string, ErrorCode, (r: RoundRoom) => Promise<unknown>]>([
    ["a player's advance", "not_host", (r) => advanceRoom(r.env.deps, r.roomId, r.ann, fromRevealed(0))],
    ["a view with no session", "unauthorized", (r) => view(r, null)],
    ["a view with a wrong token", "unauthorized", (r) => view(r, wrongHost)],
    ["an advance with no session", "unauthorized", (r) => advanceRoom(r.env.deps, r.roomId, null, fromRevealed(0))],
    ["an advance with a wrong token", "unauthorized", (r) => advanceRoom(r.env.deps, r.roomId, wrongHost, fromRevealed(0))],
    ["the host's submit", "not_in_round", (r) => answer(r, r.host, "Utah")],
  ])("%s gives %s and leaves the doc and the reveal unchanged", async (_name, code, call) => {
    const r = await roundRoom();
    for (const s of [r.ann, r.bob]) await storeAnswer(r, playerId(s), `${playerId(s)} text`);
    const before = await snapshot(r);
    expect(await r.env.inner.listAnsweredIds(r.roomId, 0)).toHaveLength(before.doc.round?.playerIds.length ?? -1);
    expect(before.reveal).toBeNull();

    await expectGameError(call(r), code);

    expect(await snapshot(r)).toEqual(before);
  });
});

describe("answering views from submitAnswer and advanceRoom", () => {
  it("submitAnswer's view carries answered ids and only the submitter's own text", async () => {
    const r = await roundRoom(setup(), ["Cy"]);
    const [cy] = r.extra;
    await answer(r, cy, "cy-secret-answer");

    const own = await answer(r, r.ann, "ann-own-answer");

    expect(own.phase).toBe("answering");
    expect(JSON.stringify(own)).not.toContain("cy-secret-answer");
    expect(own.round?.myAnswer).toBe("ann-own-answer");
    expect(own.round?.answeredPlayerIds).toEqual([playerId(r.ann), playerId(cy)]);
  });

  it("advanceRoom's view of a new round lists the ids of answers already stored for it", async () => {
    const l = await lobbyRoom(2);
    const [first] = l.players;
    await l.env.inner.submitAnswer(l.roomId, 0, playerId(first), "early-secret-answer", 0);

    const started = await advanceRoom(l.env.deps, l.roomId, l.host, fromLobby);

    expect(started.round?.answeredPlayerIds).toEqual([playerId(first)]);
  });
});

describe("advanceRoom ordering", () => {
  it.each<[string, ErrorCode, (l: Awaited<ReturnType<typeof lobbyRoom>>) => [string, AuthInput, AdvanceRequest]]>([
    ["a player session with a stale from", "not_host", (l) => [l.roomId, l.players[0], fromRevealed(3)]],
    ["a player session from the lobby", "not_host", (l) => [l.roomId, l.players[0], fromLobby]],
    ["no session with a stale from", "unauthorized", (l) => [l.roomId, null, fromRevealed(3)]],
    ["an unknown room with no session", "room_not_found", () => ["abcdefghjk", null, fromLobby]],
    ["a revealed from in the lobby", "stale_state", (l) => [l.roomId, l.host, fromRevealed(0)]],
  ])("%s gives %s and leaves the lobby", async (_name, code, pick) => {
    const l = await lobbyRoom(2);
    const [roomId, auth, req] = pick(l);
    await expectGameError(advanceRoom(l.env.deps, roomId, auth, req), code);
    expect(await storedDoc(l.env, l.roomId)).toMatchObject({ phase: "lobby", version: 1 });
  });

  it.each<[string, (r: RoundRoom) => Promise<AdvanceRequest>]>([
    ["a repeat of an advance from the lobby", async () => fromLobby],
    [
      "a repeat of an advance from a reveal",
      async (r) => {
        await revealFirstRound(r);
        await advance(r, fromRevealed(0));
        return fromRevealed(0);
      },
    ],
    [
      "a revealed from with the wrong round index",
      async (r) => {
        await revealFirstRound(r);
        return fromRevealed(1);
      },
    ],
    [
      "any from once the game ended",
      async (r) => {
        await playToEnd(r);
        return fromRevealed(1);
      },
    ],
  ])("%s gives stale_state", async (_name, prepare) => {
    const r = await roundRoom();
    const req = await prepare(r);
    const before = await snapshot(r);
    await expectGameError(advance(r, req), "stale_state");
    expect(await snapshot(r)).toEqual(before);
  });

  it("needs MIN_PLAYERS_TO_START players, not counting the host, then starts round 0", async () => {
    const l = await lobbyRoom(MIN_PLAYERS_TO_START - 1);
    await expectGameError(advanceRoom(l.env.deps, l.roomId, l.host, fromLobby), "not_enough_players");
    expect(await storedDoc(l.env, l.roomId)).toMatchObject({ phase: "lobby", version: 1 });
    l.env.clock.now = T0 + 500;
    const last = await join(l.env, l.roomId, "Last");
    l.env.clock.now = T0 + 1_000;

    const started = await advanceRoom(l.env.deps, l.roomId, l.host, fromLobby);

    const doc = await storedDoc(l.env, l.roomId);
    expect(doc.round).toEqual({
      index: 0,
      prompt: prompt.text,
      startedAt: T0 + 1_000,
      deadline: T0 + 1_000 + createReq.timerSeconds * 1000,
      playerIds: [...l.players, last].map(playerId),
    });
    expect(started.round?.prompt).toBe(prompt.text);
  });

  it("plays each prompt in order, then ends keeping the last round and its reveal", async () => {
    const r = await roundRoom();
    await revealFirstRound(r);
    const { version } = await storedDoc(r.env, r.roomId);
    r.env.clock.now += 1_000;
    const mid = await join(r.env, r.roomId, "Mid");

    const next = await advance(r, fromRevealed(0));

    const doc = await storedDoc(r.env, r.roomId);
    expect(doc.version).toBe(version + 1);
    expect(next.round).toMatchObject({ index: 1, prompt: createReq.prompts[1].text });
    expect(doc.round?.playerIds).toEqual([r.ann, r.bob, r.late, mid].map(playerId));
    for (const s of [r.ann, r.bob, r.late, mid]) await answer(r, s, `${playerId(s)} 1`, 1);
    const lastReveal = await r.env.inner.getReveal(r.roomId, 1);
    expect(lastReveal?.roundIndex).toBe(1);

    const ended = await advance(r, fromRevealed(1));

    expect(ended).toMatchObject({ phase: "ended", round: { index: 1 }, reveal: lastReveal });
    await expectGameError(joinRoom(r.env.deps, r.roomId, { password: "pizza", name: "After" }), "game_ended");
  });
});

describe("advanceRoom on a round due to close", () => {
  it.each<[string, (r: RoundRoom) => Promise<number>, GamePhase]>([
    [
      "every round player answered",
      async (r) => {
        for (const s of [r.ann, r.bob]) await storeAnswer(r, playerId(s), `${playerId(s)} 0`);
        return 0;
      },
      "answering",
    ],
    [
      "the deadline plus grace passed in the last round",
      async (r) => {
        await revealFirstRound(r);
        await advance(r, fromRevealed(0));
        r.env.clock.now = ((await storedDoc(r.env, r.roomId)).round?.deadline ?? 0) + ROUND_GRACE_MS;
        return 1;
      },
      "ended",
    ],
  ])("closes the round first when %s", async (_name, prepare, phaseAfter) => {
    const r = await roundRoom();
    const index = await prepare(r);
    expect((await storedDoc(r.env, r.roomId)).phase).toBe("answering");
    const expected = await expectedReveal(r);

    const advanced = await advance(r, fromRevealed(index));

    expect(advanced.phase).toBe(phaseAfter);
    expect(await r.env.inner.getReveal(r.roomId, index)).toEqual(expected);
  });

  it("lets one of two concurrent advances with the same from win", async () => {
    const l = await lobbyRoom(2);
    const results = await Promise.allSettled([
      advanceRoom(l.env.deps, l.roomId, l.host, fromLobby),
      advanceRoom(l.env.deps, l.roomId, l.host, fromLobby),
    ]);
    expect(settledCodes(results)).toEqual(["ok", "stale_state"]);
  });
});

describe("advanceRoom swap retries", () => {
  function setupLosing(losses: number) {
    const state = { left: 0 };
    const env = setup((inner) => ({
      swapRoom: async (roomId, expected, next) => {
        if (state.left === 0) return inner.swapRoom(roomId, expected, next);
        state.left -= 1;
        return false;
      },
    }));
    return { env, arm: () => (state.left = losses) };
  }

  it("succeeds on the retry after one lost swap", async () => {
    const { env, arm } = setupLosing(1);
    const l = await lobbyRoom(2, env);
    arm();

    const started = await advanceRoom(env.deps, l.roomId, l.host, fromLobby);

    expect(await storedDoc(env, l.roomId)).toMatchObject({ phase: "answering", version: 2 });
    expect(started.phase).toBe("answering");
  });

  it("gives stale_state after 3 lost swaps on a doc that still matches from", async () => {
    const { env, arm } = setupLosing(Number.POSITIVE_INFINITY);
    const l = await lobbyRoom(2, env);
    arm();

    await expectGameError(advanceRoom(env.deps, l.roomId, l.host, fromLobby), "stale_state");

    expect(env.calls.swapRoom).toBe(3);
  });
});

describe("prompt secrecy", () => {
  const promptTexts = createReq.prompts.map((p) => p.text);
  const acceptedTexts = createReq.prompts.flatMap((p) => p.answers.map((a) => a.text));

  it("shows no prompt but the current one and no accepted answer in any view", async () => {
    const l = await lobbyRoom(2);
    const [ann, bob] = l.players;
    const seen = new Set<GamePhase>();
    const check = (v: RoomView) => {
      seen.add(v.phase);
      const serialized = JSON.stringify(v);
      for (const text of promptTexts) {
        if (text !== v.round?.prompt) expect(serialized, v.phase).not.toContain(text);
      }
      for (const text of acceptedTexts) expect(serialized, v.phase).not.toContain(text);
      return v;
    };
    const views = async () => {
      for (const auth of [l.host, ann, bob]) check(await getRoomView(l.env.deps, l.roomId, auth));
    };

    await views();
    for (const [index, req] of [fromLobby, fromRevealed(0)].entries()) {
      expect(check(await advanceRoom(l.env.deps, l.roomId, l.host, req)).round?.prompt).toBe(promptTexts[index]);
      await views();
      for (const s of [ann, bob]) check(await storedView(submitAnswer(l.env.deps, l.roomId, s, { roundIndex: index, text: `${playerId(s)} ${index}`, confirmUnlisted: true })));
      await views();
    }
    check(await advanceRoom(l.env.deps, l.roomId, l.host, fromRevealed(1)));
    await views();

    expect([...seen].sort()).toEqual(["answering", "ended", "lobby", "revealed"]);
  });

  it.each<[string, (l: Awaited<ReturnType<typeof lobbyRoom>>, arm: () => void) => Promise<unknown>]>([
    [
      "the finalize step",
      async (l, arm) => {
        await advanceRoom(l.env.deps, l.roomId, l.host, fromLobby);
        const doc = await storedDoc(l.env, l.roomId);
        l.env.clock.now = (doc.round?.deadline ?? 0) + ROUND_GRACE_MS;
        arm();
        return getRoomView(l.env.deps, l.roomId, l.host);
      },
    ],
    [
      "advanceRoom",
      async (l, arm) => {
        arm();
        return advanceRoom(l.env.deps, l.roomId, l.host, fromLobby);
      },
    ],
  ])("a missing prompt in %s gives internal", async (_name, run) => {
    let missing = false;
    const env = setup((inner) => ({
      getPrompt: async (roomId, index) => (missing ? null : inner.getPrompt(roomId, index)),
    }));
    const l = await lobbyRoom(2, env);
    await expectGameError(
      run(l, () => (missing = true)),
      "internal",
    );
  });
});

describe("store failures", () => {
  it.each<[string, keyof RoomStore, (r: RoundRoom) => Promise<unknown>, (r: RoundRoom) => Promise<RoomView>, GamePhase]>([
    ["submitAnswer", "submitAnswer", async () => {}, (r) => answer(r, r.bob, "Ohio"), "revealed"],
    ["the finalize step", "putReveal", async (r) => pastGrace(r), (r) => view(r, r.host), "revealed"],
    ["advanceRoom", "swapRoom", (r) => answer(r, r.bob, "Ohio"), (r) => advance(r, fromRevealed(0)), "answering"],
  ])("a failure in %s surfaces unchanged and the next request repairs it", async (_name, method, prepare, call, phaseAfter) => {
    const failure = new GameError("store_unavailable", "The store is down.");
    let failing = false;
    const env = setup(
      (inner) =>
        ({
          [method]: async (...args: unknown[]) => {
            if (failing) throw failure;
            return (inner[method] as (...a: unknown[]) => Promise<unknown>)(...args);
          },
        }) as Partial<RoomStore>,
    );
    const r = await roundRoom(env);
    await answer(r, r.ann, "Utah");
    await prepare(r);
    const callsBefore = env.calls[method] ?? 0;
    failing = true;

    const err = await call(r).then(
      () => null,
      (e: unknown) => e,
    );

    expect(err).toBe(failure);
    expect(env.calls[method] - callsBefore).toBe(1);
    failing = false;
    expect((await call(r)).phase).toBe(phaseAfter);
  });
});

type HostRoom = { env: Env; roomId: string; host: Session };
const UNKNOWN_PLAYER_ID = "abcdefghjkmn";
const remove = (r: HostRoom, id: string, auth: AuthInput = r.host) =>
  removePlayer(r.env.deps, r.roomId, auth, { playerId: id });
const idsOf = (v: RoomView) => v.players.map((p) => p.playerId);
const ids = (sessions: Session[]) => sessions.map(playerId);

/** Runs `hook.before`, once, ahead of the next swap, so another call's write lands between attempts. */
function setupInterleaved() {
  const hook: { before: (() => Promise<unknown>) | null } = { before: null };
  const env = setup((inner) => ({
    swapRoom: async (roomId, expected, next) => {
      const run = hook.before;
      hook.before = null;
      if (run !== null) await run();
      return inner.swapRoom(roomId, expected, next);
    },
  }));
  return { env, hook };
}

describe("removePlayer by phase", () => {
  type Prepared = { room: HostRoom; target: Session; others: Session[] };
  it.each<[GamePhase, () => Promise<Prepared>]>([
    [
      "lobby",
      async () => {
        const l = await lobbyRoom(3);
        return { room: l, target: l.players[1], others: [l.players[0], l.players[2]] };
      },
    ],
    [
      "answering",
      async () => {
        const r = await roundRoom();
        return { room: r, target: r.bob, others: [r.ann, r.late] };
      },
    ],
    [
      "revealed",
      async () => {
        const r = await roundRoom();
        await revealFirstRound(r);
        return { room: r, target: r.bob, others: [r.ann, r.late] };
      },
    ],
  ])("in %s records the removal, hides the player from every view, and bumps the version once", async (phase, prepare) => {
    const { room, target, others } = await prepare();
    const id = playerId(target);
    const before = await storedDoc(room.env, room.roomId);
    expect(before.phase).toBe(phase);
    expect(idsOf(await getRoomView(room.env.deps, room.roomId, room.host))).toContain(id);

    const hostView = await remove(room, id);

    const after = await storedDoc(room.env, room.roomId);
    expect(after.version).toBe(before.version + 1);
    expect(after.removedPlayerIds).toEqual([id]);
    const views = [hostView];
    for (const s of others) views.push(await getRoomView(room.env.deps, room.roomId, s));
    expect(views.map(idsOf).filter((listed) => listed.includes(id))).toEqual([]);
  });

  it("in revealed keeps the round, and the view shows the reveal seen before", async () => {
    const r = await roundRoom();
    await revealFirstRound(r);
    const before = await snapshot(r);
    const seen = await view(r, r.ann);
    expect(seen.reveal?.entries.map((e) => e.playerId)).toContain(playerId(r.bob));

    const removed = await remove(r, playerId(r.bob));

    expect((await snapshot(r)).doc.round).toEqual(before.doc.round);
    expect(removed.reveal).toEqual(seen.reveal);
  });
});

describe("removePlayer while answering", () => {
  it("drops the player from the round, which closes on the next request once the rest have answered", async () => {
    const r = await roundRoom(setup(), ["Cy"]);
    const [cy] = r.extra;
    await answer(r, r.ann, "Utah");
    await answer(r, cy, "Ohio");
    expect((await view(r, r.host)).phase).toBe("answering");

    await remove(r, playerId(r.bob));

    const next = await view(r, r.ann);
    expect(next.phase).toBe("revealed");
    expect(next.reveal?.entries.map((e) => e.playerId)).toEqual(ids([r.ann, cy]));
  });

  it("leaves out an answer the removed player gave, so it schools no one", async () => {
    const r = await roundRoom(setup(), ["Cy"]);
    const [cy] = r.extra;
    await answer(r, r.bob, "Pizza");
    await answer(r, r.ann, "pizza");
    expect((await view(r, r.host)).round?.answeredPlayerIds).toEqual(ids([r.ann, r.bob]));

    const removed = await remove(r, playerId(r.bob));

    expect(removed.round?.answeredPlayerIds).toEqual([playerId(r.ann)]);
    expect(removed.round?.playerIds).toEqual(ids([r.ann, cy]));
    const closed = await answer(r, cy, "Ohio");
    expect(closed.phase).toBe("revealed");
    expect(closed.reveal?.entries.map((e) => [e.playerId, e.answer, e.schooled])).toEqual([
      [playerId(r.ann), "pizza", false],
      [playerId(cy), "Ohio", false],
    ]);
  });

  it.each<[string, (r: RoundRoom) => Session[], (r: RoundRoom) => Session[]]>([
    ["one player", (r) => [r.ann, r.late], (r) => [r.bob]],
    ["no player", (r) => [r.ann, r.bob, r.late], () => []],
  ])("leaving %s still plays both rounds through their reveals to ended", async (_name, gone, left) => {
    const r = await roundRoom();
    for (const s of gone(r)) await remove(r, playerId(s));

    for (const s of left(r)) await answer(r, s, "r0");
    expect((await view(r, r.host)).phase).toBe("revealed");
    const second = await advance(r, fromRevealed(0));
    expect(second.round?.playerIds).toEqual(ids(left(r)));
    for (const s of left(r)) await answer(r, s, "r1", 1);
    expect((await advance(r, fromRevealed(1))).phase).toBe("ended");
  });

  it.each<[string, (r: RoundRoom) => Promise<void>, string | null]>([
    [
      "every round player answered",
      async (r) => {
        await storeAnswer(r, playerId(r.ann), "Utah");
        await storeAnswer(r, playerId(r.bob), "Ohio");
      },
      "Ohio",
    ],
    [
      "the deadline plus grace passed",
      async (r) => {
        await storeAnswer(r, playerId(r.ann), "Utah");
        pastGrace(r);
      },
      null,
    ],
  ])("on a round already due because %s, reveals the round with the player in it first", async (_name, prepare, bobAnswer) => {
    const r = await roundRoom();
    await prepare(r);

    await remove(r, playerId(r.bob));

    const after = await snapshot(r);
    expect(after.doc.phase).toBe("revealed");
    expect(after.doc.removedPlayerIds).toEqual([playerId(r.bob)]);
    const bobEntry = after.reveal?.entries.find((e) => e.playerId === playerId(r.bob));
    expect(bobEntry).toMatchObject({ answer: bobAnswer, schooled: bobAnswer === null });
  });
});

describe("removePlayer guards", () => {
  it("returns without a swap for a repeat removal", async () => {
    const r = await roundRoom();
    await remove(r, playerId(r.bob));
    const before = await snapshot(r);

    await remove(r, playerId(r.bob));

    expect(await snapshot(r)).toEqual(before);
  });

  /** Removes Late during round 1, then plays that round to the end of the game. */
  async function endWithLateRemoved(r: RoundRoom) {
    await revealFirstRound(r);
    await advance(r, fromRevealed(0));
    await remove(r, playerId(r.late));
    for (const s of [r.ann, r.bob]) await answer(r, s, `${playerId(s)} 1`, 1);
    await advance(r, fromRevealed(1));
  }

  it.each<[string, ErrorCode, (r: RoundRoom) => Promise<[AuthInput, string]>]>([
    ["an id not in the room", "player_not_found", async (r) => [r.host, UNKNOWN_PLAYER_ID]],
    ["a player's token", "not_host", async (r) => [r.ann, playerId(r.bob)]],
    [
      "ended, a player in the room",
      "game_ended",
      async (r) => {
        await playToEnd(r);
        return [r.host, playerId(r.bob)];
      },
    ],
    [
      "ended, an id not in the room",
      "game_ended",
      async (r) => {
        await playToEnd(r);
        return [r.host, UNKNOWN_PLAYER_ID];
      },
    ],
    [
      "ended, a player already removed",
      "game_ended",
      async (r) => {
        await endWithLateRemoved(r);
        expect((await storedDoc(r.env, r.roomId)).removedPlayerIds).toEqual([playerId(r.late)]);
        return [r.host, playerId(r.late)];
      },
    ],
  ])("%s gives %s and writes nothing", async (_name, code, prepare) => {
    const r = await roundRoom();
    const [auth, id] = await prepare(r);
    const before = await snapshot(r);

    await expectGameError(remove(r, id, auth), code);

    expect(await snapshot(r)).toEqual(before);
  });
});

describe("a removed player's token", () => {
  const wrongToken = (r: RoundRoom): Session => ({ role: "player", playerId: playerId(r.bob), token: r.ann.token });

  it.each<[string, ErrorCode, (r: RoundRoom) => Promise<unknown>]>([
    ["state", "player_removed", (r) => view(r, r.bob)],
    ["answer", "player_removed", (r) => answer(r, r.bob, "Utah")],
    ["advance", "player_removed", (r) => advanceRoom(r.env.deps, r.roomId, r.bob, fromRevealed(0))],
    ["remove", "player_removed", (r) => remove(r, playerId(r.ann), r.bob)],
    ["state with a wrong token", "unauthorized", (r) => view(r, wrongToken(r))],
  ])("on %s gives %s", async (_name, code, call) => {
    const r = await roundRoom();
    expect((await view(r, r.bob)).viewer).toMatchObject({ playerId: playerId(r.bob) });
    await remove(r, playerId(r.bob));

    await expectGameError(call(r), code);
  });

  it.each<[string, (r: RoundRoom) => Promise<RoomView>]>([
    ["state", (r) => view(r, r.host)],
    ["remove", (r) => remove(r, playerId(r.bob))],
  ])("never applies to the host on %s, even with the host id in the removed list", async (_name, call) => {
    const r = await roundRoom();
    await swap(r.env, r.roomId, (doc) => ({ ...doc, removedPlayerIds: [HOST_AUTH_ID] }));

    expect((await call(r)).viewer).toEqual({ role: "host" });
  });
});

describe("removePlayer swap retries", () => {
  it("lands two concurrent removals of different players", async () => {
    const { env, hook } = setupInterleaved();
    const r = await roundRoom(env);
    hook.before = () => remove(r, playerId(r.ann));

    await remove(r, playerId(r.bob));

    expect(hook.before).toBeNull();
    expect((await storedDoc(r.env, r.roomId)).removedPlayerIds).toEqual(ids([r.ann, r.bob]));
  });

  it("gives stale_state after as many lost swaps as advance", async () => {
    let losing = false;
    const env = setup((inner) => ({
      swapRoom: async (roomId, expected, next) => (losing ? false : inner.swapRoom(roomId, expected, next)),
    }));
    const r = await roundRoom(env);
    await revealFirstRound(r);
    losing = true;

    let swaps = env.calls.swapRoom;
    await expectGameError(advance(r, fromRevealed(0)), "stale_state");
    const advanceSwaps = env.calls.swapRoom - swaps;
    swaps = env.calls.swapRoom;
    await expectGameError(remove(r, playerId(r.bob)), "stale_state");

    expect(advanceSwaps).toBeGreaterThan(1);
    expect(env.calls.swapRoom - swaps).toBe(advanceSwaps);
  });

  /** Once armed, loses the next `losses` swaps; logs the doc of every swap offered and won since arming. */
  function setupLosingLogged() {
    const state = { left: 0 };
    const offered: RoomDoc[] = [];
    const won: RoomDoc[] = [];
    const env = setup((inner) => ({
      swapRoom: async (roomId, expected, next) => {
        offered.push(next);
        if (state.left > 0) {
          state.left -= 1;
          return false;
        }
        const swapped = await inner.swapRoom(roomId, expected, next);
        if (swapped) won.push(next);
        return swapped;
      },
    }));
    const arm = (losses: number) => {
      state.left = losses;
      offered.length = 0;
      won.length = 0;
    };
    return { env, offered, won, arm };
  }

  /** Round 0 is due because the deadline plus grace passed, with Bob its only player not answered. */
  async function dueWithBobUnanswered(env: Env) {
    const r = await roundRoom(env);
    await storeAnswer(r, playerId(r.ann), "Utah");
    pastGrace(r);
    expect((await storedDoc(env, r.roomId)).round?.playerIds).toEqual(ids([r.ann, r.bob]));
    return r;
  }

  const removalsWhileAnswering = (docs: RoomDoc[], id: string) =>
    docs.filter((d) => d.phase === "answering" && (d.removedPlayerIds ?? []).includes(id));
  const entryOf = (reveal: RoundReveal | null, s: Session) => reveal?.entries.find((e) => e.playerId === playerId(s));

  it("on a due round whose finalize loses all its swaps, closes the round before any removal lands", async () => {
    const { env, won, arm } = setupLosingLogged();
    const r = await dueWithBobUnanswered(env);
    arm(3);

    const result = await remove(r, playerId(r.bob)).catch((e: unknown) => e);

    if (result instanceof Error) await expectGameError(Promise.reject(result), "stale_state");
    expect(removalsWhileAnswering(won, playerId(r.bob))).toEqual([]);
    await view(r, r.host);
    expect(entryOf((await snapshot(r)).reveal, r.bob)).toMatchObject({ answer: null, schooled: true });
    await remove(r, playerId(r.bob));
    expect(await storedDoc(env, r.roomId)).toMatchObject({ phase: "revealed", removedPlayerIds: [playerId(r.bob)] });
  });

  it("on a due round where every swap is lost, gives stale_state without offering the removal while answering", async () => {
    const { env, offered, arm } = setupLosingLogged();
    const r = await dueWithBobUnanswered(env);
    arm(Number.POSITIVE_INFINITY);

    await expectGameError(remove(r, playerId(r.bob)), "stale_state");

    expect(offered.length).toBeGreaterThan(0);
    expect(removalsWhileAnswering(offered, playerId(r.bob))).toEqual([]);
  });

  it("finalizes a round that turned due during a lost swap before retrying the removal", async () => {
    const { env, hook } = setupInterleaved();
    const r = await roundRoom(env, ["Cy"]);
    const [cy] = r.extra;
    await storeAnswer(r, playerId(r.ann), "Utah");
    expect((await view(r, r.host)).phase).toBe("answering");
    hook.before = async () => {
      await remove(r, playerId(cy));
      pastGrace(r);
    };

    await remove(r, playerId(r.bob));

    expect(hook.before).toBeNull();
    const after = await snapshot(r);
    expect(after.doc).toMatchObject({ phase: "revealed", removedPlayerIds: ids([cy, r.bob]) });
    expect(entryOf(after.reveal, r.bob)).toMatchObject({ answer: null, schooled: true });
  });

  it.each<[string, (r: RoundRoom) => Promise<void>, (r: RoundRoom) => Promise<unknown>, ErrorCode | null]>([
    [
      "the game ended",
      async (r) => {
        await revealFirstRound(r);
        await advance(r, fromRevealed(0));
        for (const s of [r.ann, r.bob, r.late]) await answer(r, s, `${playerId(s)} 1`, 1);
      },
      (r) => swap(r.env, r.roomId, endGame),
      "game_ended",
    ],
    ["another call removed the player", async () => {}, (r) => remove(r, playerId(r.bob)), null],
  ])("honors a guard that became true between attempts: %s", async (_name, prepare, between, code) => {
    const { env, hook } = setupInterleaved();
    const r = await roundRoom(env);
    await prepare(r);
    hook.before = () => between(r);

    const result = await remove(r, playerId(r.bob)).catch((e: unknown) => e);

    expect(hook.before).toBeNull();
    if (code === null) expect(idsOf(result as RoomView)).not.toContain(playerId(r.bob));
    else await expectGameError(Promise.reject(result), code);
    const doc = await storedDoc(r.env, r.roomId);
    expect(doc.removedPlayerIds).toEqual(code === null ? [playerId(r.bob)] : undefined);
  });

  it.each<[string, (r: RoundRoom) => Promise<unknown>, (r: RoundRoom) => Promise<unknown>]>([
    ["advance lands first", (r) => advance(r, fromRevealed(0)), (r) => remove(r, playerId(r.bob))],
    ["the removal lands first", (r) => remove(r, playerId(r.bob)), (r) => advance(r, fromRevealed(0))],
  ])("racing with advance from revealed, %s, keeps the player out of the next round", async (_name, first, second) => {
    const { env, hook } = setupInterleaved();
    const r = await roundRoom(env);
    await revealFirstRound(r);
    hook.before = () => first(r);

    await second(r);

    expect(hook.before).toBeNull();
    const doc = await storedDoc(r.env, r.roomId);
    expect(doc).toMatchObject({ phase: "answering", removedPlayerIds: [playerId(r.bob)] });
    expect(doc.round).toMatchObject({ index: 1, playerIds: ids([r.ann, r.late]) });
    expect(idsOf(await view(r, r.host))).toEqual(ids([r.ann, r.late]));
  });
});

describe("rounds and joins after a removal", () => {
  it("starts the next round with the room's players minus the removed ones, in join order", async () => {
    const r = await roundRoom(setup(), ["Cy"]);
    const [cy] = r.extra;
    for (const s of [r.ann, r.bob, cy]) await answer(r, s, `${playerId(s)} 0`);
    r.env.clock.now += 1_000;
    const mid = await join(r.env, r.roomId, "Mid");
    await remove(r, playerId(cy));
    await remove(r, playerId(r.bob));

    const next = await advance(r, fromRevealed(0));

    expect(next.round?.playerIds).toEqual(ids([r.ann, r.late, mid]));
  });

  it.each<[number, ErrorCode | null]>([
    [2, "not_enough_players"],
    [1, null],
  ])("a lobby of 3 with %i removed gives %s on start", async (count, code) => {
    const l = await lobbyRoom(3);
    for (const s of l.players.slice(0, count)) await remove(l, playerId(s));

    const attempt = advanceRoom(l.env.deps, l.roomId, l.host, fromLobby);

    if (code !== null) {
      await expectGameError(attempt, code);
    } else {
      expect((await attempt).round?.playerIds).toEqual(ids(l.players.slice(count)));
    }
  });

  it.each([["the same name", "Bob", "Bob"], ["a differently cased and spaced name", "  bOB ", "bOB"]])(
    "lets a new player take a removed player's name with %s, and the removed token stays removed",
    async (_name, typed, shown) => {
      const r = await roundRoom();
      await revealFirstRound(r);
      await remove(r, playerId(r.bob));

      r.env.clock.now += 1_000;
      const joined = await joinRoom(r.env.deps, r.roomId, { password: "pizza", name: typed });

      await expectGameError(view(r, r.bob), "player_removed");
      const players = (await view(r, r.ann)).players;
      expect(players.map((p) => p.playerId)).toEqual(ids([r.ann, r.late]).concat(joined.playerId));
      expect(players.find((p) => p.playerId === joined.playerId)?.name).toBe(shown);
    },
  );

  it("gives a removed player's name to the first new join only", async () => {
    const r = await roundRoom();
    await revealFirstRound(r);
    await remove(r, playerId(r.bob));

    await joinRoom(r.env.deps, r.roomId, { password: "pizza", name: "Bob" });
    await expectGameError(joinRoom(r.env.deps, r.roomId, { password: "pizza", name: "bob" }), "name_taken");
  });

  it("keeps a removed player out of the next round and lets another name join as a new player", async () => {
    const r = await roundRoom();
    await revealFirstRound(r);
    await remove(r, playerId(r.bob));

    r.env.clock.now += 1_000;
    const bobby = await join(r.env, r.roomId, "Bobby");

    expect(idsOf(await view(r, bobby))).toEqual(ids([r.ann, r.late, bobby]));
    expect((await advance(r, fromRevealed(0))).round?.playerIds).toEqual(ids([r.ann, r.late, bobby]));
  });

  it("treats a doc stored without the removed list as having none", async () => {
    const r = await roundRoom();
    expect(Object.hasOwn(await storedDoc(r.env, r.roomId), "removedPlayerIds")).toBe(false);

    expect(idsOf(await view(r, r.ann))).toEqual(ids([r.ann, r.bob, r.late]));
    await revealFirstRound(r);
    await advance(r, fromRevealed(0));

    await remove(r, playerId(r.late));

    expect((await storedDoc(r.env, r.roomId)).removedPlayerIds).toEqual([playerId(r.late)]);
  });
});

type ReviewRoom = HostRoom & { ann: Session; bob: Session; cy: Session };

/** Ann, Bob, and Cy join, in that order; the host starts round 0. */
async function reviewRoom(env: Env = setup(), prompts: Prompt[] = createReq.prompts): Promise<ReviewRoom> {
  const created = await createRoom(env.deps, { ...createReq, prompts });
  const room: HostRoom = { env, roomId: created.roomId, host: { role: "host", token: created.hostToken } };
  const ann = await join(env, room.roomId, "Ann");
  env.clock.now += 10;
  const bob = await join(env, room.roomId, "Bob");
  env.clock.now += 10;
  const cy = await join(env, room.roomId, "Cy");
  await advanceRoom(env.deps, room.roomId, room.host, fromLobby);
  return { ...room, ann, bob, cy };
}

const reviewAs = (r: HostRoom, op: ReviewOp, roundIndex = 0, auth: AuthInput = r.host) =>
  reviewRound(r.env.deps, r.roomId, auth, { roundIndex, op });
const say = (r: HostRoom, s: Session, text: string, roundIndex = 0) =>
  storedView(submitAnswer(r.env.deps, r.roomId, s, { roundIndex, text, confirmUnlisted: true }));
const advanceFrom = (r: HostRoom, roundIndex: number) => advanceRoom(r.env.deps, r.roomId, r.host, fromRevealed(roundIndex));
const drinksOf = (v: RoomView) => Object.fromEntries(v.players.map((p) => [p.playerId, p.drinks]));
const reject = (s: Session): ReviewOp => ({ type: "reject", playerId: playerId(s) });

/** Ann and Bob say pizza (one schooled group), Cy says tacos (alone); the round is revealed. */
async function pizzaRound(r: ReviewRoom, roundIndex = 0) {
  await say(r, r.ann, "Pizza", roundIndex);
  await say(r, r.bob, "pizza", roundIndex);
  await say(r, r.cy, "Tacos", roundIndex);
  const raw = await r.env.inner.getReveal(r.roomId, roundIndex);
  const entry = (s: Session) => raw?.entries.find((e) => e.playerId === playerId(s));
  const pizza = entry(r.ann)?.group ?? Number.NaN;
  const tacos = entry(r.cy)?.group ?? Number.NaN;
  expect(entry(r.bob)?.group).toBe(pizza);
  expect(tacos).not.toBe(pizza);
  expect(entry(r.cy)?.schooled).toBe(false);
  return { raw: raw as RoundReveal, pizza, tacos };
}

function drinksFor(r: ReviewRoom, ann: number, bob: number, cy: number): Record<string, number> {
  return { [playerId(r.ann)]: ann, [playerId(r.bob)]: bob, [playerId(r.cy)]: cy };
}

describe("reviewRound", () => {
  it("stores the edit with one version bump and shows it to the host and every player", async () => {
    const r = await reviewRoom();
    await pizzaRound(r);
    const before = await storedDoc(r.env, r.roomId);
    expect(before.review).toBeNull();

    const hostView = await reviewAs(r, reject(r.cy));

    const after = await storedDoc(r.env, r.roomId);
    expect(after).toEqual({
      ...before,
      review: { roundIndex: 0, merges: [], rejected: [playerId(r.cy)] },
      version: before.version + 1,
    });
    const cyEntry = hostView.reveal?.entries.find((e) => e.playerId === playerId(r.cy));
    expect(cyEntry).toMatchObject({ answer: "Tacos", group: null, schooled: true, rejected: true });
    for (const s of [r.ann, r.cy]) {
      const seen = await view(r, s);
      expect(seen.reveal).toEqual(hostView.reveal);
      expect(drinksOf(seen)).toEqual(drinksFor(r, 1, 1, 1));
    }
  });

  it.each<[string, ErrorCode, () => Promise<[HostRoom, AuthInput, number]>]>([
    [
      "in the lobby",
      "stale_state",
      async () => {
        const l = await lobbyRoom(2);
        return [l, l.host, 0];
      },
    ],
    [
      "while answering",
      "stale_state",
      async () => {
        const r = await reviewRoom();
        return [r, r.host, 0];
      },
    ],
    [
      "once the game ended",
      "stale_state",
      async () => {
        const r = await reviewRoom();
        await pizzaRound(r);
        await advanceFrom(r, 0);
        await pizzaRound(r, 1);
        await advanceFrom(r, 1);
        return [r, r.host, 1];
      },
    ],
    [
      "in revealed with a stale round index",
      "stale_state",
      async () => {
        const r = await reviewRoom();
        await pizzaRound(r);
        await advanceFrom(r, 0);
        await pizzaRound(r, 1);
        return [r, r.host, 0];
      },
    ],
    [
      "a player's token",
      "not_host",
      async () => {
        const r = await reviewRoom();
        await pizzaRound(r);
        return [r, r.ann, 0];
      },
    ],
  ])("%s gives %s and writes nothing", async (_name, code, prepare) => {
    const [room, auth, roundIndex] = await prepare();
    const before = await snapshot(room);

    // Merging pizza (group 0) and tacos (group 1) is a real change wherever the guard lets it through.
    await expectGameError(reviewAs(room, { type: "merge", groups: [0, 1] }, roundIndex, auth), code);

    expect(await snapshot(room)).toEqual(before);
  });

  it("gives stale_state, not invalid_request, for an invalid edit with a stale round index", async () => {
    const r = await reviewRoom();
    await pizzaRound(r);
    await expectGameError(reviewAs(r, { type: "split", group: 9 }, 1), "stale_state");
  });

  type Groups = { pizza: number; tacos: number };
  it.each<[string, (g: Groups, r: ReviewRoom) => ReviewOp[], (g: Groups, r: ReviewRoom) => ReviewOp]>([
    ["a repeat reject", (_g, r) => [reject(r.cy)], (_g, r) => reject(r.cy)],
    ["a split of an unmerged group with no review yet", () => [], (g) => ({ type: "split", group: g.tacos })],
    [
      "a merge of groups already in one cluster",
      (g) => [{ type: "merge", groups: [g.pizza, g.tacos] }],
      (g) => ({ type: "merge", groups: [g.tacos, g.pizza] }),
    ],
  ])("a no-op edit (%s) returns the current view without a swap", async (_name, earlier, op) => {
    const r = await reviewRoom();
    const groups = await pizzaRound(r);
    for (const edit of earlier(groups, r)) await reviewAs(r, edit);
    const swaps = r.env.calls.swapRoom;

    const v = await reviewAs(r, op(groups, r));

    expect(r.env.calls.swapRoom).toBe(swaps);
    expect(v.reveal).toEqual((await view(r, r.host)).reveal);
  });

  it.each<[string, (pizza: number, r: ReviewRoom) => ReviewOp]>([
    ["a merge with a group that is no raw group", (pizza) => ({ type: "merge", groups: [pizza, 9] })],
    ["a split of a group that is no raw group", () => ({ type: "split", group: 9 })],
    ["a reject of a player not in the reveal", () => ({ type: "reject", playerId: UNKNOWN_PLAYER_ID })],
    ["a reject of a player with no answer", (_pizza, r) => reject(r.cy)],
    ["an unreject of a player not in the reveal", () => ({ type: "unreject", playerId: UNKNOWN_PLAYER_ID })],
  ])("%s gives invalid_request and writes nothing", async (_name, op) => {
    const r = await reviewRoom();
    await say(r, r.ann, "Pizza");
    await say(r, r.bob, "pizza");
    r.env.clock.now = ((await storedDoc(r.env, r.roomId)).round?.deadline ?? 0) + ROUND_GRACE_MS;
    expect((await view(r, r.host)).phase).toBe("revealed");
    await reviewAs(r, reject(r.ann));
    const before = await snapshot(r);
    const pizza = before.reveal?.entries.find((e) => e.playerId === playerId(r.bob))?.group ?? Number.NaN;

    await expectGameError(reviewAs(r, op(pizza, r)), "invalid_request");

    expect(await snapshot(r)).toEqual(before);
  });

  it("closes a round that is due before the guard, so the edit lands on its reveal", async () => {
    const r = await reviewRoom();
    for (const [s, text] of [[r.ann, "Pizza"], [r.bob, "pizza"], [r.cy, "Tacos"]] as const) {
      await r.env.inner.submitAnswer(r.roomId, 0, playerId(s), text, 0);
    }
    expect((await storedDoc(r.env, r.roomId)).phase).toBe("answering");

    const v = await reviewAs(r, reject(r.cy));

    expect(v.phase).toBe("revealed");
    expect((await storedDoc(r.env, r.roomId)).review?.rejected).toEqual([playerId(r.cy)]);
  });
});

describe("reveal merge suggestions", () => {
  /** Ann and Cy give close unlisted answers (raw groups 0 and 2); Bob and Dee give unrelated ones. */
  async function closeRound() {
    const r = await roundRoom(setup(), ["Cy", "Dee"]);
    const [cy, dee] = r.extra;
    await answer(r, r.ann, "Krillion");
    await answer(r, r.bob, "Pizza");
    await answer(r, cy, "Krillin");
    await answer(r, dee, "Sushi");
    const pair = { groups: [0, 2], answers: ["krillion", "krillin"] };
    expect((await r.env.inner.getReveal(r.roomId, 0))?.suggestions).toEqual([pair]);
    return { r, pair };
  }
  const hasSuggestions = (v: RoomView) => v.reveal !== null && "suggestions" in v.reveal;

  it("shows the stored pair to the host only, and drops it once the host merges its two groups", async () => {
    const { r, pair } = await closeRound();

    expect((await view(r, r.host)).reveal?.suggestions).toEqual([pair]);
    expect(hasSuggestions(await view(r, r.ann))).toBe(false);

    await reviewAs(r, { type: "merge", groups: [0, 2] });
    expect(hasSuggestions(await view(r, r.host))).toBe(false);
  });

  it("keeps the pair by raw group numbers after the host merges two other groups", async () => {
    const { r, pair } = await closeRound();

    const merged = await reviewAs(r, { type: "merge", groups: [1, 3] });

    expect(merged.reveal?.entries.some((e) => e.group === 3)).toBe(false);
    expect((await view(r, r.host)).reveal?.suggestions).toEqual([pair]);
  });

  it("gives a host view without suggestions for a reveal stored without them", async () => {
    const r = await revealPhaseRoom("revealed", true);

    const v = await getRoomView(r.env.deps, r.roomId, r.host);

    expect(v.reveal?.entries).toEqual(r.reveal.entries);
    expect(hasSuggestions(v)).toBe(false);
  });
});

describe("reviewRound swap retries", () => {
  it.each<[string, (g: { pizza: number; tacos: number }, r: ReviewRoom) => ReviewOp, (g: { pizza: number; tacos: number }, r: ReviewRoom) => RoomDoc["review"]]>([
    [
      "two different rejects",
      (_g, r) => reject(r.ann),
      (_g, r) => ({ roundIndex: 0, merges: [], rejected: ids([r.ann, r.cy]) }),
    ],
    [
      "a merge and a reject",
      (g) => ({ type: "merge", groups: [g.pizza, g.tacos] }),
      (g, r) => ({ roundIndex: 0, merges: [[g.pizza, g.tacos].sort((a, b) => a - b)], rejected: ids([r.cy]) }),
    ],
  ])("lands both of %s issued at once", async (_name, otherOp, expected) => {
    const { env, hook } = setupInterleaved();
    const r = await reviewRoom(env);
    const groups = await pizzaRound(r);
    hook.before = () => reviewAs(r, otherOp(groups, r));

    await reviewAs(r, reject(r.cy));

    expect(hook.before).toBeNull();
    expect((await storedDoc(r.env, r.roomId)).review).toEqual(expected(groups, r));
  });

  it("gives stale_state after SWAP_ATTEMPTS lost swaps", async () => {
    let losing = false;
    const env = setup((inner) => ({
      swapRoom: async (roomId, expected, next) => (losing ? false : inner.swapRoom(roomId, expected, next)),
    }));
    const r = await reviewRoom(env);
    await pizzaRound(r);
    const swaps = env.calls.swapRoom;
    losing = true;

    await expectGameError(reviewAs(r, reject(r.cy)), "stale_state");

    expect(env.calls.swapRoom - swaps).toBe(3);
  });

  it("honors an advance that lands between attempts: the edit is stale_state and is not counted", async () => {
    const { env, hook } = setupInterleaved();
    const r = await reviewRoom(env);
    await pizzaRound(r);
    hook.before = () => advanceFrom(r, 0);

    await expectGameError(reviewAs(r, reject(r.cy)), "stale_state");

    expect(hook.before).toBeNull();
    const doc = await storedDoc(r.env, r.roomId);
    expect(doc.review).toBeNull();
    expect(doc.drinks).toEqual({ [playerId(r.ann)]: 1, [playerId(r.bob)]: 1 });
  });
});

describe("drinks", () => {
  const threePrompts: Prompt[] = [...createReq.prompts, { text: "Name a pet", answers: [] }];

  it("locks each round's reviewed drinks once, across three rounds with edits", async () => {
    const r = await reviewRoom(setup(), threePrompts);

    // Round 0: Ann and Bob schooled; the host rejects Cy's tacos, which costs Cy a drink too.
    await pizzaRound(r);
    await reviewAs(r, reject(r.cy));
    await advanceFrom(r, 0);
    expect((await storedDoc(r.env, r.roomId)).drinks).toEqual(drinksFor(r, 1, 1, 1));
    await expectGameError(reviewAs(r, reject(r.ann), 0), "stale_state");

    // Round 1: three different answers; the host merges Ann's and Bob's, which schools both.
    await say(r, r.ann, "Apple", 1);
    await say(r, r.bob, "Banana", 1);
    const unreviewed = await say(r, r.cy, "Cherry", 1);
    expect(drinksOf(unreviewed)).toEqual(drinksFor(r, 1, 1, 1));
    const groupOf = (s: Session) => unreviewed.reveal?.entries.find((e) => e.playerId === playerId(s))?.group ?? Number.NaN;
    const merged = await reviewAs(r, { type: "merge", groups: [groupOf(r.ann), groupOf(r.bob)] }, 1);
    expect(drinksOf(merged)).toEqual(drinksFor(r, 2, 2, 1));
    await advanceFrom(r, 1);
    expect((await storedDoc(r.env, r.roomId)).drinks).toEqual(drinksFor(r, 2, 2, 1));

    // Round 2: Ann and Cy say dog, Bob gives no answer; the host rejects Ann, leaving Cy alone.
    await say(r, r.ann, "Dog", 2);
    await say(r, r.cy, "dog", 2);
    r.env.clock.now = ((await storedDoc(r.env, r.roomId)).round?.deadline ?? 0) + ROUND_GRACE_MS;
    expect(drinksOf(await view(r, r.cy))).toEqual(drinksFor(r, 3, 3, 2));
    const edited = await reviewAs(r, reject(r.ann), 2);
    expect(drinksOf(edited)).toEqual(drinksFor(r, 3, 3, 1));
    expect(drinksOf(await view(r, r.bob))).toEqual(drinksFor(r, 3, 3, 1));

    const ended = await advanceFrom(r, 2);

    expect((await storedDoc(r.env, r.roomId)).drinks).toEqual(drinksFor(r, 3, 3, 1));
    expect(drinksOf(ended)).toEqual(drinksFor(r, 3, 3, 1));
  });

  it("ends on the last round in one swap that locks drinks and keeps the review for the ended view", async () => {
    const r = await reviewRoom();
    await pizzaRound(r);
    await advanceFrom(r, 0);
    await say(r, r.ann, "Pizza", 1);
    await say(r, r.bob, "Tacos", 1);
    await say(r, r.cy, "tacos", 1);
    const raw = await r.env.inner.getReveal(r.roomId, 1);
    const groupOf = (s: Session) => raw?.entries.find((e) => e.playerId === playerId(s))?.group ?? Number.NaN;
    expect(groupOf(r.ann)).not.toBe(groupOf(r.bob));
    await reviewAs(r, { type: "merge", groups: [groupOf(r.ann), groupOf(r.bob)] }, 1);
    const reviewed = await reviewAs(r, reject(r.cy), 1);
    const before = await storedDoc(r.env, r.roomId);

    const ended = await advanceFrom(r, 1);

    const after = await storedDoc(r.env, r.roomId);
    expect(after.version).toBe(before.version + 1);
    expect(after).toMatchObject({ phase: "ended", review: before.review, drinks: drinksFor(r, 2, 2, 1) });
    expect(ended.reveal).toEqual(reviewed.reveal);
    const entry = (s: Session) => ended.reveal?.entries.find((e) => e.playerId === playerId(s));
    expect(entry(r.ann)).toMatchObject({ merged: true, schooled: true });
    expect(entry(r.cy)).toMatchObject({ rejected: true });
    const annView = await view(r, r.ann);
    expect(annView.reveal).toEqual(ended.reveal);
    for (const v of [ended, annView]) expect(drinksOf(v)).toEqual(drinksFor(r, 2, 2, 1));
  });

  it("starts the next round with no review and the drinks kept, so the old edits do not carry over", async () => {
    const r = await reviewRoom();
    await pizzaRound(r);
    await reviewAs(r, reject(r.cy));

    await advanceFrom(r, 0);
    const { raw } = await pizzaRound(r, 1);

    const first = await view(r, r.host);
    expect(first.reveal).toEqual(raw);
    expect(drinksOf(first)).toEqual(drinksFor(r, 2, 2, 1));
    expect(await storedDoc(r.env, r.roomId)).toMatchObject({ review: null, drinks: drinksFor(r, 1, 1, 1) });
  });

  it.each<[string, number]>([
    ["advance to the next round", 0],
    ["advance on the last round", 1],
    ["a review edit", 0],
  ])("in revealed with no stored reveal, %s gives internal and writes nothing", async (name, index) => {
    const env = setup();
    const { roomId, host } = await newRoom(env);
    const ann = await join(env, roomId, "Ann");
    for (let i = 0; i <= index; i++) {
      await beginRound(env, roomId, i);
      const last = i === index;
      await revealRound(env, roomId, last ? null : { roundIndex: i, entries: [] });
    }
    await swap(env, roomId, (doc) => ({ ...doc, drinks: { [playerId(ann)]: 2 } }));
    const before = await storedDoc(env, roomId);
    expect(before.phase).toBe("revealed");

    const call =
      name === "a review edit"
        ? reviewRound(env.deps, roomId, host, { roundIndex: index, op: reject(ann) })
        : advanceRoom(env.deps, roomId, host, fromRevealed(index));
    await expectGameError(call, "internal");

    expect(await storedDoc(env, roomId)).toEqual(before);
  });

  it("adds a round's drinks once when the advance's first swap is lost and retried", async () => {
    let lose = false;
    const env = setup((inner) => ({
      swapRoom: async (roomId, expected, next) => {
        if (!lose) return inner.swapRoom(roomId, expected, next);
        lose = false;
        return false;
      },
    }));
    const r = await reviewRoom(env);
    await pizzaRound(r);
    await swap(env, r.roomId, (doc) => ({ ...doc, drinks: drinksFor(r, 4, 0, 2) }));
    const swaps = env.calls.swapRoom;
    lose = true;

    await advanceFrom(r, 0);

    expect(env.calls.swapRoom - swaps).toBe(2);
    expect((await storedDoc(env, r.roomId)).drinks).toEqual(drinksFor(r, 5, 1, 2));
  });

  it("counts a review edit that lands before the advance's swap", async () => {
    const { env, hook } = setupInterleaved();
    const r = await reviewRoom(env);
    await pizzaRound(r);
    hook.before = () => reviewAs(r, reject(r.cy));

    await advanceFrom(r, 0);

    expect(hook.before).toBeNull();
    expect((await storedDoc(env, r.roomId)).drinks).toEqual(drinksFor(r, 1, 1, 1));
  });

  it("never locks a removed player's drinks and leaves the others' alone", async () => {
    const r = await reviewRoom();
    await pizzaRound(r);
    await remove(r, playerId(r.bob));

    const next = await advanceFrom(r, 0);

    const drinks = (await storedDoc(r.env, r.roomId)).drinks;
    expect(drinks).toEqual({ [playerId(r.ann)]: 1 });
    expect(idsOf(next)).toEqual(ids([r.ann, r.cy]));
    expect(drinksOf(next)).toEqual({ [playerId(r.ann)]: 1, [playerId(r.cy)]: 0 });
  });

  it.each<[string, number, boolean]>([
    ["to the next round, with no edit", 0, false],
    ["to the end, after an edit", 1, true],
  ])("works on a doc stored without review and drinks, advancing %s", async (_name, index, edit) => {
    const r = await reviewRoom();
    const stripped = (doc: RoomDoc): RoomDoc => {
      const rest = { ...doc };
      delete rest.review;
      delete rest.drinks;
      return rest;
    };
    if (index === 1) {
      await pizzaRound(r);
      await advanceFrom(r, 0);
    }
    await swap(r.env, r.roomId, stripped);
    expect(drinksOf(await view(r, r.ann))).toEqual(drinksFor(r, 0, 0, 0));
    await pizzaRound(r, index);
    const before = await storedDoc(r.env, r.roomId);
    expect(Object.hasOwn(before, "review") || Object.hasOwn(before, "drinks")).toBe(false);
    expect(drinksOf(await view(r, r.ann))).toEqual(drinksFor(r, 1, 1, 0));
    if (edit) {
      expect(drinksOf(await reviewAs(r, reject(r.cy), index))).toEqual(drinksFor(r, 1, 1, 1));
    }

    const next = await advanceFrom(r, index);

    const locked = edit ? drinksFor(r, 1, 1, 1) : { [playerId(r.ann)]: 1, [playerId(r.bob)]: 1 };
    expect((await storedDoc(r.env, r.roomId)).drinks).toEqual(locked);
    expect(drinksOf(next)).toEqual({ ...drinksFor(r, 0, 0, 0), ...locked });
  });
});

const skip = (r: HostRoom, roundIndex: number, auth: AuthInput = r.host) =>
  skipPrompt(r.env.deps, r.roomId, auth, { roundIndex });
const endFrom = (r: HostRoom, phase: EndRequest["from"]["phase"], roundIndex: number, auth: AuthInput = r.host) =>
  endGameEarly(r.env.deps, r.roomId, auth, { from: { phase, roundIndex } });
const hasDiscarded = (doc: RoomDoc) => doc.round !== null && Object.hasOwn(doc.round, "discarded");

/** Logs closeRound and swapRoom calls in the order they happen. */
function setupRecorded() {
  const log: string[] = [];
  const env = setup((inner) => ({
    closeRound: async (roomId, roundIndex, expiresAt) => {
      log.push(`closeRound ${roundIndex}`);
      return inner.closeRound(roomId, roundIndex, expiresAt);
    },
    swapRoom: async (roomId, expected, next) => {
      log.push("swapRoom");
      return inner.swapRoom(roomId, expected, next);
    },
  }));
  return { env, log };
}

/** Round 1 of a 2-prompt room is answering, after round 0 was revealed and advanced. */
async function lastRound(r: ReviewRoom) {
  await pizzaRound(r);
  await advanceFrom(r, 0);
  expect((await storedDoc(r.env, r.roomId)).round?.index).toBe(1);
}

/**
 * Every view of the ended room (host, and each player) keeps the discarded round with no answers and
 * no reveal, and reads neither the answers nor the stored reveal, so no answer text can reach it.
 */
async function expectDiscardedViews(r: ReviewRoom) {
  const doc = await storedDoc(r.env, r.roomId);
  expect(doc).toMatchObject({ phase: "ended", round: { discarded: true } });
  const round = doc.round as NonNullable<RoomDoc["round"]>;
  const reads = [r.env.calls.listAnswers, r.env.calls.getReveal];
  for (const s of [r.host, r.ann, r.bob, r.cy]) {
    const v = await view(r, s);
    expect({ reveal: v.reveal, round: v.round }, playerId(s)).toEqual({
      reveal: null,
      round: {
        index: round.index,
        prompt: round.prompt,
        deadline: round.deadline,
        playerIds: round.playerIds,
        answeredPlayerIds: [],
        myAnswer: null,
      },
    });
  }
  expect([r.env.calls.listAnswers, r.env.calls.getReveal]).toEqual(reads);
}

describe("skipPrompt", () => {
  it("starts the next round in one swap with the non-removed players, the drinks kept, and no reveal", async () => {
    const r = await reviewRoom();
    r.env.clock.now += 10;
    const dee = await join(r.env, r.roomId, "Dee");
    await remove(r, playerId(r.cy));
    await say(r, r.ann, "Pizza");
    await swap(r.env, r.roomId, (doc) => ({ ...doc, drinks: drinksFor(r, 2, 0, 4) }));
    const before = await storedDoc(r.env, r.roomId);
    expect(before.round?.playerIds).toEqual(ids([r.ann, r.bob]));

    const v = await skip(r, 0);

    const after = await storedDoc(r.env, r.roomId);
    expect(after.version).toBe(before.version + 1);
    expect(after).toMatchObject({ phase: "answering", drinks: drinksFor(r, 2, 0, 4) });
    expect(after.round).toMatchObject({ index: 1, prompt: "Name a fruit", playerIds: ids([r.ann, r.bob, dee]) });
    expect(hasDiscarded(after)).toBe(false);
    expect(await r.env.inner.getReveal(r.roomId, 0)).toBeNull();
    expect([v.phase, v.round?.index]).toEqual(["answering", 1]);
  });

  it("closes the skipped round before the swap, so a late answer for it is round_closed", async () => {
    const { env, log } = setupRecorded();
    const r = await reviewRoom(env);
    log.length = 0;

    await skip(r, 0);

    expect(await r.env.inner.submitAnswer(r.roomId, 0, playerId(r.bob), "late", 0)).toBe("round_closed");
    expect(log).toEqual(["closeRound 0", "swapRoom"]);
  });

  it("on the last prompt ends the game with the round discarded, without reading a next prompt", async () => {
    const r = await reviewRoom();
    await lastRound(r);
    await say(r, r.ann, "skipped-answer-secret", 1);
    const before = await storedDoc(r.env, r.roomId);
    expect(await r.env.inner.getPrompt(r.roomId, 2)).toBeNull();

    await skip(r, 1);

    const after = await storedDoc(r.env, r.roomId);
    expect(after).toEqual({ ...before, phase: "ended", round: { ...before.round, discarded: true }, version: before.version + 1 });
    expect(await r.env.inner.getReveal(r.roomId, 1)).toBeNull();
    await expectDiscardedViews(r);
  });

  it.each<[string, () => Promise<[HostRoom, AuthInput, number]>, ErrorCode]>([
    [
      "the lobby",
      async () => {
        const l = await lobbyRoom(2);
        return [l, l.host, 0];
      },
      "stale_state",
    ],
    [
      "a stale round index",
      async () => {
        const r = await reviewRoom();
        return [r, r.host, 1];
      },
      "stale_state",
    ],
    [
      "revealed",
      async () => {
        const r = await reviewRoom();
        await pizzaRound(r);
        return [r, r.host, 0];
      },
      "stale_state",
    ],
    [
      "ended",
      async () => {
        const r = await reviewRoom();
        await lastRound(r);
        await pizzaRound(r, 1);
        await advanceFrom(r, 1);
        return [r, r.host, 1];
      },
      "stale_state",
    ],
    [
      "a player's token",
      async () => {
        const r = await reviewRoom();
        return [r, r.ann, 0];
      },
      "not_host",
    ],
  ])("in %s gives its error, writes nothing, and closes no round", async (_name, prepare, code) => {
    const [room, auth, roundIndex] = await prepare();
    const before = await snapshot(room);
    const closes = room.env.calls.closeRound;

    await expectGameError(skip(room, roundIndex, auth), code);

    expect(await snapshot(room)).toEqual(before);
    expect(room.env.calls.closeRound).toBe(closes);
  });

  it.each<[string, (r: ReviewRoom) => Promise<void>]>([
    [
      "every player answered",
      async (r) => {
        for (const s of [r.ann, r.bob, r.cy]) await r.env.inner.submitAnswer(r.roomId, 0, playerId(s), "x", 0);
      },
    ],
    [
      "the deadline plus grace passed",
      async (r) => {
        r.env.clock.now = ((await storedDoc(r.env, r.roomId)).round?.deadline ?? 0) + ROUND_GRACE_MS;
      },
    ],
  ])("on a round due because %s, reveals it first and gives stale_state", async (_name, prepare) => {
    const r = await reviewRoom();
    await prepare(r);

    const err = await skip(r, 0).then(
      () => null,
      (e: unknown) => e,
    );

    const after = await snapshot(r);
    expect([(err as GameError | null)?.code, after.doc.phase, after.reveal?.roundIndex]).toEqual(["stale_state", "revealed", 0]);
  });
});

describe("endGameEarly from answering", () => {
  it("closes the round, then ends with it discarded, keeping the drinks and storing no reveal", async () => {
    const { env, log } = setupRecorded();
    const r = await reviewRoom(env);
    await say(r, r.ann, "ended-answer-secret");
    await swap(r.env, r.roomId, (doc) => ({ ...doc, drinks: drinksFor(r, 3, 1, 0) }));
    const before = await storedDoc(r.env, r.roomId);
    log.length = 0;

    await endFrom(r, "answering", 0);

    expect(await r.env.inner.submitAnswer(r.roomId, 0, playerId(r.bob), "late", 0)).toBe("round_closed");
    expect(log).toEqual(["closeRound 0", "swapRoom"]);
    const after = await storedDoc(r.env, r.roomId);
    expect(after).toEqual({ ...before, phase: "ended", round: { ...before.round, discarded: true }, version: before.version + 1 });
    expect(await r.env.inner.getReveal(r.roomId, 0)).toBeNull();
    await expectDiscardedViews(r);
  });
});

describe("endGameEarly from revealed", () => {
  it.each<[string, number]>([
    ["a reveal that is not the last", 0],
    ["the last prompt's reveal", 1],
  ])("on %s locks the reviewed drinks once and ends with the review kept", async (_name, index) => {
    const r = await reviewRoom();
    if (index === 1) await lastRound(r);
    // Three different answers school no one in the raw reveal; the review merges two and rejects one.
    await say(r, r.ann, "Apple", index);
    await say(r, r.bob, "Banana", index);
    await say(r, r.cy, "Cherry", index);
    const raw = await r.env.inner.getReveal(r.roomId, index);
    expect(raw?.entries.filter((e) => e.schooled)).toEqual([]);
    const groupOf = (s: Session) => raw?.entries.find((e) => e.playerId === playerId(s))?.group ?? Number.NaN;
    await reviewAs(r, { type: "merge", groups: [groupOf(r.ann), groupOf(r.bob)] }, index);
    const reviewed = await reviewAs(r, reject(r.cy), index);
    const entry = (s: Session) => reviewed.reveal?.entries.find((e) => e.playerId === playerId(s));
    expect([entry(r.ann), entry(r.cy)]).toMatchObject([{ merged: true, schooled: true }, { rejected: true }]);
    await swap(r.env, r.roomId, (doc) => ({ ...doc, drinks: drinksFor(r, 2, 0, 5) }));
    const before = await storedDoc(r.env, r.roomId);

    const ended = await endFrom(r, "revealed", index);

    // Merged Ann and Bob are schooled (1 each), and rejected Cy costs 1.
    const expected = drinksFor(r, 2 + 1, 0 + 1, 5 + 1);
    const after = await storedDoc(r.env, r.roomId);
    expect(after).toEqual({ ...before, phase: "ended", drinks: expected, version: before.version + 1 });
    expect(hasDiscarded(after)).toBe(false);
    expect(ended.reveal).toEqual(reviewed.reveal);
    const annView = await view(r, r.ann);
    expect(annView.reveal).toEqual(ended.reveal);
    for (const v of [ended, annView]) expect(drinksOf(v)).toEqual(expected);
  });

  it("never locks a removed player's drinks and leaves the others' alone", async () => {
    const r = await reviewRoom();
    await pizzaRound(r);
    await remove(r, playerId(r.bob));

    await endFrom(r, "revealed", 0);

    expect((await storedDoc(r.env, r.roomId)).drinks).toEqual({ [playerId(r.ann)]: 1 });
  });

  it("with no stored reveal gives internal and writes nothing", async () => {
    const env = setup();
    const { roomId, host } = await newRoom(env);
    await join(env, roomId, "Ann");
    await beginRound(env, roomId, 0);
    await revealRound(env, roomId, null);
    const before = await storedDoc(env, roomId);

    await expectGameError(endGameEarly(env.deps, roomId, host, { from: { phase: "revealed", roundIndex: 0 } }), "internal");

    expect(await storedDoc(env, roomId)).toEqual(before);
  });
});

describe("endGameEarly guards", () => {
  type Prepared = [HostRoom, EndRequest["from"], AuthInput];
  /** A review room, after `before`, ended from `from` with the auth `as` picks. */
  const inRoom =
    (from: EndRequest["from"], as: (r: ReviewRoom) => AuthInput, before?: (r: ReviewRoom) => Promise<unknown>) =>
    async (): Promise<Prepared> => {
      const r = await reviewRoom();
      if (before !== undefined) await before(r);
      return [r, from, as(r)];
    };
  const asHost = (r: ReviewRoom) => r.host;
  const asAnn = (r: ReviewRoom) => r.ann;
  const answering0: EndRequest["from"] = { phase: "answering", roundIndex: 0 };
  const revealed0: EndRequest["from"] = { phase: "revealed", roundIndex: 0 };

  it.each<[string, () => Promise<Prepared>, ErrorCode]>([
    [
      "the lobby",
      async () => {
        const l = await lobbyRoom(2);
        return [l, answering0, l.host];
      },
      "stale_state",
    ],
    ["from answering when revealed", inRoom(answering0, asHost, (r) => pizzaRound(r)), "stale_state"],
    ["from revealed when answering", inRoom(revealed0, asHost), "stale_state"],
    ["a stale round index while answering", inRoom({ phase: "answering", roundIndex: 1 }, asHost), "stale_state"],
    [
      "a stale round index while revealed",
      inRoom(revealed0, asHost, async (r) => {
        await lastRound(r);
        await pizzaRound(r, 1);
      }),
      "stale_state",
    ],
    ["the room already ended", inRoom(answering0, asHost, (r) => endFrom(r, "answering", 0)), "stale_state"],
    ["a player's token while answering", inRoom(answering0, asAnn), "not_host"],
    ["a player's token while revealed", inRoom(revealed0, asAnn, (r) => pizzaRound(r)), "not_host"],
  ])("%s gives its error, writes nothing, and closes no round", async (_name, prepare, code) => {
    const [room, from, auth] = await prepare();
    const before = await snapshot(room);
    const closes = room.env.calls.closeRound;

    await expectGameError(endGameEarly(room.env.deps, room.roomId, auth, { from }), code);

    expect(await snapshot(room)).toEqual(before);
    expect(room.env.calls.closeRound).toBe(closes);
  });
});

describe("skip and end swap retries", () => {
  type Op = (r: ReviewRoom) => Promise<unknown>;
  const skipOp: Op = (r) => skip(r, 0);
  const endOp: Op = (r) => endFrom(r, "answering", 0);

  it.each<[string, Op, Op]>([
    ["skip, the room already ended", skipOp, endOp],
    ["skip, the room already on the next round", skipOp, skipOp],
    ["end, the room already ended", endOp, endOp],
    ["end, the room already on the next round", endOp, skipOp],
  ])("re-checks the guard after a lost swap: %s gives stale_state and writes nothing more", async (_name, op, between) => {
    const { env, hook } = setupInterleaved();
    const r = await reviewRoom(env);
    let mid: Awaited<ReturnType<typeof snapshot>> | undefined;
    hook.before = async () => {
      await between(r);
      mid = await snapshot(r);
    };

    await expectGameError(op(r), "stale_state");

    expect(hook.before).toBeNull();
    expect(await snapshot(r)).toEqual(mid);
  });

  it.each<[string, Op]>([
    ["skip", skipOp],
    ["end from answering", endOp],
    ["end from revealed", (r) => endFrom(r, "revealed", 0)],
  ])("%s gives stale_state after SWAP_ATTEMPTS lost swaps", async (name, op) => {
    let losing = false;
    const env = setup((inner) => ({
      swapRoom: async (roomId, expected, next) => (losing ? false : inner.swapRoom(roomId, expected, next)),
    }));
    const r = await reviewRoom(env);
    if (name === "end from revealed") await pizzaRound(r);
    const swaps = env.calls.swapRoom;
    losing = true;

    await expectGameError(op(r), "stale_state");

    expect(env.calls.swapRoom - swaps).toBe(3);
  });

  it.each<[string, Op]>([
    ["skip", skipOp],
    ["end from answering", endOp],
  ])("%s after every swap lost to a concurrent write leaves the round closed and the room recoverable", async (_name, op) => {
    let concurrent = false;
    const env = setup((inner) => ({
      swapRoom: async (roomId, expected, next) => {
        if (concurrent) {
          const current = await inner.getRoom(roomId);
          if (current !== null) await inner.swapRoom(roomId, current.version, { ...current, version: current.version + 1 });
        }
        return inner.swapRoom(roomId, expected, next);
      },
    }));
    const r = await reviewRoom(env);
    const before = await storedDoc(env, r.roomId);
    concurrent = true;

    await expectGameError(op(r), "stale_state");

    expect(await storedDoc(env, r.roomId)).toEqual({ ...before, version: before.version + 3 });
    expect(await env.inner.submitAnswer(r.roomId, 0, playerId(r.ann), "late", 0)).toBe("round_closed");
    concurrent = false;
    await op(r);
  });

  it("end from revealed locks the drinks once when its first swap is lost and retried", async () => {
    let lose = false;
    const env = setup((inner) => ({
      swapRoom: async (roomId, expected, next) => {
        if (!lose) return inner.swapRoom(roomId, expected, next);
        lose = false;
        return false;
      },
    }));
    const r = await reviewRoom(env);
    await pizzaRound(r);
    await swap(env, r.roomId, (doc) => ({ ...doc, drinks: drinksFor(r, 4, 0, 2) }));
    const swaps = env.calls.swapRoom;
    lose = true;

    await endFrom(r, "revealed", 0);

    expect(env.calls.swapRoom - swaps).toBe(2);
    expect((await storedDoc(env, r.roomId)).drinks).toEqual(drinksFor(r, 5, 1, 2));
  });

  it("end from revealed counts a review edit that lands before its swap, and one after it is stale_state", async () => {
    const { env, hook } = setupInterleaved();
    const r = await reviewRoom(env);
    await pizzaRound(r);
    hook.before = () => reviewAs(r, reject(r.cy));

    await endFrom(r, "revealed", 0);

    expect(hook.before).toBeNull();
    expect((await storedDoc(env, r.roomId)).drinks).toEqual(drinksFor(r, 1, 1, 1));
    await expectGameError(reviewAs(r, reject(r.ann)), "stale_state");
  });
});

describe("skip and end racing a finalize that stored its reveal but lost its swap", () => {
  const raced = (r: ReviewRoom, roundIndex: number): RoundReveal => ({
    roundIndex,
    entries: [r.ann, r.bob, r.cy].map((s) => ({
      playerId: playerId(s),
      name: "raced-name-secret",
      answer: "raced-answer-secret",
      group: 0,
      schooled: true,
    })),
  });

  it.each<[string, number, (r: ReviewRoom) => Promise<unknown>, boolean]>([
    ["a skip to the next round", 0, (r) => skip(r, 0), false],
    ["a skip on the last prompt", 1, (r) => skip(r, 1), true],
    ["an end from answering", 0, (r) => endFrom(r, "answering", 0), true],
  ])("%s leaves the room as the operation left it, never shows the reveal, and adds no drinks", async (_name, index, op, ends) => {
    const r = await reviewRoom();
    if (index === 1) await lastRound(r);
    const drinks = (await storedDoc(r.env, r.roomId)).drinks;
    await r.env.inner.putReveal(r.roomId, raced(r, index), 0);

    await op(r);

    const doc = await storedDoc(r.env, r.roomId);
    expect(doc.drinks).toEqual(drinks);
    if (ends) {
      await expectDiscardedViews(r);
    } else {
      expect(doc).toMatchObject({ phase: "answering", round: { index: index + 1 } });
    }
  });
});

describe("skip and end on a doc stored without review, drinks, and the removed list", () => {
  const stripped = (doc: RoomDoc): RoomDoc => {
    const rest = { ...doc };
    delete rest.review;
    delete rest.drinks;
    delete rest.removedPlayerIds;
    return rest;
  };

  it.each<[string, boolean, (r: ReviewRoom) => Promise<RoomView>, (r: ReviewRoom) => Partial<RoomDoc>]>([
    ["a skip", false, (r) => skip(r, 0), (r) => ({ phase: "answering", round: expect.objectContaining({ index: 1, playerIds: ids([r.ann, r.bob, r.cy]) }) })],
    ["an end from answering", false, (r) => endFrom(r, "answering", 0), () => ({ phase: "ended", round: expect.objectContaining({ discarded: true }) })],
    ["an end from revealed", true, (r) => endFrom(r, "revealed", 0), (r) => ({ phase: "ended", drinks: { [playerId(r.ann)]: 1, [playerId(r.bob)]: 1 } })],
  ])("works for %s", async (_name, revealed, op, expected) => {
    const r = await reviewRoom();
    if (revealed) await pizzaRound(r);
    await swap(r.env, r.roomId, stripped);
    const before = await storedDoc(r.env, r.roomId);
    expect(["review", "drinks", "removedPlayerIds"].filter((k) => Object.hasOwn(before, k))).toEqual([]);

    await op(r);

    expect(await storedDoc(r.env, r.roomId)).toMatchObject(expected(r));
  });
});

const endRoundAs = (r: HostRoom, roundIndex: number, auth: AuthInput = r.host) =>
  endRound(r.env.deps, r.roomId, auth, { roundIndex });

/** The room's state plus the swap and close counts, so a call that writes anything changes it. */
async function writes(r: HostRoom) {
  return { ...(await snapshot(r)), swaps: r.env.calls.swapRoom, closes: r.env.calls.closeRound };
}

/** Stores an answer for every round-0 player straight in the store, so the round is due but not yet revealed. */
async function storeAll(r: ReviewRoom) {
  for (const s of [r.ann, r.bob, r.cy]) await r.env.inner.submitAnswer(r.roomId, 0, playerId(s), `${playerId(s)} answer`, 0);
}

async function passGrace(r: HostRoom) {
  r.env.clock.now = ((await storedDoc(r.env, r.roomId)).round?.deadline ?? 0) + ROUND_GRACE_MS;
}

async function expectNotDue(r: HostRoom) {
  const doc = await storedDoc(r.env, r.roomId);
  const answered = await r.env.inner.listAnsweredIds(r.roomId, doc.round?.index ?? 0);
  expect(doc.phase).toBe("answering");
  expect(answered.length).toBeLessThan(doc.round?.playerIds.length ?? 0);
  expect(r.env.clock.now).toBeLessThan((doc.round?.deadline ?? 0) + ROUND_GRACE_MS);
}

describe("endRound", () => {
  it("reveals a round that is not due, schooling the silent player, who drinks one once drinks lock", async () => {
    const r = await reviewRoom();
    await say(r, r.ann, "Pizza");
    await say(r, r.bob, "Tacos");
    await expectNotDue(r);
    const before = await storedDoc(r.env, r.roomId);

    const v = await endRoundAs(r, 0);

    expect(await storedDoc(r.env, r.roomId)).toEqual({ ...before, phase: "revealed", version: before.version + 1 });
    expect(v.phase).toBe("revealed");
    const entry = (s: Session) => v.reveal?.entries.find((e) => e.playerId === playerId(s));
    expect([entry(r.ann), entry(r.bob), entry(r.cy)]).toMatchObject([
      { answer: "Pizza", schooled: false },
      { answer: "Tacos", schooled: false },
      { answer: null, group: null, schooled: true },
    ]);
    const next = await advanceFrom(r, 0);
    expect((await storedDoc(r.env, r.roomId)).drinks).toEqual({ [playerId(r.cy)]: 1 });
    expect(drinksOf(next)).toEqual(drinksFor(r, 0, 0, 1));
  });

  it("leaves a not-due round answering, with no write, on every state read", async () => {
    const r = await reviewRoom();
    await say(r, r.ann, "Pizza");
    await expectNotDue(r);
    const before = await writes(r);

    for (const s of [r.host, r.ann, r.bob, r.cy]) await view(r, s);

    expect(await writes(r)).toEqual(before);
  });

  it.each<[string, "revealed" | ErrorCode, (r: ReviewRoom) => Promise<void>, number]>([
    ["everyone answered, at its index", "revealed", storeAll, 0],
    ["the deadline plus grace passed, at its index", "revealed", passGrace, 0],
    ["everyone answered, at a later index", "stale_state", storeAll, 1],
    ["the deadline plus grace passed, at a later index", "stale_state", passGrace, 1],
  ])("on a round due because %s, gives %s after revealing it by the normal path in one swap", async (_name, outcome, prepare, index) => {
    const r = await reviewRoom();
    await prepare(r);
    const swaps = r.env.calls.swapRoom;

    const result = await endRoundAs(r, index).then(
      (v) => v.phase,
      (e: unknown) => (e as GameError).code,
    );

    const after = await snapshot(r);
    expect([result, r.env.calls.swapRoom - swaps, after.doc.phase, after.reveal?.roundIndex]).toEqual([outcome, 1, "revealed", 0]);
  });

  it.each<[string, ErrorCode, (r: ReviewRoom) => AuthInput]>([
    ["a player", "not_host", (r) => r.ann],
    ["a wrong host token", "unauthorized", () => wrongHost],
  ])("from %s on a due round gives %s and writes nothing", async (_name, code, as) => {
    const r = await reviewRoom();
    await passGrace(r);
    const before = await writes(r);

    await expectGameError(endRoundAs(r, 0, as(r)), code);

    expect(await writes(r)).toEqual(before);
  });

  it.each<[string, (r: ReviewRoom) => Promise<unknown>]>([
    ["after a first endRound", (r) => endRoundAs(r, 0)],
    ["after everyone answered", (r) => storeAll(r).then(() => view(r, r.host))],
    ["after the timer closed it", (r) => passGrace(r).then(() => view(r, r.host))],
  ])("on the revealed round %s returns the revealed view with no write", async (_name, revealFirst) => {
    const r = await reviewRoom();
    await say(r, r.ann, "Pizza");
    await revealFirst(r);
    const before = await writes(r);
    expect(before.doc.phase).toBe("revealed");

    const result = await endRoundAs(r, 0).then(
      (v) => [v.phase, v.reveal],
      (e: unknown) => (e as GameError).code,
    );

    expect(await writes(r)).toEqual(before);
    expect(result).toEqual(["revealed", before.reveal]);
  });

  it.each<[string, () => Promise<[HostRoom, number]>]>([
    [
      "the lobby",
      async () => {
        const l = await lobbyRoom(2);
        return [l, 0];
      },
    ],
    [
      "ended",
      async () => {
        const r = await reviewRoom();
        await lastRound(r);
        await pizzaRound(r, 1);
        await advanceFrom(r, 1);
        return [r, 1];
      },
    ],
    [
      "answering, with a later round's index",
      async () => {
        const r = await reviewRoom();
        return [r, 1];
      },
    ],
    [
      "answering, with an earlier round's index",
      async () => {
        const r = await reviewRoom();
        await lastRound(r);
        return [r, 0];
      },
    ],
  ])("in %s gives stale_state and writes nothing", async (_name, prepare) => {
    const [room, roundIndex] = await prepare();
    const before = await writes(room);

    await expectGameError(endRoundAs(room, roundIndex), "stale_state");

    expect(await writes(room)).toEqual(before);
  });

  it("closes the round, so a later submit for it is round_closed and changes no answer", async () => {
    const r = await reviewRoom();
    await say(r, r.ann, "Pizza");
    await endRoundAs(r, 0);
    const answers = await r.env.inner.listAnswers(r.roomId, 0);

    await expectGameError(submitAnswer(r.env.deps, r.roomId, r.bob, { roundIndex: 0, text: "Utah", confirmUnlisted: true }), "round_closed");

    expect(await r.env.inner.submitAnswer(r.roomId, 0, playerId(r.bob), "Utah", 0)).toBe("round_closed");
    expect(await r.env.inner.listAnswers(r.roomId, 0)).toEqual(answers);
  });

  it("reveals an answer stored just before the round closes", async () => {
    const hook: { before: (() => Promise<unknown>) | null } = { before: null };
    const env = setup((inner) => ({
      closeRound: async (roomId, roundIndex, expiresAt) => {
        const run = hook.before;
        hook.before = null;
        if (run !== null) await run();
        return inner.closeRound(roomId, roundIndex, expiresAt);
      },
    }));
    const r = await reviewRoom(env);
    hook.before = () => r.env.inner.submitAnswer(r.roomId, 0, playerId(r.bob), "Utah", 0);

    const v = await endRoundAs(r, 0);

    expect(hook.before).toBeNull();
    expect(v.reveal?.entries.find((e) => e.playerId === playerId(r.bob))).toMatchObject({ answer: "Utah", schooled: false });
  });

  it("after SWAP_ATTEMPTS lost swaps gives stale_state with the round closed and answering, and a retry reveals it", async () => {
    let losses = 0;
    const env = setup((inner) => ({
      swapRoom: async (roomId, expected, next) => {
        if (losses === 0) return inner.swapRoom(roomId, expected, next);
        losses -= 1;
        return false;
      },
    }));
    const r = await reviewRoom(env);
    await say(r, r.ann, "Pizza");
    const swaps = env.calls.swapRoom;
    losses = 3;

    const code = await endRoundAs(r, 0).then(
      () => null,
      (e: unknown) => (e as GameError).code,
    );

    expect([code, env.calls.swapRoom - swaps, (await storedDoc(env, r.roomId)).phase]).toEqual(["stale_state", 3, "answering"]);
    expect(await env.inner.submitAnswer(r.roomId, 0, playerId(r.bob), "late", 0)).toBe("round_closed");
    expect((await endRoundAs(r, 0)).phase).toBe("revealed");
  });

  it("forces only the requested round: a skip landing between attempts leaves the next round answering with no reveal", async () => {
    const { env, hook } = setupInterleaved();
    const r = await reviewRoom(env);
    hook.before = () => skip(r, 0);

    await expectGameError(endRoundAs(r, 0), "stale_state");

    expect(hook.before).toBeNull();
    expect((await storedDoc(env, r.roomId)).round?.index).toBe(1);
    await expectNotDue({ ...r, env });
    expect(await env.inner.getReveal(r.roomId, 1)).toBeNull();
  });
});

describe("a fresh request with the same session", () => {
  type Stage = "answering" | "revealed" | "ended";

  /** Ann and Bob say pizza and Cy tacos in round 0; round 1 has Ann and Late saying mango, Bob kiwi, Cy fig. */
  async function roomAt(stage: Stage) {
    const r = await roundRoom(setup(), ["Cy"]);
    const [cy] = r.extra;
    await answer(r, r.ann, "Pizza");
    await answer(r, r.bob, "pizza");
    await answer(r, cy, "Tacos");
    await advance(r, fromRevealed(0));
    if (stage !== "answering") {
      await answer(r, r.ann, "Mango", 1);
      await answer(r, r.late, "mango", 1);
      await answer(r, r.bob, "Kiwi", 1);
      await answer(r, cy, "Fig", 1);
    }
    if (stage === "ended") await advance(r, fromRevealed(1));
    const sessions = [r.host, r.ann, r.bob, cy, r.late];
    const drinks = (ann: number, bob: number, cyDrinks: number, late: number) => ({
      [playerId(r.ann)]: ann,
      [playerId(r.bob)]: bob,
      [playerId(cy)]: cyDrinks,
      [playerId(r.late)]: late,
    });
    return { r, sessions, drinks };
  }

  const freshDeps = (r: RoundRoom): GameDeps => ({ store: r.env.inner, now: r.env.deps.now });
  const shown = (v: RoomView) => ({ viewer: v.viewer, players: v.players, phase: v.phase, round: v.round, reveal: v.reveal });

  it.each<[Stage, [number, number, number, number]]>([
    ["answering", [1, 1, 0, 0]],
    ["revealed", [2, 1, 0, 1]],
    ["ended", [2, 1, 0, 1]],
  ])("returns the same view and drinks to the host and every player in %s", async (stage, tally) => {
    const { r, sessions, drinks } = await roomAt(stage);
    expect(Object.values(drinks(...tally)).some((n) => n > 0)).toBe(true);
    expect(new Set(Object.values(drinks(...tally))).size).toBeGreaterThan(1);

    for (const s of sessions) {
      const first = await view(r, s);
      const again = await getRoomView(freshDeps(r), r.roomId, s);

      expect(first.phase).toBe(stage);
      expect(drinksOf(first)).toEqual(drinks(...tally));
      expect(shown(again)).toEqual(shown(first));
    }
  });

  it.each<[Stage, [number, number, number, number]]>([
    ["revealed", [1, 1, 0, 0]],
    ["ended", [2, 1, 0, 1]],
  ])("leaves the stored drinks and version alone on every read in %s", async (stage, locked) => {
    const { r, sessions, drinks } = await roomAt(stage);
    const before = await storedDoc(r.env, r.roomId);
    expect({ ...drinks(0, 0, 0, 0), ...before.drinks }).toEqual(drinks(...locked));

    for (const s of sessions) {
      await view(r, s);
      await getRoomView(freshDeps(r), r.roomId, s);
    }

    const after = await storedDoc(r.env, r.roomId);
    expect(after.drinks).toEqual(before.drinks);
    expect(after.version).toBe(before.version);
  });
});
