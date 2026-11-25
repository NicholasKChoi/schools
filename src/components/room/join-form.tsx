"use client";

import { useRef, useState, type FormEvent } from "react";
import { joinRoom } from "@/lib/client/api";
import { saveSession } from "@/lib/client/session";
import { NAME_MAX_LEN } from "@/lib/game/limits";
import { normalizeName } from "@/lib/game/schemas";
import type { Session } from "@/lib/game/types";

type JoinFormProps = {
  roomId: string;
  onJoined(session: Session): void;
};

type FieldErrors = { password?: string; name?: string };

const inputClass =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-base dark:border-zinc-700 dark:bg-zinc-900";

export function JoinForm({ roomId, onJoined }: JoinFormProps) {
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inFlight = useRef(false);
  const passwordRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (inFlight.current) return;

    const errors: FieldErrors = {};
    if (password === "") errors.password = "Enter the room password.";
    if (normalizeName(name) === null) {
      errors.name = `Enter a name of 1 to ${NAME_MAX_LEN} characters.`;
    }
    setFieldErrors(errors);
    if (errors.password || errors.name) {
      (errors.password ? passwordRef : nameRef).current?.focus();
      return;
    }

    setFormError(null);
    inFlight.current = true;
    setSubmitting(true);
    const result = await joinRoom(roomId, { password, name });
    inFlight.current = false;
    setSubmitting(false);
    if (result.ok) {
      const session: Session = {
        role: "player",
        playerId: result.data.playerId,
        token: result.data.token,
      };
      saveSession(roomId, session);
      onJoined(session);
      return;
    }
    setFormError(result.error.message);
    if (result.error.code === "wrong_password") passwordRef.current?.focus();
    else if (result.error.code === "name_taken") nameRef.current?.focus();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="join-password" className="font-medium">
          Room password
        </label>
        <input
          id="join-password"
          ref={passwordRef}
          type="password"
          autoComplete="off"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputClass}
          {...(fieldErrors.password && {
            "aria-invalid": true,
            "aria-describedby": "join-password-error",
          })}
        />
        {fieldErrors.password && (
          <p id="join-password-error" className="text-sm text-red-700 dark:text-red-400">
            {fieldErrors.password}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="join-name" className="font-medium">
          Your name
        </label>
        <input
          id="join-name"
          ref={nameRef}
          type="text"
          autoComplete="off"
          maxLength={NAME_MAX_LEN}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={inputClass}
          {...(fieldErrors.name && {
            "aria-invalid": true,
            "aria-describedby": "join-name-error",
          })}
        />
        {fieldErrors.name && (
          <p id="join-name-error" className="text-sm text-red-700 dark:text-red-400">
            {fieldErrors.name}
          </p>
        )}
      </div>
      {formError !== null && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {formError}
        </p>
      )}
      <button
        type="submit"
        disabled={submitting}
        className="rounded-lg bg-zinc-900 px-4 py-3 text-base font-semibold text-white disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {submitting ? "Joining…" : "Join"}
      </button>
    </form>
  );
}
