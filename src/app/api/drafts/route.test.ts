// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DraftDeps, DraftGenerator } from "@/lib/draft/draft";
import { ERROR_STATUS, GameError, type ErrorCode } from "@/lib/game/errors";
import { DRAFT_RATE_PER_HOUR, DRAFT_TIMEOUT_MS, PROMPT_MAX_LEN } from "@/lib/game/limits";
import type { AcceptedAnswer } from "@/lib/game/types";
import { createMemoryDraftStore, type DraftStore } from "@/lib/store/draft-store";
import { POST, maxDuration } from "./route";

const { getDraftDeps } = vi.hoisted(() => ({ getDraftDeps: vi.fn<() => DraftDeps>() }));
vi.mock("@/lib/draft/deps", () => ({ getDraftDeps }));

const ADDRESS = "203.0.113.77";
const drafted = { answers: [{ text: "Ohio", aliases: ["OH"] }] };
const answers: AcceptedAnswer[] = [{ text: "Ohio", aliases: ["OH"] }];

let storeArgs: unknown[][];
let generate: ReturnType<typeof vi.fn<DraftGenerator>>;
let consoleSpies: ReturnType<typeof vi.spyOn>[];

function recordingStore(inner: DraftStore): DraftStore {
  return {
    getDraft: async (...args) => (storeArgs.push(args), inner.getDraft(...args)),
    putDraft: async (...args) => (storeArgs.push(args), inner.putDraft(...args)),
    hitRate: async (...args) => (storeArgs.push(args), inner.hitRate(...args)),
  };
}

beforeEach(() => {
  storeArgs = [];
  generate = vi.fn<DraftGenerator>(async () => structuredClone(drafted));
  const store = recordingStore(createMemoryDraftStore());
  getDraftDeps.mockImplementation(() => ({ store, generate, now: Date.now }));
  consoleSpies = (["error", "warn", "log", "info", "debug"] as const).map((m) =>
    vi.spyOn(console, m).mockImplementation(() => {}),
  );
});

afterEach(() => {
  getDraftDeps.mockReset();
  vi.restoreAllMocks();
});

type Sent = { status: number; body: unknown; headers: Headers };

async function send(body: unknown, headers: Record<string, string> = {}): Promise<Sent> {
  const raw = typeof body === "string" ? body : JSON.stringify(body);
  const res = await POST(
    new Request("http://localhost/api/drafts", { method: "POST", headers, body: raw }),
  );
  return { status: res.status, body: await res.json(), headers: res.headers };
}

function expectError(res: Sent, code: ErrorCode) {
  expect({ status: res.status, body: res.body }).toEqual({
    status: ERROR_STATUS[code],
    body: { error: { code, message: expect.any(String) } },
  });
  expect(res.headers.get("cache-control")).toBe("no-store");
}

describe("POST /api/drafts", () => {
  it("returns 200 with answers and cached, no-store, and needs no Authorization header", async () => {
    const res = await send({ prompt: "Name a US state", regenerate: false });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ answers, cached: false });
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect((await send({ prompt: "Name a US state" })).body).toEqual({ answers, cached: true });
  });

  it("treats an omitted regenerate as false", async () => {
    await send({ prompt: "Name a US state" });
    expect((await send({ prompt: "Name a US state" })).body).toEqual({ answers, cached: true });
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it.each<[string, unknown]>([
    ["a body that is not JSON", "{prompt:"],
    ["a missing prompt", { regenerate: false }],
    ["a blank prompt", { prompt: "   " }],
    ["a prompt over PROMPT_MAX_LEN", { prompt: "a".repeat(PROMPT_MAX_LEN + 1) }],
    ["a non-boolean regenerate", { prompt: "Name a US state", regenerate: "yes" }],
    ["a prompt with no letter or digit", { prompt: "???" }],
  ])("rejects %s with 400 invalid_request", async (_name, body) => {
    expectError(await send(body), "invalid_request");
    expect(generate).not.toHaveBeenCalled();
  });

  it("accepts a prompt of exactly PROMPT_MAX_LEN", async () => {
    expect((await send({ prompt: "a".repeat(PROMPT_MAX_LEN) })).status).toBe(200);
  });

  it("returns 429 rate_limited past DRAFT_RATE_PER_HOUR uncached calls", async () => {
    for (let i = 0; i < DRAFT_RATE_PER_HOUR; i++) {
      expect((await send({ prompt: "Name a US state", regenerate: true })).status).toBe(200);
    }
    expectError(await send({ prompt: "Name a US state", regenerate: true }), "rate_limited");
  });

  it("returns 503 draft_unavailable when the generator throws", async () => {
    generate.mockRejectedValue(new Error("refused"));
    expectError(await send({ prompt: "Name a US state" }), "draft_unavailable");
  });

  it("returns 503 store_unavailable when getDraftDeps throws it", async () => {
    getDraftDeps.mockImplementation(() => {
      throw new GameError("store_unavailable", "The room store is not configured.");
    });
    expectError(await send({ prompt: "Name a US state" }), "store_unavailable");
  });

  it("allows longer than the Claude deadline", () => {
    expect(maxDuration).toBeGreaterThan(DRAFT_TIMEOUT_MS / 1000);
  });
});

describe("the raw client address", () => {
  const withAddress = { "x-forwarded-for": `${ADDRESS}, 10.0.0.1` };

  const asText = (arg: unknown): string =>
    arg instanceof Error ? String(arg.stack) : (JSON.stringify(arg) ?? String(arg));

  function expectAddressNowhere() {
    expect(storeArgs.length).toBeGreaterThan(0);
    expect(JSON.stringify(storeArgs)).not.toContain(ADDRESS);
    const logged = consoleSpies.flatMap((spy) => spy.mock.calls.flat().map(asText));
    for (const line of logged) expect(line).not.toContain(ADDRESS);
  }

  it("reaches neither the store nor a log on success", async () => {
    expect((await send({ prompt: "Name a US state" }, withAddress)).status).toBe(200);
    expectAddressNowhere();
  });

  it("reaches neither the store nor a log when the generator throws", async () => {
    generate.mockRejectedValue(new Error("refused"));
    expectError(await send({ prompt: "Name a US state" }, withAddress), "draft_unavailable");
    expect(consoleSpies.some((spy) => spy.mock.calls.length > 0)).toBe(true);
    expectAddressNowhere();
  });

  it("reaches neither the store nor a log when rate limited", async () => {
    for (let i = 0; i <= DRAFT_RATE_PER_HOUR; i++) {
      await send({ prompt: "Name a US state", regenerate: true }, withAddress);
    }
    expectError(await send({ prompt: "Name a US state", regenerate: true }, withAddress), "rate_limited");
    expectAddressNowhere();
  });
});
