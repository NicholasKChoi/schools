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
});

describe("ConfirmAction focus", () => {
  const customLabels = { confirmLabel: "Yes", cancelLabel: "Never mind" };
  it.each<[string, string | undefined, { confirmLabel?: string; cancelLabel?: string } | undefined]>([
    ["Cancel", undefined, undefined],
    ["Cancel", "Ann", undefined],
    ["Escape", undefined, undefined],
    ["Escape", "Ann", undefined],
    ["Cancel", undefined, customLabels],
    ["Cancel", "Ann", customLabels],
    ["Escape", undefined, customLabels],
    ["Escape", "Ann", customLabels],
  ])("%s returns focus to the trigger (subject %s, labels %j)", (how, subject, labels) => {
    renderAction({ subject, ...labels });
    const trigger = () => named(subject === undefined ? "Replace" : `Replace ${subject}`);
    fireEvent.click(trigger()!);
    expect(document.activeElement).not.toBe(document.body);

    if (how === "Cancel") fireEvent.click(named(labels?.cancelLabel ?? "Cancel")!);
    else
      fireEvent.keyDown(subject === undefined ? named(labels?.confirmLabel ?? "Confirm")! : screen.getByRole("button", { name: /^Confirm/ }), {
        key: "Escape",
      });

    expect(document.activeElement).toBe(trigger());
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
