import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ConfirmAction } from "./confirm-action";

const onConfirm = vi.fn();

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function renderAction(
  props: { subject?: string; question?: string; children?: React.ReactNode; confirmLabel?: string; cancelLabel?: string } = {},
) {
  return render(<ConfirmAction label="Replace" disabled={false} onConfirm={onConfirm} className="btn" {...props} />);
}

const named = (name: string) => screen.queryByRole("button", { name }) as HTMLButtonElement | null;

describe("ConfirmAction trigger", () => {
  it.each<[string, { subject?: string; children?: React.ReactNode }, string, string]>([
    ["no children, no subject", {}, "Replace", "Replace"],
    ["no children, a subject", { subject: "Ann" }, "Replace Ann", "Replace"],
    ["children, no subject", { children: <b>Pick this pack</b> }, "Replace", "Pick this pack"],
    ["children and a subject", { children: <b>Pick this pack</b>, subject: "Ann" }, "Replace Ann", "Pick this pack"],
  ])("%s: accessible name is label (plus subject), content is children or label", (_n, props, name, content) => {
    renderAction(props);
    expect(named(name)!.textContent).toBe(content);
  });
});

describe("ConfirmAction question", () => {
  it("is visible only while open", () => {
    renderAction({ question: "Replace everything?", subject: "Ann" });
    expect(screen.queryByText(/Replace everything\?/)).toBeNull();

    fireEvent.click(named("Replace Ann")!);
    expect(screen.queryByText(/Replace everything\?/)).not.toBeNull();

    fireEvent.click(named("Cancel")!);
    expect(screen.queryByText(/Replace everything\?/)).toBeNull();
  });

  it("adds nothing but Confirm and Cancel when absent", () => {
    const { container } = renderAction();
    fireEvent.click(named("Replace")!);
    expect(container.textContent).toBe("ConfirmCancel");
  });
});

describe("ConfirmAction labels", () => {
  it("shows the custom texts in the open pair; with a subject Confirm keeps its subject-based name and Cancel is named by its text", () => {
    renderAction({ subject: "Ann", confirmLabel: "Replace them", cancelLabel: "Never mind" });
    fireEvent.click(named("Replace Ann")!);

    expect(named("Confirm replace Ann")!.textContent).toBe("Replace them");
    expect(named("Never mind")).not.toBeNull();
    expect(named("Cancel")).toBeNull();
    expect(named("Confirm")).toBeNull();
  });

  it("without a subject the custom texts are the buttons' names", () => {
    const { container } = renderAction({ confirmLabel: "Yes, end it", cancelLabel: "Never mind" });
    fireEvent.click(named("Replace")!);

    expect(container.textContent).toBe("Yes, end itNever mind");
    expect(named("Yes, end it")).not.toBeNull();
    fireEvent.click(named("Yes, end it")!);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("Cancel with a custom text closes the pair and returns focus to the trigger", () => {
    renderAction({ confirmLabel: "Yes", cancelLabel: "Never mind" });
    fireEvent.click(named("Replace")!);
    fireEvent.click(named("Never mind")!);

    expect(document.activeElement).toBe(named("Replace"));
    expect(onConfirm).not.toHaveBeenCalled();
  });
});

describe("ConfirmAction focus", () => {
  it.each<[string, string | undefined, () => void]>([
    ["Cancel", undefined, () => fireEvent.click(named("Cancel")!)],
    ["Cancel", "Ann", () => fireEvent.click(named("Cancel")!)],
    ["Escape", undefined, () => fireEvent.keyDown(named("Confirm")!, { key: "Escape" })],
    ["Escape", "Ann", () => fireEvent.keyDown(screen.getByRole("button", { name: /^Confirm/ }), { key: "Escape" })],
  ])("%s returns focus to the trigger (subject %s)", (_n, subject, close) => {
    renderAction({ subject });
    fireEvent.click(named(subject === undefined ? "Replace" : `Replace ${subject}`)!);
    expect(document.activeElement).not.toBe(document.body);

    close();

    expect(document.activeElement).toBe(named(subject === undefined ? "Replace" : `Replace ${subject}`));
  });

  it("Confirm calls onConfirm once and does not focus the trigger", () => {
    renderAction();
    fireEvent.click(named("Replace")!);
    fireEvent.click(named("Confirm")!);

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(named("Replace")).not.toBeNull();
    expect(document.activeElement).not.toBe(named("Replace"));
  });

  it("does not move focus when the caller remounts an open confirmation", () => {
    const { rerender } = render(<ConfirmAction key="a" label="Replace" disabled={false} onConfirm={onConfirm} className="btn" />);
    fireEvent.click(named("Replace")!);
    rerender(<ConfirmAction key="b" label="Replace" disabled={false} onConfirm={onConfirm} className="btn" />);

    expect(named("Replace")).not.toBeNull();
    expect(document.activeElement).not.toBe(named("Replace"));
  });

  it("a Confirm after an earlier Cancel does not focus the trigger", () => {
    renderAction();
    fireEvent.click(named("Replace")!);
    fireEvent.click(named("Cancel")!);
    named("Replace")!.blur();
    fireEvent.click(named("Replace")!);
    fireEvent.click(named("Confirm")!);

    expect(document.activeElement).not.toBe(named("Replace"));
  });
});
