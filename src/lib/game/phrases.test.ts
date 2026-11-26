// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { phraseSeed, pickPhrase, REJECTED_PHRASES, SCHOOLED_PHRASES } from "./phrases";

afterEach(() => {
  vi.restoreAllMocks();
});

describe.each([
  ["SCHOOLED_PHRASES", SCHOOLED_PHRASES],
  ["REJECTED_PHRASES", REJECTED_PHRASES],
])("%s", (_name, list) => {
  it("has several entries, each non-blank and unique", () => {
    expect(list.length).toBeGreaterThan(1);
    expect(list.every((phrase) => phrase.trim() !== "")).toBe(true);
    expect(new Set(list).size).toBe(list.length);
  });

  it.each(["K2", "Lhotse", "a:0"])("has no entry containing %s", (leak) => {
    expect(list.filter((phrase) => phrase.includes(leak))).toEqual([]);
  });
});

describe("phraseSeed", () => {
  it("gives pairwise distinct seeds where bare concatenation would collide", () => {
    const seeds = [
      phraseSeed("room1", 11, 0),
      phraseSeed("room11", 1, 0),
      phraseSeed("room", 111, 0),
      phraseSeed("room1", 1, 10),
      phraseSeed("room1", 11, 1),
      phraseSeed("room", 1, 11),
      phraseSeed("room-1", 1, 0),
      phraseSeed("room", 1, 0),
    ];
    expect(new Set(seeds).size).toBe(seeds.length);
  });

  it("keeps the none and rejected markers apart from each other and from group numbers", () => {
    const seeds = [
      phraseSeed("r", 0, "none"),
      phraseSeed("r", 0, "rejected"),
      ...[0, 1, 2, 10].map((group) => phraseSeed("r", 0, group)),
    ];
    expect(new Set(seeds).size).toBe(seeds.length);
  });
});

describe("pickPhrase", () => {
  const seeds = Array.from({ length: 40 }, (_, i) => phraseSeed("room", 0, i));

  it("returns a member of the list it is given, for either list", () => {
    for (const list of [SCHOOLED_PHRASES, REJECTED_PHRASES, ["only", "two"]]) {
      for (const seed of seeds) expect(list).toContain(pickPhrase(seed, list));
    }
  });

  it("is deterministic and uses neither Math.random nor the clock", () => {
    const first = seeds.map((seed) => pickPhrase(seed, SCHOOLED_PHRASES));
    vi.spyOn(Math, "random").mockImplementation(() => {
      throw new Error("Math.random called");
    });
    vi.spyOn(Date, "now").mockImplementation(() => {
      throw new Error("Date.now called");
    });
    expect(seeds.map((seed) => pickPhrase(seed, SCHOOLED_PHRASES))).toEqual(first);
  });

  it.each([
    ["room id", (i: number) => phraseSeed(`room${i}`, 0, 0)],
    ["round index", (i: number) => phraseSeed("room", i, 0)],
    ["group", (i: number) => phraseSeed("room", 0, i)],
  ])("depends on the %s", (_name, seedFor) => {
    const picked = new Set(
      Array.from({ length: 40 }, (_, i) => pickPhrase(seedFor(i), SCHOOLED_PHRASES)),
    );
    expect(picked.size).toBeGreaterThan(1);
  });

  it("rejects an empty list", () => {
    expect(() => pickPhrase("seed", [])).toThrow();
  });
});
