// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryDraftStore } from "@/lib/store/draft-store";

const { getDraftStore, createClaudeGenerator } = vi.hoisted(() => ({
  getDraftStore: vi.fn(),
  createClaudeGenerator: vi.fn((apiKey: string) => Object.assign(async () => null, { apiKey })),
}));
vi.mock("@/lib/store", () => ({ getDraftStore }));
vi.mock("./claude", () => ({ createClaudeGenerator }));

import { getDraftDeps } from "./deps";

beforeEach(() => {
  getDraftStore.mockReturnValue(createMemoryDraftStore());
});

afterEach(() => {
  vi.unstubAllEnvs();
  getDraftStore.mockReset();
  createClaudeGenerator.mockClear();
});

describe("getDraftDeps", () => {
  it("builds a generator from ANTHROPIC_API_KEY when it is set", () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "server-key");
    const { generate } = getDraftDeps();
    expect(createClaudeGenerator).toHaveBeenCalledWith("server-key");
    expect(generate).toBe(createClaudeGenerator.mock.results[0].value);
  });

  it.each<[string, string | undefined]>([
    ["unset", undefined],
    ["empty", ""],
  ])("gives a null generator when ANTHROPIC_API_KEY is %s", (_name, value) => {
    vi.stubEnv("ANTHROPIC_API_KEY", value);
    vi.stubEnv("NEXT_PUBLIC_ANTHROPIC_API_KEY", "public-key");
    expect(getDraftDeps().generate).toBeNull();
    expect(createClaudeGenerator).not.toHaveBeenCalled();
  });

  it("returns the store getDraftStore gives on each call", () => {
    const first = createMemoryDraftStore();
    const second = createMemoryDraftStore();
    getDraftStore.mockReturnValueOnce(first).mockReturnValueOnce(second);
    expect(getDraftDeps().store).toBe(first);
    expect(getDraftDeps().store).toBe(second);
  });
});
