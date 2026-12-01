import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { fishColorVar, type FishColor } from "@/lib/game/fish-color";
import type { PlayerView } from "@/lib/game/types";
import { makePlayers, makeRoomView } from "./room-view-fixture";
import { SummaryView } from "./summary-view";

afterEach(cleanup);

const withDrinks = (names: string[], drinks: number[]): PlayerView[] =>
  makePlayers(names).map((p, i) => ({ ...p, drinks: drinks[i] }));

const endedView = (players: PlayerView[]) => makeRoomView({ players, phase: "ended" });
const rows = () => screen.queryAllByRole("listitem");
const rowTexts = () => rows().map((li) => li.textContent);
const columnCount = (n: number) => {
  const players = withDrinks(
    Array.from({ length: n }, (_, i) => `P${i}`),
    Array(n).fill(0),
  );
  const { container, unmount } = render(<SummaryView view={endedView(players)} />);
  const count = getComputedStyle(container.querySelector("ul")!).columnCount;
  unmount();
  return count;
};

describe("SummaryView", () => {
  it("sorts by drinks descending, with ties in the view's order", () => {
    const players = withDrinks(["Ann", "Bob", "Cy", "Di", "Eve"], [0, 3, 1, 3, 1]).reverse();
    render(<SummaryView view={endedView(players)} />);
    expect(rowTexts()).toEqual([
      "DiMost schooled3 drinks",
      "BobMost schooled3 drinks",
      "Eve1 drink",
      "Cy1 drink",
      "AnnTeacher's pet0 drinks",
    ]);
  });

  it("colors each name with its player's fish color, whatever the sorted row position", () => {
    const colors: FishColor[] = [4, 1, 2];
    const players = withDrinks(["Ann", "Bob", "Cy"], [1, 3, 2]).map((p, i) => ({ ...p, color: colors[i] }));
    render(<SummaryView view={endedView(players)} />);

    expect(["Ann", "Bob", "Cy"].map((n) => screen.getByText(n).style.color)).toEqual(colors.map(fishColorVar));
    expect(rows()[0].textContent).toContain("Bob");
  });

  it("does not mutate view.players", () => {
    const players = withDrinks(["Ann", "Bob", "Cy"], [0, 2, 1]);
    const before = players.map((p) => p.playerId);
    render(<SummaryView view={endedView(players)} />);
    expect(rows()[0].textContent).toContain("Bob");
    expect(players.map((p) => p.playerId)).toEqual(before);
  });

  it("is one column at 15 players and two at 16", () => {
    expect(columnCount(15)).toBe("1");
    expect(columnCount(16)).toBe("2");
  });

  it("separates the two columns by at least 16px", () => {
    const names = Array.from({ length: 16 }, (_, i) => `P${i}`);
    const { container } = render(<SummaryView view={endedView(withDrinks(names, names.map(() => 0)))} />);
    const gap = getComputedStyle(container.querySelector("ul")!).columnGap;
    expect(parseFloat(gap)).toBeGreaterThanOrEqual(16);
  });

  describe("long names in two columns", () => {
    const unbroken = "A".repeat(20);
    const spaced = "Alexandra Bartholome";
    const setup = () => {
      const names = Array.from({ length: 16 }, (_, i) => `P${i}`);
      names[0] = unbroken;
      names[1] = spaced;
      const players = withDrinks(names, names.map((_, i) => 100 - i));
      const viewer = { role: "player" as const, playerId: players[0].playerId, name: unbroken };
      render(<SummaryView view={{ ...endedView(players), viewer }} />);
    };

    it.each([unbroken, spaced])("renders %s in full and lets it shrink and break", (name) => {
      expect(name).toHaveLength(20);
      setup();
      const style = getComputedStyle(screen.getByText(name));
      expect(style.minWidth).toBe("0px");
      expect(style.overflowWrap).toBe("anywhere");
      expect(style.whiteSpace).not.toBe("nowrap");
      expect(style.flexShrink).not.toBe("0");
    });

    it.each(["you", "100 drinks"])("keeps %s on one line at full size", (text) => {
      setup();
      const style = getComputedStyle(screen.getByText(text));
      expect(style.whiteSpace).toBe("nowrap");
      expect(style.flexShrink).toBe("0");
    });
  });

  it("renders all 30 players", () => {
    const names = Array.from({ length: 30 }, (_, i) => `P${i}`);
    render(<SummaryView view={endedView(withDrinks(names, names.map((_, i) => i % 4)))} />);
    expect(rows()).toHaveLength(30);
  });

  it("renders only the players the view gives", () => {
    const players = withDrinks(["Ann", "Cy"], [1, 2]);
    const reveal = {
      roundIndex: 0,
      entries: [{ playerId: "player000009", name: "Bob", answer: "Ohio", group: 0, schooled: true }],
    };
    const view = { ...endedView(players), reveal };
    expect(view.reveal.entries.some((e) => e.name === "Bob")).toBe(true);
    expect(view.players.some((p) => p.name === "Bob")).toBe(false);
    render(<SummaryView view={view} />);
    expect(screen.queryByText("Bob")).toBeNull();
    expect(rows()).toHaveLength(2);
  });

  it("marks the viewer's own row", () => {
    const players = withDrinks(["Ann", "Bob"], [1, 2]);
    const viewer = { role: "player" as const, playerId: players[0].playerId, name: "Ann" };
    render(<SummaryView view={{ ...endedView(players), viewer }} />);
    expect(rowTexts()).toEqual(["Bob2 drinks", "Annyou1 drink"]);
  });

  it("shows PlayerView.drinks, not the schooled entries in the reveal", () => {
    const [ann] = withDrinks(["Ann"], [7]);
    const reveal = {
      roundIndex: 0,
      entries: [{ playerId: ann.playerId, name: "Ann", answer: "Ohio", group: 0, schooled: true }],
    };
    render(<SummaryView view={{ ...endedView([ann]), reveal }} />);
    expect(rowTexts()).toEqual(["Ann7 drinks"]);
  });

  it("shows no player id, token, or password text", () => {
    const players = withDrinks(["Ann"], [1]);
    const view = {
      ...endedView(players),
      token: "token-secret-value",
      password: "password-secret-value",
    };
    const { container } = render(<SummaryView view={view} />);
    for (const hidden of [players[0].playerId, "token-secret-value", "password-secret-value"]) {
      expect(container.textContent).not.toContain(hidden);
    }
  });

  describe("report card marks", () => {
    const rowOf = (name: string) => rows().find((li) => within(li).queryByText(name) !== null)!;
    const crowd = (n: number, drinksOfFirst: number) =>
      withDrinks(
        Array.from({ length: n }, (_, i) => `P${i}`),
        Array.from({ length: n }, (_, i) => (i === 0 ? drinksOfFirst : 1)),
      );

    it("labels every player tied at the maximum and the minimum, and no one else", () => {
      const players = withDrinks(["Ann", "Bob", "Cy", "Di", "Eve"], [4, 2, 4, 0, 0]);
      render(<SummaryView view={endedView(players)} />);
      const labelsIn = (name: string) =>
        ["Most schooled", "Teacher's pet"].filter((label) => within(rowOf(name)).queryByText(label) !== null);
      expect(["Ann", "Bob", "Cy", "Di", "Eve"].map(labelsIn)).toEqual([
        ["Most schooled"],
        [],
        ["Most schooled"],
        ["Teacher's pet"],
        ["Teacher's pet"],
      ]);
    });

    it("shows no label in a room of two", () => {
      render(<SummaryView view={endedView(withDrinks(["Ann", "Bob"], [0, 5]))} />);
      expect(screen.queryByText(/^(Most schooled|Teacher's pet)$/)).toBeNull();
    });

    it("shows the you pill on the viewer's row only", () => {
      const players = withDrinks(["Ann", "Bob", "Cy"], [1, 2, 3]);
      const viewer = { role: "player" as const, playerId: players[1].playerId, name: "Bob" };
      render(<SummaryView view={{ ...endedView(players), viewer }} />);
      expect(screen.getAllByText("you")).toHaveLength(1);
      expect(within(rowOf("Bob")).getByText("you")).toBeTruthy();
    });

    it.each([
      [15, "+3"],
      [16, "+7"],
    ])("caps the tally by the column count: %i players, 13 drinks shows %s", (n, overflow) => {
      render(<SummaryView view={endedView(crowd(n, 13))} />);
      expect(within(rowOf("P0")).getByText(/^\+\d+$/).textContent).toBe(overflow);
    });

    it("draws each tally in its player's color", () => {
      const players = withDrinks(["Ann", "Bob", "Cy"], [1, 2, 3]).map((p, i) => ({ ...p, color: [4, 1, 2][i] as FishColor }));
      render(<SummaryView view={endedView(players)} />);
      const colorsOf = (name: string) =>
        [...rowOf(name).querySelectorAll("svg")].map((svg) => (svg as SVGElement).style.color);
      expect(["Ann", "Bob", "Cy"].map(colorsOf)).toEqual([
        [fishColorVar(4)],
        [fishColorVar(1), fishColorVar(1)],
        Array(3).fill(fishColorVar(2)),
      ]);
    });
  });
});
