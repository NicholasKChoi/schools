import { describe, expect, it } from "vitest";
import { makePlayers } from "./room-view-fixture";

describe("makePlayers", () => {
  it("fills color as the index mod 5 for lists longer than five names", () => {
    const players = makePlayers(Array.from({ length: 12 }, (_, i) => `P${i}`));
    expect(players.map((p) => p.color)).toEqual([0, 1, 2, 3, 4, 0, 1, 2, 3, 4, 0, 1]);
  });
});
