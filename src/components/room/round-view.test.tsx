import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { submitAnswer, type ApiResult } from "@/lib/client/api";
import { fallbackFishColor, fishColorVar } from "@/lib/game/fish-color";
import { ANSWER_MAX_LEN } from "@/lib/game/limits";
import type { PlayerView, RoomView, Session, SubmitAnswerResult } from "@/lib/game/types";
import { RoundView, UNLISTED_WARNING } from "./round-view";
import { makeRoomView, ROOM_ID } from "./room-view-fixture";

vi.mock("@/lib/client/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/client/api")>()),
  submitAnswer: vi.fn(),
  skipPrompt: vi.fn(),
  endGame: vi.fn(),
}));

const submitMock = vi.mocked(submitAnswer);

const NOW = 1_700_000_000_000;
const ANN = "aaaaaaaaaaaa";
const BEN = "bbbbbbbbbbbb";
const CAT = "cccccccccccc";
const DAN = "dddddddddddd";

const hostSession: Session = { role: "host", token: "host-token" };
const annSession: Session = { role: "player", playerId: ANN, token: "ann-token" };

const players: PlayerView[] = [
  { playerId: ANN, name: "Annika", drinks: 0, color: 0 },
  { playerId: BEN, name: "Benedikt", drinks: 0, color: 1 },
  { playerId: CAT, name: "Cosima", drinks: 0, color: 2 },
  { playerId: DAN, name: "Dashiell", drinks: 0, color: 3 },
];

type Viewer = RoomView["viewer"];
const hostViewer: Viewer = { role: "host" };
const annViewer: Viewer = { role: "player", playerId: ANN, name: "Annika" };
const danViewer: Viewer = { role: "player", playerId: DAN, name: "Dashiell" };

function makeView(
  overrides: { viewer?: Viewer; index?: number; deadline?: number; timerSeconds?: number } & Partial<
    NonNullable<RoomView["round"]>
  > = {},
): RoomView {
  const { viewer = annViewer, index = 2, deadline = NOW + 60_000, timerSeconds, ...round } = overrides;
  return makeRoomView({
    serverNow: NOW,
    ...(timerSeconds === undefined ? {} : { timerSeconds }),
    viewer,
    players,
    promptCount: 5,
    phase: "answering",
    round: {
      index,
      prompt: `Prompt text number ${index}`,
      deadline,
      playerIds: [ANN, BEN, CAT],
      answeredPlayerIds: [],
      myAnswer: null,
      ...round,
    },
  });
}

const applyView = vi.fn();
const refresh = vi.fn();

function renderRound(view: RoomView, session: Session = annSession) {
  const props = { roomId: ROOM_ID, session, clockOffsetMs: 0, applyView, refresh };
  const r = render(<RoundView {...props} view={view} />);
  return {
    rerender: (next: RoomView) => r.rerender(<RoundView {...props} view={next} />),
    unmount: r.unmount,
  };
}

function pending() {
  let settle!: (r: ApiResult<SubmitAnswerResult>) => Promise<void>;
  submitMock.mockReturnValueOnce(
    new Promise((resolve) => {
      settle = (r) => act(async () => resolve(r));
    }),
  );
  return { settle: (r: ApiResult<SubmitAnswerResult>) => settle(r) };
}

const STATUS = { already_answered: 409, answer_empty: 400, round_closed: 409, player_removed: 403, store_unavailable: 503 };

function failure(code: keyof typeof STATUS) {
  return { ok: false as const, status: STATUS[code], error: { code, message: `Message for ${code}` } };
}

const input = () => screen.queryByRole("textbox") as HTMLInputElement | null;
const submitButton = () =>
  screen.queryByRole("button", { name: "Submit" }) as HTMLButtonElement | null;
const answerForm = () => screen.getByRole("form", { name: "Answer" });
const alertText = () => screen.queryByRole("alert")?.textContent ?? null;
const timesUp = () => screen.queryByText("Time's up. Pencils down.");
const formState = () => ({
  disabled: input()!.disabled,
  value: input()!.value,
  error: alertText(),
  timesUp: timesUp() !== null,
});

function type(value: string) {
  fireEvent.change(input()!, { target: { value } });
}

function startSubmit(view = makeView(), text = "Pizza") {
  const call = pending();
  const { rerender, unmount } = renderRound(view);
  type(text);
  fireEvent.submit(answerForm());
  return { call, rerender, unmount };
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

/** The slip's text, found through the element that holds only the answer. */
const slipText = (answer: string) => screen.getByText(answer).parentElement?.textContent;

function progressRows(): [string, string][] {
  const list = screen.getByRole("list", { name: "Answers in" });
  return Array.from(list.querySelectorAll("li"), (li) => [
    li.children[0].textContent ?? "",
    li.children[1].textContent ?? "",
  ]);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("RoundView host viewer", () => {
  it("has no answer form, shows progress and countdown, then Time's up at 0", () => {
    renderRound(makeView({ viewer: hostViewer, answeredPlayerIds: [BEN] }), hostSession);

    expect(input()).toBeNull();
    expect(screen.queryAllByRole("button").map((b) => b.textContent)).toEqual(["Skip prompt", "Pencils down", "End game"]);
    expect(screen.getByText("Prompt 3 of 5 · No conferring.")).toBeTruthy();
    expect(screen.getByRole("timer").textContent).toBe("60");
    expect(progressRows()).toEqual([
      ["Annika", "thinking"],
      ["Benedikt", "locked in"],
      ["Cosima", "thinking"],
    ]);
    expect(timesUp()).toBeNull();

    advance(60_000);
    expect(screen.getByRole("timer").textContent).toBe("0");
    expect(timesUp()).not.toBeNull();
  });
});

describe("RoundView player viewer", () => {
  it("has no host controls", () => {
    renderRound(makeView({ viewer: annViewer }));
    expect(screen.queryByRole("button", { name: "Skip prompt" })).toBeNull();
    expect(screen.queryByRole("button", { name: "End game" })).toBeNull();
  });
});

describe("RoundView progress", () => {
  const myAnswer = "Zanzibar-quokka-77";

  it.each<[string, Viewer, Session]>([
    ["host", hostViewer, hostSession],
    ["player in the round", annViewer, annSession],
  ])("%s: one status row per round player and no answer text", (_name, viewer, session) => {
    renderRound(makeView({ viewer, answeredPlayerIds: [ANN, CAT], myAnswer }), session);

    const list = screen.getByRole("list", { name: "Answers in" });
    expect(progressRows()).toEqual([
      ["Annika", "locked in"],
      ["Benedikt", "thinking"],
      ["Cosima", "locked in"],
    ]);
    expect(list.textContent).not.toContain(myAnswer);
    const page = document.body.textContent ?? "";
    if (viewer.role === "host") {
      expect(page).not.toContain(myAnswer);
    } else {
      expect(page.split(myAnswer)).toHaveLength(2);
      expect(slipText(myAnswer)).toBe(`Locked in: ${myAnswer}. No take-backs.`);
    }
  });
});

describe("RoundView answering", () => {
  it.each<[string, () => void]>([
    ["Submit click", () => fireEvent.click(submitButton()!)],
    ["Enter (form submit)", () => fireEvent.submit(answerForm())],
  ])("%s sends the answer once for the rendered round, then applies the view", async (_name, send) => {
    const call = pending();
    const { rerender } = renderRound(makeView({ index: 3 }));

    expect(input()!.maxLength).toBe(ANSWER_MAX_LEN);
    expect(submitButton()!.disabled).toBe(true);
    type("   ");
    expect(submitButton()!.disabled).toBe(true);
    type(" Pizza ");
    expect(submitButton()!.disabled).toBe(false);

    act(send);
    expect(submitMock).toHaveBeenCalledTimes(1);
    expect(submitMock).toHaveBeenCalledWith(ROOM_ID, annSession, { roundIndex: 3, text: " Pizza " });
    expect(submitButton()!.disabled).toBe(true);

    const returned = makeView({ index: 3, answeredPlayerIds: [ANN], myAnswer: "Pizza" });
    await call.settle({ ok: true, data: returned });
    expect(applyView.mock.calls).toEqual([[returned]]);
    expect(refresh).not.toHaveBeenCalled();

    rerender(returned);
    expect(input()).toBeNull();
    expect(slipText("Pizza")).toBe("Locked in: Pizza. No take-backs.");
  });

  it.each<[string, () => void]>([
    [
      "a call is pending",
      () => {
        pending();
        type("Pizza");
        fireEvent.submit(answerForm());
        expect(submitMock).toHaveBeenCalledTimes(1);
      },
    ],
    ["the value is whitespace only", () => type("  \t ")],
    [
      "time is up",
      () => {
        type("Pizza");
        advance(60_000);
        expect(input()!.disabled).toBe(true);
      },
    ],
  ])("Enter sends nothing more while %s", (_name, setup) => {
    renderRound(makeView());
    setup();
    const before = submitMock.mock.calls.length;

    fireEvent.submit(answerForm());
    expect(submitMock).toHaveBeenCalledTimes(before);
  });

  it.each<[string, ReturnType<typeof failure>, { refresh: boolean; error: boolean; keepsText: boolean }]>([
    ["already_answered", failure("already_answered"), { refresh: true, error: false, keepsText: false }],
    ["answer_empty", failure("answer_empty"), { refresh: false, error: true, keepsText: true }],
    ["round_closed", failure("round_closed"), { refresh: true, error: true, keepsText: false }],
    ["player_removed", failure("player_removed"), { refresh: true, error: true, keepsText: true }],
    ["store_unavailable", failure("store_unavailable"), { refresh: false, error: true, keepsText: true }],
  ])("%s result", async (_name, result, expected) => {
    const { call } = startSubmit(makeView(), "?!");

    await call.settle(result);

    expect(refresh).toHaveBeenCalledTimes(expected.refresh ? 1 : 0);
    expect(alertText()).toBe(expected.error ? result.error.message : null);
    if (expected.keepsText) expect(input()!.value).toBe("?!");
    expect(applyView).not.toHaveBeenCalled();
  });
});

describe("RoundView answer correction", () => {
  const suggestionLine = () => document.querySelector('[aria-live="polite"]')?.textContent ?? null;
  const sentTexts = () => submitMock.mock.calls.map(([, , req]) => req.text);

  /** Ann submits `typed` and the server answers with the suggestion `to`. */
  async function suggested(typed = "krillion", to = "Krillin") {
    const { call } = startSubmit(makeView(), typed);
    await call.settle({ ok: true, data: { suggestion: to } });
  }

  it("shows the typed text and the entry in a live region, keeps the text and focus, and enables Submit", async () => {
    const { call } = startSubmit(makeView(), "krillion");
    expect(suggestionLine()).toBe("");
    expect(submitButton()!.disabled).toBe(true);
    const outside = document.createElement("button");
    document.body.append(outside);
    outside.focus();

    await call.settle({ ok: true, data: { suggestion: "Krillin" } });
    const focused = document.activeElement;
    outside.remove();

    expect(applyView).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
    expect(suggestionLine()).toBe("krillion -> Krillin");
    expect(input()!.value).toBe("krillion");
    expect(focused).toBe(input());
    expect(submitButton()!.disabled).toBe(false);
  });

  it.each<[string, () => void]>([
    ["Submit click", () => fireEvent.click(submitButton()!)],
    ["Enter (form submit)", () => fireEvent.submit(answerForm())],
  ])("%s with the text unchanged sends the entry name, then applies the view", async (_name, send) => {
    await suggested();
    const call = pending();

    act(send);
    expect(sentTexts()).toEqual(["krillion", "Krillin"]);

    const returned = makeView({ answeredPlayerIds: [ANN], myAnswer: "Krillin" });
    await call.settle({ ok: true, data: returned });
    expect(applyView.mock.calls).toEqual([[returned]]);
  });

  it.each<[string, string, string]>([
    ["case only", "krillin", "Krillin"],
    ["spacing only", "New  York", "New York"],
  ])("sends the entry name verbatim when it differs from the typed text in %s", async (_name, typed, to) => {
    await suggested(typed, to);
    pending();

    fireEvent.submit(answerForm());
    expect(sentTexts()).toEqual([typed, to]);
  });

  it.each<[string, string]>([
    ["a different text", "krillino"],
    ["a case-only edit", "Krillion"],
    ["a whitespace-only edit", "krillion "],
  ])("%s removes the line and the next Submit sends the edited text", async (_name, edited) => {
    await suggested();
    expect(suggestionLine()).toBe("krillion -> Krillin");

    type(edited);
    const lineAfterEdit = suggestionLine();
    pending();
    fireEvent.submit(answerForm());

    expect({ lineAfterEdit, sent: sentTexts() }).toEqual({ lineAfterEdit: "", sent: ["krillion", edited] });
  });

  it("sends the input's text when the latest suggestion came from a text other than it", async () => {
    await suggested();
    const call = pending();
    fireEvent.submit(answerForm());
    await call.settle({ ok: true, data: { suggestion: "Kuri" } });
    expect(suggestionLine()).toBe("Krillin -> Kuri");

    pending();
    fireEvent.submit(answerForm());
    expect(sentTexts()).toEqual(["krillion", "Krillin", "krillion"]);
  });

  it("removes the line on an error result and shows its message", async () => {
    await suggested();
    const call = pending();
    fireEvent.submit(answerForm());

    await call.settle(failure("store_unavailable"));

    expect(suggestionLine()).toBe("");
    expect(alertText()).toBe("Message for store_unavailable");
  });

  it("does not refresh for a suggestion that settles after unmount", async () => {
    const { call, unmount } = startSubmit(makeView(), "krillion");

    unmount();
    await call.settle({ ok: true, data: { suggestion: "Krillin" } });

    expect(refresh).not.toHaveBeenCalled();
    expect(applyView).not.toHaveBeenCalled();
  });
});

describe("RoundView focus", () => {
  it("focuses the input on a new round only, not on a re-render of the same round", () => {
    const outside = document.createElement("button");
    document.body.append(outside);
    const { rerender } = renderRound(makeView({ index: 2 }));
    expect(document.activeElement).toBe(input());

    outside.focus();
    rerender(makeView({ index: 2, answeredPlayerIds: [BEN] }));
    expect(document.activeElement).toBe(outside);

    rerender(makeView({ index: 3, deadline: NOW + 120_000 }));
    expect(document.activeElement).toBe(input());
    outside.remove();
  });
});

describe("RoundView mid-round joiner", () => {
  it("shows prompt and progress with a next-round note and no form", () => {
    renderRound(makeView({ viewer: danViewer }), { role: "player", playerId: DAN, token: "dan" });

    expect(screen.getByText("Prompt text number 2")).toBeTruthy();
    expect(progressRows()).toHaveLength(3);
    expect(input()).toBeNull();
    expect(screen.getByText(/play from the next round/)).toBeTruthy();
  });
});

describe("RoundView late joiner on the last round", () => {
  const danSession: Session = { role: "player", playerId: DAN, token: "dan" };

  it("shows the next-round note on an earlier round but not on the last", () => {
    renderRound(makeView({ viewer: danViewer, index: 3 }), danSession);
    expect(screen.getByText(/play from the next round/)).toBeTruthy();
    cleanup();

    renderRound(makeView({ viewer: danViewer, index: 4 }), danSession);

    expect(screen.getByText("Prompt text number 4")).toBeTruthy();
    expect(screen.queryByText(/play from the next round/)).toBeNull();
    expect(input()).toBeNull();
  });
});

describe("RoundView time's up", () => {
  it("disables the form at 0", () => {
    renderRound(makeView());
    type("Pizza");
    expect(input()!.disabled).toBe(false);
    expect(submitButton()!.disabled).toBe(false);
    expect(timesUp()).toBeNull();

    advance(60_000);
    expect(input()!.disabled).toBe(true);
    expect(submitButton()!.disabled).toBe(true);
    expect(timesUp()).not.toBeNull();
  });

  it("disables the form when mounted past the deadline", () => {
    renderRound(makeView({ deadline: NOW - 500 }));
    type("Pizza");
    expect(input()!.disabled).toBe(true);
    expect(submitButton()!.disabled).toBe(true);
    expect(timesUp()).not.toBeNull();
  });

  it("clears the lock, typed text, and error on the next round", async () => {
    const { call, rerender } = startSubmit(makeView({ index: 2 }));
    await call.settle(failure("store_unavailable"));
    advance(60_000);
    expect(alertText()).not.toBeNull();
    expect(timesUp()).not.toBeNull();
    expect(input()!.value).toBe("Pizza");

    rerender(makeView({ index: 3, deadline: NOW + 120_000 }));
    expect(formState()).toEqual({ disabled: false, value: "", error: null, timesUp: false });
  });
});

describe("RoundView late results", () => {
  it("drops a failure that settles after the round changed", async () => {
    const { call, rerender } = startSubmit(makeView({ index: 2 }));
    advance(60_000);
    expect(timesUp()).not.toBeNull();

    rerender(makeView({ index: 3, deadline: NOW + 120_000 }));
    type("Taco");
    await call.settle(failure("store_unavailable"));

    expect(formState()).toEqual({ disabled: false, value: "Taco", error: null, timesUp: false });
    expect(applyView).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("refreshes instead of applying an ok that settles after the round changed", async () => {
    const { call, rerender } = startSubmit(makeView({ index: 2 }));

    rerender(makeView({ index: 3, deadline: NOW + 120_000 }));
    await call.settle({ ok: true, data: makeView({ index: 2, myAnswer: "Pizza" }) });

    expect(applyView).not.toHaveBeenCalled();
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("does not apply an ok that settles after unmount", async () => {
    const { call, unmount } = startSubmit();

    unmount();
    await call.settle({ ok: true, data: makeView({ myAnswer: "Pizza" }) });

    expect(applyView).not.toHaveBeenCalled();
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});

describe("RoundView imports", () => {
  it("loads when server-only throws on import", async () => {
    vi.resetModules();
    vi.doMock("server-only", () => {
      throw new Error("server-only imported from a client module");
    });
    const mod = await import("./round-view");
    expect(mod.RoundView).toBeTypeOf("function");
    vi.doUnmock("server-only");
  });
});

describe("RoundView countdown total", () => {
  it("passes the room's timerSeconds, not the time left, as the bar's total", () => {
    renderRound(makeView({ timerSeconds: 120, deadline: NOW + 60_000 }));

    const fill = document.querySelector<HTMLElement>("[data-state]")!;
    expect(screen.getByRole("timer").textContent).toBe("60");
    expect(fill.style.transform).toBe("scaleX(0.5)");
  });
});

describe("RoundView lock-in", () => {
  const GHOST = "gggggggggggg";
  const countLine = () => screen.getByText(/ locked in$/, { selector: "strong" }).textContent;
  const lockRow = () => screen.getByText(/ locked in$/, { selector: "strong" }).nextElementSibling as HTMLElement;
  const hint = () => screen.queryByText("Just one more. We can wait.");

  it("counts only round players who answered, whatever the answered list holds", () => {
    renderRound(makeView({ viewer: hostViewer, playerIds: [ANN, BEN, CAT, DAN], answeredPlayerIds: [BEN, GHOST] }), hostSession);

    expect(countLine()).toBe("1 of 4 locked in");
  });

  it("draws one fish per round player, solid in their color when answered and a muted outline otherwise", () => {
    renderRound(
      makeView({ viewer: hostViewer, playerIds: [ANN, BEN, GHOST], answeredPlayerIds: [BEN, GHOST] }),
      hostSession,
    );

    const row = lockRow();
    expect(row.getAttribute("aria-hidden")).toBe("true");
    const fish = Array.from(row.querySelectorAll("svg"), (svg) => ({
      color: svg.style.color,
      outlined: svg.querySelector("path")!.getAttribute("fill") === "none",
    }));
    expect(fish).toHaveLength(3);
    expect(fish[0]).toEqual({ color: "var(--ink-soft)", outlined: true });
    expect(fish[1]).toEqual({ color: "var(--f2)", outlined: false });
    expect(fish[2].outlined).toBe(false);
    expect(fish[2].color).toBe(fishColorVar(fallbackFishColor(GHOST)));
  });

  it("colors each progress-list name with its player's fish color and leaves an unknown id uncolored", () => {
    renderRound(
      makeView({ viewer: hostViewer, playerIds: [CAT, ANN, GHOST], answeredPlayerIds: [] }),
      hostSession,
    );

    const list = screen.getByRole("list", { name: "Answers in" });
    const nameOf = (text: string) => within(list).getByText(text).style.color;
    expect(nameOf("Cosima")).toBe(fishColorVar(2));
    expect(nameOf("Annika")).toBe(fishColorVar(0));
    expect(nameOf("Unknown player")).toBe("");
  });

  it("shows the hint to a host only when exactly one round player is still thinking", () => {
    const view = (answeredPlayerIds: string[]) => makeView({ viewer: hostViewer, answeredPlayerIds });
    const { rerender } = renderRound(view([ANN, BEN]), hostSession);
    expect(hint()).not.toBeNull();

    rerender(view([ANN]));
    expect(hint()).toBeNull();
    rerender(view([ANN, BEN, CAT]));
    expect(hint()).toBeNull();
    rerender(view([ANN, GHOST]));
    expect(hint()).toBeNull();
  });

  it("hides the hint from the one player still thinking, and shows it to another player", () => {
    const answered = [BEN, CAT];
    const { rerender } = renderRound(makeView({ viewer: annViewer, answeredPlayerIds: answered }));
    expect(hint()).toBeNull();

    rerender(makeView({ viewer: annViewer, answeredPlayerIds: [ANN, BEN] }));
    expect(hint()).not.toBeNull();
  });

  it("shows no answer text in the count, lock row, pills, or hint to a viewer who did not answer it", () => {
    const secret = "Zanzibar-quokka-77";
    renderRound(makeView({ viewer: hostViewer, answeredPlayerIds: [ANN, BEN], myAnswer: secret }), hostSession);

    expect(hint()).not.toBeNull();
    expect(document.body.textContent).not.toContain(secret);
  });
});

describe("RoundView unlisted warning", () => {
  const liveLine = () => document.querySelector('[aria-live="polite"]')?.textContent ?? null;
  const sentRequests = () => submitMock.mock.calls.map(([, , req]) => req);

  /** Ann submits `typed` and the server warns it matches no accepted answer. */
  async function warned(typed = "Vegeta") {
    const { call } = startSubmit(makeView(), typed);
    await call.settle({ ok: true, data: { unlisted: true } });
  }

  it("shows the warning in the live region, keeps the text and focus, enables Submit, and applies nothing", async () => {
    await warned();

    expect(applyView).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
    expect(liveLine()).toBe(UNLISTED_WARNING);
    expect(input()!.value).toBe("Vegeta");
    expect(document.activeElement).toBe(input());
    expect(submitButton()!.disabled).toBe(false);
  });

  it("sends the same text again confirmed, then applies the stored view", async () => {
    await warned();
    const call = pending();

    fireEvent.submit(answerForm());
    expect(sentRequests()).toEqual([
      { roundIndex: 2, text: "Vegeta" },
      { roundIndex: 2, text: "Vegeta", confirmUnlisted: true },
    ]);

    const returned = makeView({ answeredPlayerIds: [ANN], myAnswer: "Vegeta" });
    await call.settle({ ok: true, data: returned });
    expect(applyView.mock.calls).toEqual([[returned]]);
  });

  it("drops the warning on an edit, and the next Submit is not confirmed", async () => {
    await warned();

    type("Vegito");
    const lineAfterEdit = liveLine();
    pending();
    fireEvent.submit(answerForm());

    expect({ lineAfterEdit, last: sentRequests().at(-1) }).toEqual({
      lineAfterEdit: "",
      last: { roundIndex: 2, text: "Vegito" },
    });
  });

  it("replaces a suggestion line with the warning, and a suggestion replaces the warning", async () => {
    const { call } = startSubmit(makeView(), "krillion");
    await call.settle({ ok: true, data: { suggestion: "Krillin" } });
    expect(liveLine()).toBe("krillion -> Krillin");

    const second = pending();
    fireEvent.submit(answerForm());
    await second.settle({ ok: true, data: { unlisted: true } });
    expect(liveLine()).toBe(UNLISTED_WARNING);

    const third = pending();
    fireEvent.submit(answerForm());
    await third.settle({ ok: true, data: { suggestion: "Krillin" } });
    expect(liveLine()).toBe("krillion -> Krillin");
  });

  it("removes the warning on an error result", async () => {
    await warned();
    const call = pending();
    fireEvent.submit(answerForm());

    await call.settle(failure("store_unavailable"));

    expect(liveLine()).toBe("");
    expect(alertText()).toBe("Message for store_unavailable");
  });

  it("does not refresh for a warning that settles after unmount", async () => {
    const { call, unmount } = startSubmit(makeView(), "Vegeta");

    unmount();
    await call.settle({ ok: true, data: { unlisted: true } });

    expect(refresh).not.toHaveBeenCalled();
    expect(applyView).not.toHaveBeenCalled();
  });
});
