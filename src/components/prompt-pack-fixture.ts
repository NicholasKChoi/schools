import type { ApiResult } from "@/lib/client/api";
import { MAX_PROMPTS } from "@/lib/game/limits";
import type { UnlockPacksResponse } from "@/lib/game/schemas";
import type { PromptPack } from "@/lib/packs/types";

/** A pack of MAX_PROMPTS prompts; prompt n (1-based) has n entries and its first entry has an alias. */
export function makePack(id: string, name: string, theme: string): PromptPack {
  return {
    id,
    name,
    theme,
    prompts: Array.from({ length: MAX_PROMPTS }, (_, i) => ({
      text: `${name} prompt ${i + 1}`,
      answers: Array.from({ length: i + 1 }, (_, j) =>
        j === 0 ? { text: `${name} ${i + 1} entry 1`, aliases: [`${name} ${i + 1} alias`] } : { text: `${name} ${i + 1} entry ${j + 1}` },
      ),
    })),
  };
}

/** Not in alphabetical order, so a sorted render shows up. */
export const ZEBRA_PACK = makePack("zebra", "Zebra", "Striped things");
export const APPLE_PACK = makePack("apple", "Apple", "Orchard things");
export const TWO_PACKS = [ZEBRA_PACK, APPLE_PACK];

export const unlocked = (packs: PromptPack[]): ApiResult<UnlockPacksResponse> => ({ ok: true, data: { packs } });
