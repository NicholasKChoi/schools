import type { Prompt } from "@/lib/game/types";

export const PACK_ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const PACK_MAX_ENTRIES = 60;

export type PromptPack = {
  id: string; // PACK_ID_PATTERN; unique across PROMPT_PACKS
  name: string; // 1..30 chars
  theme: string; // 1..80 chars, one line
  prompts: readonly Prompt[]; // exactly MAX_PROMPTS, played in this order
};
