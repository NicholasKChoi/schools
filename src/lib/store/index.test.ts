// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RoomDoc } from "@/lib/game/types";

vi.mock("@upstash/redis", () => ({
  Redis: vi.fn(function (this: { eval: unknown }) {
    this.eval = vi.fn(async () => null);
  }),
}));

const STORE_ENV = [
  "KV_REST_API_URL",
  "KV_REST_API_TOKEN",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
] as const;

const shared = globalThis as Record<string, unknown>;
const SHARED_KEYS = [
  "schoolsMemoryRoomStore",
  "schoolsMemoryDraftStore",
  "schoolsReportedMissingStoreEnv",
];

// After vi.resetModules, GameError must come from the same module instance index.ts loads.
async function load() {
  const { Redis } = await import("@upstash/redis");
  const { GameError } = await import("@/lib/game/errors");
  const { getDraftStore, getRoomStore } = await import("./index");
  return { Redis: vi.mocked(Redis), GameError, getDraftStore, getRoomStore };
}

function stubEnv(values: Partial<Record<(typeof STORE_ENV)[number] | "NODE_ENV", string>>) {
  for (const [name, value] of Object.entries(values)) vi.stubEnv(name, value);
}

const doc: RoomDoc = {
  roomId: "k3m7pq2xya",
  version: 1,
  createdAt: 1000,
  expiresAt: Date.now() + 60_000,
  passwordHash: "scrypt$c2FsdA==$aGFzaA==",
  hostTokenHash: "host-token-hash",
  timerSeconds: 60,
  promptCount: 1,
  phase: "lobby",
  round: null,
};

describe("getRoomStore", () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.resetModules();
    for (const name of STORE_ENV) vi.stubEnv(name, undefined);
    for (const key of SHARED_KEYS) delete shared[key];
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    vi.clearAllMocks();
    for (const key of SHARED_KEYS) delete shared[key];
  });

  it.each([
    ["the KV_REST_API names", { KV_REST_API_URL: "https://kv.example", KV_REST_API_TOKEN: "kv-token" }, "https://kv.example", "kv-token"],
    ["the UPSTASH_REDIS_REST names", { UPSTASH_REDIS_REST_URL: "https://up.example", UPSTASH_REDIS_REST_TOKEN: "up-token" }, "https://up.example", "up-token"],
  ])("with %s builds one client with retries off and reuses its store", async (_name, env, url, token) => {
    stubEnv({ ...env, NODE_ENV: "development" });
    const { Redis, getRoomStore } = await load();
    const store = getRoomStore();
    expect(getRoomStore()).toBe(store);
    expect(Redis).toHaveBeenCalledTimes(1);
    expect(Redis).toHaveBeenCalledWith({ url, token, retry: false });

    await store.getRoom(doc.roomId);
    const client = Redis.mock.instances[0] as unknown as { eval: ReturnType<typeof vi.fn> };
    expect(client.eval).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["a URL without a token", { KV_REST_API_URL: "https://kv.example", UPSTASH_REDIS_REST_URL: "https://up.example" }],
    ["a token without a URL", { KV_REST_API_TOKEN: "kv-token", UPSTASH_REDIS_REST_TOKEN: "up-token" }],
  ])("treats %s as no store env", async (_name, env) => {
    stubEnv({ ...env, NODE_ENV: "production" });
    const { GameError, getRoomStore } = await load();
    expect(() => getRoomStore()).toThrow(GameError);
  });

  it("in production with no env throws store_unavailable on every call and logs once", async () => {
    stubEnv({ NODE_ENV: "production" });
    const { GameError, getRoomStore } = await load();
    for (let i = 0; i < 3; i++) {
      let err: unknown;
      try {
        getRoomStore();
      } catch (e) {
        err = e;
      }
      expect(err).toBeInstanceOf(GameError);
      expect((err as InstanceType<typeof GameError>).code).toBe("store_unavailable");
    }
    expect(errorSpy).toHaveBeenCalledTimes(1);
  });

  it("outside production with no env shares one working memory store across module reloads", async () => {
    stubEnv({ NODE_ENV: "development" });
    const { getRoomStore } = await load();
    const store = getRoomStore();
    expect(await store.createRoom(doc, [])).toBe("ok");
    expect(await getRoomStore().getRoom(doc.roomId)).toEqual(doc);
    expect(warnSpy).toHaveBeenCalledTimes(1);

    vi.resetModules();
    const reloaded = await load();
    expect(reloaded.getRoomStore()).toBe(store);
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });

  it("does nothing on import with no env", async () => {
    stubEnv({ NODE_ENV: "production" });
    const { Redis } = await load();
    expect(Redis).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
  });

  describe("getDraftStore", () => {
    const env = { KV_REST_API_URL: "https://kv.example", KV_REST_API_TOKEN: "kv-token" };

    it.each([
      ["the room store first", ["room", "draft"]],
      ["the draft store first", ["draft", "room"]],
    ])("with %s builds one client for both stores and reuses the draft store", async (_name, order) => {
      stubEnv({ ...env, NODE_ENV: "development" });
      const { Redis, getDraftStore, getRoomStore } = await load();
      for (const which of order) (which === "room" ? getRoomStore : getDraftStore)();
      const store = getDraftStore();
      expect(getDraftStore()).toBe(store);
      expect(Redis).toHaveBeenCalledTimes(1);
      expect(Redis).toHaveBeenCalledWith({ url: env.KV_REST_API_URL, token: env.KV_REST_API_TOKEN, retry: false });

      await store.getDraft("draft:v1:abc");
      const client = Redis.mock.instances[0] as unknown as { eval: ReturnType<typeof vi.fn> };
      expect(client.eval).toHaveBeenCalledTimes(1);
    });

    it("outside production with no env shares one working memory store across module reloads", async () => {
      stubEnv({ NODE_ENV: "development" });
      const { getDraftStore } = await load();
      const store = getDraftStore();
      await store.putDraft("k", [{ text: "Ohio" }]);
      expect(await getDraftStore().getDraft("k")).toEqual([{ text: "Ohio" }]);

      vi.resetModules();
      expect((await load()).getDraftStore()).toBe(store);
    });

    it("in production with no env throws store_unavailable and logs once with the room store", async () => {
      stubEnv({ NODE_ENV: "production" });
      const { GameError, getDraftStore, getRoomStore } = await load();
      for (const get of [getDraftStore, getRoomStore, getDraftStore]) {
        let err: unknown;
        try {
          get();
        } catch (e) {
          err = e;
        }
        expect(err).toBeInstanceOf(GameError);
        expect((err as InstanceType<typeof GameError>).code).toBe("store_unavailable");
      }
      expect(errorSpy).toHaveBeenCalledTimes(1);
    });
  });
});
