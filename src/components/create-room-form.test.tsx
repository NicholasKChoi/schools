import { Activity } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRoom, type ApiResult } from "@/lib/client/api";
import { saveSession } from "@/lib/client/session";
import {
  ANSWER_MAX_LEN,
  DEFAULT_TIMER_SECONDS,
  MAX_ACCEPTED_PER_PROMPT,
  MAX_ALIASES_PER_ENTRY,
  MAX_PROMPTS,
} from "@/lib/game/limits";
import type { CreateRoomResponse } from "@/lib/game/types";
import { CreateRoomForm } from "./create-room-form";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/lib/client/api", () => ({ createRoom: vi.fn() }));
vi.mock("@/lib/client/session", () => ({ saveSession: vi.fn() }));

const createRoomMock = vi.mocked(createRoom);
const saveSessionMock = vi.mocked(saveSession);

const created: ApiResult<CreateRoomResponse> = {
  ok: true,
  data: { roomId: "k3m7pq2xya", hostToken: "host-token-1" },
};

beforeEach(() => {
  createRoomMock.mockResolvedValue(created);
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
