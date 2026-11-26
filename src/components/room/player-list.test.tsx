import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { makePlayers, makeRoomView } from "./room-view-fixture";
import { PlayerList } from "./player-list";

afterEach(cleanup);

const rowNames = () => screen.queryAllByRole("listitem").map((li) => li.textContent);

it("renders players in the order given, not sorted", () => {
  const names = ["Zed", "Amy", "Mia"];
  expect([...names].sort()).not.toEqual(names);
  render(<PlayerList view={makeRoomView({ players: makePlayers(names) })} />);
  expect(rowNames()).toEqual(names);
});

it("renders an empty list without error", () => {
  render(<PlayerList view={makeRoomView({ players: [] })} />);
  expect(screen.getByRole("list")).toBeTruthy();
  expect(rowNames()).toEqual([]);
});

it("shows only names: no player id, token, or password text", () => {
  const view = {
    ...makeRoomView({ players: makePlayers(["Ann"]) }),
    token: "token-secret-value",
    password: "password-secret-value",
    hostToken: "host-secret-value",
  };
  const { container } = render(<PlayerList view={view} />);
  expect(container.textContent).toContain("Ann");
  for (const hidden of [
    view.players[0].playerId,
    "token-secret-value",
    "password-secret-value",
    "host-secret-value",
  ]) {
    expect(container.textContent).not.toContain(hidden);
  }
});

const withDrinks = (names: string[], drinks: number[]) =>
  makePlayers(names).map((p, i) => ({ ...p, drinks: drinks[i] }));

describe("PlayerList drinks", () => {
  const players = withDrinks(["Zed", "Amy", "Mia"], [2, 0, 5]);

  it.each(["answering", "revealed", "ended"] as const)(
    "shows each player's own count in %s, including 0, and none in the lobby",
    (phase) => {
      const lobby = render(<PlayerList view={makeRoomView({ players, phase: "lobby" })} />);
      expect(rowNames()).toEqual(["Zed", "Amy", "Mia"]);
      lobby.unmount();

      render(<PlayerList view={makeRoomView({ players, phase })} />);
      expect(rowNames()).toEqual(["Zed2 drinks", "Amy0 drinks", "Mia5 drinks"]);
    },
  );

  it("reads 1 as a singular drink", () => {
    const one = withDrinks(["Ann"], [1]);
    render(<PlayerList view={makeRoomView({ players: one, phase: "answering" })} />);
    expect(rowNames()).toEqual(["Ann1 drink"]);
  });

  it("keeps the view's order, not the drinks order, and marks the viewer's row", () => {
    const viewer = { role: "player" as const, playerId: players[1].playerId, name: "Amy" };
    render(<PlayerList view={makeRoomView({ players, phase: "answering", viewer })} />);
    const rows = screen.getAllByRole("listitem");
    expect(rows.map((li) => li.firstChild?.textContent)).toEqual(["Zed", "Amy", "Mia"]);
    expect(rows.map((li) => li.textContent?.includes("you"))).toEqual([false, true, false]);
  });

  it("shows PlayerView.drinks, not the schooled entries in the reveal", () => {
    const [ann] = withDrinks(["Ann"], [7]);
    const reveal = {
      roundIndex: 0,
      entries: [{ playerId: ann.playerId, name: "Ann", answer: "Ohio", group: 0, schooled: true }],
    };
    render(<PlayerList view={makeRoomView({ players: [ann], phase: "revealed", reveal })} />);
    expect(rowNames()).toEqual(["Ann7 drinks"]);
  });
});
