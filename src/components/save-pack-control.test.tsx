import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SAVED_PACKS_KEY, readSavedPacks, savePack } from "@/lib/client/saved-packs";
import { MAX_SAVED_PACKS } from "@/lib/game/limits";
import type { Prompt } from "@/lib/game/types";
import { SAVE_PACK_BUTTON_ID, SavePackControl, type SavePackControlProps } from "./save-pack-control";

const CARDS: Prompt[] = [{ text: "Name a pizza topping", answers: [{ text: "Pepperoni", aliases: ["Pep"] }] }];
const OTHER_CARDS: Prompt[] = [{ text: "Name a pasta", answers: [{ text: "Penne" }] }];

const validateCards = vi.fn<() => Prompt[] | null>();
const onSaved = vi.fn();

beforeEach(() => {
  localStorage.clear();
  validateCards.mockReturnValue(CARDS);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

function tree(props: Partial<SavePackControlProps>) {
  return (
    <form>
      <SavePackControl disabled={false} initialName="" validateCards={validateCards} onSaved={onSaved} {...props} />
    </form>
  );
}

function renderControl(props: Partial<SavePackControlProps> = {}) {
  const r = render(tree(props));
  return { rerender: (next: Partial<SavePackControlProps>) => r.rerender(tree({ ...props, ...next })) };
}

const openButton = () => screen.getByRole("button", { name: "Save as pack" }) as HTMLButtonElement;
const field = () => screen.queryByLabelText("Pack name") as HTMLInputElement | null;
const saveButton = () => screen.getByRole("button", { name: "Save" }) as HTMLButtonElement;
const confirmButton = () => screen.getByRole("button", { name: "Confirm" }) as HTMLButtonElement;
const status = () => screen.getByRole("status");

/** Opens the field and types `name` when given. */
function openField(name?: string) {
  fireEvent.click(openButton());
  const input = field()!;
  if (name !== undefined) fireEvent.change(input, { target: { value: name } });
  return input;
}

function seed(...names: string[]) {
  names.forEach((name, i) => savePack(name, OTHER_CARDS, 1000 + i));
}

const stored = () => localStorage.getItem(SAVED_PACKS_KEY);

describe("opening the field", () => {
  it("shows a focused, prefilled field only after the button is clicked", () => {
    renderControl({ initialName: "Friday crew" });
    expect(openButton().id).toBe(SAVE_PACK_BUTTON_ID);
    expect(field()).toBeNull();
    const input = openField();
    expect(input.value).toBe("Friday crew");
    expect(document.activeElement).toBe(input);
  });

  it("disables the button while the form is busy", () => {
    const { rerender } = renderControl({ disabled: true });
    expect(openButton().disabled).toBe(true);
    rerender({ disabled: false });
    expect(openButton().disabled).toBe(false);
  });
});

describe("Enter in the field", () => {
  it.each([
    ["a new name", "Brunch", () => expect(status().textContent).toBe("Saved Brunch.")],
    ["a name matching a saved pack", " friday ", () => expect(screen.getByText("Replace Friday?")).toBeTruthy()],
  ])("handles %s and cancels the default Enter action", (_label, typed, expectOutcome) => {
    seed("Friday");
    renderControl();
    const input = openField(typed);
    const notPrevented = fireEvent.keyDown(input, { key: "Enter" });
    expect(notPrevented).toBe(false);
    expectOutcome();
  });
});

describe("hiding the field", () => {
  it.each([
    ["Escape", (input: HTMLElement) => fireEvent.keyDown(input, { key: "Escape" })],
    ["Cancel", () => fireEvent.click(screen.getByRole("button", { name: "Cancel" }))],
  ])("%s hides it, focuses the button, and keeps the typed name", (_label, hide) => {
    renderControl({ initialName: "Start" });
    hide(openField("Typed"));
    expect(field()).toBeNull();
    expect(document.activeElement).toBe(openButton());
    expect(openField().value).toBe("Typed");
  });
});

describe("name checks", () => {
  it.each([
    ["blank", "   ", "Name your pack."],
    ["31 characters", "a".repeat(31), "Pack name must be at most 30 characters."],
  ])("%s shows an error under the field and writes nothing", (_label, typed, message) => {
    renderControl();
    const input = openField(typed);
    fireEvent.click(saveButton());
    const error = screen.getByText(message);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe(error.id);
    expect(stored()).toBeNull();
    expect(validateCards).not.toHaveBeenCalled();
  });

  it.each([
    ["30 characters", "a".repeat(30), "a".repeat(30)],
    ["31 characters that collapse to 30", `${"a".repeat(15)}  ${"b".repeat(14)}`, `${"a".repeat(15)} ${"b".repeat(14)}`],
  ])("accepts %s", (_label, typed, saved) => {
    renderControl();
    openField(typed);
    fireEvent.click(saveButton());
    expect(readSavedPacks().map((p) => p.name)).toEqual([saved]);
  });
});

describe("saving a new name", () => {
  it("writes the trimmed name with the prompts, then reports it", () => {
    seed("Older");
    renderControl();
    openField("  Brunch  ");
    fireEvent.click(saveButton());
    const packs = readSavedPacks();
    expect(packs.map((p) => p.name)).toEqual(["Brunch", "Older"]);
    expect(packs[0].prompts).toEqual(CARDS);
    expect(field()).toBeNull();
    expect(status().textContent).toBe("Saved Brunch.");
    expect(document.activeElement).toBe(openButton());
    expect(onSaved).toHaveBeenCalledExactlyOnceWith(packs[0]);
    expect(validateCards).toHaveBeenCalledTimes(1);
  });

  it("keeps the field open and the name when the cards are invalid", () => {
    validateCards.mockReturnValue(null);
    renderControl();
    openField("Brunch");
    fireEvent.click(saveButton());
    expect(stored()).toBeNull();
    expect(field()!.value).toBe("Brunch");
    expect(screen.queryByText(/could not save/)).toBeNull();
    expect(field()!.hasAttribute("aria-invalid")).toBe(false);
    expect(onSaved).not.toHaveBeenCalled();
  });
});

describe("replacing a saved pack", () => {
  it("asks first, then replaces keeping the id and leaving one pack", () => {
    seed("Friday");
    const [before] = readSavedPacks();
    const bytes = stored();
    renderControl();
    openField(" friday ");
    fireEvent.click(saveButton());
    expect(screen.getByText("Replace Friday?")).toBeTruthy();
    expect(validateCards).not.toHaveBeenCalled();
    expect(stored()).toBe(bytes);

    fireEvent.click(screen.getAllByRole("button", { name: "Cancel" })[0]);
    expect(stored()).toBe(bytes);

    fireEvent.click(saveButton());
    fireEvent.click(confirmButton());
    expect(validateCards).toHaveBeenCalledTimes(1);
    const packs = readSavedPacks();
    expect(packs).toHaveLength(1);
    expect(packs[0]).toMatchObject({ id: before.id, name: "friday", prompts: CARDS });
    expect(status().textContent).toBe("Saved friday.");
  });

  it("writes nothing when the cards are invalid at Confirm", () => {
    seed("Friday");
    const bytes = stored();
    validateCards.mockReturnValue(null);
    renderControl();
    openField("Friday");
    fireEvent.click(saveButton());
    fireEvent.click(confirmButton());
    expect(validateCards).toHaveBeenCalledTimes(1);
    expect(stored()).toBe(bytes);
    expect(field()!.value).toBe("Friday");
  });

  it("closes only the confirm on Escape", () => {
    seed("Friday");
    renderControl();
    openField("Friday");
    fireEvent.click(saveButton());
    fireEvent.keyDown(confirmButton(), { key: "Escape" });
    expect(screen.queryByText("Replace Friday?")).toBeNull();
    expect(field()!.value).toBe("Friday");
  });
});

describe("storage errors", () => {
  const fullShelf = () => seed(...Array.from({ length: MAX_SAVED_PACKS }, (_, i) => `Pack ${i}`));

  it("shows the too-many-packs error for a new name and still replaces a matching one", () => {
    fullShelf();
    const bytes = stored();
    renderControl();
    openField("Brand new");
    fireEvent.click(saveButton());
    expect(screen.getByText(`You can keep at most ${MAX_SAVED_PACKS} packs. Delete one first.`)).toBeTruthy();
    expect(stored()).toBe(bytes);
    expect(field()!.value).toBe("Brand new");
    expect(screen.queryByText(/^Saved /)).toBeNull();

    fireEvent.change(field()!, { target: { value: "pack 3" } });
    fireEvent.click(saveButton());
    fireEvent.click(confirmButton());
    expect(readSavedPacks()[0]).toMatchObject({ name: "pack 3", prompts: CARDS });
    expect(status().textContent).toBe("Saved pack 3.");
  });

  it("shows the storage-failed error when the write throws, then a name error replaces it", () => {
    seed("Older");
    const bytes = stored();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    renderControl();
    openField("Brunch");
    fireEvent.click(saveButton());
    expect(screen.getByText("This phone could not save the pack. Free some space and try again.")).toBeTruthy();
    expect(stored()).toBe(bytes);
    expect(field()!.value).toBe("Brunch");
    expect(screen.queryByText(/^Saved /)).toBeNull();

    fireEvent.change(field()!, { target: { value: " " } });
    fireEvent.click(saveButton());
    expect(screen.getByText("Name your pack.")).toBeTruthy();
    expect(screen.queryByText(/could not save/)).toBeNull();
  });
});

describe("while the form is busy", () => {
  it("disables the field, Save, and Confirm, and keeps the typed name", () => {
    seed("Friday");
    const { rerender } = renderControl();
    openField("Brunch");
    expect(field()!.disabled).toBe(false);
    expect(saveButton().disabled).toBe(false);

    rerender({ disabled: true });
    expect(field()!.disabled).toBe(true);
    expect(saveButton().disabled).toBe(true);
    expect(field()!.value).toBe("Brunch");

    rerender({ disabled: false });
    fireEvent.change(field()!, { target: { value: "Friday" } });
    fireEvent.click(saveButton());
    expect(confirmButton().disabled).toBe(false);
    rerender({ disabled: true });
    expect(confirmButton().disabled).toBe(true);
    rerender({ disabled: false });
    expect(confirmButton().disabled).toBe(false);
  });
});
