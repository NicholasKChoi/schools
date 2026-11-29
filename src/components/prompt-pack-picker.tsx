"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { ConfirmAction } from "@/components/room/confirm-action";
import { unlockPacks, type ApiResult } from "@/lib/client/api";
import type { UnlockPacksRequest, UnlockPacksResponse } from "@/lib/game/schemas";
import type { PromptPack } from "@/lib/packs/types";

export type PromptPackPickerProps = {
  /** Any card holds non-blank text or answers, so a pick asks before replacing them. */
  confirm: boolean;
  disabled: boolean;
  onPick: (pack: PromptPack) => void;
  unlock?: (req: UnlockPacksRequest) => Promise<ApiResult<UnlockPacksResponse>>;
};

type UnlockError = Extract<ApiResult<UnlockPacksResponse>, { ok: false }>["error"];

const PASSWORD_INPUT = "pack-password";
const ERROR_ID = `${PASSWORD_INPUT}-error`;

export const secondaryButtonClass =
  "rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium disabled:opacity-40 dark:border-zinc-700";

function unlockErrorMessage(error: UnlockError): string {
  if (error.code === "wrong_password") return "That pack password is wrong.";
  if (error.code === "packs_unavailable") return "Prompt packs are not set up on this server.";
  return error.message;
}

function PackSummary({ pack }: { pack: PromptPack }) {
  return (
    <span className="flex flex-col items-start gap-0.5 text-left">
      <span className="font-semibold">{pack.name}</span>
      <span className="text-zinc-600 dark:text-zinc-400">{pack.theme}</span>
      <span>{pack.prompts.length} prompts</span>
    </span>
  );
}

export function PromptPackPicker({ confirm, disabled, onPick, unlock = unlockPacks }: PromptPackPickerProps) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [packs, setPacks] = useState<PromptPack[] | null>(null);
  const inFlight = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const packsRef = useRef<HTMLDivElement>(null);
  const focusAfterRender = useRef<"first-pack" | "password" | null>(null);

  useLayoutEffect(() => {
    const target = focusAfterRender.current;
    focusAfterRender.current = null;
    if (target === "first-pack") {
      packsRef.current?.querySelector("button")?.focus();
    } else if (target === "password") {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  });

  async function tryUnlock() {
    if (inFlight.current || password.trim() === "") return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    const result = await unlock({ password });
    inFlight.current = false;
    setBusy(false);
    if (result.ok) {
      focusAfterRender.current = "first-pack";
      setPacks(result.data.packs);
      return;
    }
    if (result.error.code === "wrong_password") focusAfterRender.current = "password";
    setError(unlockErrorMessage(result.error));
  }

  return (
    <section aria-labelledby="prompt-packs-heading" className="flex flex-col gap-2">
      <h2 id="prompt-packs-heading" className="font-medium">
        Prompt packs
      </h2>
      {packs === null ? (
        <>
          <label htmlFor={PASSWORD_INPUT} className="text-sm font-medium">
            Pack password
          </label>
          <div className="flex gap-2">
            <input
              ref={inputRef}
              id={PASSWORD_INPUT}
              type="password"
              autoComplete="off"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                void tryUnlock();
              }}
              aria-describedby={error === null ? undefined : ERROR_ID}
              className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-base dark:border-zinc-700 dark:bg-zinc-900"
            />
            <button
              type="button"
              onClick={() => void tryUnlock()}
              disabled={busy || password.trim() === ""}
              className={secondaryButtonClass}
            >
              {busy ? "Unlocking…" : "Unlock"}
            </button>
          </div>
          {error !== null && (
            <p id={ERROR_ID} className="wrap-anywhere text-sm text-red-700 dark:text-red-400">
              {error}
            </p>
          )}
        </>
      ) : (
        <div ref={packsRef} className="flex flex-col gap-2">
          {packs.length === 0 && <p className="text-sm">No packs are available yet.</p>}
          {packs.map((pack) =>
            confirm ? (
              <ConfirmAction
                key={pack.id}
                label="Load"
                subject={`${pack.name} pack`}
                question={`Replace your prompts with ${pack.name}?`}
                disabled={disabled}
                onConfirm={() => onPick(pack)}
                className={secondaryButtonClass}
              >
                <PackSummary pack={pack} />
              </ConfirmAction>
            ) : (
              <button
                key={pack.id}
                type="button"
                aria-label={`Load ${pack.name} pack`}
                onClick={() => onPick(pack)}
                disabled={disabled}
                className={secondaryButtonClass}
              >
                <PackSummary pack={pack} />
              </button>
            ),
          )}
        </div>
      )}
    </section>
  );
}
