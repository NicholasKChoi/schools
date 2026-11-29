import "server-only";
import { timingSafeEqual } from "node:crypto";
import { GameError } from "@/lib/game/errors";
import type { UnlockPacksResponse } from "@/lib/game/schemas";
import { PROMPT_PACKS } from "./index";
import type { PromptPack } from "./types";

export type PacksDeps = { password: string | undefined; packs: readonly PromptPack[] };

/** Reads the server-only `PACKS_PASSWORD` on every call. */
export function getPacksDeps(): PacksDeps {
  return { password: process.env.PACKS_PASSWORD, packs: PROMPT_PACKS };
}

/** Stateless: every call checks the password again, with no counter or rate limit. */
export function unlockPacks(deps: PacksDeps, password: string): UnlockPacksResponse {
  const expected = Buffer.from(deps.password?.trim() ?? "", "utf8");
  if (expected.length === 0) {
    throw new GameError("packs_unavailable", "Prompt packs are not set up.");
  }
  const given = Buffer.from(password.trim(), "utf8");
  // timingSafeEqual throws a RangeError on buffers of different lengths.
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    throw new GameError("wrong_password", "That pack password is not right.");
  }
  return { packs: [...deps.packs] };
}
