import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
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
