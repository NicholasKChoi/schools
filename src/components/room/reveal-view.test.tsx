import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { reviewRound, type ApiResult } from "@/lib/client/api";
import type { FishColor } from "@/lib/game/fish-color";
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

const sectionNames = (section: HTMLElement) =>
  Array.from(section.querySelectorAll("li"), (li) => li.firstElementChild?.textContent);

const unschooledRows = (container: HTMLElement) =>
  Array.from(container.querySelectorAll("ol > li > ul > li"), (li) => `${li.children[0].textContent}${li.children[1].textContent}`);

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

    expect(unschooledRows(container)).toEqual(["MiaPizza", "BobPIZZA"]);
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
    expect(unschooledRows(container)).toEqual(["MiaPizza", "BobPIZZA"]);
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

describe("RevealView rejected section", () => {
  const rejectedEntry = (playerId: string, name: string, answer: string, group: number | null): RevealEntry => ({
    playerId,
    name,
    answer,
    group,
    schooled: true,
    rejected: true,
    phrase: "Nothing to see here",
  });
  const entries: RevealEntry[] = [
    { playerId: "mmmmmmmmmmmm", name: "Mia", answer: "Pizza", group: 1, schooled: false },
    { playerId: "eeeeeeeeeeee", name: "Eve", answer: null, group: null, schooled: true },
    rejectedEntry("rrrrrrrrrrrr", "Ray", "Spam", null),
    rejectedEntry("xxxxxxxxxxxx", "Rex", "Eggs", 7),
  ];

  it.each<[string, RoomView["viewer"], Session]>([
    ["host", hostViewer, hostSession],
    ["player", playerViewer, playerSession],
  ])("renders every rejected entry as one section after the no-answer section for a %s", (_name, viewer, session) => {
    const { container } = renderReveal(makeView("revealed", viewer, entries), session);

    const sections = Array.from(container.querySelectorAll<HTMLElement>("ol > li > section"));
    expect(sections.map((s) => within(s).getByRole("heading").textContent)).toEqual(["No answer", "Rejected"]);
    const rejected = sections[1];
    expect(sectionNames(rejected)).toEqual(["Ray", "Rex"]);
    expect(Array.from(rejected.querySelectorAll("del"), (d) => d.textContent)).toEqual(["Spam", "Eggs"]);
    expect(within(rejected).getAllByText("Schooled!")).toHaveLength(1);
    expect(within(rejected).getAllByText("Nothing to see here")).toHaveLength(1);
    expect(unschooledRows(container)).toEqual(["MiaPizza"]);
    expect(sectionNames(sections[0])).toEqual(["Eve"]);
  });

  it.each<[string, RevealEntry]>([
    ["a schooled section", { playerId: "ssssssssssss", name: "Sue", answer: "Taco", group: 4, schooled: true }],
    ["an unschooled row", { playerId: "uuuuuuuuuuuu", name: "Uma", answer: "Taco", group: 4, schooled: false }],
  ])("does not group a rejected entry into %s that has the same group", (_name, neighbour) => {
    const view = makeView("revealed", playerViewer, [neighbour, rejectedEntry("rrrrrrrrrrrr", "Ray", "Spam", 4)]);
    const { container } = renderReveal(view, playerSession);

    const rejected = Array.from(container.querySelectorAll<HTMLElement>("ol > li > section")).filter(
      (s) => within(s).queryByRole("heading", { name: "Rejected" }) !== null,
    );
    expect(rejected).toHaveLength(1);
    expect(sectionNames(rejected[0])).toEqual(["Ray"]);
    expect(container.textContent).toContain(neighbour.name);
  });

  it("renders no Rejected section when no entry is rejected", () => {
    renderReveal(makeView("revealed", playerViewer), playerSession);

    expect(screen.queryByText("Rejected")).toBeNull();
  });

  it("renders no phrase text and no placeholder when the rejected entries have no phrase", () => {
    const bare = entries.map((e) => ({ ...e, phrase: undefined }));
    const { container } = renderReveal(makeView("revealed", playerViewer, bare), playerSession);

    expect(container.querySelectorAll("ol > li > section p")).toHaveLength(0);
  });
});

describe("RevealView review controls", () => {
  const mk = (playerId: string, name: string, answer: string | null, group: number | null, extra: Partial<RevealEntry> = {}): RevealEntry => ({
    playerId,
    name,
    answer,
    group,
    schooled: answer === null || group === null || Boolean(extra.schooled),
    ...extra,
  });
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
