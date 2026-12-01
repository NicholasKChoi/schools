import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { joinRoom, type ApiResult, type ClientErrorCode } from "@/lib/client/api";
import { saveSession } from "@/lib/client/session";
import { NAME_MAX_LEN } from "@/lib/game/limits";
import type { JoinRoomResponse, Session } from "@/lib/game/types";
import { JoinForm } from "./join-form";
import { ROOM_ID } from "./room-view-fixture";

vi.mock("@/lib/client/api", () => ({ joinRoom: vi.fn() }));
vi.mock("@/lib/client/session", () => ({ saveSession: vi.fn() }));

const joinMock = vi.mocked(joinRoom);
const saveMock = vi.mocked(saveSession);

const joined: ApiResult<JoinRoomResponse> = {
  ok: true,
  data: { playerId: "player000001", token: "player-token" },
};
const playerSession: Session = {
  role: "player",
  playerId: "player000001",
  token: "player-token",
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const password = () => screen.getByLabelText("Room password") as HTMLInputElement;
const nameInput = () => screen.getByLabelText("Your name") as HTMLInputElement;
const button = () => screen.getByRole("button", { name: /^(Dive in|Diving in…)$/ }) as HTMLButtonElement;

function renderForm(onJoined = vi.fn()) {
  render(<JoinForm roomId={ROOM_ID} onJoined={onJoined} />);
  return onJoined;
}

function fill(pw: string, name: string) {
  fireEvent.change(password(), { target: { value: pw } });
  fireEvent.change(nameInput(), { target: { value: name } });
}

async function submit() {
  await act(async () => {
    fireEvent.click(button());
  });
}

function failure(code: ClientErrorCode): ApiResult<JoinRoomResponse> {
  return { ok: false, status: 400, error: { code, message: `message for ${code}` } };
}

describe("JoinForm input", () => {
  it("focuses the first field on first render and caps the name length", () => {
    renderForm();
    expect(document.activeElement).toBe(password());
    expect(nameInput().maxLength).toBe(NAME_MAX_LEN);
  });

  it.each([
    ["an empty password", "", "Bob", "password"],
    ["an all-whitespace name", "pizza", "   ", "name"],
    ["a name over the limit", "pizza", "x".repeat(NAME_MAX_LEN + 1), "name"],
  ])("rejects %s inline, sends nothing, and focuses that field", async (_, pw, name, field) => {
    renderForm();
    fill(pw, name);
    const other = field === "password" ? nameInput() : password();
    other.focus();

    await submit();

    expect(joinMock).not.toHaveBeenCalled();
    const input = field === "password" ? password() : nameInput();
    expect(document.activeElement).toBe(input);
    const errorId = input.getAttribute("aria-describedby");
    expect(errorId).not.toBeNull();
    expect(document.getElementById(errorId as string)?.textContent).toMatch(/\S/);
  });

  it("sends the password and name exactly as typed on button click and on Enter", async () => {
    joinMock.mockResolvedValue(failure("wrong_password"));
    renderForm();
    fill(" pizza ", "  Bob   the  Builder ");

    await submit();
    await act(async () => {
      fireEvent.submit(button().closest("form") as HTMLFormElement);
    });

    expect(joinMock).toHaveBeenCalledTimes(2);
    expect(joinMock).toHaveBeenNthCalledWith(1, ROOM_ID, {
      password: " pizza ",
      name: "  Bob   the  Builder ",
    });
    expect(joinMock).toHaveBeenNthCalledWith(2, ROOM_ID, {
      password: " pizza ",
      name: "  Bob   the  Builder ",
    });
  });
});

describe("JoinForm submit", () => {
  it("reads Dive in, then Diving in… while pending, and is named by its visible text in both", async () => {
    let settle!: (r: ApiResult<JoinRoomResponse>) => void;
    joinMock.mockReturnValueOnce(new Promise((resolve) => (settle = resolve)));
    renderForm();
    fill("pizza", "Bob");
    expect(screen.getByRole("button", { name: "Dive in" }).textContent).toBe("Dive in");

    await submit();
    expect(screen.getByRole("button", { name: "Diving in…" }).textContent).toBe("Diving in…");

    await act(async () => settle(failure("wrong_password")));
    expect(screen.getByRole("button", { name: "Dive in" }).textContent).toBe("Dive in");
  });

  it("leaves no button whose accessible name differs from its visible text, idle or with a field error", async () => {
    renderForm();
    const expectNamesMatchText = () => {
      const buttons = screen.getAllByRole("button");
      for (const b of buttons) {
        expect(screen.getByRole("button", { name: b.textContent ?? "" })).toBe(b);
      }
    };
    expectNamesMatchText();
    expect(document.getElementById("join-password-error")).toBeNull();

    await submit();
    expect(document.getElementById("join-password-error")?.textContent).toMatch(/\S/);
    expectNamesMatchText();
  });

  it("disables the button while pending and sends no second request", async () => {
    let settle!: (r: ApiResult<JoinRoomResponse>) => void;
    joinMock.mockReturnValueOnce(new Promise((resolve) => (settle = resolve)));
    renderForm();
    fill("pizza", "Bob");
    expect(button().disabled).toBe(false);

    await submit();
    expect(button().disabled).toBe(true);
    await submit();
    await act(async () => {
      fireEvent.submit(button().closest("form") as HTMLFormElement);
    });
    expect(joinMock).toHaveBeenCalledTimes(1);

    await act(async () => settle(failure("wrong_password")));
    expect(button().disabled).toBe(false);
  });

  it("saves the session, then hands it to the callback", async () => {
    joinMock.mockResolvedValue(joined);
    const onJoined = renderForm();
    fill("pizza", "Bob");

    await submit();

    expect(saveMock).toHaveBeenCalledWith(ROOM_ID, playerSession);
    expect(onJoined).toHaveBeenCalledWith(playerSession);
    expect(saveMock.mock.invocationCallOrder[0]).toBeLessThan(
      onJoined.mock.invocationCallOrder[0],
    );
  });

  it.each<[ClientErrorCode, "password" | "name" | null]>([
    ["wrong_password", "password"],
    ["name_taken", "name"],
    ["room_full", null],
    ["game_ended", null],
    ["room_not_found", null],
    ["network_error", null],
  ])("keeps the inputs and shows the message above the button on %s", async (code, focus) => {
    joinMock.mockResolvedValue(failure(code));
    const onJoined = renderForm();
    fill("pizza", "Bob");
    const startButton = button();
    startButton.focus();

    await submit();

    const message = screen.getByText(`message for ${code}`);
    expect(
      message.compareDocumentPosition(button()) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(password().value).toBe("pizza");
    expect(nameInput().value).toBe("Bob");
    expect(button().disabled).toBe(false);
    expect(saveMock).not.toHaveBeenCalled();
    expect(onJoined).not.toHaveBeenCalled();
    const expected =
      focus === "password" ? password() : focus === "name" ? nameInput() : startButton;
    expect(document.activeElement).toBe(expected);
  });
});
