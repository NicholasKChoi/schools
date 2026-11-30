"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type ConfirmActionProps = {
  label: string;
  /** Names what the action applies to, so each trigger in a list reads differently to a screen reader. */
  subject?: string;
  disabled: boolean;
  onConfirm(): void;
  className: string;
  /** Trigger content; defaults to `label`. The trigger's accessible name stays `label` (plus `subject`). */
  children?: ReactNode;
  /** Visible text beside Confirm and Cancel while open. */
  question?: string;
  /** Visible text of the open Confirm button. With a `subject`, its accessible name still comes from `label` and `subject`; without one, this text is the name. */
  confirmLabel?: string;
  cancelLabel?: string;
};

/** A button that swaps for Confirm and Cancel; Escape inside the pair closes it, so it cannot leak across instances. */
export function ConfirmAction({ label, subject, disabled, onConfirm, className, children, question, confirmLabel = "Confirm", cancelLabel = "Cancel" }: ConfirmActionProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);

  // Cancel and Escape remount the trigger as a new element, so focus is lost unless it is set after the swap.
  useEffect(() => {
    if (open || !returnFocus.current) return;
    returnFocus.current = false;
    triggerRef.current?.focus();
  }, [open]);

  const cancel = () => {
    returnFocus.current = true;
    setOpen(false);
  };

  if (!open) {
    const name = subject === undefined ? (children === undefined ? undefined : label) : `${label} ${subject}`;
    return (
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        disabled={disabled}
        aria-label={name}
        className={className}
      >
        {children ?? label}
      </button>
    );
  }

  return (
    <span
      className="flex flex-wrap items-center gap-2"
      onKeyDown={(e) => {
        if (e.key === "Escape") cancel();
      }}
    >
      {question !== undefined && <span>{question}</span>}
      <button
        type="button"
        autoFocus
        disabled={disabled}
        aria-label={subject === undefined ? undefined : `Confirm ${label.toLowerCase()} ${subject}`}
        onClick={() => {
          setOpen(false);
          onConfirm();
        }}
        className={className}
      >
        {confirmLabel}
      </button>
      <button type="button" onClick={cancel} className={className}>
        {cancelLabel}
      </button>
    </span>
  );
}
