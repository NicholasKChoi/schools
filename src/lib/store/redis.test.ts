// @vitest-environment node
import { readFileSync } from "node:fs";
import { Redis } from "@upstash/redis";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { GameError } from "@/lib/game/errors";
import { ROOM_TTL_SECONDS, STORE_TIMEOUT_MS } from "@/lib/game/limits";
import type { PlayerRecord, RoomDoc, RoundReveal } from "@/lib/game/types";
import { createRedisRoomStore } from "./redis";
import { runRoomStoreContract } from "./room-store.contract";
import type { RoomStore } from "./types";

const ROOM = "k3m7pq2xya";
const liveExpiresAt = () => Date.now() + ROOM_TTL_SECONDS * 1000;

function makeDoc(roomId: string, overrides: Partial<RoomDoc> = {}): RoomDoc {
  return {
    roomId,
    version: 1,
    createdAt: Date.now(),
    expiresAt: liveExpiresAt(),
    passwordHash: "scrypt$c2FsdA==$aGFzaA==",
    hostTokenHash: "host-token-hash",
    timerSeconds: 60,
    promptCount: 1,
    phase: "lobby",
    round: null,
    ...overrides,
  };
}

const prompts = [{ text: "A fruit", answers: [{ text: "apple" }] }];
const player: PlayerRecord = {
  playerId: "abcdefghjkmn",
  name: "Bob",
  nameKey: "bob",
  joinedAt: 1000,
  tokenHash: "token-hash",
};
const reveal = (roundIndex: number): RoundReveal => ({
  roundIndex,
  entries: [
    { playerId: player.playerId, name: "Bob", answer: "pear", group: 0, schooled: false },
  ],
});

type Call = (store: RoomStore) => Promise<unknown>;

const everyMethod: [string, Call, unknown, string[]][] = [
  ["createRoom", (s) => s.createRoom(makeDoc(ROOM), prompts), "ok", [
    `room:{${ROOM}}`,
    `room:{${ROOM}}:prompts`,
  ]],
  ["getRoom", (s) => s.getRoom(ROOM), null, [`room:{${ROOM}}`]],
  ["swapRoom", (s) => s.swapRoom(ROOM, 1, makeDoc(ROOM, { version: 2 })), 1, [
    `room:{${ROOM}}`,
  ]],
  ["getPrompt", (s) => s.getPrompt(ROOM, 3), null, [`room:{${ROOM}}:prompts`]],
  ["listPlayers", (s) => s.listPlayers(ROOM), [], [`room:{${ROOM}}:players`]],
  ["addPlayer", (s) => s.addPlayer(ROOM, player, 50, liveExpiresAt(), []), "ok", [
    `room:{${ROOM}}:players`,
    `room:{${ROOM}}:names`,
  ]],
  [
    "submitAnswer",
    (s) => s.submitAnswer(ROOM, 0, player.playerId, "pear", liveExpiresAt()),
    "ok",
    [`room:{${ROOM}}:closed:0`, `room:{${ROOM}}:answers:0`],
  ],
  ["listAnsweredIds", (s) => s.listAnsweredIds(ROOM, 12), [], [
    `room:{${ROOM}}:answers:12`,
  ]],
  ["listAnswers", (s) => s.listAnswers(ROOM, 0), [], [`room:{${ROOM}}:answers:0`]],
  ["closeRound", (s) => s.closeRound(ROOM, 7, liveExpiresAt()), "ok", [
    `room:{${ROOM}}:closed:7`,
  ]],
  ["putReveal", (s) => s.putReveal(ROOM, reveal(49), liveExpiresAt()), JSON.stringify(reveal(49)), [
    `room:{${ROOM}}:reveal:49`,
  ]],
  ["getReveal", (s) => s.getReveal(ROOM, 10), null, [`room:{${ROOM}}:reveal:10`]],
];

function stubRedis(evalImpl: (...args: unknown[]) => Promise<unknown>) {
  const evalFn = vi.fn(evalImpl);
  return { evalFn, redis: { eval: evalFn } as unknown as Redis };
}

describe("createRedisRoomStore with a stub client", () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it.each(everyMethod)("%s passes the room's tagged keys", async (_name, call, result, keys) => {
    const { evalFn, redis } = stubRedis(async () => result);
    await call(createRedisRoomStore(redis));
    expect(evalFn).toHaveBeenCalledTimes(1);
    expect(evalFn.mock.calls[0][1]).toEqual(keys);
  });

  it.each([
    ["equal to expectedVersion", 1],
    ["expectedVersion + 2", 3],
  ])("swapRoom with next.version %s throws a plain Error and calls nothing", async (_name, version) => {
    const { evalFn, redis } = stubRedis(async () => 1);
    const err = await createRedisRoomStore(redis)
      .swapRoom(ROOM, 1, makeDoc(ROOM, { version }))
      .catch((e: unknown) => e);
    expect(err).toBeInstanceOf(Error);
    expect(err).not.toBeInstanceOf(GameError);
    expect(evalFn).not.toHaveBeenCalled();
  });

  it("addPlayer sends the removed ids after the five fixed script arguments", async () => {
    const { evalFn, redis } = stubRedis(async () => "ok");
    await createRedisRoomStore(redis).addPlayer(ROOM, player, 50, 123, ["rem1", "rem2"]);
    expect(evalFn.mock.calls[0][2]).toEqual([
      player.playerId,
      player.nameKey,
      JSON.stringify(player),
      50,
      123,
      "rem1",
      "rem2",
    ]);
  });

  it.each(everyMethod)("%s turns a client rejection into store_unavailable", async (_name, call) => {
    const cause = new Error("connection reset");
    const { evalFn, redis } = stubRedis(async () => {
      throw cause;
    });
    const err = await call(createRedisRoomStore(redis)).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(GameError);
    expect((err as GameError).code).toBe("store_unavailable");
    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy.mock.calls[0]).toContain(cause);
    expect(evalFn).toHaveBeenCalledTimes(1);
  });

  it("passes a GameError from inside through unchanged and unlogged", async () => {
    const inner = new GameError("internal", "inner failure");
    const { redis } = stubRedis(async () => {
      throw inner;
    });
    const err = await createRedisRoomStore(redis).getRoom(ROOM).catch((e: unknown) => e);
    expect(err).toBe(inner);
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("turns an unexpected script result into store_unavailable", async () => {
    const { redis } = stubRedis(async () => "maybe");
    const err = await createRedisRoomStore(redis)
      .addPlayer(ROOM, player, 50, liveExpiresAt(), [])
      .catch((e: unknown) => e);
    expect((err as GameError).code).toBe("store_unavailable");
  });

  it("rejects with store_unavailable once STORE_TIMEOUT_MS has passed, not before", async () => {
    vi.useFakeTimers();
    const { redis } = stubRedis(() => new Promise(() => {}));
    let settled: unknown = "pending";
    void createRedisRoomStore(redis)
      .getRoom(ROOM)
      .then(
        () => (settled = "resolved"),
        (e: unknown) => (settled = e),
      );
    await vi.advanceTimersByTimeAsync(STORE_TIMEOUT_MS - 1);
    expect(settled).toBe("pending");
    await vi.advanceTimersByTimeAsync(1);
    expect(settled).toBeInstanceOf(GameError);
    expect((settled as GameError).code).toBe("store_unavailable");
  });

  it("lists players by joinedAt, then playerId, whatever order the hash returns", async () => {
    const at = (playerId: string, joinedAt: number) => ({ ...player, playerId, joinedAt });
    const { redis } = stubRedis(async () =>
      [at("aaa", 300), at("ccc", 100), at("bbb", 100)].map((p) => JSON.stringify(p)),
    );
    const listed = await createRedisRoomStore(redis).listPlayers(ROOM);
    expect(listed.map((p) => p.playerId)).toEqual(["bbb", "ccc", "aaa"]);
  });

  const storedDoc = makeDoc(ROOM, { createdAt: 5 });
  it.each([
    ["a JSON string", JSON.stringify(storedDoc)],
    ["an already parsed object", structuredClone(storedDoc)],
  ])("reads a stored doc returned as %s", async (_name, returned) => {
    const { redis } = stubRedis(async () => returned);
    const doc = await createRedisRoomStore(redis).getRoom(ROOM).catch((e: unknown) => e);
    expect(doc).toEqual(storedDoc);
  });
});

const SOURCE_DIR = new URL("./", import.meta.url);
const LEADING_TRIVIA = /^(?:\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/)*/;
const SERVER_ONLY_IMPORT = /^import\s*(["'])server-only\1\s*(?:;|\n|$)/;

describe("store modules are server-only", () => {
  it.each(["redis.ts", "index.ts"])('%s starts with import "server-only"', (file) => {
    const source = readFileSync(new URL(file, SOURCE_DIR), "utf8");
    expect(source.replace(LEADING_TRIVIA, "")).toMatch(SERVER_ONLY_IMPORT);
  });
});

const testUrl = process.env.REDIS_TEST_URL;
const testToken = process.env.REDIS_TEST_TOKEN;

describe.skipIf(!testUrl || !testToken)("createRedisRoomStore on Redis", () => {
  let redis: Redis;
  const usedRoomIds = new Set<string>();

  // Records every room id a call names, so afterAll can delete that room's keys.
  function tracked(store: RoomStore): RoomStore {
    return new Proxy(store, {
      get(target, prop: keyof RoomStore) {
        const method = target[prop] as (...args: unknown[]) => Promise<unknown>;
        return (...args: unknown[]) => {
          const first = args[0];
          usedRoomIds.add(typeof first === "string" ? first : (first as RoomDoc).roomId);
          return method(...args);
        };
      },
    });
  }

  const newStore = () => tracked(createRedisRoomStore(redis));
  const newRoomId = () => `redis-test-${crypto.randomUUID()}`;
  const keysOf = (roomId: string) => redis.keys(`room:{${roomId}}*`);
  const expireTime = (key: string) =>
    redis.eval<[], number>("return redis.call('PEXPIRETIME', KEYS[1])", [key], []);

  async function createdRoom(overrides: Partial<RoomDoc> = {}) {
    const store = newStore();
    const doc = makeDoc(newRoomId(), overrides);
    expect(await store.createRoom(doc, prompts)).toBe("ok");
    return { store, roomId: doc.roomId, doc };
  }

  beforeAll(() => {
    redis = new Redis({ url: testUrl!, token: testToken! });
  });

  afterAll(async () => {
    for (const roomId of usedRoomIds) {
      const keys = await keysOf(roomId);
      if (keys.length > 0) await redis.del(...keys);
    }
  });

  runRoomStoreContract(newStore);

  it("returns id_taken over a key of another type and leaves it as it was", async () => {
    const roomId = newRoomId();
    const key = `room:{${roomId}}`;
    usedRoomIds.add(roomId);
    await redis.set(key, "legacy-value");
    const result = await newStore()
      .createRoom(makeDoc(roomId), prompts)
      .catch((e: unknown) => e);
    expect(result).toBe("id_taken");
    expect(await redis.type(key)).toBe("string");
    expect(await redis.get(key)).toBe("legacy-value");
  });

  it("gives every key of a room an expiry", async () => {
    const expiresAt = liveExpiresAt();
    const { store, roomId } = await createdRoom({ expiresAt });
    expect(await store.addPlayer(roomId, player, 50, expiresAt, [])).toBe("ok");
    expect(await store.submitAnswer(roomId, 0, player.playerId, "pear", expiresAt)).toBe("ok");
    await store.closeRound(roomId, 0, expiresAt);
    await store.putReveal(roomId, reveal(0), expiresAt);

    const keys = await keysOf(roomId);
    expect(keys.sort()).toEqual(
      ["", ":answers:0", ":closed:0", ":names", ":players", ":prompts", ":reveal:0"]
        .map((suffix) => `room:{${roomId}}${suffix}`)
        .sort(),
    );
    for (const key of keys) expect([key, await expireTime(key)]).toEqual([key, expiresAt]);
  });

  it("keeps the room key's expiry through a swap", async () => {
    const { store, roomId, doc } = await createdRoom();
    const next = { ...doc, version: 2, expiresAt: doc.expiresAt + 60_000 };
    expect(await store.swapRoom(roomId, 1, next)).toBe(true);
    expect(await store.getRoom(roomId)).toEqual(next);
    expect(await expireTime(`room:{${roomId}}`)).toBe(doc.expiresAt);
  });

  it.each(["123", "true", "null", '["a"]', '{"a":1}', "s"])(
    "returns the answer %s as the exact text stored",
    async (text) => {
      const { store, roomId } = await createdRoom();
      expect(await store.submitAnswer(roomId, 0, "42", text, liveExpiresAt())).toBe("ok");
      expect(await store.listAnswers(roomId, 0)).toEqual({ "42": text });
      expect(await store.listAnsweredIds(roomId, 0)).toEqual(["42"]);
    },
  );
});
