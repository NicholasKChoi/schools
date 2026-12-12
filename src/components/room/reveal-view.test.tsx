import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { reviewRound, type ApiResult } from "@/lib/client/api";
import { fallbackFishColor, fishColorVar, type FishColor } from "@/lib/game/fish-color";
import type { GamePhase, MergeSuggestion, RevealEntry, RoomView, Session } from "@/lib/game/types";
import { RevealView } from "./reveal-view";
import { makeRoomView, ROOM_ID } from "./room-view-fixture";

vi.mock("@/lib/client/api", () => ({ advanceRoom: vi.fn(), reviewRound: vi.fn(), skipPrompt: vi.fn(), endGame: vi.fn() }));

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

function makeView(
  phase: GamePhase,
  viewer: RoomView["viewer"],
  entries: RevealEntry[] = defaultEntries,
  roundIndex = 1,
): RoomView {
  return makeRoomView({
    viewer,
    players: entries.map(({ playerId, name }, i) => ({
      playerId,
      name,
      drinks: 0,
      color: (i % 5) as FishColor,
    })),
    promptCount: 5,
    phase,
    round: {
      index: roundIndex,
      prompt: "Name a food",
      deadline: 1_700_000_000_000,
      playerIds: entries.map((e) => e.playerId),
      answeredPlayerIds: entries.filter((e) => e.answer !== null).map((e) => e.playerId),
      myAnswer: null,
    },
    reveal: { roundIndex: 1, entries },
  });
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

const cardsOf = (container: HTMLElement) => Array.from(container.querySelectorAll<HTMLElement>("ol > li"));
const nameElements = (card: HTMLElement) =>
  Array.from(card.querySelectorAll("p.font-medium > span > span:first-child, li > span:first-child"), (n) => n.textContent);
const fishOf = (card: HTMLElement) => Array.from(card.querySelectorAll<SVGElement>("svg"));
const fishColors = (card: HTMLElement) => fishOf(card).map((fish) => fish.style.color);
const stampsOf = (card: HTMLElement) =>
  Array.from(card.querySelectorAll('[aria-hidden="true"]')).filter((el) => (el.textContent ?? "").includes("−1"));
const cardHeadings = (card: HTMLElement) => Array.from(card.querySelectorAll("h3"), (h) => h.textContent);
const cssVar = (color: FishColor) => `var(--f${color + 1})`;

const mk = (playerId: string, name: string, answer: string | null, group: number | null, extra: Partial<RevealEntry> = {}): RevealEntry => ({
  playerId,
  name,
  answer,
  group,
  schooled: answer === null || group === null || Boolean(extra.schooled),
  ...extra,
});

describe("RevealView entries", () => {
  it("renders a school as one section with the server heading, a stamp, member-colored fish in order and one hidden marker", () => {
    const { container } = renderReveal(makeView("revealed", hostViewer), hostSession);

    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Name a food");
    const cards = cardsOf(container);
    expect(cards).toHaveLength(4);
    const [tacos, mia, bob, none] = cards;

    expect(tacos.querySelectorAll("section")).toHaveLength(1);
    expect(cardHeadings(tacos)).toEqual(["taco"]);
    expect(nameElements(tacos)).toEqual(["Zoe", "Ann"]);
    expect(fishColors(tacos)).toEqual([cssVar(0), cssVar(1)]);
    expect(stampsOf(tacos).map((s) => s.textContent)).toEqual(["SCHOOLED −1"]);
    expect(within(tacos).getAllByText("Schooled!")).toHaveLength(1);
    expect(tacos.textContent).not.toMatch(/tacos|Taco/);

    expect([mia, bob].map((card) => card.querySelectorAll("section").length)).toEqual([0, 0]);
    expect(cardHeadings(none)).toEqual(["No answer"]);
    expect(nameElements(none)).toEqual(["Eve"]);
    expect(screen.getAllByText("Schooled!")).toHaveLength(2);
  });

  it("separates the names of a school with a middle dot", () => {
    const { container } = renderReveal(makeView("revealed", playerViewer), playerSession);

    expect(container.querySelector("p.font-medium")?.textContent).toBe("Zoe · Ann");
  });

  it("renders each lone answer as its own card with a flipped bobbing fish in the player's color, a caption, the name and the answer once", () => {
    const { container } = renderReveal(makeView("revealed", hostViewer), hostSession);

    const [, mia, bob] = cardsOf(container);
    expect(mia.querySelector("span.font-medium")?.textContent).toBe("Mia");
    expect(bob.querySelector("span.font-medium")?.textContent).toBe("Bob");
    expect(mia.textContent).toContain("Swam alone. Safe.");
    expect(bob.textContent).toContain("Swam alone. Safe.");
    expect(mia.textContent?.match(/Pizza/g)).toHaveLength(1);
    expect(bob.textContent?.match(/PIZZA/g)).toHaveLength(1);
    expect(fishColors(mia)).toEqual([cssVar(2)]);
    expect(fishColors(bob)).toEqual([cssVar(3)]);
    const loneFishClass = fishOf(mia)[0].getAttribute("class") ?? "";
    expect(loneFishClass).toContain("-scale-x-100");
    expect(loneFishClass).toContain("motion-safe:animate-bob");
    expect(loneFishClass).not.toContain("bobflip");
    for (const card of [mia, bob]) {
      expect(stampsOf(card)).toHaveLength(0);
      expect(within(card).queryByText("Schooled!")).toBeNull();
      expect(card.querySelectorAll("h3")).toHaveLength(0);
    }
  });

  it("falls back to the first entry's answer as the heading when a stored reveal has no heading", () => {
    const stored = defaultEntries.map((entry) => ({ ...entry, heading: undefined }));
    renderReveal(makeView("revealed", hostViewer, stored), hostSession);

    expect(screen.getByRole("heading", { level: 3, name: "Taco" })).toBeTruthy();
  });

  it("draws entries whose players left the room in each id's fallback color, lone and in a school", () => {
    const strays = ["zzzzzzzzzzzz", "yyyyyyyyyyyy", "xxxxxxxxxxxx"];
    expect(strays.map(fallbackFishColor).every((color) => color !== 0)).toBe(true);
    const entries = [mk(strays[0], "Zed", "Taco", 0), mk(strays[1], "Yan", "Pie", 1, { schooled: true }), mk(strays[2], "Xia", "Pie", 1, { schooled: true })];
    const { container } = renderReveal({ ...makeView("revealed", playerViewer, entries), players: [] }, playerSession);

    const [lone, school] = cardsOf(container);
    expect(fishColors(lone)).toEqual([cssVar(fallbackFishColor(strays[0]))]);
    expect(fishColors(school)).toEqual([cssVar(fallbackFishColor(strays[1])), cssVar(fallbackFishColor(strays[2]))]);
  });
});

describe("RevealView name colors", () => {
  const ids = { zed: "zzzzzzzzzzzz", yan: "yyyyyyyyyyyy", lou: "llllllllllll", ray: "rrrrrrrrrrrr", gus: "gggggggggggg", nia: "nnnnnnnnnnnn" };
  const entries = [
    mk(ids.zed, "Zed", "Pie", 0, { schooled: true }),
    mk(ids.yan, "Yan", "Pie", 0, { schooled: true }),
    mk(ids.lou, "Lou", "Taco", 1),
    mk(ids.ray, "Ray", "Spam", null, { rejected: true }),
    mk(ids.gus, "Gus", "Cake", 2),
    mk(ids.nia, "Nia", null, null),
  ];
  const colors: Record<string, FishColor> = { [ids.zed]: 4, [ids.yan]: 2, [ids.lou]: 3, [ids.ray]: 1, [ids.nia]: 4 };
  const view = () => {
    const base = makeView("revealed", hostViewer, entries);
    const players = base.players.filter((p) => p.playerId !== ids.gus).map((p) => ({ ...p, color: colors[p.playerId] }));
    return { ...base, players };
  };

  it.each([
    ["a schooled run", "Zed", 4],
    ["a schooled run", "Yan", 2],
    ["a lone answer", "Lou", 3],
    ["the disqualified list", "Ray", 1],
    ["a no-answer run", "Nia", 4],
    ["a player who left the room", "Gus", fallbackFishColor("gggggggggggg")],
  ] as [string, string, FishColor][])("colors the name in %s (%s) with its player's fish color", (_site, name, color) => {
    renderReveal(view(), hostSession);

    expect(screen.getByText(name).style.color).toBe(fishColorVar(color));
  });

  it("gives the name the same color as that player's fish", () => {
    const { container } = renderReveal(view(), hostSession);

    const lou = cardsOf(container).find((card) => within(card).queryByText("Lou"))!;
    expect(fishColors(lou)).toEqual([screen.getByText("Lou").style.color]);
  });
});

describe("RevealView stamps", () => {
  const school = (group: number, ...names: string[]): RevealEntry[] =>
    names.map((name) => mk(`${name}${group}`.padEnd(12, "x"), name, `Answer ${group}`, group, { schooled: true }));
  const lone = mk("llllllllllll", "Lou", "Solo", 5);
  const none = mk("nnnnnnnnnnnn", "Nia", null, null);
  const rejected = mk("rrrrrrrrrrrr", "Ray", "Spam", null, { rejected: true });

  it("reads SCHOOLED on the first school in render order, SEE ME on each later one, and none on other cards", () => {
    const entries = [lone, ...school(3, "Eli", "Fay"), ...school(1, "Ann", "Bea"), ...school(2, "Cal", "Dee"), none, rejected];
    const { container } = renderReveal(makeView("revealed", playerViewer, entries), playerSession);

    const cards = cardsOf(container);
    expect(cards).toHaveLength(6);
    expect(cards.map((card) => stampsOf(card).map((s) => s.textContent))).toEqual([
      [],
      ["SCHOOLED −1"],
      ["SEE ME −1"],
      ["SEE ME −1"],
      [],
      [],
    ]);
  });

  it("hides every stamp from assistive tech so Schooled! is read once per school", () => {
    renderReveal(makeView("revealed", playerViewer, [...school(1, "Ann", "Bea"), ...school(2, "Cal", "Dee")]), playerSession);

    const stamps = screen.getAllByText(/^(SCHOOLED|SEE ME)/);
    expect(stamps).toHaveLength(2);
    expect(stamps.map((stamp) => stamp.getAttribute("aria-hidden"))).toEqual(["true", "true"]);
    expect(screen.getAllByText("Schooled!")).toHaveLength(2);
  });

  it.each<[string, number, number]>([
    ["8 members", 8, 0],
    ["9 members", 9, 1],
  ])("caps the fish of a school at 8 and shows the count past it: %s", (_name, size, counts) => {
    const names = Array.from({ length: size }, (_, i) => `Pal${i}`);
    const { container } = renderReveal(makeView("revealed", playerViewer, school(1, ...names)), playerSession);

    const card = cardsOf(container)[0];
    expect(fishOf(card)).toHaveLength(8);
    expect(card.textContent?.match(/×/g)?.length ?? 0).toBe(counts);
    if (counts) expect(card.textContent).toContain("×9");
    expect(nameElements(card)).toEqual(names);
  });
});

describe("RevealView lone answers", () => {
  it("renders two lone answers the server grouped apart as two cards, never merged by text", () => {
    const entries = [mk("aaaaaaaaaaaa", "Ann", "Pizza", 1), mk("bbbbbbbbbbbb", "Bob", "PIZZA", 2)];
    const { container } = renderReveal(makeView("revealed", playerViewer, entries), playerSession);

    const cards = cardsOf(container);
    expect(cards).toHaveLength(2);
    expect(cards.map((card) => stampsOf(card).length)).toEqual([0, 0]);
  });
});

describe("RevealView phrases", () => {
  it("renders none of an entry's phrase anywhere", () => {
    const withPhrase = defaultEntries.map((entry) => ({ ...entry, phrase: `Phrase for ${entry.name}` }));
    const rejected = mk("rrrrrrrrrrrr", "Ray", "Spam", null, { rejected: true, phrase: "Phrase for Ray" });
    const { container } = renderReveal(makeView("revealed", hostViewer, [...withPhrase, rejected]), hostSession);

    expect(container.textContent).not.toMatch(/Phrase for/);
  });
});

describe("RevealView no-answer entries", () => {
  const noAnswer = (playerId: string, name: string): RevealEntry => mk(playerId, name, null, null);
  const taco = mk("tttttttttttt", "Tom", "Taco", 0);

  it("shows neighbouring no-answer entries as one card", () => {
    const view = makeView("revealed", hostViewer, [taco, noAnswer("n1n1n1n1n1n1", "Nia"), noAnswer("n2n2n2n2n2n2", "Ned")]);
    const { container } = renderReveal(view, hostSession);

    const cards = cardsOf(container);
    expect(cards).toHaveLength(2);
    expect(nameElements(cards[1])).toEqual(["Nia", "Ned"]);
    expect(fishOf(cards[1])).toHaveLength(1);
  });

  it("shows a no-answer run as a muted outline belly-up fish, a caption, a heading, a hidden marker and no stamp", () => {
    const view = makeView("revealed", hostViewer, [taco, noAnswer("n1n1n1n1n1n1", "Nia")]);
    const { container } = renderReveal(view, hostSession);

    const [lone, none] = cardsOf(container);
    expect(cardHeadings(none)).toEqual(["No answer"]);
    expect(none.textContent).toContain("Floating.");
    expect(within(none).getAllByText("Schooled!")).toHaveLength(1);
    expect(stampsOf(none)).toHaveLength(0);
    const [fish] = fishOf(none);
    expect(fishOf(none)).toHaveLength(1);
    expect(fish.style.color).toBe("var(--ink-soft)");
    expect(fish.querySelector("path[fill='none']")).not.toBeNull();
    expect(fish.style.transform).toBe("rotate(180deg)");
    expect(fishOf(lone)[0].style.transform).toBe("");
  });
});

describe("RevealView role", () => {
  it.each<[string, GamePhase, RoomView["viewer"], Session, { next: boolean; buttons: boolean; waiting: boolean }]>([
    ["revealed, host", "revealed", hostViewer, hostSession, { next: true, buttons: true, waiting: false }],
    ["revealed, player", "revealed", playerViewer, playerSession, { next: false, buttons: false, waiting: true }],
    ["ended, host", "ended", hostViewer, hostSession, { next: false, buttons: false, waiting: false }],
    ["ended, player", "ended", playerViewer, playerSession, { next: false, buttons: false, waiting: false }],
  ])("%s", (_name, phase, viewer, session, expected) => {
    renderReveal(makeView(phase, viewer), session);

    expect(screen.queryByRole("button", { name: "Next prompt" }) !== null).toBe(expected.next);
    expect(screen.queryAllByRole("button").length > 0).toBe(expected.buttons);
    expect(screen.queryByText("Waiting for the host") !== null).toBe(expected.waiting);
  });
});

describe("RevealView late joiner", () => {
  const lateViewer: RoomView["viewer"] = { role: "player", playerId: "llllllllllll", name: "Lee" };
  const lateSession: Session = { role: "player", playerId: "llllllllllll", token: "t" };
  const note = "You joined after this round started; you play from the next round.";

  function withLateViewer(phase: GamePhase, roundIndex = 1) {
    const view = makeView(phase, lateViewer, defaultEntries, roundIndex);
    const players = [...view.players, { playerId: "llllllllllll", name: "Lee", drinks: 0, color: 0 as FishColor }];
    return { ...view, players };
  }

  it("tells a player outside the round they play from the next round, and still shows waiting", () => {
    const view = withLateViewer("revealed");
    expect(view.players.some((p) => p.playerId === "llllllllllll")).toBe(true);
    expect(view.round?.playerIds).not.toContain("llllllllllll");

    renderReveal(view, lateSession);

    expect(screen.getByText(note)).toBeTruthy();
    expect(screen.getByText("Waiting for the host")).toBeTruthy();
  });

  it("shows no note on the last round, only waiting, while the round before it shows the note", () => {
    const before = withLateViewer("revealed", 3);
    expect(before.promptCount).toBe(5);
    renderReveal(before, lateSession);
    expect(screen.getByText(note)).toBeTruthy();
    cleanup();

    renderReveal(withLateViewer("revealed", 4), lateSession);

    expect(screen.queryByText(note)).toBeNull();
    expect(screen.getByText("Waiting for the host")).toBeTruthy();
  });

  it.each<[string, RoomView, Session]>([
    ["a player in the round", makeView("revealed", playerViewer), playerSession],
    ["the host", { ...withLateViewer("revealed"), viewer: hostViewer }, hostSession],
    ["a player outside the round when the game has ended", withLateViewer("ended"), lateSession],
  ])("shows no note to %s", (_name, view, session) => {
    renderReveal(view, session);

    expect(screen.queryByText(note)).toBeNull();
  });
});

describe("RevealView rejected section", () => {
  const rejectedEntry = (playerId: string, name: string, answer: string, group: number | null): RevealEntry =>
    mk(playerId, name, answer, group, { schooled: true, rejected: true });
  const entries: RevealEntry[] = [
    { playerId: "mmmmmmmmmmmm", name: "Mia", answer: "Pizza", group: 1, schooled: false },
    { playerId: "eeeeeeeeeeee", name: "Eve", answer: null, group: null, schooled: true },
    rejectedEntry("rrrrrrrrrrrr", "Ray", "Spam", null),
    rejectedEntry("xxxxxxxxxxxx", "Rex", "Eggs", 7),
  ];

  it.each<[string, RoomView["viewer"], Session, boolean]>([
    ["host", hostViewer, hostSession, true],
    ["player", playerViewer, playerSession, false],
  ])("renders every rejected entry as one card after the no-answer card for a %s", (_name, viewer, session, undo) => {
    const { container } = renderReveal(makeView("revealed", viewer, entries), session);

    const cards = cardsOf(container);
    expect(cards.map((card) => cardHeadings(card)[0] ?? null)).toEqual([null, "No answer", "Rejected"]);
    const rejected = cards[2];
    expect(nameElements(rejected)).toEqual(["Ray", "Rex"]);
    expect(Array.from(rejected.querySelectorAll("del"), (d) => d.textContent)).toEqual(["Spam", "Eggs"]);
    expect(within(rejected).getAllByText("Schooled!")).toHaveLength(1);
    expect(within(rejected).getAllByText("Disqualified by the host.")).toHaveLength(1);
    expect(stampsOf(rejected)).toHaveLength(0);
    expect(within(rejected).queryAllByRole("button", { name: /^Undo/ }).length > 0).toBe(undo);
    expect(nameElements(cards[1])).toEqual(["Eve"]);
  });

  it("draws one fish per rejected entry in that player's color, each with a red bar", () => {
    const view = makeView("revealed", playerViewer, entries);
    const { container } = renderReveal(view, playerSession);

    const rejected = cardsOf(container)[2];
    expect(fishColors(rejected)).toEqual([cssVar(2), cssVar(3)]);
    const bars = Array.from(rejected.querySelectorAll<HTMLElement>("span.bg-red"));
    expect(bars).toHaveLength(2);
    expect(bars.map((bar) => bar.style.transform)).toEqual(["rotate(-14deg)", "rotate(-14deg)"]);
  });

  it.each<[string, RevealEntry, boolean]>([
    ["a schooled card before it", mk("ssssssssssss", "Sue", "Taco", 4, { schooled: true }), false],
    ["a lone card before it", mk("uuuuuuuuuuuu", "Uma", "Taco", 4), false],
    ["a schooled card after it", mk("ssssssssssss", "Sue", "Taco", 4, { schooled: true }), true],
    ["a lone card after it", mk("uuuuuuuuuuuu", "Uma", "Taco", 4), true],
  ])("does not group a rejected entry into %s that has the same group", (_name, neighbour, neighbourLast) => {
    const ray = rejectedEntry("rrrrrrrrrrrr", "Ray", "Spam", 4);
    const view = makeView("revealed", playerViewer, neighbourLast ? [ray, neighbour] : [neighbour, ray]);
    const { container } = renderReveal(view, playerSession);

    const rejected = cardsOf(container).filter((card) => cardHeadings(card).includes("Rejected"));
    expect(rejected).toHaveLength(1);
    expect(nameElements(rejected[0])).toEqual(["Ray"]);
    expect(container.textContent).toContain(neighbour.name);
  });

  it("renders no Rejected card when no entry is rejected", () => {
    renderReveal(makeView("revealed", playerViewer), playerSession);

    expect(screen.queryByText("Rejected")).toBeNull();
  });
});

describe("RevealView motion and keys", () => {
  const sameNodes = (a: HTMLElement[], b: HTMLElement[]) => a.length === b.length && a.every((node, i) => node === b[i]);

  it("keeps every card's DOM node across a re-render of an equal view", () => {
    const { container, rerender } = renderReveal(makeView("revealed", hostViewer), hostSession);
    const before = cardsOf(container);

    const next = makeView("revealed", hostViewer, defaultEntries.map((entry) => ({ ...entry })));
    rerender(<RevealView view={next} roomId={ROOM_ID} session={hostSession} applyView={vi.fn()} refresh={vi.fn()} />);

    expect(before).toHaveLength(4);
    expect(sameNodes(before, cardsOf(container))).toBe(true);
  });

  it("keeps the other cards' nodes when a player joins a later card", () => {
    const { container, rerender } = renderReveal(makeView("revealed", hostViewer), hostSession);
    const before = cardsOf(container);

    const joined = [...defaultEntries.slice(0, 3), mk("bbbbbbbbbbbb", "Bob", "PIZZA", 2, { schooled: true }), mk("cccccccccccc", "Cy", "PIZZA", 2, { schooled: true }), defaultEntries[4]];
    const next = makeView("revealed", hostViewer, joined);
    rerender(<RevealView view={next} roomId={ROOM_ID} session={hostSession} applyView={vi.fn()} refresh={vi.fn()} />);

    const after = cardsOf(container);
    expect(nameElements(after[2])).toEqual(["Bob", "Cy"]);
    expect(sameNodes([before[0], before[1], before[3]], [after[0], after[1], after[3]])).toBe(true);
  });

  it("keeps the surviving cards' nodes when an earlier card disappears", () => {
    const { container, rerender } = renderReveal(makeView("revealed", hostViewer), hostSession);
    const before = cardsOf(container);

    const next = makeView("revealed", hostViewer, defaultEntries.filter((entry) => entry.name !== "Mia"));
    rerender(<RevealView view={next} roomId={ROOM_ID} session={hostSession} applyView={vi.fn()} refresh={vi.fn()} />);

    expect(sameNodes([before[0], before[2], before[3]], cardsOf(container))).toBe(true);
  });

  it("puts every animation behind motion-safe and staggers card n by n times 80 ms, with each stamp a little later", () => {
    const entries = [...defaultEntries, mk("rrrrrrrrrrrr", "Ray", "Spam", null, { rejected: true })];
    const { container } = renderReveal(makeView("revealed", playerViewer, entries), playerSession);

    const animated = Array.from(container.querySelectorAll("[class]"), (el) => el.getAttribute("class") ?? "")
      .flatMap((classes) => classes.split(/\s+/))
      .filter((cls) => cls.includes("animate-"));
    expect(animated.length).toBeGreaterThan(4);
    expect(animated.filter((cls) => !cls.startsWith("motion-safe:animate-"))).toEqual([]);

    const cards = cardsOf(container);
    expect(cards.map((card) => card.style.animationDelay)).toEqual(["0ms", "80ms", "160ms", "240ms", "320ms"]);
    expect(stampsOf(cards[0]).map((stamp) => (stamp as HTMLElement).style.animationDelay)).toEqual(["150ms"]);
  });
});

describe("RevealView review controls", () => {
  const reviewEntries: RevealEntry[] = [
    mk("zzzzzzzzzzzz", "Zoe", "Taco", 3, { schooled: true, heading: "taco", merged: true }),
    mk("aaaaaaaaaaaa", "Ann", "tacos", 3, { schooled: true, heading: "taco", merged: true }),
    mk("cccccccccccc", "Cal", "Cake", 5, { schooled: true, heading: "cake" }),
    mk("dddddddddddd", "Dee", "cake", 5, { schooled: true, heading: "cake" }),
    mk("mmmmmmmmmmmm", "Mia", "Pizza", 8),
    mk("eeeeeeeeeeee", "Eve", null, null),
    mk("rrrrrrrrrrrr", "Ray", "Spam", null, { rejected: true }),
    mk("xxxxxxxxxxxx", "Rex", "Eggs", null, { rejected: true }),
  ];

  const reviewMock = vi.mocked(reviewRound);
  const applyView = vi.fn();
  const refresh = vi.fn();
  const hostView = (entries = reviewEntries, roundIndex = 1) => makeView("revealed", hostViewer, entries, roundIndex);

  function renderHost(view = hostView()) {
    const props = { roomId: ROOM_ID, session: hostSession, applyView, refresh };
    const r = render(<RevealView {...props} view={view} />);
    return { ...r, rerender: (next: RoomView) => r.rerender(<RevealView {...props} view={next} />) };
  }

  function renderWithTwoSelected() {
    const rendered = renderHost();
    fireEvent.click(toggle("Select taco"));
    fireEvent.click(toggle("Select cake"));
    return rendered;
  }

  const names = (buttons: HTMLElement[]) => buttons.map((b) => b.getAttribute("aria-label") ?? b.textContent);
  // "Merge" alone is the M2 control; a suggestion's Merge button names its pair after the word.
  const controlButtons = () => screen.queryAllByRole("button", { name: /^(Select|Merge$|Split|Reject|Undo)/ });
  const toggle = (name: string) => screen.getByRole("button", { name });
  const merge = () => screen.getByRole("button", { name: "Merge" }) as HTMLButtonElement;
  const pressed = () => screen.queryAllByRole("button", { pressed: true });
  const nextPromptDisabled = () => screen.getByRole("button", { name: "Next prompt" }).matches(":disabled");

  const ok = (view: RoomView): ApiResult<RoomView> => ({ ok: true, data: view });
  const fail = (code: string, message: string): ApiResult<RoomView> =>
    ({ ok: false, status: 400, error: { code, message } }) as ApiResult<RoomView>;

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("shows the review controls to the host in revealed and to no one else", () => {
    renderHost();
    expect(names(controlButtons())).toEqual([
      "Select taco",
      "Split taco",
      "Reject Zoe's answer",
      "Reject Ann's answer",
      "Select cake",
      "Reject Cal's answer",
      "Reject Dee's answer",
      "Select Mia's answer",
      "Reject Mia's answer",
      "Undo rejecting Ray's answer",
      "Undo rejecting Rex's answer",
      "Merge",
    ]);
    cleanup();

    renderReveal(makeView("revealed", playerViewer, reviewEntries), playerSession);
    expect(controlButtons()).toHaveLength(0);
    expect(screen.getByRole("heading", { name: "Rejected" })).toBeTruthy();
    cleanup();

    renderReveal(makeView("ended", hostViewer, reviewEntries), hostSession);
    expect(controlButtons()).toHaveLength(0);
    cleanup();

    renderReveal(makeView("ended", playerViewer, reviewEntries), playerSession);
    expect(controlButtons()).toHaveLength(0);
  });

  it("enables Merge from two selected groups and sends the group numbers once each", async () => {
    reviewMock.mockResolvedValue(ok(hostView()));
    renderHost();

    expect(merge().disabled).toBe(true);
    expect(toggle("Select taco").textContent).toBe("Select");
    fireEvent.click(toggle("Select taco"));
    expect(toggle("Select taco").getAttribute("aria-pressed")).toBe("true");
    expect(toggle("Select taco").textContent).toBe("Selected");
    expect(merge().disabled).toBe(true);
    fireEvent.click(toggle("Select Mia's answer"));
    expect(merge().disabled).toBe(false);

    await act(async () => {
      fireEvent.click(merge());
    });

    expect(reviewMock).toHaveBeenCalledTimes(1);
    expect(reviewMock).toHaveBeenCalledWith(ROOM_ID, hostSession, {
      roundIndex: 1,
      op: { type: "merge", groups: [3, 8] },
    });
  });

  it("deselects a selected group when its toggle is pressed again", () => {
    renderHost();

    fireEvent.click(toggle("Select taco"));
    fireEvent.click(toggle("Select cake"));
    fireEvent.click(toggle("Select taco"));

    expect(pressed().map((b) => b.getAttribute("aria-label"))).toEqual(["Select cake"]);
    expect(merge().disabled).toBe(true);
  });

  it.each<[string, string, object]>([
    ["Split taco", "split", { type: "split", group: 3 }],
    ["Reject Zoe's answer", "reject", { type: "reject", playerId: "zzzzzzzzzzzz" }],
    ["Reject Ann's answer", "reject", { type: "reject", playerId: "aaaaaaaaaaaa" }],
    ["Reject Mia's answer", "reject", { type: "reject", playerId: "mmmmmmmmmmmm" }],
    ["Undo rejecting Ray's answer", "unreject", { type: "unreject", playerId: "rrrrrrrrrrrr" }],
    ["Undo rejecting Rex's answer", "unreject", { type: "unreject", playerId: "xxxxxxxxxxxx" }],
  ])("%s sends the %s op for its own target", async (name, _type, op) => {
    reviewMock.mockResolvedValue(ok(hostView()));
    renderHost();

    await act(async () => {
      fireEvent.click(toggle(name));
    });

    expect(reviewMock).toHaveBeenCalledTimes(1);
    expect(reviewMock).toHaveBeenCalledWith(ROOM_ID, hostSession, { roundIndex: 1, op });
  });

  it("disables every review control while a request is pending and re-enables them after an error", async () => {
    let resolve!: (r: ApiResult<RoomView>) => void;
    reviewMock.mockReturnValue(new Promise((r) => (resolve = r)));
    renderWithTwoSelected();
    const all = controlButtons() as HTMLButtonElement[];
    expect(all.length).toBeGreaterThan(8);
    expect(all.every((b) => !b.disabled)).toBe(true);

    fireEvent.click(merge());
    await act(async () => {});
    expect(all.filter((b) => !b.disabled).map((b) => b.getAttribute("aria-label") ?? b.textContent)).toEqual([]);
    fireEvent.click(toggle("Reject Zoe's answer"));
    expect(reviewMock).toHaveBeenCalledTimes(1);

    await act(async () => resolve(fail("store_unavailable", "Store down")));
    expect(all.every((b) => !b.disabled || b.textContent === "Merge")).toBe(true);
    expect(merge().disabled).toBe(false);
  });

  it("keeps Next prompt enabled during a review request", async () => {
    reviewMock.mockReturnValue(new Promise(() => {}));
    renderHost();

    fireEvent.click(toggle("Reject Zoe's answer"));
    await act(async () => {});

    expect(nextPromptDisabled()).toBe(false);
  });

  it("applies the returned view and clears the selection on success", async () => {
    const next = hostView(reviewEntries.slice(2));
    reviewMock.mockResolvedValue(ok(next));
    renderWithTwoSelected();

    await act(async () => {
      fireEvent.click(merge());
    });

    expect(applyView).toHaveBeenCalledWith(next);
    expect(pressed()).toHaveLength(0);
    expect(merge().disabled).toBe(true);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it.each<[string, string, { selection: boolean; alert: string | null; refresh: boolean }]>([
    ["stale_state", "Stale", { selection: false, alert: null, refresh: true }],
    ["invalid_request", "Bad groups", { selection: false, alert: "Bad groups", refresh: true }],
    ["store_unavailable", "Store down", { selection: true, alert: "Store down", refresh: false }],
    ["not_host", "Hosts only", { selection: true, alert: "Hosts only", refresh: false }],
  ])("on %s: applies the selection, alert and refresh rule for that code", async (code, message, expected) => {
    reviewMock.mockResolvedValue(fail(code, message));
    renderWithTwoSelected();

    await act(async () => {
      fireEvent.click(merge());
    });

    expect(pressed().length > 0).toBe(expected.selection);
    expect(merge().disabled).toBe(!expected.selection);
    expect(screen.queryByRole("alert")?.textContent ?? null).toBe(expected.alert);
    expect(refresh).toHaveBeenCalledTimes(expected.refresh ? 1 : 0);
    expect(applyView).not.toHaveBeenCalled();
  });

  it("on network_error shows the not-saved text, keeps the selection and leaves the reveal alone", async () => {
    const detail = "Unexpected token < in JSON at position 0";
    reviewMock.mockResolvedValue({ ok: false, status: 0, error: { code: "network_error", message: detail } });
    renderWithTwoSelected();

    await act(async () => {
      fireEvent.click(merge());
    });
    expect(screen.getByRole("alert").textContent).toMatch(/not saved/i);
    expect(screen.queryByText(detail)).toBeNull();
    expect(pressed()).toHaveLength(2);
    expect(merge().disabled).toBe(false);

    await act(async () => {
      fireEvent.click(toggle("Reject Zoe's answer"));
    });
    expect(screen.getByRole("alert").textContent).toMatch(/not saved/i);
    expect(reviewMock).toHaveBeenCalledTimes(2);
    expect(refresh).not.toHaveBeenCalled();
    expect(applyView).not.toHaveBeenCalled();
    expect(nextPromptDisabled()).toBe(false);
  });

  it("clears the error when the next request starts", async () => {
    reviewMock.mockResolvedValueOnce(fail("store_unavailable", "Store down"));
    renderHost();
    await act(async () => {
      fireEvent.click(toggle("Reject Zoe's answer"));
    });
    expect(screen.getByRole("alert").textContent).toBe("Store down");

    reviewMock.mockReturnValueOnce(new Promise(() => {}));
    await act(async () => {
      fireEvent.click(toggle("Reject Zoe's answer"));
    });

    expect(reviewMock).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("drops a selected group that leaves the view so Merge never sends it", async () => {
    reviewMock.mockResolvedValue(ok(hostView()));
    const { rerender } = renderHost();
    fireEvent.click(toggle("Select taco"));
    fireEvent.click(toggle("Select Mia's answer"));
    expect(merge().disabled).toBe(false);

    rerender(hostView(reviewEntries.filter((e) => e.name !== "Mia")));
    expect(merge().disabled).toBe(true);
    rerender(hostView());
    expect(pressed().map((b) => b.getAttribute("aria-label"))).toEqual(["Select taco"]);

    fireEvent.click(toggle("Select cake"));
    await act(async () => {
      fireEvent.click(merge());
    });
    expect(reviewMock).toHaveBeenCalledWith(ROOM_ID, hostSession, {
      roundIndex: 1,
      op: { type: "merge", groups: [3, 5] },
    });
  });

  it("clears the selection on Escape pressed on the document, not only on the toggle", () => {
    renderWithTwoSelected();
    expect(pressed()).toHaveLength(2);

    fireEvent.keyDown(document, { key: "a" });
    expect(pressed()).toHaveLength(2);
    fireEvent.keyDown(document, { key: "Escape" });

    expect(pressed()).toHaveLength(0);
    expect(merge().disabled).toBe(true);
  });

  it("removes the Escape listener when the controls unmount", () => {
    const add = vi.spyOn(document, "addEventListener");
    const remove = vi.spyOn(document, "removeEventListener");
    const { unmount } = renderHost();
    const handler = add.mock.calls.find(([type]) => type === "keydown")![1];

    unmount();

    expect(remove).toHaveBeenCalledWith("keydown", handler);
    add.mockRestore();
    remove.mockRestore();
  });

  it("resets the selection and the error when the round index changes", async () => {
    reviewMock.mockResolvedValue(fail("store_unavailable", "Store down"));
    const { rerender } = renderHost();
    fireEvent.click(toggle("Select taco"));
    await act(async () => {
      fireEvent.click(toggle("Reject Zoe's answer"));
    });
    expect(pressed()).toHaveLength(1);
    expect(screen.getByRole("alert")).toBeTruthy();

    rerender(hostView(reviewEntries, 2));

    expect(pressed()).toHaveLength(0);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  describe("merge suggestions", () => {
    const cakePizza: MergeSuggestion = { groups: [5, 8], answers: ["cake", "Pizza"] };
    const withSuggestions = (view: RoomView, suggestions: MergeSuggestion[] = [cakePizza]): RoomView => ({
      ...view,
      reveal: view.reveal && { ...view.reveal, suggestions },
    });
    const suggestionMerge = () => screen.queryByRole("button", { name: "Merge cake and Pizza" });

    it("renders the suggestions for the host in revealed, above the entries and the review controls", () => {
      const { container } = renderHost(withSuggestions(hostView()));

      const row = suggestionMerge();
      expect(row).not.toBeNull();
      const follows = (below: Element) => Boolean(row!.compareDocumentPosition(below) & Node.DOCUMENT_POSITION_FOLLOWING);
      expect(follows(container.querySelector("ol")!)).toBe(true);
      expect(follows(merge())).toBe(true);
    });

    it.each<[string, RoomView, Session]>([
      ["a player", withSuggestions(makeView("revealed", playerViewer, reviewEntries)), playerSession],
      ["the host in ended", withSuggestions(makeView("ended", hostViewer, reviewEntries)), hostSession],
      ["the host when the reveal has no suggestions", hostView(), hostSession],
    ])("renders none for %s", (_name, view, session) => {
      renderReveal(view, session);

      expect(suggestionMerge()).toBeNull();
      expect(screen.queryByText("Same answer?")).toBeNull();
    });

    it("keeps the review control lists free of suggestion buttons", () => {
      renderHost(withSuggestions(hostView()));
      expect(screen.queryByRole("button", { name: "Ignore cake and Pizza" })).not.toBeNull();

      expect(names(controlButtons())).toEqual([
        "Select taco",
        "Split taco",
        "Reject Zoe's answer",
        "Reject Ann's answer",
        "Select cake",
        "Reject Cal's answer",
        "Reject Dee's answer",
        "Select Mia's answer",
        "Reject Mia's answer",
        "Undo rejecting Ray's answer",
        "Undo rejecting Rex's answer",
        "Merge",
      ]);
    });

    it("sends a suggestion's Merge through the host review request for the round", async () => {
      reviewMock.mockResolvedValue(ok(hostView()));
      renderHost(withSuggestions(hostView()));

      await act(async () => {
        fireEvent.click(suggestionMerge()!);
      });

      expect(reviewMock).toHaveBeenCalledWith(ROOM_ID, hostSession, {
        roundIndex: 1,
        op: { type: "merge", groups: [5, 8] },
      });
    });

    it("shows a pair ignored in one round again in the next round's view with the same group numbers", () => {
      const { rerender } = renderHost(withSuggestions(hostView(reviewEntries, 1)));
      fireEvent.click(screen.getByRole("button", { name: "Ignore cake and Pizza" }));
      expect(suggestionMerge()).toBeNull();

      rerender(withSuggestions(hostView(reviewEntries, 1)));
      expect(suggestionMerge()).toBeNull();
      rerender(withSuggestions(hostView(reviewEntries, 2)));

      expect(suggestionMerge()).not.toBeNull();
    });
  });

  it("sends the round's index with the request", async () => {
    reviewMock.mockResolvedValue(ok(hostView()));
    renderHost(hostView(reviewEntries, 3));

    await act(async () => {
      fireEvent.click(toggle("Reject Zoe's answer"));
    });

    expect(reviewMock.mock.calls[0][2].roundIndex).toBe(3);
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
