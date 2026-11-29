import "server-only";
import { CLASSICS_PACK } from "./classics";
import type { PromptPack } from "./types";

export const PROMPT_PACKS: readonly PromptPack[] = [CLASSICS_PACK];

/** Exact id match: ids are lowercase, so a mixed-case id finds nothing. */
export function getPack(
  id: string,
  packs: readonly PromptPack[] = PROMPT_PACKS,
): PromptPack | undefined {
  return packs.find((pack) => pack.id === id);
}
