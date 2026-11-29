import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ApiResult, ClientErrorCode } from "@/lib/client/api";
import type { UnlockPacksRequest, UnlockPacksResponse } from "@/lib/game/schemas";
import type { PromptPack } from "@/lib/packs/types";
import { APPLE_PACK, TWO_PACKS, unlocked } from "./prompt-pack-fixture";
import { PromptPackPicker } from "./prompt-pack-picker";

type UnlockResult = ApiResult<UnlockPacksResponse>;

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const onPick = vi.fn();
const unlock = vi.fn<(req: UnlockPacksRequest) => Promise<UnlockResult>>();

function renderPicker(props: { confirm?: boolean; disabled?: boolean } = {}) {
  const all = { confirm: false, disabled: false, onPick, unlock, ...props };
  const r = render(<PromptPackPicker {...all} />);
  return {
    rerender: (next: { confirm?: boolean; disabled?: boolean }) =>
      r.rerender(<PromptPackPicker {...all} {...next} />),
  };
}

/** The next unlock call stays open until the test settles it. */
function holdUnlock() {
  let resolve!: (r: UnlockResult) => void;
  unlock.mockReturnValueOnce(new Promise((r) => (resolve = r)));
  return { settle: (r: UnlockResult) => act(async () => resolve(r)) };
}

const passwordInput = () => screen.queryByLabelText("Pack password") as HTMLInputElement | null;
const unlockButton = () => screen.getByRole("button", { name: /^(Unlock|Unlocking…)$/ }) as HTMLButtonElement;
const packButton = (pack: PromptPack) =>
  screen.getByRole("button", { name: `Load ${pack.name} pack` }) as HTMLButtonElement;
const packButtons = () => screen.queryAllByRole("button", { name: /^Load .* pack$/ }) as HTMLButtonElement[];
const errorText = () => {
  const id = passwordInput()?.getAttribute("aria-describedby");
  return id ? (document.getElementById(id)?.textContent ?? null) : null;
};

function typePassword(value: string) {
  fireEvent.change(passwordInput()!, { target: { value } });
}

async function pressUnlock() {
  await act(async () => {
    fireEvent.click(unlockButton());
  });
}

async function unlockWith(packs: PromptPack[], props: { confirm?: boolean; disabled?: boolean } = {}) {
  unlock.mockResolvedValueOnce(unlocked(packs));
  const r = renderPicker(props);
  typePassword("open sesame");
  await pressUnlock();
  return r;
}

const failure = (code: ClientErrorCode, status: number): UnlockResult => ({
  ok: false,
  status,
  error: { code, message: `API says ${code}` },
});

describe("PromptPackPicker locked", () => {
  it("shows a password input and Unlock, enabled only for non-blank text", () => {
    renderPicker();
    expect(passwordInput()?.type).toBe("password");
    expect(screen.getByRole("region", { name: "Prompt packs" })).toBeTruthy();

    expect(unlockButton().disabled).toBe(true);
    typePassword("   ");
    expect(unlockButton().disabled).toBe(true);
    typePassword("open sesame");
    expect(unlockButton().disabled).toBe(false);
    typePassword("");
    expect(unlockButton().disabled).toBe(true);
  });

  it.each<[string, string]>([
    ["blank", ""],
    ["whitespace-only", " \t "],
  ])("Enter in a %s input sends no request", async (_name, value) => {
    renderPicker();
    typePassword(value);
    await act(async () => {
      fireEvent.keyDown(passwordInput()!, { key: "Enter" });
    });
    expect(unlock).not.toHaveBeenCalled();
  });

  it("Enter in the input is default-prevented and unlocks once", async () => {
    unlock.mockResolvedValueOnce(unlocked(TWO_PACKS));
    renderPicker();
    typePassword("open sesame");
    let notPrevented = true;
    await act(async () => {
      notPrevented = fireEvent.keyDown(passwordInput()!, { key: "Enter" });
    });
    expect(notPrevented).toBe(false);
    expect(unlock.mock.calls).toEqual([[{ password: "open sesame" }]]);
  });

  it("keeps Unlock disabled and busy while a request is in flight, with the input editable and no second request", async () => {
    const call = holdUnlock();
    renderPicker();
    typePassword("open sesame");
    expect(unlockButton().textContent).toBe("Unlock");

    await pressUnlock();
    expect(unlockButton().disabled).toBe(true);
    expect(unlockButton().textContent).toBe("Unlocking…");
    expect(passwordInput()!.disabled).toBe(false);
    typePassword("open sesame 2");
    expect(passwordInput()!.value).toBe("open sesame 2");

    await pressUnlock();
    await act(async () => {
      fireEvent.keyDown(passwordInput()!, { key: "Enter" });
    });
    expect(unlock).toHaveBeenCalledTimes(1);

    await call.settle(failure("network_error", 0));
    expect(unlockButton().disabled).toBe(false);
    expect(unlockButton().textContent).toBe("Unlock");
  });

  it("keeps the input and Unlock enabled when disabled is set", () => {
    renderPicker({ disabled: true });
    typePassword("open sesame");
    expect(passwordInput()!.disabled).toBe(false);
    expect(unlockButton().disabled).toBe(false);
  });
});

describe("PromptPackPicker unlock errors", () => {
  it.each<[string, UnlockResult, RegExp, boolean]>([
    ["wrong_password", failure("wrong_password", 403), /password is wrong/i, true],
    ["packs_unavailable", failure("packs_unavailable", 503), /not set up/i, false],
    ["network_error", failure("network_error", 0), /^API says network_error$/, false],
    ["store_unavailable", failure("store_unavailable", 503), /^API says store_unavailable$/, false],
  ])("%s: shows its message under the input, keeps the text, and the next attempt clears it and calls again", async (_code, result, message, selects) => {
    unlock.mockResolvedValueOnce(result);
    renderPicker();
    typePassword("open sesame");
    const outside = document.createElement("button");
    document.body.append(outside);
    outside.focus();

    await pressUnlock();
    const focused = document.activeElement;
    const input = passwordInput()!;
    const selection = [input.selectionStart, input.selectionEnd];
    outside.remove();

    expect(errorText()).toMatch(message);
    expect(input.value).toBe("open sesame");
    expect(unlockButton().disabled).toBe(false);
    expect(screen.queryByRole("alert")).toBeNull();
    if (selects) {
      expect(focused).toBe(input);
      expect(selection).toEqual([0, "open sesame".length]);
    } else {
      expect(focused).not.toBe(input);
    }

    const retry = holdUnlock();
    await pressUnlock();
    expect(errorText()).toBeNull();
    expect(unlock).toHaveBeenCalledTimes(2);
    await retry.settle(unlocked(TWO_PACKS));
  });
});

describe("PromptPackPicker unlocked", () => {
  it.each<[string, boolean]>([
    ["plain buttons", false],
    ["confirm triggers", true],
  ])("shows one button per pack in response order with name, theme, and prompt count, and focuses the first (%s)", async (_name, confirm) => {
    await unlockWith(TWO_PACKS, { confirm });

    expect(passwordInput()).toBeNull();
    const buttons = packButtons();
    expect(buttons.map((b) => b.getAttribute("aria-label"))).toEqual(["Load Zebra pack", "Load Apple pack"]);
    for (const [i, pack] of TWO_PACKS.entries()) {
      expect(buttons[i].textContent).toContain(pack.name);
      expect(buttons[i].textContent).toContain(pack.theme);
      expect(buttons[i].textContent).toContain("7 prompts");
    }
    expect(document.activeElement).toBe(buttons[0]);
  });

  it("shows a message and no password input for an empty pack list", async () => {
    await unlockWith([]);
    expect(passwordInput()).toBeNull();
    expect(screen.getByText(/no packs/i)).toBeTruthy();
  });

  it("disables every pack button while disabled is set", async () => {
    const { rerender } = await unlockWith(TWO_PACKS);
    expect(packButtons().map((b) => b.disabled)).toEqual([false, false]);
    for (const confirm of [false, true]) {
      rerender({ confirm, disabled: true });
      expect(packButtons().map((b) => b.disabled)).toEqual([true, true]);
    }
  });
});

describe("PromptPackPicker pick", () => {
  it("picks at once with no question when confirm is off, and again for the same pack", async () => {
    await unlockWith(TWO_PACKS);
    fireEvent.click(packButton(APPLE_PACK));
    expect(onPick.mock.calls).toEqual([[APPLE_PACK]]);
    fireEvent.click(packButton(APPLE_PACK));
    expect(onPick).toHaveBeenCalledTimes(2);
  });

  it.each<[string, () => void]>([
    ["Cancel", () => fireEvent.click(screen.getByRole("button", { name: "Cancel" }))],
    ["Escape", () => fireEvent.keyDown(document.activeElement!, { key: "Escape" })],
  ])("asks first when confirm is on; %s picks nothing and returns focus, Confirm picks", async (_name, dismiss) => {
    await unlockWith(TWO_PACKS, { confirm: true });

    fireEvent.click(packButton(APPLE_PACK));
    expect(screen.getByText("Replace your prompts with Apple?")).toBeTruthy();

    act(dismiss);
    expect(onPick).not.toHaveBeenCalled();
    expect(screen.queryByText("Replace your prompts with Apple?")).toBeNull();
    expect(document.activeElement).toBe(packButton(APPLE_PACK));

    fireEvent.click(packButton(APPLE_PACK));
    fireEvent.click(screen.getByRole("button", { name: "Confirm load Apple pack" }));
    expect(onPick.mock.calls).toEqual([[APPLE_PACK]]);
  });
});

describe("PromptPackPicker imports", () => {
  it("loads when server-only throws on import", async () => {
    vi.resetModules();
    vi.doMock("server-only", () => {
      throw new Error("server-only imported from a client module");
    });
    await expect(import("./prompt-pack-picker")).resolves.toHaveProperty("PromptPackPicker");
    vi.doUnmock("server-only");
  });
});
