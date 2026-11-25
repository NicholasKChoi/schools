// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createMemoryRoomStore } from "@/lib/store/memory";
import type { RoomStore } from "@/lib/store/types";
import { hashToken, verifyPassword } from "./auth";
import { GameError, type ErrorCode } from "./errors";
import {
  MAX_PLAYERS,
  NAME_MAX_LEN,
  PLAYER_ID_PATTERN,
  ROOM_ID_ATTEMPTS,
  ROOM_ID_PATTERN,
  ROOM_TTL_SECONDS,
  ROUND_GRACE_MS,
} from "./limits";
import { endGame, markRevealed, startRound } from "./rules";
import type { CreateRoomRequest } from "./schemas";
import {
  createRoom,
  getRoomView,
  joinRoom,
  type AuthInput,
  type GameDeps,
} from "./service";
import type { Prompt, RoomDoc, RoundReveal, Session } from "./types";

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
      },
    ]);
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
      addPlayer: async (roomId, p, max, expiresAt) => {
        if (existingId === "") return inner.addPlayer(roomId, p, max, expiresAt);
        tried.push(p.playerId);
        const collide = tried.length < ROOM_ID_ATTEMPTS;
        return inner.addPlayer(roomId, collide ? { ...p, playerId: existingId } : p, max, expiresAt);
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
          { playerId: playerId(zed), name: "Zed" },
          { playerId: playerId(amy), name: "Amy" },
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

  it("is read-only, and leaves a round past its deadline in answering", async () => {
    const r = await answeringRoom();
    const before = await storedDoc(r.env, r.roomId);
    const answersBefore = await r.env.inner.listAnswers(r.roomId, 0);
    r.env.clock.now = (before.round?.deadline ?? 0) + ROUND_GRACE_MS + 1;

    for (const auth of [r.host, r.ann, r.host]) await getRoomView(r.env.deps, r.roomId, auth);

    expect(await storedDoc(r.env, r.roomId)).toEqual(before);
    expect(await r.env.inner.listAnswers(r.roomId, 0)).toEqual(answersBefore);
  });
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
