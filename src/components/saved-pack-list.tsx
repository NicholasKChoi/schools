"use client";

import { useLayoutEffect, useRef } from "react";
import { secondaryButtonClass } from "@/components/prompt-pack-picker";
import { ConfirmAction } from "@/components/room/confirm-action";
import { deleteSavedPack, readSavedPacks } from "@/lib/client/saved-packs";
import { useSavedPacks } from "@/lib/client/use-saved-packs";
import type { SavedPack } from "@/lib/game/schemas";

export type SavedPackListProps = {
  /** Any card holds non-blank text or answers, so a load asks before replacing them. */
  confirm: boolean;
  disabled: boolean;
  onLoad(pack: SavedPack): void;
  /** Called when the last saved pack was deleted and the section is gone. */
  onEmptied(): void;
};

export function SavedPackList({ confirm, disabled, onLoad, onEmptied }: SavedPackListProps) {
  const packs = useSavedPacks();
  const listRef = useRef<HTMLUListElement>(null);
  const focusLoadOf = useRef<string | null>(null);

  useLayoutEffect(() => {
    const id = focusLoadOf.current;
    if (id === null) return;
    focusLoadOf.current = null;
    const wrapper = Array.from(listRef.current?.querySelectorAll<HTMLElement>("[data-load-for]") ?? []).find(
      (el) => el.dataset.loadFor === id,
    );
    wrapper?.querySelector("button")?.focus();
  });

  function remove(index: number) {
    const pack = packs[index];
    const neighbor = packs[index + 1] ?? packs[index - 1];
    deleteSavedPack(pack.id);
    if (readSavedPacks().some((p) => p.id === pack.id)) return;
    if (neighbor === undefined) {
      onEmptied();
      return;
    }
    focusLoadOf.current = neighbor.id;
  }

  if (packs.length === 0) return null;

  return (
    <section aria-labelledby="saved-packs-heading" className="flex flex-col gap-2">
      <h2 id="saved-packs-heading" className="font-medium">
        Your packs
      </h2>
      <ul ref={listRef} className="flex flex-col gap-2">
        {packs.map((pack, index) => (
          <li key={pack.id} className="flex flex-col items-start gap-2">
            <span className="flex flex-col items-start gap-0.5 text-left">
              <span className="wrap-anywhere font-semibold">{pack.name}</span>
              <span>{pack.prompts.length === 1 ? "1 prompt" : `${pack.prompts.length} prompts`}</span>
            </span>
            <span className="flex flex-wrap items-center gap-2">
              <span data-load-for={pack.id}>
                {confirm ? (
                  <ConfirmAction
                    label="Load"
                    subject={`${pack.name} saved pack`}
                    question={`Replace your prompts with ${pack.name}?`}
                    disabled={disabled}
                    onConfirm={() => onLoad(pack)}
                    className={secondaryButtonClass}
                  />
                ) : (
                  <button
                    type="button"
                    aria-label={`Load ${pack.name} saved pack`}
                    onClick={() => onLoad(pack)}
                    disabled={disabled}
                    className={secondaryButtonClass}
                  >
                    Load
                  </button>
                )}
              </span>
              <ConfirmAction
                label="Delete"
                subject={`${pack.name} saved pack`}
                question={`Delete ${pack.name}?`}
                disabled={disabled}
                onConfirm={() => remove(index)}
                className={secondaryButtonClass}
              />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
