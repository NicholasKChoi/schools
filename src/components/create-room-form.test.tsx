import { Activity } from "react";
import { renderToString } from "react-dom/server";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRoom, draftAnswers, unlockPacks, type ApiResult, type ClientErrorCode } from "@/lib/client/api";
import { readSavedPacks, savePack } from "@/lib/client/saved-packs";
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
import { formatAnswerLines } from "@/lib/game/parse-answer-lines";
import type { DraftAnswersRequest, UnlockPacksRequest, UnlockPacksResponse } from "@/lib/game/schemas";
import type { AcceptedAnswer, CreateRoomResponse, DraftAnswersResponse, Prompt } from "@/lib/game/types";
import type { PromptPack } from "@/lib/packs/types";
import { CreateRoomForm, packCards } from "./create-room-form";
import { APPLE_PACK, TWO_PACKS, ZEBRA_PACK, unlocked } from "./prompt-pack-fixture";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/lib/client/api", () => ({ createRoom: vi.fn(), draftAnswers: vi.fn(), unlockPacks: vi.fn() }));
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
  localStorage.clear();
});

const field = (label: string | RegExp) =>
  screen.getByLabelText(label) as HTMLInputElement;
const button = (name: string | RegExp) =>
  screen.getByRole("button", { name }) as HTMLButtonElement;
const answersLabel = (n: number) =>
  `Prompt ${n} accepted answers, one per line (optional); separate aliases with |`;
const promptTexts = () => screen.queryAllByLabelText(/^Prompt \d+ text$/);
const createButton = () => button(/^(Create room|Filling the tank…)$/);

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

describe("CreateRoomForm prompt placeholders", () => {
  const placeholders = () => promptTexts().map((el) => (el as HTMLInputElement).placeholder);

  it("cycle by card index through three examples", () => {
    render(<CreateRoomForm />);
    for (let n = 1; n < 4; n++) fireEvent.click(button("Add prompt"));
    expect(placeholders()).toEqual(["Name a US state", "Name a pizza topping", "Name a sea creature", "Name a US state"]);

    fireEvent.click(button("Remove prompt 1"));
    expect(placeholders()).toEqual(["Name a US state", "Name a pizza topping", "Name a sea creature"]);
  });

  it("render the same on the server and in the browser", () => {
    const initialPrompts = [
      { text: "", answers: [] },
      { text: "", answers: [] },
    ];
    const server = renderToString(<CreateRoomForm initialPrompts={initialPrompts} />);
    render(<CreateRoomForm initialPrompts={initialPrompts} />);
    expect(placeholders()).toEqual(["Name a US state", "Name a pizza topping"]);
    for (const text of placeholders()) expect(server).toContain(`placeholder="${text}"`);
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
    expect(createButton().textContent).toBe("Filling the tank…");
    expect(createButton().firstElementChild?.getAttribute("aria-hidden")).toBe("true");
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
const cardButton = (n: number) => button(new RegExp(`^(Draft|Redraft) prompt ${n} answers$`));
const REDRAFT_FAILED_TEXT = "Could not redraft. The answers are unchanged.";

function renderPrompts(texts: string[], unlock?: UnlockFn) {
  render(<CreateRoomForm unlock={unlock} />);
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

async function pressCard(n: number) {
  await act(async () => {
    fireEvent.click(cardButton(n));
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

  it("runs a card-button draft at once while the queue is full, without taking a queued target's slot", async () => {
    expect(MAX_PROMPTS).toBeGreaterThanOrEqual(DRAFT_CONCURRENCY + 2);
    const texts = promptTextsOf(MAX_PROMPTS);
    renderPrompts(texts);
    await tapDraft();
    await settle(0, draftOk(fruits));
    expect(drafts).toHaveLength(DRAFT_CONCURRENCY + 1);

    await pressCard(1);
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
      "a card-button draft is in flight",
      async () => {
        renderPrompts(["Name a fruit", "Name a city"]);
        await pressCard(1);
        return () => settle(0, draftOk(fruits));
      },
    ],
    [
      "a card-button redraft is in flight",
      async () => {
        await draftCards([draftOk(fruits)]);
        await pressCard(1);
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

  it("makes MAX_PROMPTS calls on the first tap, and on a later one only the failed and ignored cards with blank answers", async () => {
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
    fireEvent.click(editButton(1));
    type(answersLabel(1), "");
    fireEvent.click(editButton(1));
    await tapDraft();
    expect(drafts.slice(MAX_PROMPTS).map((d) => d.req)).toEqual([
      { prompt: texts[1], regenerate: false },
      { prompt: texts[2], regenerate: false },
    ]);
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
  it.each<[string, () => Promise<void>]>([
    [
      "the top button once the answers are cleared",
      async () => {
        type(answersLabel(1), "");
        await tapDraft();
      },
    ],
    ["its own button over the typed answers", () => pressCard(1)],
  ])("ignores a top-button result that arrives after the host typed answers, then drafts the card by %s", async (_name, draftAgain) => {
    renderPrompts(["Name a fruit"]);
    await tapDraft();
    type(answersLabel(1), "Kiwi");

    await settle(0, draftOk(cities));

    expect(screen.queryByRole("button", { name: /^Edit/ })).toBeNull();
    expect(answersBox(1)?.value).toBe("Kiwi");
    expect(card(1).queryByText("Making a list of acceptable answers…")).toBeNull();

    await draftAgain();
    expect(drafts.map((d) => d.req)).toEqual([
      { prompt: "Name a fruit", regenerate: false },
      { prompt: "Name a fruit", regenerate: false },
    ]);
    await settle(1, draftOk(fruits));
    expect(card(1).getByText("2 entries")).toBeTruthy();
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
  ])("%s: marks the card failed, keeps its textarea, and retargets it once its answers are blank", async (code, status) => {
    renderPrompts(["Name a fruit"]);
    await tapDraft();
    expect(card(1).getByText("Making a list of acceptable answers…")).toBeTruthy();

    await settle(0, draftFailure(code, status));

    expect(card(1).getByText(DRAFT_FAILED_TEXT)).toBeTruthy();
    type(answersLabel(1), "Kiwi");
    expect(answersBox(1)?.value).toBe("Kiwi");
    expect(screen.queryByText(RATE_LIMIT_TEXT)).toBeNull();
    type(answersLabel(1), "");
    addPromptWithText("Name a city");
    await tapDraft();
    expect(requestedPrompts()).toEqual(["Name a fruit", "Name a fruit", "Name a city"]);
  });

  it("ignores a card-button result for a card removed in flight", async () => {
    renderPrompts(["Name a fruit", "Name a city"]);
    await pressCard(1);
    fireEvent.click(button("Remove prompt 1"));

    await settle(0, rateLimited);

    expect(screen.queryByText(RATE_LIMIT_TEXT)).toBeNull();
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
      "a successful card-button redraft",
      async () => {
        await draftCards([draftOk(fruits), rateLimited]);
        await pressCard(1);
      },
      () => settle(2, draftOk(cities)),
    ],
    [
      "a successful card-button draft after a rate-limited one",
      async () => {
        renderPrompts(["Name a fruit"]);
        await pressCard(1);
        await settle(0, rateLimited);
      },
      async () => {
        await pressCard(1);
        await settle(1, draftOk(fruits));
      },
    ],
  ])("clears the rate-limit message on %s", async (_name, show, clear) => {
    await show();
    expect(screen.getAllByText(RATE_LIMIT_TEXT)).toHaveLength(1);
    await clear();
    expect(screen.queryByText(RATE_LIMIT_TEXT)).toBeNull();
  });
});

describe("CreateRoomForm card draft button", () => {
  it("sends the card's current text with regenerate false before the card is drafted and true after", async () => {
    renderPrompts(["Name a fruit"]);
    type("Prompt 1 text", "Name a red fruit");
    expect(cardButton(1).textContent).toBe("Draft prompt 1 answers");

    await pressCard(1);
    expect(drafts[0].req).toEqual({ prompt: "Name a red fruit", regenerate: false });
    expect(card(1).getByText("Making a list of acceptable answers…")).toBeTruthy();
    await settle(0, draftOk(fruits));
    expect(answersBox(1)).toBeNull();
    expect(cardButton(1).textContent).toBe("Redraft prompt 1 answers");

    type("Prompt 1 text", "Name a big city");
    await pressCard(1);
    expect(drafts[1].req).toEqual({ prompt: "Name a big city", regenerate: true });
    expect(screen.queryByRole("button", { name: /regenerate/i })).toBeNull();
  });

  it("redrafts a drafted card more than once, replacing the answers each time", async () => {
    await draftCards([draftOk(fruits)]);

    for (const [index, answers, count] of [[1, cities, "3 entries"], [2, fruits, "2 entries"]] as const) {
      await pressCard(1);
      expect(drafts[index].req).toEqual({ prompt: "Prompt text 1", regenerate: true });
      await settle(index, draftOk(answers));
      expect(card(1).getByText(count)).toBeTruthy();
    }
    fireEvent.click(editButton(1));
    expect(answersBox(1)?.value).toBe(fruitsText);
  });

  it.each<[string, string, string]>([
    ["text typed before the press", "Kiwi", ""],
    ["text typed while the request is in flight", "", "Kiwi"],
    ["text edited while the request is in flight", "Kiwi", "Kiwi\nMango"],
  ])("replaces %s with the draft and collapses the card", async (_name, before, during) => {
    renderPrompts(["Name a city"]);
    type(answersLabel(1), before);
    expect(cardButton(1).disabled).toBe(false);

    await pressCard(1);
    expect(drafts[0].req).toEqual({ prompt: "Name a city", regenerate: false });
    if (during !== "") type(answersLabel(1), during);
    await settle(0, draftOk(cities));

    expect(answersBox(1)).toBeNull();
    expect(card(1).getByText("3 entries")).toBeTruthy();
    fireEvent.click(editButton(1));
    expect(answersBox(1)?.value).toBe(citiesText);
  });

  it.each<[string, string]>([
    ["blank answers", ""],
    ["typed answers", "Kiwi\nMango"],
  ])("leaves %s untouched when a first draft fails", async (_name, answers) => {
    renderPrompts(["Name a fruit"]);
    type(answersLabel(1), answers);

    await pressCard(1);
    await settle(0, draftFailure("draft_unavailable", 503));

    expect(card(1).getByText(DRAFT_FAILED_TEXT)).toBeTruthy();
    expect(answersBox(1)?.value).toBe(answers);
    expect(screen.queryByRole("button", { name: /^Edit/ })).toBeNull();
  });

  it("keeps a drafted card drafted with its answers when a redraft fails", async () => {
    await draftCards([draftOk(fruits)]);
    expect(card(1).queryByText(REDRAFT_FAILED_TEXT)).toBeNull();

    await pressCard(1);
    await settle(1, draftFailure("draft_unavailable", 503));

    expect(card(1).getByText(REDRAFT_FAILED_TEXT)).toBeTruthy();
    expect(card(1).getByText("2 entries")).toBeTruthy();
    fireEvent.click(editButton(1));
    expect(answersBox(1)?.value).toBe(fruitsText);
    expect(cardButton(1).disabled).toBe(false);
  });

  it("drafts a failed card again by its own button and by the top button, twice each", async () => {
    renderPrompts(["Name a fruit"]);
    await tapDraft();
    const retries = [() => pressCard(1), tapDraft, () => pressCard(1), tapDraft];
    for (const [i, retry] of retries.entries()) {
      await settle(i, draftFailure("draft_unavailable", 503));
      expect(card(1).getByText(DRAFT_FAILED_TEXT)).toBeTruthy();
      await retry();
      expect(drafts).toHaveLength(i + 2);
      expect(drafts[i + 1].req).toEqual({ prompt: "Name a fruit", regenerate: false });
    }
    await settle(retries.length, draftOk(fruits));
    expect(card(1).getByText("2 entries")).toBeTruthy();
  });

  it.each<[string, DraftResult]>([
    ["success", draftOk(fruits)],
    ["failure", draftFailure("draft_unavailable", 503)],
  ])("is disabled only while its own card's request is in flight, enabled again after %s", async (_name, result) => {
    renderPrompts(["Name a fruit", "Name a city"]);
    expect(cardButton(1).disabled).toBe(false);

    await pressCard(1);
    expect(cardButton(1).disabled).toBe(true);
    expect(cardButton(2).disabled).toBe(false);

    await settle(0, result);
    expect(cardButton(1).disabled).toBe(false);
  });

  it("is disabled while the top button's request for its card is in flight", async () => {
    renderPrompts(["Name a fruit", "Name a city"]);
    type(answersLabel(2), "Kiwi");
    await tapDraft();

    expect(cardButton(1).disabled).toBe(true);
    expect(cardButton(2).disabled).toBe(false);
    await settle(0, draftOk(fruits));
    expect(cardButton(1).disabled).toBe(false);
  });

  it("stays enabled while the form is submitting", async () => {
    createRoomMock.mockReturnValue(new Promise(() => {}));
    renderPrompts(["Name a fruit"]);
    type("Room password", "pizza");
    await submit();
    expect(createButton().disabled).toBe(true);

    expect(cardButton(1).disabled).toBe(false);
  });

  it.each<[string, boolean, string]>([
    ["blank", false, "   "],
    ["over PROMPT_MAX_LEN", false, "x".repeat(PROMPT_MAX_LEN + 1)],
    ["at PROMPT_MAX_LEN", true, "x".repeat(PROMPT_MAX_LEN)],
    ["at PROMPT_MAX_LEN once trimmed", true, ` ${"x".repeat(PROMPT_MAX_LEN)} `],
  ])("with %s prompt text: enabled is %s", async (_name, enabled, text) => {
    renderPrompts(["Name a fruit"]);
    type("Prompt 1 text", text);

    expect(cardButton(1).disabled).toBe(!enabled);
    if (enabled) {
      await pressCard(1);
      expect(drafts).toHaveLength(1);
      return;
    }

    type("Prompt 1 text", "Name a city");
    expect(cardButton(1).disabled).toBe(false);
    await pressCard(1);
    expect(drafts[0].req).toEqual({ prompt: "Name a city", regenerate: false });
  });
});

describe("CreateRoomForm Create while drafting", () => {
  it.each<[string, () => Promise<void>, () => Promise<void>]>([
    ["a draft", tapDraft, () => settle(0, draftOk(fruits))],
    ["a card-button draft", () => pressCard(1), () => settle(0, draftOk(fruits))],
    [
      "a card-button redraft",
      async () => {
        await tapDraft();
        await settle(0, draftOk(fruits));
        await pressCard(1);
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

type UnlockFn = (req: UnlockPacksRequest) => Promise<ApiResult<UnlockPacksResponse>>;
const unlockPacksMock = vi.mocked(unlockPacks);
const injectedUnlock = vi.fn<UnlockFn>();
const loadButton = (pack: PromptPack) => button(`Load ${pack.name} pack`);
const confirmLoad = (pack: PromptPack) => button(`Confirm load ${pack.name} pack`);
const packButtons = () => screen.queryAllByRole("button", { name: /^Load .* pack$/ }) as HTMLButtonElement[];
const replaceQuestion = (pack: PromptPack) => screen.queryByText(`Replace your prompts with ${pack.name}?`);
const cardTexts = () => (promptTexts() as HTMLInputElement[]).map((el) => el.value);
const countText = (n: number) => `${n} ${n === 1 ? "entry" : "entries"}`;

async function unlockInForm() {
  injectedUnlock.mockResolvedValueOnce(unlocked(TWO_PACKS));
  type("Pack password", "open sesame");
  await act(async () => {
    fireEvent.click(button("Unlock"));
  });
}

/** Picks the pack, through its confirmation when the form has content. */
function pick(pack: PromptPack) {
  fireEvent.click(loadButton(pack));
  if (replaceQuestion(pack) !== null) fireEvent.click(confirmLoad(pack));
}

/** Checks the cards are the pack's prompts as collapsed drafted cards with fresh ids, focus on the first. */
function expectLoaded(pack: PromptPack, earlierIds: Set<string>) {
  const inputs = promptTexts();
  expect(cardTexts()).toEqual(pack.prompts.map((p) => p.text));
  expect(document.activeElement).toBe(inputs[0]);
  for (const el of inputs) expect(earlierIds.has(el.id)).toBe(false);
  for (const [i, p] of pack.prompts.entries()) {
    expect(answersBox(i + 1)).toBeNull();
    expect(card(i + 1).getByText(countText(p.answers.length))).toBeTruthy();
  }
  for (const [i, p] of pack.prompts.entries()) {
    fireEvent.click(editButton(i + 1));
    expect(answersBox(i + 1)?.value).toBe(formatAnswerLines(p.answers));
  }
}

describe("CreateRoomForm prompt packs", () => {
  it("uses the client unlockPacks when no unlock prop is given", async () => {
    unlockPacksMock.mockResolvedValueOnce(unlocked(TWO_PACKS));
    render(<CreateRoomForm />);
    type("Pack password", "open sesame");
    await act(async () => {
      fireEvent.click(button("Unlock"));
    });
    expect(unlockPacksMock.mock.calls).toEqual([[{ password: "open sesame" }]]);
    expect(packButtons()).toHaveLength(2);
  });

  it("passes its unlock prop to the picker", async () => {
    renderPrompts([""], injectedUnlock);
    await unlockInForm();
    expect(injectedUnlock).toHaveBeenCalledTimes(1);
    expect(unlockPacksMock).not.toHaveBeenCalled();
  });

  it("Enter in the pack password is default-prevented, unlocks once, and creates no room", async () => {
    renderPrompts(["Name a fruit"], injectedUnlock);
    type("Room password", "pizza");
    injectedUnlock.mockResolvedValueOnce(unlocked(TWO_PACKS));
    type("Pack password", "open sesame");
    let notPrevented = true;
    await act(async () => {
      notPrevented = fireEvent.keyDown(field("Pack password"), { key: "Enter" });
    });
    expect(notPrevented).toBe(false);
    expect(injectedUnlock).toHaveBeenCalledTimes(1);
    expect(createRoomMock).not.toHaveBeenCalled();
  });

  it.each<[string, () => void, boolean]>([
    ["every card blank", () => {}, false],
    [
      "whitespace-only text and answers",
      () => {
        type("Prompt 1 text", "   ");
        type(answersLabel(1), " \n\t ");
      },
      false,
    ],
    ["prompt text", () => type("Prompt 1 text", "Name a fruit"), true],
    ["answers only", () => type(answersLabel(1), "Kiwi"), true],
  ])("with %s, a pick replaces at once or asks first; Cancel and Escape keep the cards, Confirm replaces", async (_name, setup, asks) => {
    renderPrompts([""], injectedUnlock);
    setup();
    const before = { text: field("Prompt 1 text").value, answers: answersBox(1)?.value };
    await unlockInForm();
    expect(loadButton(ZEBRA_PACK)).toBeTruthy();

    fireEvent.click(loadButton(ZEBRA_PACK));
    if (!asks) {
      expect(cardTexts()).toEqual(ZEBRA_PACK.prompts.map((p) => p.text));
      return;
    }
    expect(replaceQuestion(ZEBRA_PACK)).not.toBeNull();
    for (const dismiss of [
      () => fireEvent.click(button("Cancel")),
      () => fireEvent.keyDown(confirmLoad(ZEBRA_PACK), { key: "Escape" }),
    ]) {
      act(dismiss);
      expect(replaceQuestion(ZEBRA_PACK)).toBeNull();
      expect({ text: field("Prompt 1 text").value, answers: answersBox(1)?.value }).toEqual(before);
      expect(document.activeElement).toBe(loadButton(ZEBRA_PACK));
      fireEvent.click(loadButton(ZEBRA_PACK));
    }
    fireEvent.click(confirmLoad(ZEBRA_PACK));
    expect(cardTexts()).toEqual(ZEBRA_PACK.prompts.map((p) => p.text));
  });

  it.each<[string, (note: () => void) => Promise<void>]>([
    [
      "typed, drafted, open, and removed cards, the rate-limit notice, and a form error",
      async (note) => {
        renderPrompts(["Typed", "Drafted", "Limited"], injectedUnlock);
        type(answersLabel(1), "Kiwi");
        fireEvent.click(button("Add prompt"));
        note();
        fireEvent.click(button("Remove prompt 4"));
        await tapDraft();
        await settle(0, draftOk(cities));
        await settle(1, rateLimited);
        fireEvent.click(editButton(2));
        type("Room password", "pizza");
        type("Answer timer", "90");
        createRoomMock.mockResolvedValueOnce({
          ok: false,
          status: 503,
          error: { code: "store_unavailable", message: "The game store is unavailable." },
        });
        await submit();
        expect(screen.getByRole("alert").textContent).toBe("The game store is unavailable.");
        expect(screen.getAllByText(RATE_LIMIT_TEXT)).toHaveLength(1);
        expect(answersBox(2)?.value).toBe(citiesText);
      },
    ],
    [
      "a field error",
      async () => {
        renderPrompts(["Typed"], injectedUnlock);
        type("Answer timer", "90");
        await submit();
        type("Room password", "pizza");
        expect(errorFor(field("Room password"))).toEqual(expect.stringMatching(/\S/));
      },
    ],
  ])("a load over %s replaces every card and clears the errors, keeping password, timer, and the packs", async (_name, setup) => {
    const earlierIds = new Set<string>();
    const note = () => promptTexts().forEach((el) => earlierIds.add(el.id));
    await setup(note);
    note();
    await unlockInForm();

    pick(ZEBRA_PACK);

    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByText(RATE_LIMIT_TEXT)).toBeNull();
    expect(document.querySelectorAll("[aria-invalid]")).toHaveLength(0);
    expect(field("Room password").value).toBe("pizza");
    expect(field("Answer timer").value).toBe("90");
    expect(packButtons()).toHaveLength(2);
    expectLoaded(ZEBRA_PACK, earlierIds);
  });

  it("loaded cards act as drafted ones, and picking the same pack again resets edits", async () => {
    renderPrompts(["Name a fruit"], injectedUnlock);
    expect(draftButton().disabled).toBe(false);
    expect(button("Add prompt").disabled).toBe(false);
    await unlockInForm();
    pick(ZEBRA_PACK);

    expect(draftButton().disabled).toBe(true);
    expect(button("Add prompt").disabled).toBe(true);
    await pressCard(1);
    expect(drafts.map((d) => d.req)).toEqual([{ prompt: ZEBRA_PACK.prompts[0].text, regenerate: true }]);
    await settle(0, draftOk(fruits));
    expect(card(1).getByText("2 entries")).toBeTruthy();

    fireEvent.click(button("Remove prompt 2"));
    expect(cardTexts()).toEqual(ZEBRA_PACK.prompts.filter((_, i) => i !== 1).map((p) => p.text));
    expect(button("Add prompt").disabled).toBe(false);

    type("Prompt 1 text", "edited");
    fireEvent.click(loadButton(ZEBRA_PACK));
    expect(replaceQuestion(ZEBRA_PACK)).not.toBeNull();
    fireEvent.click(confirmLoad(ZEBRA_PACK));
    expect(cardTexts()).toEqual(ZEBRA_PACK.prompts.map((p) => p.text));
    expect(card(1).getByText(countText(ZEBRA_PACK.prompts[0].answers.length))).toBeTruthy();
  });

  it("creates the room with exactly the pack's prompts and no pack field", async () => {
    renderPrompts([""], injectedUnlock);
    type("Room password", "pizza");
    await unlockInForm();
    pick(APPLE_PACK);

    await submit();

    expect(createRoomMock).toHaveBeenCalledTimes(1);
    const sent = createRoomMock.mock.calls[0][0];
    expect(Object.keys(sent).sort()).toEqual(["password", "prompts", "timerSeconds"]);
    expect(sent.prompts).toEqual(APPLE_PACK.prompts);
  });

  it.each<[string, () => Promise<() => Promise<void>>]>([
    [
      "a draft is in flight",
      async () => {
        renderPrompts(["Name a fruit"], injectedUnlock);
        await pressCard(1);
        return () => settle(0, draftOk(fruits));
      },
    ],
    [
      "the form is submitting",
      async () => {
        let fail!: (r: ApiResult<CreateRoomResponse>) => void;
        createRoomMock.mockReturnValue(new Promise((resolve) => (fail = resolve)));
        renderPrompts(["Name a fruit"], injectedUnlock);
        type("Room password", "pizza");
        await submit();
        return () =>
          act(async () =>
            fail({ ok: false, status: 0, error: { code: "network_error", message: "Failed to fetch" } }),
          );
      },
    ],
  ])("disables every pack button while %s, leaving the pack password and Unlock enabled", async (_name, start) => {
    const release = await start();
    type("Pack password", "open sesame");
    expect(field("Pack password").disabled).toBe(false);
    expect(button("Unlock").disabled).toBe(false);

    await unlockInForm();
    expect(packButtons().map((b) => b.disabled)).toEqual([true, true]);
    await release();
    expect(packButtons().map((b) => b.disabled)).toEqual([false, false]);
  });
});

describe("packCards", () => {
  type Card = Parameters<typeof packCards>[0][number];
  const current: Card[] = [9, 3, 5].map((id) => ({
    id,
    text: `card ${id}`,
    answers: "",
    draft: "idle",
    pending: null,
    redraftFailed: false,
  }));

  it("removes every current id and numbers the new drafted cards from the counter upward", () => {
    const next = packCards(current, ZEBRA_PACK.prompts, 12);

    expect(next.removedIds).toEqual([9, 3, 5]);
    const ids = next.cards.map((c) => c.id);
    expect(new Set(ids).size).toBe(ZEBRA_PACK.prompts.length);
    for (const id of ids) expect(id).toBeGreaterThanOrEqual(12);
    expect(next.nextId).toBeGreaterThan(Math.max(...ids));
    expect(next.cards).toEqual(
      ZEBRA_PACK.prompts.map((p) =>
        expect.objectContaining({
          text: p.text,
          answers: formatAnswerLines(p.answers),
          draft: "drafted",
          pending: null,
        }),
      ),
    );
  });
});

describe("CreateRoomForm saved packs", () => {
  const MINE: Prompt[] = [
    { text: "Mine one", answers: [{ text: "Alpha", aliases: ["A"] }, { text: "Beta" }] },
    { text: "Mine two", answers: [] },
  ];
  const seedMine = (name = "Mine", prompts: Prompt[] = MINE, now = 1000) => savePack(name, prompts, now);

  const loadSaved = (name: string) => button(`Load ${name} saved pack`);
  const confirmLoadSaved = (name: string) => button(`Confirm load ${name} saved pack`);
  const saveAsPack = () => button("Save as pack");
  const nameField = () => screen.queryByLabelText("Pack name") as HTMLInputElement | null;
  const savedNames = () => readSavedPacks().map((p) => p.name);
  const yourPacks = () => screen.queryByRole("heading", { name: "Your packs" });
  const replaceMine = () => screen.queryByText("Replace your prompts with Mine?");
  const longAnswer = "x".repeat(ANSWER_MAX_LEN + 1);

  function openSaveField(name?: string) {
    fireEvent.click(saveAsPack());
    if (name !== undefined) fireEvent.change(nameField()!, { target: { value: name } });
  }

  function save(name: string) {
    openSaveField(name);
    fireEvent.click(button("Save"));
  }

  function formState() {
    return {
      texts: cardTexts(),
      counts: promptTexts().map((_, i) => card(i + 1).queryByText(/^\d+ (entry|entries)$/)?.textContent ?? null),
      answerBoxes: promptTexts().map((_, i) => answersBox(i + 1) !== null),
      invalid: document.querySelectorAll("[aria-invalid]").length,
      alert: screen.queryByRole("alert")?.textContent ?? null,
      password: field("Room password").value,
      timer: field("Answer timer").value,
      focusedLabel: document.activeElement === promptTexts()[0],
    };
  }

  it("orders password, timer, Your packs, Prompt packs, Draft answers, cards, Add prompt, Save as pack, Create room", () => {
    seedMine();
    render(<CreateRoomForm />);
    const inOrder = [
      field("Room password"),
      field("Answer timer"),
      yourPacks(),
      screen.getByText("Prompt packs"),
      button("Draft answers"),
      field("Prompt 1 text"),
      button("Add prompt"),
      saveAsPack(),
      createButton(),
    ];
    for (const el of inOrder) expect(el).toBeTruthy();
    for (let i = 1; i < inOrder.length; i++) {
      expect(inOrder[i - 1]!.compareDocumentPosition(inOrder[i]!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it("a saved pack load gives the same cards, errors, and focus as a ready-made load of the same prompts", async () => {
    seedMine("Mine", [...ZEBRA_PACK.prompts]);
    const results: ReturnType<typeof formState>[] = [];
    for (const load of ["saved", "ready-made"]) {
      cleanup();
      render(<CreateRoomForm unlock={injectedUnlock} />);
      type("Answer timer", "90");
      type("Prompt 1 text", "Typed");
      await submit();
      expect(document.querySelectorAll("[aria-invalid]").length).toBeGreaterThan(0);
      type("Room password", "pizza");
      if (load === "saved") {
        fireEvent.click(loadSaved("Mine"));
        fireEvent.click(confirmLoadSaved("Mine"));
      } else {
        await unlockInForm();
        pick(ZEBRA_PACK);
      }
      results.push(formState());
    }
    expect(results[0]).toEqual(results[1]);
    expect(results[0]).toMatchObject({
      texts: ZEBRA_PACK.prompts.map((p) => p.text),
      counts: ZEBRA_PACK.prompts.map((p) => countText(p.answers.length)),
      invalid: 0,
      alert: null,
      password: "pizza",
      timer: "90",
      focusedLabel: true,
    });
  });

  it("a saved pack's cards open through Edit with the pack's answers", () => {
    seedMine();
    render(<CreateRoomForm />);
    fireEvent.click(loadSaved("Mine"));
    fireEvent.click(editButton(1));
    expect(answersBox(1)?.value).toBe(formatAnswerLines(MINE[0].answers));
  });

  it("asks before replacing cards with content, and loads over blank cards at once", () => {
    seedMine();
    render(<CreateRoomForm />);
    type("Prompt 1 text", "Typed");
    fireEvent.click(loadSaved("Mine"));
    expect(replaceMine()).not.toBeNull();
    fireEvent.click(button("Cancel"));

    type("Prompt 1 text", "  ");
    fireEvent.click(loadSaved("Mine"));
    expect(replaceMine()).toBeNull();
    expect(cardTexts()).toEqual(["Mine one", "Mine two"]);
  });

  it("disables Load while a create request is in flight or a draft is pending", async () => {
    seedMine();
    createRoomMock.mockReturnValueOnce(new Promise(() => {}));
    render(<CreateRoomForm />);
    expect(loadSaved("Mine").disabled).toBe(false);
    fillValid();
    await submit();
    expect(loadSaved("Mine").disabled).toBe(true);

    cleanup();
    render(<CreateRoomForm />);
    type("Prompt 1 text", "Typed");
    fireEvent.click(draftButton());
    expect(loadSaved("Mine").disabled).toBe(true);
    await act(async () => drafts[0].resolve(draftOk(cities)));
  });

  describe("Save as pack validation", () => {
    function loadOtherAndEditAnswers(answers: string) {
      seedMine("Other");
      render(<CreateRoomForm />);
      fireEvent.click(loadSaved("Other"));
      fireEvent.click(editButton(1));
      type(answersLabel(1), answers);
    }

    it.each<[string, () => void, () => HTMLElement]>([
      ["an over-long alias", () => type(answersLabel(1), `Pizza | ${longAnswer}`), () => answersBox(1)!],
      ["an empty prompt text", () => type("Prompt 1 text", " "), () => field("Prompt 1 text")],
    ])("with %s shows the Create room message, focuses the field, and writes nothing", async (_name, edit, target) => {
      seedMine("Other");
      render(<CreateRoomForm />);
      fireEvent.click(loadSaved("Other"));
      fireEvent.click(editButton(1));
      edit();

      save("Fresh");
      expect(savedNames()).toEqual(["Other"]);
      const message = errorFor(target());
      expect(message).toMatch(/\S/);
      expect(document.activeElement).toBe(target());

      type("Room password", "pizza");
      await submit();
      expect(errorFor(target())).toBe(message);
    });

    it("opens a collapsed card whose answers are invalid and focuses its answers", () => {
      loadOtherAndEditAnswers(`Pizza | ${longAnswer}`);
      fireEvent.click(editButton(1));
      expect(answersBox(1)).toBeNull();
      save("Fresh");
      expect(answersBox(1)).not.toBeNull();
      expect(document.activeElement).toBe(answersBox(1));
    });

    it("keeps a shown password error on a failed save and focuses the card field, not the password", () => {
      render(<CreateRoomForm />);
      type("Room password", "   ");
      fireEvent.click(createButton());
      expect(errorFor(field("Room password"))).toBe("Enter a password.");

      save("Fresh");
      expect(errorFor(field("Room password"))).toBe("Enter a password.");
      expect(document.activeElement).toBe(field("Prompt 1 text"));
    });

    it("does not show a password error when saving valid cards with a blank password", () => {
      render(<CreateRoomForm />);
      type("Prompt 1 text", "Typed");
      save("Fresh");
      expect(errorFor(field("Room password"))).toBeNull();
      expect(savedNames()).toEqual(["Fresh"]);
    });

    it("a successful save clears card errors and the form error but keeps a password error; Create room then replaces all errors", async () => {
      render(<CreateRoomForm />);
      fireEvent.click(createButton());
      expect(errorFor(field("Room password"))).toBe("Enter a password.");
      expect(errorFor(field("Prompt 1 text"))).toBe("Enter the prompt.");

      type("Prompt 1 text", "Typed");
      save("Fresh");
      expect(savedNames()).toEqual(["Fresh"]);
      expect(errorFor(field("Prompt 1 text"))).toBeNull();
      expect(errorFor(field("Room password"))).toBe("Enter a password.");

      type("Room password", "pizza");
      type("Prompt 1 text", "");
      await submit();
      expect(errorFor(field("Room password"))).toBeNull();
    });
  });

  describe("prefill and remount", () => {
    it("prefills the name of the last loaded saved pack, and a ready-made load clears it", async () => {
      seedMine();
      render(<CreateRoomForm unlock={injectedUnlock} />);
      fireEvent.click(loadSaved("Mine"));
      openSaveField();
      expect(nameField()?.value).toBe("Mine");

      await unlockInForm();
      pick(ZEBRA_PACK);
      expect(nameField()).toBeNull();
      openSaveField();
      expect(nameField()?.value).toBe("");
    });

    it("keeps the Saved status after a save instead of remounting the control", () => {
      render(<CreateRoomForm />);
      type("Prompt 1 text", "Typed");
      save("Fresh");
      expect(screen.getByRole("status").textContent).toBe("Saved Fresh.");
    });
  });

  describe("Your packs list", () => {
    it("Delete of the only pack focuses Save as pack and leaves the cards", () => {
      seedMine();
      render(<CreateRoomForm />);
      type("Prompt 1 text", "Typed");
      fireEvent.click(button("Delete Mine saved pack"));
      fireEvent.click(button("Confirm delete Mine saved pack"));
      expect(document.activeElement).toBe(saveAsPack());
      expect(cardTexts()).toEqual(["Typed"]);
    });

    it("a replace updates the listed prompt count without a reload", () => {
      seedMine();
      render(<CreateRoomForm />);
      type("Prompt 1 text", "Typed");
      save(" mine ");
      fireEvent.click(button("Confirm"));
      expect(screen.getAllByText("1 prompt")).toHaveLength(1);
    });
  });

  it("creates a room from a loaded saved pack with the form's password and timer, leaving the stored pack unchanged", async () => {
    seedMine();
    const stored = readSavedPacks();
    render(<CreateRoomForm />);
    type("Room password", "pizza");
    type("Answer timer", "90");
    fireEvent.click(loadSaved("Mine"));

    await submit();

    expect(createRoomMock).toHaveBeenCalledWith({ password: "pizza", timerSeconds: 90, prompts: MINE });
    expect(readSavedPacks()).toEqual(stored);
  });
});
