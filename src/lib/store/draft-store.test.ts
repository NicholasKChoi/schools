// @vitest-environment node
import { Redis } from "@upstash/redis";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { draftAnswers } from "@/lib/draft/draft";
import { GameError } from "@/lib/game/errors";
import { DRAFT_TTL_SECONDS, STORE_TIMEOUT_MS } from "@/lib/game/limits";
import type { AcceptedAnswer } from "@/lib/game/types";
import {
  createMemoryDraftStore,
  createRedisDraftStore,
  type DraftStore,
} from "./draft-store";

const HOUR_MS = 3_600_000;
const T = 1_800_000_000_000;

const draft: AcceptedAnswer[] = [
  { text: "New York", aliases: ["NYC", "Big Apple"] },
  { text: "Ohio" },
];
const other: AcceptedAnswer[] = [{ text: "Texas", aliases: ["TX"] }];

const newDraftKey = () => `draft:v1:test-${crypto.randomUUID()}`;
const newClientKey = () => `client-${crypto.randomUUID()}`;

function runDraftStoreContract(makeStore: () => DraftStore, track: (key: string) => string) {
  describe("DraftStore contract", () => {
    let store: DraftStore;

    beforeEach(() => {
      store = makeStore();
    });

    it("round-trips a draft with aliases and returns null for an absent key", async () => {
      const key = track(newDraftKey());
      expect(await store.getDraft(key)).toBeNull();
      await store.putDraft(key, draft);
      expect(await store.getDraft(key)).toEqual(draft);
    });

    it("overwrites an existing key", async () => {
      const key = track(newDraftKey());
      await store.putDraft(key, draft);
      await store.putDraft(key, other);
      expect(await store.getDraft(key)).toEqual(other);
    });

    it("counts 1, 2, 3 for one client in one hour and counts clients separately", async () => {
      const a = newClientKey();
      const b = newClientKey();
      expect(await store.hitRate(a)).toBe(1);
      expect(await store.hitRate(a)).toBe(2);
      expect(await store.hitRate(b)).toBe(1);
      expect(await store.hitRate(a)).toBe(3);
    });
  });
}

describe("createMemoryDraftStore", () => {
  runDraftStoreContract(() => createMemoryDraftStore(), (key) => key);

  function fakeClockStore() {
    const clock = { now: T };
    return { clock, store: createMemoryDraftStore(() => clock.now) };
  }

  it("keeps a draft for DRAFT_TTL_SECONDS and drops it one ms later", async () => {
    const { clock, store } = fakeClockStore();
    await store.putDraft("k", draft);
    clock.now = T + DRAFT_TTL_SECONDS * 1000;
    expect(await store.getDraft("k")).toEqual(draft);
    clock.now += 1;
    expect(await store.getDraft("k")).toBeNull();
  });

  it("restarts the count at 1 in the next clock hour, not before", async () => {
    const { clock, store } = fakeClockStore();
    clock.now = Math.ceil(T / HOUR_MS) * HOUR_MS - 1;
    expect(await store.hitRate("c")).toBe(1);
    expect(await store.hitRate("c")).toBe(2);
    clock.now += 1;
    expect(await store.hitRate("c")).toBe(1);
  });

  it("returns a copy, so editing a read draft changes nothing stored", async () => {
    const store = createMemoryDraftStore();
    await store.putDraft("k", draft);
    (await store.getDraft("k"))![0].text = "changed";
    expect(await store.getDraft("k")).toEqual(draft);
  });
});

type EvalFn = (script: string, keys: string[], args: unknown[]) => Promise<unknown>;

function stubRedis(impl: EvalFn) {
  const evalFn = vi.fn(impl);
  return { evalFn, redis: { eval: evalFn } as unknown as Redis };
}

describe("createRedisDraftStore with a stub client", () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it.each<[string, (s: DraftStore) => Promise<unknown>]>([
    ["getDraft", (s) => s.getDraft("draft:v1:abc")],
    ["putDraft", (s) => s.putDraft("draft:v1:abc", draft)],
  ])("%s uses exactly the key it is given", async (_name, call) => {
    const { evalFn, redis } = stubRedis(async () => null);
    await call(createRedisDraftStore(redis));
    expect(evalFn).toHaveBeenCalledTimes(1);
    expect(evalFn.mock.calls[0][1]).toEqual(["draft:v1:abc"]);
  });

  it("putDraft writes the JSON with the DRAFT_TTL_SECONDS expiry in the same command", async () => {
    const { evalFn, redis } = stubRedis(async () => "ok");
    await createRedisDraftStore(redis).putDraft("k", draft);
    const [script, , args] = evalFn.mock.calls[0];
    expect(script).toMatch(/redis\.call\('SET', KEYS\[1\], ARGV\[1\], 'EX', ARGV\[2\]\)/);
    expect(args).toEqual([JSON.stringify(draft), DRAFT_TTL_SECONDS]);
  });

  it("hitRate sends one script with the INCR and the 3600 s EXPIRE on the hour's key", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(T);
    const { evalFn, redis } = stubRedis(async () => 1);
    const store = createRedisDraftStore(redis);

    expect(await store.hitRate("abc")).toBe(1);
    expect(evalFn).toHaveBeenCalledTimes(1);
    const [script, keys, args] = evalFn.mock.calls[0];
    expect(script).toContain("redis.call('INCR', KEYS[1])");
    expect(script).toMatch(/if count == 1 then redis\.call\('EXPIRE', KEYS\[1\], ARGV\[1\]\) end/);
    expect(keys).toEqual([`draft-rate:abc:${Math.floor(T / HOUR_MS)}`]);
    expect(args).toEqual([3600]);

    vi.setSystemTime(T + HOUR_MS);
    await store.hitRate("abc");
    expect(evalFn.mock.calls[1][1]).toEqual([`draft-rate:abc:${Math.floor(T / HOUR_MS) + 1}`]);
  });

  it.each([
    ["a JSON string", JSON.stringify(draft)],
    ["an already parsed value", structuredClone(draft)],
  ])("getDraft reads a draft returned as %s", async (_name, returned) => {
    const { redis } = stubRedis(async () => returned);
    expect(await createRedisDraftStore(redis).getDraft("k")).toEqual(draft);
  });

  it.each<[string, unknown]>([
    ["corrupt JSON", "{not json"],
    ["a wrong shape", JSON.stringify([{ name: "Ohio" }])],
    ["an object, not a list", JSON.stringify({ text: "Ohio" })],
    ["an entry containing |", JSON.stringify([{ text: "Ohio | OH" }])],
    ["an alias containing |", JSON.stringify([{ text: "Ohio", aliases: ["O|H"] }])],
    ["an empty list", "[]"],
  ])("getDraft treats %s as a miss", async (_name, returned) => {
    const { redis } = stubRedis(async () => returned);
    expect(await createRedisDraftStore(redis).getDraft("k")).toBeNull();
  });

  it("lets the next successful draft overwrite a corrupt stored value", async () => {
    const data = new Map<string, unknown>();
    const { redis } = stubRedis(async (script, keys, args) => {
      const onlyIfAbsent = script.includes("'NX'") && data.has(keys[0]);
      if (script.includes("'SET'") && !onlyIfAbsent) data.set(keys[0], args[0]);
      if (script.includes("'INCR'")) return 1;
      return data.get(keys[0]) ?? null;
    });
    const store = createRedisDraftStore(redis);
    const generate = vi.fn(async () => ({ answers: [{ text: "Ohio", aliases: [] }] }));
    const deps = { store, generate, now: Date.now };
    const input = { prompt: "Name a US state", regenerate: false, clientKey: "c" };

    await draftAnswers(deps, input);
    const [key] = [...data.keys()];
    data.set(key, "{corrupt");

    expect(await draftAnswers(deps, input)).toEqual({ answers: [{ text: "Ohio" }], cached: false });
    expect(generate).toHaveBeenCalledTimes(2);
    expect(await store.getDraft(key)).toEqual([{ text: "Ohio" }]);
  });

  const everyMethod: [string, (s: DraftStore) => Promise<unknown>][] = [
    ["getDraft", (s) => s.getDraft("k")],
    ["putDraft", (s) => s.putDraft("k", draft)],
    ["hitRate", (s) => s.hitRate("c")],
  ];

  it.each(everyMethod)("%s turns a client rejection into store_unavailable", async (_name, call) => {
    const cause = new Error("connection reset");
    const { redis } = stubRedis(async () => {
      throw cause;
    });
    const err = await call(createRedisDraftStore(redis)).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(GameError);
    expect((err as GameError).code).toBe("store_unavailable");
    expect(errorSpy).toHaveBeenCalledWith(expect.any(String), cause);
  });

  it.each(everyMethod)("%s rejects with store_unavailable at STORE_TIMEOUT_MS, not before", async (_name, call) => {
    vi.useFakeTimers();
    const { redis } = stubRedis(() => new Promise(() => {}));
    let settled: unknown = "pending";
    void call(createRedisDraftStore(redis)).then(
      () => (settled = "resolved"),
      (e: unknown) => (settled = e),
    );
    await vi.advanceTimersByTimeAsync(STORE_TIMEOUT_MS - 1);
    expect(settled).toBe("pending");
    await vi.advanceTimersByTimeAsync(1);
    expect((settled as GameError).code).toBe("store_unavailable");
  });
});

const testUrl = process.env.REDIS_TEST_URL;
const testToken = process.env.REDIS_TEST_TOKEN;

describe.skipIf(!testUrl || !testToken)("createRedisDraftStore on Redis", () => {
  let redis: Redis;
  const usedKeys = new Set<string>();
  const track = (key: string) => {
    usedKeys.add(key);
    return key;
  };
  const rateKeyNow = (clientKey: string) =>
    track(`draft-rate:${clientKey}:${Math.floor(Date.now() / HOUR_MS)}`);

  beforeAll(() => {
    redis = new Redis({ url: testUrl!, token: testToken! });
  });

  afterAll(async () => {
    if (usedKeys.size > 0) await redis.del(...usedKeys);
  });

  runDraftStoreContract(() => createRedisDraftStore(redis), track);

  it("gives a written draft a TTL of at most DRAFT_TTL_SECONDS", async () => {
    const key = track(newDraftKey());
    await createRedisDraftStore(redis).putDraft(key, draft);
    const ttl = await redis.ttl(key);
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(DRAFT_TTL_SECONDS);
  });

  it("gives a new counter key a TTL of at most 3600 s", async () => {
    const clientKey = newClientKey();
    expect(await createRedisDraftStore(redis).hitRate(clientKey)).toBe(1);
    const ttl = await redis.ttl(rateKeyNow(clientKey));
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(3600);
  });
});
