import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { GamePhase, RevealEntry, RoomView, Session } from "@/lib/game/types";
import { RevealView } from "./reveal-view";

vi.mock("@/lib/client/api", () => ({ advanceRoom: vi.fn() }));

const ROOM_ID = "k3m7pq2xya";
const hostSession: Session = { role: "host", token: "host-token" };
const playerSession: Session = { role: "player", playerId: "aaaaaaaaaaaa", token: "t" };

/**
 * Server order: the schooled group first, then unschooled answers, then no answer. Regrouping by
 * displayed text would split "Taco"/"tacos" and join "Pizza"/"PIZZA".
 */
const defaultEntries: RevealEntry[] = [
  { playerId: "zzzzzzzzzzzz", name: "Zoe", answer: "Taco", group: 0, schooled: true },
  { playerId: "aaaaaaaaaaaa", name: "Ann", answer: "tacos", group: 0, schooled: true },
  { playerId: "mmmmmmmmmmmm", name: "Mia", answer: "Pizza", group: 1, schooled: false },
  { playerId: "bbbbbbbbbbbb", name: "Bob", answer: "PIZZA", group: 2, schooled: false },
  { playerId: "eeeeeeeeeeee", name: "Eve", answer: null, group: null, schooled: true },
];

function makeView(phase: GamePhase, viewer: RoomView["viewer"], entries: RevealEntry[] = defaultEntries): RoomView {
  return {
    roomId: ROOM_ID,
    serverNow: 1_700_000_000_000,
    viewer,
    players: entries.map(({ playerId, name }) => ({ playerId, name })),
    promptCount: 5,
    timerSeconds: 60,
    phase,
    round: {
      index: 1,
      prompt: "Name a food",
      deadline: 1_700_000_000_000,
      playerIds: entries.map((e) => e.playerId),
      answeredPlayerIds: entries.filter((e) => e.answer !== null).map((e) => e.playerId),
      myAnswer: null,
    },
    reveal: { roundIndex: 1, entries },
  };
}

const hostViewer: RoomView["viewer"] = { role: "host" };
const playerViewer: RoomView["viewer"] = { role: "player", playerId: "aaaaaaaaaaaa", name: "Ann" };

function renderReveal(view: RoomView, session: Session) {
  return render(
    <RevealView view={view} roomId={ROOM_ID} session={session} applyView={vi.fn()} refresh={vi.fn()} />,
  );
}

afterEach(() => {
  cleanup();
});

describe("RevealView entries", () => {
  it("renders entries in server order, grouped and marked as sent", () => {
    const { container } = renderReveal(makeView("revealed", hostViewer), hostSession);

    expect(screen.getByText("Name a food")).toBeTruthy();
    const rows = Array.from(container.querySelectorAll("li li"), (li) => ({
      name: li.children[0].textContent,
      answer: li.children[1].textContent,
      schooled: /schooled/i.test(li.textContent ?? ""),
    }));
    expect(rows).toEqual([
      { name: "Zoe", answer: "Taco", schooled: true },
      { name: "Ann", answer: "tacos", schooled: true },
      { name: "Mia", answer: "Pizza", schooled: false },
      { name: "Bob", answer: "PIZZA", schooled: false },
      { name: "Eve", answer: "no answer", schooled: true },
    ]);

    const groups = Array.from(container.querySelectorAll("ol > li"), (group) =>
      Array.from(group.querySelectorAll("li"), (li) => li.children[0].textContent),
    );
    expect(groups).toEqual([["Zoe", "Ann"], ["Mia"], ["Bob"], ["Eve"]]);
  });
});

describe("RevealView no-answer entries", () => {
  const noAnswer = (playerId: string, name: string): RevealEntry => ({
    playerId,
    name,
    answer: null,
    group: null,
    schooled: true,
  });
  const taco = { playerId: "tttttttttttt", name: "Tom", answer: "Taco", group: 0, schooled: false };

  it("shows neighbouring no-answer entries as one group", () => {
    const view = makeView("revealed", hostViewer, [taco, noAnswer("n1n1n1n1n1n1", "Nia"), noAnswer("n2n2n2n2n2n2", "Ned")]);
    const { container } = renderReveal(view, hostSession);

    const groups = Array.from(container.querySelectorAll("ol > li"), (group) =>
      Array.from(group.querySelectorAll("li"), (li) => li.children[0].textContent),
    );
    expect(groups).toEqual([["Tom"], ["Nia", "Ned"]]);
  });

  it("marks a lone no-answer entry as schooled", () => {
    const view = makeView("revealed", hostViewer, [taco, noAnswer("n1n1n1n1n1n1", "Nia")]);
    const { container } = renderReveal(view, hostSession);

    const rows = Array.from(container.querySelectorAll("li li"), (li) => li.textContent);
    expect(rows).toHaveLength(2);
    expect(rows[0]).not.toMatch(/schooled/i);
    expect(rows[1]).toMatch(/no answer.*Schooled!/);
  });
});

describe("RevealView role", () => {
  it.each<[string, GamePhase, RoomView["viewer"], Session, { button: string | null; waiting: boolean }]>([
    ["revealed, host", "revealed", hostViewer, hostSession, { button: "Next prompt", waiting: false }],
    ["revealed, player", "revealed", playerViewer, playerSession, { button: null, waiting: true }],
    ["ended, host", "ended", hostViewer, hostSession, { button: null, waiting: false }],
    ["ended, player", "ended", playerViewer, playerSession, { button: null, waiting: false }],
  ])("%s", (_name, phase, viewer, session, expected) => {
    renderReveal(makeView(phase, viewer), session);

    expect(screen.queryByRole("button")?.textContent ?? null).toBe(expected.button);
    expect(screen.queryByText("Waiting for the host") !== null).toBe(expected.waiting);
  });
});

describe("RevealView imports", () => {
  it("loads with HostControls when server-only throws on import", async () => {
    vi.resetModules();
    vi.doMock("server-only", () => {
      throw new Error("server-only imported from a client module");
    });
    const mod = await import("./reveal-view");
    expect(mod.RevealView).toBeTypeOf("function");
    vi.doUnmock("server-only");
  });
});
