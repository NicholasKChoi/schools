import { Activity } from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRoom, draftAnswers, type ApiResult, type ClientErrorCode } from "@/lib/client/api";
import { saveSession } from "@/lib/client/session";
import {
  ANSWER_MAX_LEN,
  DEFAULT_TIMER_SECONDS,
  DRAFT_CONCURRENCY,
  MAX_ACCEPTED_PER_PROMPT,
  MAX_ALIASES_PER_ENTRY,
  MAX_PROMPTS,
  PROMPT_MAX_LEN,
} from "@/lib/game/limits";
import type { DraftAnswersRequest } from "@/lib/game/schemas";
import type { AcceptedAnswer, CreateRoomResponse, DraftAnswersResponse } from "@/lib/game/types";
import { CreateRoomForm } from "./create-room-form";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/lib/client/api", () => ({ createRoom: vi.fn(), draftAnswers: vi.fn() }));
vi.mock("@/lib/client/session", () => ({ saveSession: vi.fn() }));

const createRoomMock = vi.mocked(createRoom);
const draftAnswersMock = vi.mocked(draftAnswers);
const saveSessionMock = vi.mocked(saveSession);

const created: ApiResult<CreateRoomResponse> = {
  ok: true,
  data: { roomId: "k3m7pq2xya", hostToken: "host-token-1" },
};

type DraftResult = ApiResult<DraftAnswersResponse>;
/** Every draftAnswers call in call order, each settled by the test. */
let drafts: { req: DraftAnswersRequest; resolve: (result: DraftResult) => void }[] = [];

beforeEach(() => {
  createRoomMock.mockResolvedValue(created);
  drafts = [];
  draftAnswersMock.mockImplementation(
    (req) => new Promise((resolve) => drafts.push({ req, resolve })),
  );
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const field = (label: string | RegExp) =>
  screen.getByLabelText(label) as HTMLInputElement;
const button = (name: string | RegExp) =>
  screen.getByRole("button", { name }) as HTMLButtonElement;
const answersLabel = (n: number) =>
  `Prompt ${n} accepted answers, one per line (optional); separate aliases with |`;
const promptTexts = () => screen.queryAllByLabelText(/^Prompt \d+ text$/);
const createButton = () => button(/^(Create room|Creating room…)$/);

function type(label: string | RegExp, value: string) {
  fireEvent.change(field(label), { target: { value } });
}

function fillValid() {
  type("Room password", "pizza");
  type("Prompt 1 text", "Name a US state");
}

async function submit() {
  await act(async () => {
    fireEvent.click(createButton());
  });
}

function errorFor(el: HTMLElement): string | null {
  const id = el.getAttribute("aria-describedby");
  return id === null ? null : (document.getElementById(id)?.textContent ?? null);
}

describe("CreateRoomForm payload", () => {
  it("sends the typed fields with answers parsed per line and no extra keys", async () => {
    render(<CreateRoomForm />);
    type("Room password", "pizza");
    type("Answer timer", "90");
    type("Prompt 1 text", "Name a US state");
    type(
      answersLabel(1),
      "  New York  \r\n\n California\n\tRhode   Island \n",
    );
    fireEvent.click(button("Add prompt"));
    type("Prompt 2 text", "Name a fruit");

    await submit();

    expect(createRoomMock).toHaveBeenCalledTimes(1);
    const sent = createRoomMock.mock.calls[0][0];
    expect(Object.keys(sent).sort()).toEqual(["password", "prompts", "timerSeconds"]);
    expect(sent).toEqual({
      password: "pizza",
      timerSeconds: 90,
      prompts: [
        {
          text: "Name a US state",
          answers: [{ text: "New York" }, { text: "California" }, { text: "Rhode Island" }],
        },
        { text: "Name a fruit", answers: [] },
      ],
    });
    for (const answer of sent.prompts.flatMap((p) => p.answers)) {
      expect(Object.keys(answer)).toEqual(["text"]);
    }
  });

  it("sends aliases after | and no aliases key for a line without |", async () => {
    render(<CreateRoomForm />);
    fillValid();
    type(answersLabel(1), "New York | NYC\nOhio");

    await submit();

    expect(createRoomMock.mock.calls[0][0].prompts[0].answers).toEqual([
      { text: "New York", aliases: ["NYC"] },
      { text: "Ohio" },
    ]);
    expect(Object.keys(createRoomMock.mock.calls[0][0].prompts[0].answers[1])).toEqual(["text"]);
  });
});

describe("CreateRoomForm accepted-answers field", () => {
  it("is labeled optional and names the | alias separator", () => {
    render(<CreateRoomForm />);
    const label = screen.getByText(/^Prompt 1 accepted answers/).textContent ?? "";
    expect(label).toMatch(/optional/i);
    expect(label).toContain("|");
    expect(label).not.toMatch(/not used yet/i);
  });

  it("sends an empty answers list when left empty", async () => {
    render(<CreateRoomForm />);
    fillValid();
    expect(field(answersLabel(1)).value).toBe("");

    await submit();

    expect(createRoomMock).toHaveBeenCalledTimes(1);
    expect(createRoomMock.mock.calls[0][0].prompts).toEqual([
      { text: "Name a US state", answers: [] },
    ]);
  });
});

describe("CreateRoomForm prompts", () => {
  it("starts with one empty prompt, adds with focus, and keeps at least one", () => {
    render(<CreateRoomForm />);
    expect(promptTexts()).toHaveLength(1);
    expect(field("Prompt 1 text").value).toBe("");
    expect(field(answersLabel(1)).value).toBe("");
    expect(field("Answer timer").value).toBe(String(DEFAULT_TIMER_SECONDS));
    expect(screen.queryByLabelText(/name/i)).toBeNull();
    expect(button("Remove prompt 1").disabled).toBe(true);

    expect(document.activeElement).toBe(document.body);
    fireEvent.click(button("Add prompt"));
    expect(promptTexts()).toHaveLength(2);
    expect(document.activeElement).toBe(field("Prompt 2 text"));
    expect(button("Remove prompt 1").disabled).toBe(false);
    expect(button("Remove prompt 2").disabled).toBe(false);

    type("Prompt 2 text", "kept");
    fireEvent.click(button("Remove prompt 1"));
    expect(promptTexts()).toHaveLength(1);
    expect(field("Prompt 1 text").value).toBe("kept");
    expect(button("Remove prompt 1").disabled).toBe(true);
  });

  it("disables Add prompt at MAX_PROMPTS", () => {
    render(<CreateRoomForm />);
    for (let n = 1; n < MAX_PROMPTS; n++) {
      expect(button("Add prompt").disabled).toBe(false);
      fireEvent.click(button("Add prompt"));
    }
    expect(promptTexts()).toHaveLength(MAX_PROMPTS);
    expect(button("Add prompt").disabled).toBe(true);
  });
});

describe("CreateRoomForm inline validation", () => {
  const longAnswer = "x".repeat(ANSWER_MAX_LEN + 1);

  it.each<[string, () => void, string, string[]]>([
    [
      "empty password",
      () => type("Prompt 1 text", "Name a US state"),
      "Room password",
      [],
    ],
    [
      "empty prompt text",
      () => type("Room password", "pizza"),
      "Prompt 1 text",
      [],
    ],
    [
      "over-long accepted answer in the second prompt",
      () => {
        fillValid();
        type(answersLabel(1), "New York");
        fireEvent.click(button("Add prompt"));
        type("Prompt 2 text", "Name a fruit");
        type(answersLabel(2), `Apple\n${longAnswer}`);
      },
      answersLabel(2),
      [answersLabel(1), "Prompt 2 text"],
    ],
    [
      "empty password and empty prompt text focus the password",
      () => {},
      "Room password",
      [],
    ],
  ])("%s: sends nothing, shows the error at the field, focuses it", async (_name, setup, invalid, clean) => {
    render(<CreateRoomForm />);
    setup();
    expect(document.activeElement).not.toBe(field(invalid));

    await submit();

    expect(createRoomMock).not.toHaveBeenCalled();
    expect(errorFor(field(invalid))).toEqual(expect.stringMatching(/\S/));
    expect(document.activeElement).toBe(field(invalid));
    for (const label of clean) expect(errorFor(field(label))).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  const answersError = async (answers: string) => {
    render(<CreateRoomForm />);
    fillValid();
    type(answersLabel(1), answers);
    await submit();
    return errorFor(field(answersLabel(1)));
  };
  const lines = (n: number) =>
    Array.from({ length: n }, (_, i) => `entry ${i}`).join("\n");
  const aliasList = (n: number) =>
    Array.from({ length: n }, (_, i) => `alias${i}`).join(" | ");

  it("names the entry when it has more aliases than allowed", async () => {
    const message = await answersError(`Ohio\nNew York | ${aliasList(MAX_ALIASES_PER_ENTRY + 1)}`);
    expect(createRoomMock).not.toHaveBeenCalled();
    expect(message).toContain("New York");
    expect(message).toContain(`${MAX_ALIASES_PER_ENTRY} aliases`);
    expect(message).not.toContain("Ohio");
  });

  it("accepts exactly the maximum number of aliases", async () => {
    expect(await answersError(`New York | ${aliasList(MAX_ALIASES_PER_ENTRY)}`)).toBeNull();
    expect(createRoomMock).toHaveBeenCalledTimes(1);
  });

  it("shows a different message for an alias or name that is too long", async () => {
    const longAlias = await answersError(`New York | ${"x".repeat(ANSWER_MAX_LEN + 1)}`);
    cleanup();
    const longName = await answersError(`${"x".repeat(ANSWER_MAX_LEN + 1)} | NYC`);
    expect(longAlias).toBe(`Each accepted answer and alias must be at most ${ANSWER_MAX_LEN} characters ("New York").`);
    expect(longName).toBe(
      `Each accepted answer and alias must be at most ${ANSWER_MAX_LEN} characters ("${"x".repeat(ANSWER_MAX_LEN + 1)}").`,
    );
    const errorParagraph = document.getElementById(field(answersLabel(1)).getAttribute("aria-describedby") ?? "");
    expect(errorParagraph?.className).toContain("wrap-anywhere");
    expect(errorParagraph?.className).not.toContain("break-all");
  });

  it("shows the entry-count message for too many entries", async () => {
    const message = await answersError(lines(MAX_ACCEPTED_PER_PROMPT + 1));
    expect(message).toBe(`At most ${MAX_ACCEPTED_PER_PROMPT} accepted answers per prompt.`);
  });

  it("shows both errors when password and prompt text are empty", async () => {
    render(<CreateRoomForm />);
    await submit();
    expect(errorFor(field("Room password"))).toEqual(expect.stringMatching(/\S/));
    expect(errorFor(field("Prompt 1 text"))).toEqual(expect.stringMatching(/\S/));
  });
});

describe("CreateRoomForm submit", () => {
  it("saves the host session before navigating to the room", async () => {
    render(<CreateRoomForm />);
    fillValid();
    await submit();

    expect(saveSessionMock).toHaveBeenCalledWith("k3m7pq2xya", {
      role: "host",
      token: "host-token-1",
    });
    expect(push).toHaveBeenCalledWith("/r/k3m7pq2xya");
    expect(saveSessionMock.mock.invocationCallOrder[0]).toBeLessThan(
      push.mock.invocationCallOrder[0],
    );
  });

  it.each<[string, ApiResult<CreateRoomResponse>]>([
    [
      "store_unavailable",
      { ok: false, status: 503, error: { code: "store_unavailable", message: "The game store is unavailable." } },
    ],
    [
      "network_error",
      { ok: false, status: 0, error: { code: "network_error", message: "Failed to fetch" } },
    ],
  ])("%s: blocks a second request while pending, then shows the message and keeps inputs", async (_code, failure) => {
    let settle!: (r: ApiResult<CreateRoomResponse>) => void;
    createRoomMock.mockReturnValue(new Promise((resolve) => (settle = resolve)));
    render(<CreateRoomForm />);
    fillValid();
    type(answersLabel(1), "New York\nCalifornia");

    expect(createButton().disabled).toBe(false);
    await submit();
    expect(createButton().disabled).toBe(true);
    expect(createButton().textContent).toBe("Creating room…");
    await act(async () => {
      fireEvent.submit(createButton().closest("form")!);
    });
    expect(createRoomMock).toHaveBeenCalledTimes(1);

    await act(async () => settle(failure));

    expect(screen.getByRole("alert").textContent).toBe(failure.ok ? "" : failure.error.message);
    expect(field("Room password").value).toBe("pizza");
    expect(field("Prompt 1 text").value).toBe("Name a US state");
    expect(field(answersLabel(1)).value).toBe("New York\nCalifornia");
    expect(createButton().disabled).toBe(false);
    expect(saveSessionMock).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  it("re-enables the button once the page is hidden after a successful create", async () => {
    const { rerender } = render(
      <Activity mode="visible">
        <CreateRoomForm />
      </Activity>,
    );
    fillValid();
    await submit();
    expect(push).toHaveBeenCalledTimes(1);
    expect(createButton().disabled).toBe(true);

    rerender(
      <Activity mode="hidden">
        <CreateRoomForm />
      </Activity>,
    );
    rerender(
      <Activity mode="visible">
        <CreateRoomForm />
      </Activity>,
    );
    expect(createButton().disabled).toBe(false);
  });
});

describe("CreateRoomForm initialPrompts", () => {
  it("shows aliases as Name | alias lines and sends them back unchanged", async () => {
    const initialPrompts = [
      {
        text: "Name a city",
        answers: [{ text: "New York", aliases: ["NYC", "NY"] }, { text: "Ohio" }],
      },
    ];
    render(<CreateRoomForm initialPrompts={initialPrompts} />);
    expect(field(answersLabel(1)).value).toBe("New York | NYC | NY\nOhio");

    type("Room password", "pizza");
    await submit();
    expect(createRoomMock.mock.calls[0][0].prompts).toEqual(initialPrompts);
  });

  it("renders the given prompts and sends them", async () => {
    const initialPrompts = [
      { text: "Name a US state", answers: [{ text: "New York" }, { text: "California" }] },
      { text: "Name a fruit", answers: [] },
    ];
    render(<CreateRoomForm initialPrompts={initialPrompts} />);
    expect(promptTexts()).toHaveLength(2);
    expect(field("Prompt 1 text").value).toBe("Name a US state");
    expect(field(answersLabel(1)).value).toBe("New York\nCalifornia");

    type("Room password", "pizza");
    await submit();
    expect(createRoomMock).toHaveBeenCalledWith({
      password: "pizza",
      timerSeconds: DEFAULT_TIMER_SECONDS,
      prompts: initialPrompts,
    });
  });
});

const cities: AcceptedAnswer[] = [
  { text: "New York", aliases: ["NYC", "Big Apple"] },
  { text: "Ohio" },
  { text: "Los Angeles", aliases: ["LA"] },
];
const citiesText = "New York | NYC | Big Apple\nOhio\nLos Angeles | LA";
const fruits: AcceptedAnswer[] = [{ text: "Apple", aliases: ["Pomme"] }, { text: "Pear" }];
const fruitsText = "Apple | Pomme\nPear";

const draftOk = (answers: AcceptedAnswer[]): DraftResult => ({
  ok: true,
  data: { answers, cached: false },
});
const draftFailure = (code: ClientErrorCode, status: number): DraftResult => ({
  ok: false,
  status,
  error: { code, message: `${code} message` },
});
const rateLimited = draftFailure("rate_limited", 429);
const RATE_LIMIT_TEXT = /^Too many drafts for now/;
const DRAFT_FAILED_TEXT = "Could not draft answers. Type them below.";

const promptTextsOf = (n: number) => Array.from({ length: n }, (_, i) => `Prompt text ${i + 1}`);
const requestedPrompts = () => drafts.filter((d) => !d.req.regenerate).map((d) => d.req.prompt);
const card = (n: number) => within(screen.getByRole("group", { name: `Prompt ${n}` }));
const answersBox = (n: number) =>
  screen.queryByLabelText(answersLabel(n)) as HTMLTextAreaElement | null;
const editButton = (n: number) => button(`Edit prompt ${n} answers`);
const draftButton = () => button("Draft answers");

function renderPrompts(texts: string[]) {
  render(<CreateRoomForm />);
  texts.forEach((text, i) => {
    if (i > 0) fireEvent.click(button("Add prompt"));
    type(`Prompt ${i + 1} text`, text);
  });
}

function addPromptWithText(text: string) {
  fireEvent.click(button("Add prompt"));
  type(`Prompt ${promptTexts().length} text`, text);
}

async function tapDraft() {
  await act(async () => {
    fireEvent.click(draftButton());
  });
}

async function settle(index: number, result: DraftResult) {
  await act(async () => drafts[index].resolve(result));
}

async function click(name: string | RegExp) {
  await act(async () => {
    fireEvent.click(button(name));
  });
}

/** Renders one card per result, taps Draft answers, and settles each draft in prompt order. */
async function draftCards(results: DraftResult[]) {
  renderPrompts(promptTextsOf(results.length));
  await tapDraft();
  for (let i = 0; i < results.length; i++) await settle(i, results[i]);
}

describe("CreateRoomForm Draft answers queue", () => {
  it("requests targets in prompt order, at most DRAFT_CONCURRENCY at a time, the next as one resolves", async () => {
    expect(MAX_PROMPTS).toBeGreaterThan(DRAFT_CONCURRENCY);
    const texts = promptTextsOf(MAX_PROMPTS);
    renderPrompts(texts);

    await tapDraft();
    expect(drafts.map((d) => d.req)).toEqual(
      texts.slice(0, DRAFT_CONCURRENCY).map((prompt) => ({ prompt, regenerate: false })),
    );
    for (let i = 0; i < MAX_PROMPTS; i++) {
      await settle(i, draftOk(fruits));
      expect(drafts).toHaveLength(Math.min(MAX_PROMPTS, DRAFT_CONCURRENCY + i + 1));
    }
  });

  it.each<[string, () => Promise<void>]>([
    ["a failed call", () => settle(0, draftFailure("draft_unavailable", 503))],
    [
      "a call whose card was removed in flight",
      async () => {
        fireEvent.click(button("Remove prompt 1"));
        await settle(0, draftOk(cities));
      },
    ],
  ])("%s frees its slot for the next queued target", async (_name, free) => {
    expect(MAX_PROMPTS).toBeGreaterThan(DRAFT_CONCURRENCY);
    const texts = promptTextsOf(MAX_PROMPTS);
    renderPrompts(texts);
    await tapDraft();
    expect(drafts).toHaveLength(DRAFT_CONCURRENCY);

    await free();

    expect(drafts).toHaveLength(DRAFT_CONCURRENCY + 1);
    expect(drafts[DRAFT_CONCURRENCY].req).toEqual({ prompt: texts[DRAFT_CONCURRENCY], regenerate: false });
  });

  it("runs a Regenerate at once while the queue is full, without taking a queued target's slot", async () => {
    expect(MAX_PROMPTS).toBeGreaterThanOrEqual(DRAFT_CONCURRENCY + 2);
    const texts = promptTextsOf(MAX_PROMPTS);
    renderPrompts(texts);
    await tapDraft();
    await settle(0, draftOk(fruits));
    expect(drafts).toHaveLength(DRAFT_CONCURRENCY + 1);

    fireEvent.click(editButton(1));
    await click("Regenerate");
    expect(drafts).toHaveLength(DRAFT_CONCURRENCY + 2);
    expect(drafts.at(-1)?.req).toEqual({ prompt: texts[0], regenerate: true });

    await settle(1, draftOk(fruits));
    expect(drafts).toHaveLength(DRAFT_CONCURRENCY + 3);
    expect(drafts.at(-1)?.req).toEqual({ prompt: texts[DRAFT_CONCURRENCY + 1], regenerate: false });
  });
});

describe("CreateRoomForm Draft answers button", () => {
  it("is disabled until some card has prompt text", () => {
    render(<CreateRoomForm />);
    expect(draftButton().disabled).toBe(true);
    type("Prompt 1 text", "   ");
    expect(draftButton().disabled).toBe(true);
    type("Prompt 1 text", "Name a fruit");
    expect(draftButton().disabled).toBe(false);
  });

  it.each<[string, () => Promise<() => Promise<void>>]>([
    [
      "a draft is in flight",
      async () => {
        renderPrompts(["Name a fruit"]);
        await tapDraft();
        addPromptWithText("Name a city");
        return () => settle(0, draftOk(fruits));
      },
    ],
    [
      "a Regenerate is in flight",
      async () => {
        await draftCards([draftOk(fruits)]);
        fireEvent.click(editButton(1));
        await click("Regenerate");
        addPromptWithText("Name a city");
        return () => settle(1, draftOk(cities));
      },
    ],
    [
      "the form is submitting",
      async () => {
        let fail!: (r: ApiResult<CreateRoomResponse>) => void;
        createRoomMock.mockReturnValue(new Promise((resolve) => (fail = resolve)));
        renderPrompts(["Name a fruit"]);
        type("Room password", "pizza");
        await submit();
        return () =>
          act(async () =>
            fail({ ok: false, status: 0, error: { code: "network_error", message: "Failed to fetch" } }),
          );
      },
    ],
  ])("is disabled while %s, with a target present, and enabled once it settles", async (_name, start) => {
    const release = await start();
    expect(draftButton().disabled).toBe(true);
    await release();
    expect(draftButton().disabled).toBe(false);
  });

  it("requests only cards with prompt text and blank answers", async () => {
    renderPrompts(["Typed", "", "   ", "Target"]);
    type(answersLabel(1), "Apple");

    await tapDraft();

    expect(requestedPrompts()).toEqual(["Target"]);
  });

  it("makes MAX_PROMPTS calls on the first tap, none on a later one, and one Regenerate per drafted card", async () => {
    const texts = promptTextsOf(MAX_PROMPTS);
    renderPrompts(texts);
    await tapDraft();
    type(answersLabel(3), "typed while drafting");
    for (let i = 0; i < MAX_PROMPTS; i++) {
      await settle(i, i === 1 ? draftFailure("draft_unavailable", 503) : draftOk(fruits));
    }
    expect(drafts).toHaveLength(MAX_PROMPTS);
    expect(card(2).getByText(DRAFT_FAILED_TEXT)).toBeTruthy();
    expect(answersBox(3)?.value).toBe("typed while drafting");

    type(answersLabel(3), "");
    type(answersLabel(2), "");
    fireEvent.click(editButton(1));
    type(answersLabel(1), "");
    fireEvent.click(editButton(1));
    await tapDraft();
    expect(drafts).toHaveLength(MAX_PROMPTS);

    const draftedCards = Array.from({ length: MAX_PROMPTS }, (_, i) => i + 1).filter((n) => n > 3 || n === 1);
    for (const n of draftedCards) {
      fireEvent.click(editButton(n));
      await click("Regenerate");
      await settle(drafts.length - 1, draftOk(cities));
      await click("Regenerate");
    }
    expect(drafts).toHaveLength(MAX_PROMPTS + draftedCards.length);
    expect(drafts.slice(MAX_PROMPTS).map((d) => d.req)).toEqual(
      draftedCards.map((n) => ({ prompt: texts[n - 1], regenerate: true })),
    );
  });
});

describe("CreateRoomForm drafted cards", () => {
  it("collapses a drafted card to its entry count and an Edit button", async () => {
    renderPrompts(promptTextsOf(2));
    expect(answersBox(1)).not.toBeNull();
    await tapDraft();
    await settle(0, draftOk(cities));
    await settle(1, draftOk(fruits));

    for (const [n, count] of [[1, "3 entries"], [2, "2 entries"]] as const) {
      expect(answersBox(n)).toBeNull();
      expect(card(n).getByText(count)).toBeTruthy();
      expect(editButton(n).getAttribute("aria-expanded")).toBe("false");
    }
  });

  it("opens one drafted card at a time with focus in its textarea, and the same button collapses it", async () => {
    await draftCards([draftOk(cities), draftOk(fruits)]);

    fireEvent.click(editButton(1));
    expect(editButton(1).getAttribute("aria-expanded")).toBe("true");
    expect(answersBox(1)?.value).toBe(citiesText);
    expect(document.activeElement).toBe(answersBox(1));

    fireEvent.click(editButton(2));
    expect(answersBox(1)).toBeNull();
    expect(editButton(1).getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(answersBox(2));

    fireEvent.click(editButton(2));
    expect(answersBox(2)).toBeNull();
  });

  it("counts the edited text, shows 0 entries once cleared, and never retargets a cleared card", async () => {
    await draftCards([draftOk(cities)]);

    fireEvent.click(editButton(1));
    type(answersLabel(1), "Apple\nPear | Poire");
    fireEvent.click(editButton(1));
    expect(card(1).getByText("2 entries")).toBeTruthy();

    fireEvent.click(editButton(1));
    type(answersLabel(1), "");
    fireEvent.click(editButton(1));
    expect(card(1).getByText("0 entries")).toBeTruthy();

    addPromptWithText("Name a fruit");
    await tapDraft();
    expect(requestedPrompts()).toEqual(["Prompt text 1", "Name a fruit"]);
  });

  it("leaves no card open when the open card is removed, and keeps it open when another is", async () => {
    await draftCards([draftOk(cities), draftOk(fruits), draftOk(fruits)]);

    fireEvent.click(editButton(2));
    fireEvent.click(button("Remove prompt 1"));
    expect(editButton(1).getAttribute("aria-expanded")).toBe("true");

    fireEvent.click(button("Remove prompt 1"));
    expect(screen.queryAllByLabelText(/accepted answers/)).toHaveLength(0);
  });

  it("keeps an always-visible textarea on typed and given cards beside drafted ones", async () => {
    render(<CreateRoomForm initialPrompts={[{ text: "Given", answers: [{ text: "Pear" }] }]} />);
    addPromptWithText("Typed");
    type(answersLabel(2), "Apple");
    addPromptWithText("Drafted");
    await tapDraft();
    await settle(0, draftOk(cities));
    expect(editButton(3)).toBeTruthy();

    for (const n of [1, 2]) {
      expect(answersBox(n)).not.toBeNull();
      expect(card(n).queryByRole("button", { name: /^Edit/ })).toBeNull();
    }
  });

  it("sends each drafted card's current text, collapsed or open, parsed like a typed one", async () => {
    await draftCards([draftOk(fruits), draftOk(cities)]);
    fireEvent.click(editButton(2));
    type(answersLabel(2), "Ohio | OH");
    type("Room password", "pizza");

    await submit();

    expect(createRoomMock.mock.calls[0][0].prompts).toEqual([
      { text: "Prompt text 1", answers: fruits },
      { text: "Prompt text 2", answers: [{ text: "Ohio", aliases: ["OH"] }] },
    ]);
  });

  it("opens and focuses the first collapsed card with an answers error, closing the open one", async () => {
    const long = "x".repeat(ANSWER_MAX_LEN + 1);
    await draftCards([draftOk(fruits), draftOk(fruits), draftOk(fruits)]);
    for (const n of [1, 2]) {
      fireEvent.click(editButton(n));
      type(answersLabel(n), `Apple\n${long}`);
    }
    fireEvent.click(editButton(3));
    type("Room password", "pizza");
    expect(answersBox(1)).toBeNull();

    await submit();

    expect(createRoomMock).not.toHaveBeenCalled();
    expect(editButton(1).getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(answersBox(1));
    expect(errorFor(answersBox(1)!)).toMatch(/must be at most/);
    expect(answersBox(3)).toBeNull();
    expect(card(2).getByText(/must be at most/)).toBeTruthy();
  });
});

describe("CreateRoomForm draft results", () => {
  it("ignores a result that arrives after the host typed answers, and never retargets that card", async () => {
    renderPrompts(["Name a fruit"]);
    await tapDraft();
    type(answersLabel(1), "Kiwi");

    await settle(0, draftOk(cities));

    expect(screen.queryByRole("button", { name: /^Edit/ })).toBeNull();
    expect(answersBox(1)?.value).toBe("Kiwi");
    expect(card(1).queryByText("Drafting…")).toBeNull();
    type(answersLabel(1), "");
    addPromptWithText("Name a city");
    await tapDraft();
    expect(requestedPrompts()).toEqual(["Name a fruit", "Name a city"]);
  });

  it("fills a card whose prompt text changed while drafting", async () => {
    renderPrompts(["Name a fruit"]);
    await tapDraft();
    type("Prompt 1 text", "Name a red fruit");

    await settle(0, draftOk(fruits));

    expect(card(1).getByText("2 entries")).toBeTruthy();
  });

  it("ignores a removed card's result and never requests a queued card removed before its turn", async () => {
    const texts = promptTextsOf(MAX_PROMPTS);
    renderPrompts(texts);
    await tapDraft();
    fireEvent.click(button(`Remove prompt ${MAX_PROMPTS}`));
    fireEvent.click(button("Remove prompt 1"));

    await settle(0, draftOk(cities));
    expect(screen.queryByRole("button", { name: /^Edit/ })).toBeNull();

    for (let i = 1; i < drafts.length; i++) await settle(i, draftOk(fruits));
    expect(requestedPrompts()).toEqual(texts.slice(0, MAX_PROMPTS - 1));
  });

  it.each<[ClientErrorCode, number]>([
    ["draft_unavailable", 503],
    ["network_error", 0],
    ["invalid_request", 400],
  ])("%s: marks the card failed, keeps its textarea, and never retargets it", async (code, status) => {
    renderPrompts(["Name a fruit"]);
    await tapDraft();
    expect(card(1).getByText("Drafting…")).toBeTruthy();

    await settle(0, draftFailure(code, status));

    expect(card(1).getByText(DRAFT_FAILED_TEXT)).toBeTruthy();
    type(answersLabel(1), "Kiwi");
    expect(answersBox(1)?.value).toBe("Kiwi");
    expect(screen.queryByText(RATE_LIMIT_TEXT)).toBeNull();
    type(answersLabel(1), "");
    addPromptWithText("Name a city");
    await tapDraft();
    expect(requestedPrompts()).toEqual(["Name a fruit", "Name a city"]);
  });

  it("shows one form-level message for several rate-limited cards, apart from the Create alert", async () => {
    await draftCards([rateLimited, rateLimited, rateLimited]);

    const messages = screen.getAllByText(RATE_LIMIT_TEXT);
    expect(messages).toHaveLength(1);
    expect(messages[0].closest("[role=alert]")).toBeNull();
    expect(card(1).getByText(DRAFT_FAILED_TEXT)).toBeTruthy();
  });

  it.each<[string, () => Promise<void>, () => Promise<void>]>([
    [
      "the next Draft answers tap",
      () => draftCards([rateLimited]),
      async () => {
        addPromptWithText("Name a city");
        await tapDraft();
      },
    ],
    [
      "a successful draft",
      async () => {
        renderPrompts(promptTextsOf(2));
        await tapDraft();
        await settle(0, rateLimited);
      },
      () => settle(1, draftOk(fruits)),
    ],
    [
      "a successful Regenerate",
      async () => {
        await draftCards([draftOk(fruits), rateLimited]);
        fireEvent.click(editButton(1));
        await click("Regenerate");
      },
      () => settle(2, draftOk(cities)),
    ],
  ])("clears the rate-limit message on %s", async (_name, show, clear) => {
    await show();
    expect(screen.getAllByText(RATE_LIMIT_TEXT)).toHaveLength(1);
    await clear();
    expect(screen.queryByText(RATE_LIMIT_TEXT)).toBeNull();
  });
});

describe("CreateRoomForm Regenerate", () => {
  it("sends the card's current prompt text with regenerate true and replaces the answers", async () => {
    await draftCards([draftOk(fruits)]);
    fireEvent.click(editButton(1));
    type("Prompt 1 text", "Name a big city");

    await click("Regenerate");
    expect(drafts[1].req).toEqual({ prompt: "Name a big city", regenerate: true });
    expect(card(1).getByText("Drafting…")).toBeTruthy();
    await settle(1, draftOk(cities));

    expect(answersBox(1)?.value).toBe(citiesText);
    expect(card(1).queryByText("Drafting…")).toBeNull();
    expect(button("Regenerate").disabled).toBe(true);
  });

  it("keeps the answers on failure, shows a status, and gives no second Regenerate", async () => {
    await draftCards([draftOk(fruits)]);
    fireEvent.click(editButton(1));
    expect(button("Regenerate").disabled).toBe(false);

    await click("Regenerate");
    expect(button("Regenerate").disabled).toBe(true);
    await settle(1, draftFailure("draft_unavailable", 503));

    expect(answersBox(1)?.value).toBe(fruitsText);
    expect(card(1).getByText("Could not regenerate. The answers are unchanged.")).toBeTruthy();
    expect(button("Regenerate").disabled).toBe(true);
  });

  it.each<[string, string, boolean]>([
    ["blank", "   ", false],
    ["over PROMPT_MAX_LEN", "x".repeat(PROMPT_MAX_LEN + 1), false],
    ["at PROMPT_MAX_LEN", "x".repeat(PROMPT_MAX_LEN), true],
    ["at PROMPT_MAX_LEN once trimmed", ` ${"x".repeat(PROMPT_MAX_LEN)} `, true],
  ])("with %s prompt text: enabled is %s, and a disabled click spends nothing", async (_name, text, enabled) => {
    await draftCards([draftOk(fruits)]);
    fireEvent.click(editButton(1));
    type("Prompt 1 text", text);

    expect(button("Regenerate").disabled).toBe(!enabled);
    await click("Regenerate");
    expect(drafts).toHaveLength(enabled ? 2 : 1);
    if (enabled) return;

    type("Prompt 1 text", "Name a city");
    expect(button("Regenerate").disabled).toBe(false);
    await click("Regenerate");
    expect(drafts[1].req).toEqual({ prompt: "Name a city", regenerate: true });
  });
});

describe("CreateRoomForm Create while drafting", () => {
  it.each<[string, () => Promise<void>, () => Promise<void>]>([
    ["a draft", tapDraft, () => settle(0, draftOk(fruits))],
    [
      "a Regenerate",
      async () => {
        await tapDraft();
        await settle(0, draftOk(fruits));
        fireEvent.click(editButton(1));
        await click("Regenerate");
      },
      () => settle(1, draftOk(cities)),
    ],
  ])("is disabled and sends nothing while %s is in flight", async (_name, start, release) => {
    renderPrompts(["Name a fruit"]);
    type("Room password", "pizza");
    expect(createButton().disabled).toBe(false);

    await start();
    expect(createButton().disabled).toBe(true);
    await act(async () => {
      fireEvent.submit(createButton().closest("form")!);
    });
    expect(createRoomMock).not.toHaveBeenCalled();
    expect(field("Prompt 1 text").disabled).toBe(false);
    type("Prompt 1 text", "Name a red fruit");
    expect(field("Prompt 1 text").value).toBe("Name a red fruit");

    await release();
    expect(createButton().disabled).toBe(false);
    await submit();
    expect(createRoomMock).toHaveBeenCalledTimes(1);
  });
});
