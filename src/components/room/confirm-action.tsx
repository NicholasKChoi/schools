"use client";

import { useState } from "react";

type ConfirmActionProps = {
  label: string;
  /** Names what the action applies to, so each trigger in a list reads differently to a screen reader. */
  subject?: string;
  disabled: boolean;
  onConfirm(): void;
  className: string;
};

/** A button that swaps for Confirm and Cancel; Escape inside the pair closes it, so it cannot leak across instances. */
export function ConfirmAction({ label, subject, disabled, onConfirm, className }: ConfirmActionProps) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={disabled}
        aria-label={subject === undefined ? undefined : `${label} ${subject}`}
        className={className}
      >
        {label}
      </button>
    );
  }

  return (
    <span
      className="flex gap-2"
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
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
        Confirm
      </button>
      <button type="button" onClick={() => setOpen(false)} className={className}>
        Cancel
      </button>
    </span>
  );
}
