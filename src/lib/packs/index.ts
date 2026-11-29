import "server-only";
import { CLASSICS_PACK } from "./classics";
import { POP_CULTURE_PACK } from "./pop-culture";
import type { PromptPack } from "./types";

export const PROMPT_PACKS: readonly PromptPack[] = [CLASSICS_PACK, POP_CULTURE_PACK];

/** Exact id match: ids are lowercase, so a mixed-case id finds nothing. */
export function getPack(
  id: string,
  packs: readonly PromptPack[] = PROMPT_PACKS,
): PromptPack | undefined {
  return packs.find((pack) => pack.id === id);
}
