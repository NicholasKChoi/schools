// @vitest-environment node
import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GameError } from "@/lib/game/errors";
import {
  ANSWER_MAX_LEN,
  DRAFT_CONCURRENCY,
  DRAFT_MAX_ENTRIES,
  DRAFT_MAX_TOKENS,
  DRAFT_RATE_PER_HOUR,
  DRAFT_TIMEOUT_MS,
  DRAFT_TTL_SECONDS,
  MAX_ACCEPTED_PER_PROMPT,
  MAX_ALIASES_PER_ENTRY,
} from "@/lib/game/limits";
import { AcceptedAnswerSchema } from "@/lib/game/schemas";
import type { AcceptedAnswer } from "@/lib/game/types";
import { createMemoryDraftStore, type DraftStore } from "@/lib/store/draft-store";
import {
  clientKeyFromHeaders,
  draftAnswers,
  type DraftDeps,
  type DraftGenerator,
} from "./draft";

const HOUR_MS = 3_600_000;
const T0 = 1_800_000_000_000;
const CLIENT = "client-a";
const PROMPT = "Name a US state";

type Output = { answers: { text: string; aliases: string[] }[] };
const output: Output = {
  answers: [
    { text: "New York", aliases: ["NYC"] },
    { text: "Ohio", aliases: [] },
  ],
};
const sanitized: AcceptedAnswer[] = [{ text: "New York", aliases: ["NYC"] }, { text: "Ohio" }];

const sha256Hex = (text: string) => createHash("sha256").update(text).digest("hex");

/** A memory store whose calls land in `log`, with any method replaceable. */
function setup(overrides: Partial<DraftStore> = {}, generated: unknown = output) {
  const log: string[] = [];
  const clock = { now: T0 };
  const now = () => clock.now;
  const inner = createMemoryDraftStore(now);
  const methods = { ...inner, ...overrides };
  const store = {
    getDraft: vi.fn(async (key: string) => {
      log.push("getDraft");
      return methods.getDraft(key);
    }),
    putDraft: vi.fn(async (key: string, answers: AcceptedAnswer[]) => {
      log.push("putDraft");
      return methods.putDraft(key, answers);
    }),
    hitRate: vi.fn(async (clientKey: string) => {
      log.push("hitRate");
      return methods.hitRate(clientKey);
    }),
  };
  const generate = vi.fn<DraftGenerator>(async () => {
    log.push("generate");
    return structuredClone(generated);
  });
  const deps: DraftDeps = { store, generate, now };
  const draft = (prompt: string, opts: { regenerate?: boolean; clientKey?: string } = {}) =>
    draftAnswers(deps, {
      prompt,
      regenerate: opts.regenerate ?? false,
      clientKey: opts.clientKey ?? CLIENT,
    });
  return { log, clock, inner, store, generate, deps, draft };
}

async function codeOf(promise: Promise<unknown>): Promise<string> {
  const err = await promise.then(
    () => "resolved",
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(GameError);
  return (err as GameError).code;
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("draft limits", () => {
  it.each<[string, number, number]>([
    ["DRAFT_CONCURRENCY", DRAFT_CONCURRENCY, 4],
    ["DRAFT_MAX_ENTRIES", DRAFT_MAX_ENTRIES, 250],
    ["DRAFT_RATE_PER_HOUR", DRAFT_RATE_PER_HOUR, 60],
    ["DRAFT_TTL_SECONDS", DRAFT_TTL_SECONDS, 2592000],
    ["DRAFT_TIMEOUT_MS", DRAFT_TIMEOUT_MS, 120000],
    ["DRAFT_MAX_TOKENS", DRAFT_MAX_TOKENS, 16384],
  ])("%s has the design's value", (_name, value, expected) => {
    expect(value).toBe(expected);
  });

  it("keeps a drafted list within what a create request accepts", () => {
    expect(DRAFT_MAX_ENTRIES).toBeLessThanOrEqual(MAX_ACCEPTED_PER_PROMPT);
  });
});

describe("draftAnswers order", () => {
  it.each([
    ["???", false],
    ["???", true],
    [" - ! ", false],
  ])("rejects %j (regenerate %s) as invalid_request before any store or Claude call", async (prompt, regenerate) => {
    const { log, draft } = setup();
    expect(await codeOf(draft(prompt, { regenerate }))).toBe("invalid_request");
    expect(log).toEqual([]);
  });

  it("drafts a prompt whose only letter or digit is one digit", async () => {
    const { generate, draft } = setup();
    expect(await draft("?7?")).toEqual({ answers: sanitized, cached: false });
    expect(generate).toHaveBeenCalledWith("?7?");
  });

  it("on a miss counts, then generates, then caches the sanitized answers", async () => {
    const { log, store, draft } = setup();
    expect(await draft(PROMPT)).toEqual({ answers: sanitized, cached: false });
    expect(log).toEqual(["getDraft", "hitRate", "generate", "putDraft"]);
    expect(store.hitRate).toHaveBeenCalledWith(CLIENT);
    expect(store.putDraft.mock.calls[0][1]).toEqual(sanitized);
  });

  it("serves a hit with cached: true without counting it or calling the generator", async () => {
    const { log, draft } = setup();
    await draft(PROMPT);
    log.length = 0;
    expect(await draft(PROMPT)).toEqual({ answers: sanitized, cached: true });
    expect(log).toEqual(["getDraft"]);
  });

  it("on regenerate skips the cache read, counts, generates, and overwrites the cache", async () => {
    const { log, generate, draft } = setup();
    await draft(PROMPT);
    const fresh: Output = { answers: [{ text: "Texas", aliases: ["TX"] }] };
    generate.mockImplementationOnce(async () => {
      log.push("generate");
      return fresh;
    });
    log.length = 0;
    expect(await draft(PROMPT, { regenerate: true })).toEqual({
      answers: fresh.answers,
      cached: false,
    });
    expect(log).toEqual(["hitRate", "generate", "putDraft"]);
    expect(await draft(PROMPT)).toEqual({ answers: fresh.answers, cached: true });
  });
});

describe("draftAnswers cache key", () => {
  it("passes draft:v1: plus the SHA-256 hex of the prompt key to getDraft and putDraft", async () => {
    const { store, draft } = setup();
    await draft(PROMPT);
    const key = `draft:v1:${sha256Hex("name a us state")}`;
    expect(store.getDraft).toHaveBeenCalledWith(key);
    expect(store.putDraft.mock.calls[0][0]).toBe(key);
  });

  it.each([
    ["case", "NAME A US STATE"],
    ["punctuation", "Name, a US state?!"],
    ["spacing", "  Name   a US\tstate "],
  ])("shares one key between prompts that differ only in %s", async (_name, variant) => {
    const { draft } = setup();
    await draft(PROMPT);
    expect((await draft(variant)).cached).toBe(true);
  });

  it("gives prompts that differ in a word different keys", async () => {
    const { draft } = setup();
    await draft(PROMPT);
    expect((await draft("Name a US city")).cached).toBe(false);
  });
});

describe("draftAnswers rate limit", () => {
  it("lets the DRAFT_RATE_PER_HOUR-th call through, limits the next, and resets in the next hour", async () => {
    const { clock, generate, draft } = setup();
    clock.now = Math.ceil(T0 / HOUR_MS) * HOUR_MS - 60_000;
    for (let i = 1; i <= DRAFT_RATE_PER_HOUR; i++) {
      expect((await draft(PROMPT, { regenerate: true })).cached).toBe(false);
    }
    expect(generate).toHaveBeenCalledTimes(DRAFT_RATE_PER_HOUR);

    expect(await codeOf(draft(PROMPT, { regenerate: true }))).toBe("rate_limited");
    expect(generate).toHaveBeenCalledTimes(DRAFT_RATE_PER_HOUR);

    expect((await draft(PROMPT, { regenerate: true, clientKey: "client-b" })).cached).toBe(false);

    clock.now += 60_000;
    expect((await draft(PROMPT, { regenerate: true })).cached).toBe(false);
  });

  it.each<[string, () => Promise<number>]>([
    ["throws", async () => Promise.reject(new Error("counter down"))],
    ["returns zero", async () => 0],
    ["returns a negative", async () => -1],
    ["returns a fraction", async () => 1.5],
    ["returns NaN", async () => NaN],
    ["returns a numeric string", async () => "1" as unknown as number],
    ["returns null", async () => null as unknown as number],
  ])("fails closed with draft_unavailable when hitRate %s", async (_name, hitRate) => {
    const { generate, draft } = setup({ hitRate });
    expect(await codeOf(draft(PROMPT))).toBe("draft_unavailable");
    expect(generate).not.toHaveBeenCalled();
  });
});

describe("draftAnswers failures", () => {
  it("treats a throwing getDraft as a miss", async () => {
    const { generate, draft } = setup({
      getDraft: async () => Promise.reject(new Error("read failed")),
    });
    expect(await draft(PROMPT)).toEqual({ answers: sanitized, cached: false });
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it("returns the answers when putDraft throws", async () => {
    const { store, draft } = setup({
      putDraft: async () => Promise.reject(new Error("write failed")),
    });
    expect(await draft(PROMPT)).toEqual({ answers: sanitized, cached: false });
    expect(store.putDraft).toHaveBeenCalledTimes(1);
  });

  it("gives draft_unavailable with a null generator", async () => {
    const { deps, store } = setup();
    const err = draftAnswers({ ...deps, generate: null }, { prompt: PROMPT, regenerate: false, clientKey: CLIENT });
    expect(await codeOf(err)).toBe("draft_unavailable");
    expect(store.putDraft).not.toHaveBeenCalled();
  });

  it("gives draft_unavailable and caches nothing when the generator throws", async () => {
    const { generate, store, draft } = setup();
    generate.mockRejectedValueOnce(new Error("refused"));
    expect(await codeOf(draft(PROMPT))).toBe("draft_unavailable");
    expect(store.putDraft).not.toHaveBeenCalled();
  });

  it.each<[string, unknown]>([
    ["no answers field", { entries: [] }],
    ["a non-string name", { answers: [{ text: 5, aliases: [] }] }],
    ["missing aliases", { answers: [{ text: "Ohio" }] }],
    ["a string", "Ohio"],
  ])("gives draft_unavailable and caches nothing for output with %s", async (_name, bad) => {
    const { store, draft } = setup({}, bad);
    expect(await codeOf(draft(PROMPT))).toBe("draft_unavailable");
    expect(store.putDraft).not.toHaveBeenCalled();
  });
});

const entry = (text: string, aliases: string[] = []) => ({ text, aliases });
const long = (char: string, n: number) => char.repeat(n);

describe("draftAnswers sanitizing", () => {
  it.each<[string, Output["answers"], AcceptedAnswer[]]>([
    ["replaces | with /", [entry("Black|White", ["B|W"])], [{ text: "Black/White", aliases: ["B/W"] }]],
    ["trims and collapses whitespace", [entry("  New \t York ", [" N  Y "])], [{ text: "New York", aliases: ["N Y"] }]],
    ["drops empty forms", [entry("Ohio", ["", "   ", "OH"])], [{ text: "Ohio", aliases: ["OH"] }]],
    ["omits aliases when none survive", [entry("Ohio", [" "])], [{ text: "Ohio" }]],
    ["trims before the cut", [entry(`   ${long("w", ANSWER_MAX_LEN)}`)], [{ text: long("w", ANSWER_MAX_LEN) }]],
    ["cuts a form to ANSWER_MAX_LEN",[entry(long("y", ANSWER_MAX_LEN + 5))], [{ text: long("y", ANSWER_MAX_LEN) }]],
    [
      "trims a cut that would end in a space",
      [entry(`${long("x", ANSWER_MAX_LEN - 1)} yz`)],
      [{ text: long("x", ANSWER_MAX_LEN - 1) }],
    ],
    ["drops an entry with an empty name", [entry("  ", ["Ohio"]), entry("Utah")], [{ text: "Utah" }]],
    ["drops an alias whose key is empty", [entry("Ohio", ["?!", "OH"])], [{ text: "Ohio", aliases: ["OH"] }]],
    ["drops an entry whose name has an empty key", [entry("?!", ["Ohio"]), entry("Utah")], [{ text: "Utah" }]],
    ["drops an entry repeating an earlier name", [entry("Ohio"), entry("ohio!", ["Buckeye"])], [{ text: "Ohio" }]],
    ["drops an entry repeating an earlier alias", [entry("New York", ["NYC"]), entry("N.Y.C.")], [{ text: "New York", aliases: ["NYC"] }]],
    ["drops an alias repeating its own name", [entry("Ohio", ["OHIO", "OH"])], [{ text: "Ohio", aliases: ["OH"] }]],
    [
      "drops an alias repeating an earlier entry's form",
      [entry("New York", ["NYC"]), entry("Ohio", ["nyc", "new york", "OH"])],
      [{ text: "New York", aliases: ["NYC"] }, { text: "Ohio", aliases: ["OH"] }],
    ],
    [
      "drops a form equal to an earlier one only after the cut",
      [entry(`${long("z", ANSWER_MAX_LEN)}a`), entry(`${long("z", ANSWER_MAX_LEN)}b`), entry("Utah")],
      [{ text: long("z", ANSWER_MAX_LEN) }, { text: "Utah" }],
    ],
    [
      "keeps the first MAX_ALIASES_PER_ENTRY aliases, counted after repeats are dropped",
      [entry("E", ["A", "a", ...Array.from({ length: MAX_ALIASES_PER_ENTRY + 1 }, (_, i) => `B${i}`)])],
      [{ text: "E", aliases: ["A", ...Array.from({ length: MAX_ALIASES_PER_ENTRY - 1 }, (_, i) => `B${i}`)] }],
    ],
    [
      "keeps the first DRAFT_MAX_ENTRIES entries",
      Array.from({ length: DRAFT_MAX_ENTRIES + 3 }, (_, i) => entry(`Item ${i}`)),
      Array.from({ length: DRAFT_MAX_ENTRIES }, (_, i) => ({ text: `Item ${i}` })),
    ],
  ])("%s", async (_name, answers, expected) => {
    const { draft } = setup({}, { answers });
    const result = await draft(PROMPT);
    for (const a of result.answers) expect(AcceptedAnswerSchema.safeParse(a).success).toBe(true);
    expect(result.answers).toEqual(expected);
  });

  it("gives draft_unavailable and caches nothing when no entry survives", async () => {
    const { store, draft } = setup({}, { answers: [entry("?!"), entry("  ", ["x"])] });
    expect(await codeOf(draft(PROMPT))).toBe("draft_unavailable");
    expect(store.putDraft).not.toHaveBeenCalled();
  });
});

describe("clientKeyFromHeaders", () => {
  it.each<[string, Record<string, string>, string]>([
    ["the first of several x-forwarded-for values", { "x-forwarded-for": "1.2.3.4, 5.6.7.8" }, "1.2.3.4"],
    ["a trimmed first x-forwarded-for value", { "x-forwarded-for": "1.2.3.4 ,5.6.7.8", "x-real-ip": "9.9.9.9" }, "1.2.3.4"],
    ["x-real-ip when the first x-forwarded-for value is empty", { "x-forwarded-for": " , 1.2.3.4", "x-real-ip": "9.9.9.9" }, "9.9.9.9"],
    ["x-real-ip without x-forwarded-for", { "x-real-ip": "9.9.9.9" }, "9.9.9.9"],
    ["unknown without either header", {}, "unknown"],
    ["unknown when both are blank", { "x-forwarded-for": "  ", "x-real-ip": " " }, "unknown"],
  ])("hashes %s", (_name, headers, address) => {
    const key = clientKeyFromHeaders(new Headers(headers));
    expect(key).not.toContain(address);
    expect(key).toMatch(/^[0-9a-f]{64}$/);
    expect(key).toBe(sha256Hex(address));
  });
});
