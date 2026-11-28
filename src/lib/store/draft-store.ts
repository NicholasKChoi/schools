import "server-only";
import type { Redis } from "@upstash/redis";
import { z } from "zod";
import { DRAFT_TTL_SECONDS } from "@/lib/game/limits";
import { AcceptedAnswerSchema } from "@/lib/game/schemas";
import type { AcceptedAnswer } from "@/lib/game/types";
import { guarded, parseStored } from "./redis";

export type DraftStore = {
  /** Reads `key` verbatim; null when absent, expired, or not a valid `AcceptedAnswer[]`. */
  getDraft(key: string): Promise<AcceptedAnswer[] | null>;
  /** Writes `key` verbatim with a `DRAFT_TTL_SECONDS` expiry, overwriting. */
  putDraft(key: string, answers: AcceptedAnswer[]): Promise<void>;
  /** Increments the counter for clientKey in the current clock hour and returns the new count. */
  hitRate(clientKey: string): Promise<number>;
};

const HOUR_MS = 3_600_000;
const RATE_WINDOW_SECONDS = HOUR_MS / 1000;

// A draft is never cached empty, so an empty list is not a draft.
const StoredDraftSchema = z.array(AcceptedAnswerSchema).min(1);

const hourOf = (ms: number) => Math.floor(ms / HOUR_MS);
const rateKey = (clientKey: string, hour: number) => `draft-rate:${clientKey}:${hour}`;

function parseDraft(value: unknown): AcceptedAnswer[] | null {
  let stored: unknown;
  try {
    stored = parseStored<unknown>(value);
  } catch {
    return null;
  }
  const parsed = StoredDraftSchema.safeParse(stored);
  return parsed.success ? parsed.data : null;
}

const GET = `return redis.call('GET', KEYS[1])`;
const PUT = `
redis.call('SET', KEYS[1], ARGV[1], 'EX', ARGV[2])
return 'ok'
`;
// One script, so a counter key never exists without its expiry.
const HIT_RATE = `
local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
return count
`;

/** A `DraftStore` on Upstash Redis; the rate window follows `Date.now()`. */
export function createRedisDraftStore(redis: Redis): DraftStore {
  const run = (script: string, keys: string[], args: (string | number)[]) =>
    redis.eval<(string | number)[], unknown>(script, keys, args);

  return {
    async getDraft(key) {
      return parseDraft(await guarded("getDraft", () => run(GET, [key], [])));
    },

    putDraft: (key, answers) =>
      guarded("putDraft", async () => {
        await run(PUT, [key], [JSON.stringify(answers), DRAFT_TTL_SECONDS]);
      }),

    hitRate: (clientKey) =>
      guarded(
        "hitRate",
        async () =>
          (await run(
            HIT_RATE,
            [rateKey(clientKey, hourOf(Date.now()))],
            [RATE_WINDOW_SECONDS],
          )) as number,
      ),
  };
}

/** An in-process `DraftStore` whose expiry and rate window follow `now`. */
export function createMemoryDraftStore(now: () => number = Date.now): DraftStore {
  const drafts = new Map<string, { answers: AcceptedAnswer[]; expiresAt: number }>();
  const rates = new Map<string, { hour: number; count: number }>();

  return {
    async getDraft(key) {
      const entry = drafts.get(key);
      if (!entry) return null;
      if (now() > entry.expiresAt) {
        drafts.delete(key);
        return null;
      }
      return structuredClone(entry.answers);
    },

    async putDraft(key, answers) {
      drafts.set(key, {
        answers: structuredClone(answers),
        expiresAt: now() + DRAFT_TTL_SECONDS * 1000,
      });
    },

    async hitRate(clientKey) {
      const hour = hourOf(now());
      const current = rates.get(clientKey);
      const count = current?.hour === hour ? current.count + 1 : 1;
      rates.set(clientKey, { hour, count });
      return count;
    },
  };
}
