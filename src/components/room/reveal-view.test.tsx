import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { GamePhase, RevealEntry, RoomView, Session } from "@/lib/game/types";
import { RevealView } from "./reveal-view";

vi.mock("@/lib/client/api", () => ({ advanceRoom: vi.fn() }));

const ROOM_ID = "k3m7pq2xya";
const hostSession: Session = { role: "host", token: "host-token" };
const playerSession: Session = { role: "player", playerId: "aaaaaaaaaaaa", token: "t" };

/**
 * Server order: the schooled group first, then unschooled answers, then no answer. Regrouping by
 * displayed text would split "Taco"/"tacos" and join "Pizza"/"PIZZA". The group's heading is
 * "taco", the first member's readable form, which matches neither member's answer text.
 */
const defaultEntries: RevealEntry[] = [
  { playerId: "zzzzzzzzzzzz", name: "Zoe", answer: "Taco", group: 0, schooled: true, heading: "taco" },
  { playerId: "aaaaaaaaaaaa", name: "Ann", answer: "tacos", group: 0, schooled: true, heading: "taco" },
  { playerId: "mmmmmmmmmmmm", name: "Mia", answer: "Pizza", group: 1, schooled: false },
  { playerId: "bbbbbbbbbbbb", name: "Bob", answer: "PIZZA", group: 2, schooled: false },
  { playerId: "eeeeeeeeeeee", name: "Eve", answer: null, group: null, schooled: true },
];

function makeView(phase: GamePhase, viewer: RoomView["viewer"], entries: RevealEntry[] = defaultEntries): RoomView {
  return {
    roomId: ROOM_ID,
    serverNow: 1_700_000_000_000,
    viewer,
    players: entries.map(({ playerId, name }) => ({ playerId, name, drinks: 0 })),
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

const sectionNames = (section: HTMLElement) =>
  Array.from(section.querySelectorAll("li"), (li) => li.textContent);

describe("RevealView entries", () => {
  it("renders one section per schooled group in server order, with a heading, names and one marker", () => {
    const { container } = renderReveal(makeView("revealed", hostViewer), hostSession);

    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Name a food");
    const sections = Array.from(container.querySelectorAll("ol > li > section"), (s) => s as HTMLElement);
    expect(sections).toHaveLength(2);

    const [tacos, none] = sections;
    expect(within(tacos).getAllByRole("heading").map((h) => [h.tagName, h.textContent])).toEqual([["H3", "taco"]]);
    expect(sectionNames(tacos)).toEqual(["Zoe", "Ann"]);
    expect(within(tacos).getAllByText("Schooled!")).toHaveLength(1);
    expect(tacos.textContent).not.toMatch(/tacos|Taco/);

    expect(within(none).getByRole("heading").textContent).toBe("No answer");
    expect(sectionNames(none)).toEqual(["Eve"]);
    expect(within(none).getAllByText("Schooled!")).toHaveLength(1);
  });

  it("renders an unschooled entry as name and answer with no marker or section heading", () => {
    const { container } = renderReveal(makeView("revealed", hostViewer), hostSession);

    const rows = Array.from(container.querySelectorAll("ol > li"), (li) => li.textContent);
    expect(rows.slice(1, 3)).toEqual(["MiaPizza", "BobPIZZA"]);
    expect(screen.getAllByRole("heading").map((h) => h.textContent)).toEqual(["Name a food", "taco", "No answer"]);
    expect(screen.getAllByText("Schooled!")).toHaveLength(2);
  });

  it("falls back to the first entry's answer as the heading when a stored reveal has no heading", () => {
    const stored = defaultEntries.map((entry) => ({ ...entry, heading: undefined }));
    renderReveal(makeView("revealed", hostViewer, stored), hostSession);

    expect(screen.getByRole("heading", { level: 3, name: "Taco" })).toBeTruthy();
  });
});

describe("RevealView phrases", () => {
  const withPhrase = (entry: RevealEntry, phrase?: string): RevealEntry => ({ ...entry, phrase });
  const phraseEntries = (): RevealEntry[] => [
    withPhrase(defaultEntries[0], "Phrase for the tacos"),
    withPhrase(defaultEntries[1], "Phrase for the tacos"),
    withPhrase(defaultEntries[2], "Stray unschooled phrase"),
    withPhrase(defaultEntries[3], "Stray unschooled phrase"),
    withPhrase(defaultEntries[4], "Phrase for the quiet ones"),
  ];

  it("shows each group's server phrase once, inside its own section, and none in an unschooled row", () => {
    const { container } = renderReveal(makeView("revealed", hostViewer, phraseEntries()), hostSession);

    const [tacos, none] = Array.from(container.querySelectorAll<HTMLElement>("ol > li > section"));
    expect(within(tacos).getAllByText("Phrase for the tacos")).toHaveLength(1);
    expect(within(tacos).queryByText("Phrase for the quiet ones")).toBeNull();
    expect(within(none).getAllByText("Phrase for the quiet ones")).toHaveLength(1);
    expect(within(none).queryByText("Phrase for the tacos")).toBeNull();
    expect(screen.getAllByText(/^Phrase for/)).toHaveLength(2);
    expect(screen.queryByText("Stray unschooled phrase")).toBeNull();
    expect(sectionNames(tacos)).toEqual(["Zoe", "Ann"]);
    const rows = Array.from(container.querySelectorAll("ol > li"), (li) => li.textContent);
    expect(rows.slice(1, 3)).toEqual(["MiaPizza", "BobPIZZA"]);
  });

  it("renders a stored reveal without a phrase with no phrase text and no extra paragraph", () => {
    const { container } = renderReveal(makeView("revealed", hostViewer), hostSession);

    expect(container.querySelectorAll("ol > li > section p")).toHaveLength(0);
    expect(screen.queryByText(/phrase/i)).toBeNull();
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

  it("shows neighbouring no-answer entries as one section", () => {
    const view = makeView("revealed", hostViewer, [taco, noAnswer("n1n1n1n1n1n1", "Nia"), noAnswer("n2n2n2n2n2n2", "Ned")]);
    const { container } = renderReveal(view, hostSession);

    const sections = container.querySelectorAll<HTMLElement>("ol > li > section");
    expect(sections).toHaveLength(1);
    expect(sectionNames(sections[0])).toEqual(["Nia", "Ned"]);
  });

  it("shows a lone no-answer entry as a section headed no answer with one marker", () => {
    const view = makeView("revealed", hostViewer, [taco, noAnswer("n1n1n1n1n1n1", "Nia")]);
    const { container } = renderReveal(view, hostSession);

    const section = container.querySelector<HTMLElement>("ol > li > section")!;
    expect(within(section).getByRole("heading", { level: 3 }).textContent).toBe("No answer");
    expect(sectionNames(section)).toEqual(["Nia"]);
    expect(within(section).getAllByText("Schooled!")).toHaveLength(1);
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
