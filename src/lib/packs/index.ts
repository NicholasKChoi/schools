import "server-only";
import type { PromptPack } from "./types";

export const PROMPT_PACKS: readonly PromptPack[] = [];

/** Exact id match: ids are lowercase, so a mixed-case id finds nothing. */
export function getPack(
  id: string,
  packs: readonly PromptPack[] = PROMPT_PACKS,
): PromptPack | undefined {
  return packs.find((pack) => pack.id === id);
}
