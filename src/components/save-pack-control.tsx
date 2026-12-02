"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { secondaryButtonClass } from "@/components/prompt-pack-picker";
import { ConfirmAction } from "@/components/room/confirm-action";
import { savePack, type SavePackResult } from "@/lib/client/saved-packs";
import { useSavedPacks } from "@/lib/client/use-saved-packs";
import { MAX_SAVED_PACKS, SAVED_PACK_NAME_MAX_LEN } from "@/lib/game/limits";
import { normalizePackName, type SavedPack } from "@/lib/game/schemas";
import type { Prompt } from "@/lib/game/types";

export const SAVE_PACK_BUTTON_ID = "save-pack-button";

const NAME_INPUT_ID = "save-pack-name";
const ERROR_ID = `${NAME_INPUT_ID}-error`;

export type SavePackControlProps = {
  disabled: boolean;
  /** Prefill for the name field; read once, when the control mounts. */
  initialName: string;
  /** Checks the form's cards only, shows their field errors, and returns the prompts or null. */
  validateCards(): Prompt[] | null;
  onSaved?(pack: SavedPack): void;
};

function nameError(raw: string): string {
  return raw.trim() === "" ? "Name your pack." : `Pack name must be at most ${SAVED_PACK_NAME_MAX_LEN} characters.`;
}

function storageError(code: Extract<SavePackResult, { ok: false }>["code"]): string {
  return code === "too_many_packs"
    ? `You can keep at most ${MAX_SAVED_PACKS} packs. Delete one first.`
    : "This phone could not save the pack. Free some space and try again.";
}

export function SavePackControl({ disabled, initialName, validateCards, onSaved }: SavePackControlProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const savedPacks = useSavedPacks();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const saveSlotRef = useRef<HTMLSpanElement>(null);
  const focusAfterRender = useRef<"field" | "button" | null>(null);

  useLayoutEffect(() => {
    const target = focusAfterRender.current;
    focusAfterRender.current = null;
    if (target === "field") inputRef.current?.focus();
    else if (target === "button") buttonRef.current?.focus();
  });

  const normalized = normalizePackName(name);
  const match =
    normalized === null
      ? undefined
      : savedPacks.find((p) => normalizePackName(p.name)?.nameKey === normalized.nameKey);

  function hide() {
    focusAfterRender.current = "button";
    setError(null);
    setOpen(false);
  }

  function save() {
    setError(null);
    if (normalized === null) {
      setError(nameError(name));
      return;
    }
    const prompts = validateCards();
    if (prompts === null) return;
    const result = savePack(normalized.name, prompts);
    if (!result.ok) {
      setError(storageError(result.code));
      return;
    }
    focusAfterRender.current = "button";
    setName(result.pack.name);
    setStatus(`Saved ${result.pack.name}.`);
    setOpen(false);
    onSaved?.(result.pack);
  }

  function openField() {
    setStatus(null);
    if (open) {
      inputRef.current?.focus();
      return;
    }
    focusAfterRender.current = "field";
    setOpen(true);
  }

  function onFieldKeyDown(key: string) {
    if (key === "Escape") {
      hide();
      return;
    }
    if (key !== "Enter" || disabled) return;
    if (match === undefined) save();
    else saveSlotRef.current?.querySelector("button")?.click();
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        ref={buttonRef}
        id={SAVE_PACK_BUTTON_ID}
        type="button"
        onClick={openField}
        disabled={disabled}
        className={secondaryButtonClass}
      >
        Save as pack
      </button>
      {open && (
        <div className="flex flex-col gap-2">
          <label htmlFor={NAME_INPUT_ID} className="text-sm font-medium">
            Pack name
          </label>
          <input
            ref={inputRef}
            id={NAME_INPUT_ID}
            type="text"
            autoComplete="off"
            value={name}
            disabled={disabled}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.preventDefault();
              onFieldKeyDown(e.key);
            }}
            aria-invalid={error === null ? undefined : true}
            aria-describedby={error === null ? undefined : ERROR_ID}
            className="min-w-0 rounded-lg border border-rule bg-paper px-3 py-2 text-base text-ink"
          />
          {error !== null && (
            <p id={ERROR_ID} className="wrap-anywhere text-sm text-red">
              {error}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <span ref={saveSlotRef}>
              {match === undefined ? (
                <button type="button" onClick={save} disabled={disabled} className={secondaryButtonClass}>
                  Save
                </button>
              ) : (
                <ConfirmAction
                  label="Save"
                  question={`Replace ${match.name}?`}
                  disabled={disabled}
                  onConfirm={save}
                  className={secondaryButtonClass}
                />
              )}
            </span>
            <button type="button" onClick={hide} className={secondaryButtonClass}>
              Cancel
            </button>
          </div>
        </div>
      )}
      <p role="status" className="wrap-anywhere text-sm">
        {status}
      </p>
    </div>
  );
}
