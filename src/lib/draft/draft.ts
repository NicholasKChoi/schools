import "server-only";
import { createHash } from "node:crypto";
import { GameError } from "@/lib/game/errors";
import {
  ANSWER_MAX_LEN,
  DRAFT_MAX_ENTRIES,
  DRAFT_RATE_PER_HOUR,
  MAX_ALIASES_PER_ENTRY,
} from "@/lib/game/limits";
import { normalizeAnswer, readableAnswer } from "@/lib/game/normalize";
import { DraftOutputSchema } from "@/lib/game/schemas";
import type { AcceptedAnswer, DraftAnswersResponse } from "@/lib/game/types";
import type { DraftStore } from "@/lib/store/draft-store";

/** Claude's parsed JSON for one prompt; `draftAnswers` validates it. */
export type DraftGenerator = (prompt: string) => Promise<unknown>;

export type DraftDeps = {
  store: DraftStore;
  /** Null when no API key is configured. */
  generate: DraftGenerator | null;
  now: () => number;
};

const sha256Hex = (text: string) => createHash("sha256").update(text).digest("hex");

export function promptKey(text: string): string {
  return readableAnswer(text);
}

function firstValue(header: string | null): string {
  return header?.split(",")[0].trim() ?? "";
}

/** A hash of the client address from the proxy headers, so no raw address is stored. */
export function clientKeyFromHeaders(headers: Headers): string {
  const address =
    firstValue(headers.get("x-forwarded-for")) ||
    firstValue(headers.get("x-real-ip")) ||
    "unknown";
  return sha256Hex(address);
}

const unavailable = () =>
  new GameError("draft_unavailable", "Answer drafting is unavailable right now.");

/** Null when the form is empty or has no matching key, since no player could ever match it. */
function cleanForm(raw: string): string | null {
  const form = raw
    .replaceAll("|", "/")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, ANSWER_MAX_LEN)
    .trim();
  return normalizeAnswer(form) === "" ? null : form;
}

function sanitize(output: { answers: { text: string; aliases: string[] }[] }): AcceptedAnswer[] {
  const seen = new Set<string>();
  const keep = (raw: string): string | null => {
    const form = cleanForm(raw);
    if (form === null) return null;
    const key = normalizeAnswer(form);
    if (seen.has(key)) return null;
    seen.add(key);
    return form;
  };

  const answers: AcceptedAnswer[] = [];
  for (const entry of output.answers) {
    if (answers.length === DRAFT_MAX_ENTRIES) break;
    const text = keep(entry.text);
    if (text === null) continue;
    const aliases: string[] = [];
    for (const raw of entry.aliases) {
      if (aliases.length === MAX_ALIASES_PER_ENTRY) break;
      const alias = keep(raw);
      if (alias !== null) aliases.push(alias);
    }
    answers.push(aliases.length > 0 ? { text, aliases } : { text });
  }
  return answers;
}

async function readCache(store: DraftStore, key: string): Promise<AcceptedAnswer[] | null> {
  try {
    return await store.getDraft(key);
  } catch (err) {
    console.error("Draft cache read failed; drafting anew:", err);
    return null;
  }
}

async function countCall(store: DraftStore, clientKey: string): Promise<void> {
  let count: unknown;
  try {
    count = await store.hitRate(clientKey);
  } catch (err) {
    console.error("Draft rate counter failed:", err);
    throw unavailable();
  }
  if (typeof count !== "number" || !Number.isInteger(count) || count < 1) {
    console.error("Draft rate counter returned a non-count:", count);
    throw unavailable();
  }
  if (count > DRAFT_RATE_PER_HOUR) {
    throw new GameError("rate_limited", "Too many drafts from this network; try again later.");
  }
}

async function generateAnswers(
  generate: DraftGenerator | null,
  prompt: string,
): Promise<AcceptedAnswer[]> {
  if (!generate) throw unavailable();
  let output: unknown;
  try {
    output = await generate(prompt);
  } catch (err) {
    console.error("Draft generation failed:", err);
    throw unavailable();
  }
  const parsed = DraftOutputSchema.safeParse(output);
  if (!parsed.success) {
    console.error("Draft output did not match the schema:", parsed.error.issues);
    throw unavailable();
  }
  const answers = sanitize(parsed.data);
  if (answers.length === 0) throw unavailable();
  return answers;
}

/**
 * Serves a prompt's draft from the cache, or counts the call against the client's hourly rate,
 * asks Claude, and caches the sanitized result. A failed cache read or write never fails the call;
 * a failed rate counter does, so a broken counter never spends.
 */
export async function draftAnswers(
  deps: DraftDeps,
  input: { prompt: string; regenerate: boolean; clientKey: string },
): Promise<DraftAnswersResponse> {
  const readable = promptKey(input.prompt);
  if (readable === "") {
    throw new GameError("invalid_request", "The prompt needs at least one letter or digit.");
  }
  const key = `draft:v1:${sha256Hex(readable)}`;

  if (!input.regenerate) {
    const cached = await readCache(deps.store, key);
    if (cached) return { answers: cached, cached: true };
  }

  await countCall(deps.store, input.clientKey);
  const answers = await generateAnswers(deps.generate, input.prompt);

  try {
    await deps.store.putDraft(key, answers);
  } catch (err) {
    console.error("Draft cache write failed:", err);
  }
  return { answers, cached: false };
}
