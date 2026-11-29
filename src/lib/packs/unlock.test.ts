// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { GameError, type ErrorCode } from "@/lib/game/errors";
import { PROMPT_PACKS } from "./index";
import type { PromptPack } from "./types";
import { getPacksDeps, unlockPacks, type PacksDeps } from "./unlock";

const prompt = { text: "Name a planet", answers: [{ text: "Mars", aliases: ["Red Planet"] }] };
const firstPack: PromptPack = { id: "zeta", name: "Zeta", theme: "Last by name", prompts: [prompt] };
const secondPack: PromptPack = { id: "alpha", name: "Alpha", theme: "First by name", prompts: [] };

function deps(password: string | undefined): PacksDeps {
  return { password, packs: [firstPack, secondPack] };
}

function thrownCode(run: () => unknown): ErrorCode | string {
  try {
    run();
  } catch (err) {
    return err instanceof GameError ? err.code : String(err);
  }
  return "no throw";
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("unlockPacks", () => {
  it.each<[string, string | undefined, string]>([
    ["unset, with a password sent", undefined, "secret"],
    ["unset, with a blank password sent", undefined, ""],
    ["empty, with an empty password sent", "", ""],
    ["whitespace-only, with the same whitespace sent", "   ", "   "],
    ["whitespace-only, with a blank password sent", " \t ", ""],
  ])("throws packs_unavailable when the configured password is %s", (_name, configured, sent) => {
    expect(thrownCode(() => unlockPacks(deps(configured), sent))).toBe("packs_unavailable");
  });

  it.each<[string, string, string]>([
    ["the exact password", "secret", "secret"],
    ["spaces around the sent password", "secret", "  secret\t"],
    ["spaces around the configured password", " secret  ", "secret"],
  ])("returns every pack in order for %s", (_name, configured, sent) => {
    expect(unlockPacks(deps(configured), sent)).toEqual({ packs: [firstPack, secondPack] });
  });

  it.each<[string, string, string]>([
    ["a shorter password", "secret", "secre"],
    ["a longer password", "secret", "secrets"],
    ["the same length with different bytes", "secret", "secreT"],
    ["the same character count but more UTF-8 bytes", "abcd", "abcé"],
    ["the same character count but fewer UTF-8 bytes", "abcé", "abcd"],
  ])("throws wrong_password for %s", (_name, configured, sent) => {
    expect(thrownCode(() => unlockPacks(deps(configured), sent))).toBe("wrong_password");
  });
});

describe("getPacksDeps", () => {
  it("reads PACKS_PASSWORD on every call and returns PROMPT_PACKS", () => {
    vi.stubEnv("PACKS_PASSWORD", "first");
    expect(getPacksDeps().password).toBe("first");
    vi.stubEnv("PACKS_PASSWORD", "second");
    const second = getPacksDeps();
    expect(second.password).toBe("second");
    expect(second.packs).toBe(PROMPT_PACKS);
  });

  it("gives an undefined password when PACKS_PASSWORD is unset", () => {
    vi.stubEnv("PACKS_PASSWORD", undefined);
    vi.stubEnv("NEXT_PUBLIC_PACKS_PASSWORD", "public");
    expect(getPacksDeps().password).toBeUndefined();
  });
});
