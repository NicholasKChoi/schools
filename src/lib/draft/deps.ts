import "server-only";
import { getDraftStore } from "@/lib/store";
import { createClaudeGenerator } from "./claude";
import type { DraftDeps } from "./draft";

/** Reads the store and the server-only `ANTHROPIC_API_KEY` on every call; no key gives a null generator. */
export function getDraftDeps(): DraftDeps {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  return {
    store: getDraftStore(),
    generate: apiKey ? createClaudeGenerator(apiKey) : null,
    now: Date.now,
  };
}
