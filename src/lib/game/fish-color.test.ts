import { describe, expect, it } from "vitest";
import {
  FISH_COLORS,
  fallbackFishColor,
  fishColorVar,
  nextFishColor,
  playerColor,
  type FishColor,
} from "./fish-color";
import type { PlayerView } from "./types";

const ids = Array.from({ length: 40 }, (_, i) => `player${String(i).padStart(6, "0")}`);
const colors: FishColor[] = [0, 1, 2, 3, 4];

describe("nextFishColor", () => {
  it.each([
    [0, 0],
    [4, 4],
    [5, 0],
    [7, 2],
  ])("maps count %i to %i", (count, expected) => {
    expect(nextFishColor(count)).toBe(expected);
  });

  it("wraps at FISH_COLORS", () => {
    expect(FISH_COLORS).toBe(5);
    expect(nextFishColor(FISH_COLORS * 3 + 1)).toBe(1);
  });
});

describe("fallbackFishColor", () => {
  it("is stable per id and within 0 to 4", () => {
    for (const id of ids) {
      expect(fallbackFishColor(id)).toBe(fallbackFishColor(id));
      expect(colors).toContain(fallbackFishColor(id));
    }
  });

  it("spreads a fixed list of distinct ids over all five colors", () => {
    expect(new Set(ids.map(fallbackFishColor))).toEqual(new Set(colors));
  });
});

describe("fishColorVar", () => {
  it.each([
    [0, "var(--f1)"],
    [1, "var(--f2)"],
    [2, "var(--f3)"],
    [3, "var(--f4)"],
    [4, "var(--f5)"],
  ] as const)("maps color %i to %s", (color, expected) => {
    expect(fishColorVar(color)).toBe(expected);
  });
});

describe("playerColor", () => {
  const id = ids[0];
  const other = ((fallbackFishColor(id) + 1) % FISH_COLORS) as FishColor;
  const players: PlayerView[] = [{ playerId: id, name: "Ann", drinks: 0, color: other }];

  it("returns the matching entry's color, not the fallback", () => {
    expect(playerColor(players, id)).toBe(other);
  });

  it("returns the fallback for an id not in the list", () => {
    expect(fallbackFishColor(ids[3])).not.toBe(other);
    expect(playerColor(players, ids[3])).toBe(fallbackFishColor(ids[3]));
  });
});
