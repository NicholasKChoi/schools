import { describe, expect, it } from "vitest";
import type { PlayerView } from "@/lib/game/types";
import { makePlayers } from "./room-view-fixture";
import { superlatives } from "./superlatives";

const withDrinks = (drinks: number[]): PlayerView[] =>
  makePlayers(drinks.map((_, i) => `P${i}`)).map((p, i) => ({ ...p, drinks: drinks[i] }));

const idsOf = (players: PlayerView[], indexes: number[]) => new Set(indexes.map((i) => players[i].playerId));

describe("superlatives", () => {
  it.each([
    ["no players", []],
    ["one player", [3]],
    ["two players with different drinks", [4, 1]],
    ["three players with equal drinks", [2, 2, 2]],
    ["three players, all on 0", [0, 0, 0]],
    ["thirty players with equal drinks", Array(30).fill(5)],
  ])("gives no entries for %s", (_, drinks) => {
    const result = superlatives(withDrinks(drinks));
    expect(result.mostSchooled.size).toBe(0);
    expect(result.teachersPet.size).toBe(0);
  });

  it("gives the maximum player Most schooled and the minimum Teacher's pet", () => {
    const players = withDrinks([2, 5, 1]);
    expect(superlatives(players)).toEqual({ mostSchooled: idsOf(players, [1]), teachersPet: idsOf(players, [2]) });
  });

  it("includes every player tied at the maximum and every player tied at the minimum", () => {
    const players = withDrinks([4, 1, 4, 2, 1, 4]);
    expect(superlatives(players)).toEqual({
      mostSchooled: idsOf(players, [0, 2, 5]),
      teachersPet: idsOf(players, [1, 4]),
    });
  });

  it("lets a player on 0 drinks be Teacher's pet", () => {
    const players = withDrinks([3, 0, 1]);
    expect(superlatives(players).teachersPet).toEqual(idsOf(players, [1]));
  });

  it("treats three players as enough", () => {
    const players = withDrinks([1, 2, 3]);
    expect(superlatives(players).mostSchooled.size).toBe(1);
  });

  it("never gives one player both labels", () => {
    const { mostSchooled, teachersPet } = superlatives(withDrinks([4, 0, 4, 0, 2]));
    expect(mostSchooled.size).toBeGreaterThan(0);
    expect([...mostSchooled].filter((id) => teachersPet.has(id))).toEqual([]);
  });
});
