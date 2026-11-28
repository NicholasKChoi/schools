"use client";

import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { z } from "zod";
import { createRoom } from "@/lib/client/api";
import { saveSession } from "@/lib/client/session";
import {
  ANSWER_MAX_LEN,
  DEFAULT_TIMER_SECONDS,
  MAX_ACCEPTED_PER_PROMPT,
  MAX_ALIASES_PER_ENTRY,
  MAX_PROMPTS,
  PASSWORD_MAX_LEN,
  PROMPT_MAX_LEN,
  TIMER_OPTIONS,
} from "@/lib/game/limits";
import { formatAnswerLines, parseAnswerLines } from "@/lib/game/parse-answer-lines";
import {
  CreateRoomRequestSchema,
  type CreateRoomRequest,
} from "@/lib/game/schemas";

type PromptDraft = { id: number; text: string; answers: string };
type FieldErrors = Record<string, string>;
type Issue = z.core.$ZodIssue;

const PASSWORD_FIELD = "password";
const TIMER_FIELD = "timerSeconds";
const promptTextField = (id: number) => `prompt-${id}-text`;
const promptAnswersField = (id: number) => `prompt-${id}-answers`;

function toDrafts(prompts: CreateRoomRequest["prompts"]): PromptDraft[] {
  return prompts.map((p, id) => ({
    id,
    text: p.text,
    answers: formatAnswerLines(p.answers),
  }));
}

function describeAnswerIssue(issue: Issue, answersText: string): string {
  const [, , , answerIndex, entryKey, aliasIndex] = issue.path;
  if (typeof answerIndex !== "number") {
    return `At most ${MAX_ACCEPTED_PER_PROMPT} accepted answers per prompt.`;
  }
  const name = parseAnswerLines(answersText)[answerIndex]?.text ?? "";
  if (entryKey === "aliases" && aliasIndex === undefined) {
    return `"${name}" can have at most ${MAX_ALIASES_PER_ENTRY} aliases.`;
  }
  if (issue.code === "custom") {
    return `"${name}": a name or alias cannot contain "|".`;
  }
  return `Each accepted answer and alias must be at most ${ANSWER_MAX_LEN} characters ("${name}").`;
}

/** Maps a schema issue to the field it belongs to (null: the form as a whole) and its message. */
function describeIssue(
  issue: Issue,
  prompts: PromptDraft[],
): { key: string | null; message: string } {
  const [head, promptIndex, promptKey] = issue.path;
  const tooBig = issue.code === "too_big";
  if (head === PASSWORD_FIELD) {
    return {
      key: PASSWORD_FIELD,
      message: tooBig
        ? `Password must be at most ${PASSWORD_MAX_LEN} characters.`
        : "Enter a password.",
    };
  }
  if (head === TIMER_FIELD) {
    return { key: TIMER_FIELD, message: "Pick a timer." };
  }
  const prompt = typeof promptIndex === "number" ? prompts[promptIndex] : undefined;
  if (prompt && promptKey === "text") {
    return {
      key: promptTextField(prompt.id),
      message: tooBig
        ? `Prompt must be at most ${PROMPT_MAX_LEN} characters.`
        : "Enter the prompt.",
    };
  }
  if (prompt && promptKey === "answers") {
    return {
      key: promptAnswersField(prompt.id),
      message: describeAnswerIssue(issue, prompt.answers),
    };
  }
  return { key: null, message: `A room needs 1 to ${MAX_PROMPTS} prompts.` };
}

function collectErrors(
  issues: Issue[],
  prompts: PromptDraft[],
): { fields: FieldErrors; form: string | null } {
  const fields: FieldErrors = {};
  let form: string | null = null;
  for (const issue of issues) {
    const { key, message } = describeIssue(issue, prompts);
    if (key === null) form ??= message;
    else fields[key] ??= message;
  }
  return { fields, form };
}

function fieldOrder(prompts: PromptDraft[]): string[] {
  return [
    PASSWORD_FIELD,
    TIMER_FIELD,
    ...prompts.flatMap((p) => [promptTextField(p.id), promptAnswersField(p.id)]),
  ];
}

export function CreateRoomForm({
  initialPrompts,
}: {
  initialPrompts?: CreateRoomRequest["prompts"];
}) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [timerSeconds, setTimerSeconds] = useState<number>(DEFAULT_TIMER_SECONDS);
  const [prompts, setPrompts] = useState<PromptDraft[]>(() =>
    toDrafts(initialPrompts ?? [{ text: "", answers: [] }]),
  );
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inFlight = useRef(false);
  const nextPromptId = useRef(prompts.length);
  const focusAfterRender = useRef<string | null>(null);

  useLayoutEffect(() => {
    if (focusAfterRender.current === null) return;
    document.getElementById(focusAfterRender.current)?.focus();
    focusAfterRender.current = null;
  });

  // Next hides this page with its state kept after router.push; without this reset, Back shows the button still busy.
  useLayoutEffect(
    () => () => {
      inFlight.current = false;
      setSubmitting(false);
    },
    [],
  );

  function updatePrompt(id: number, change: Partial<Omit<PromptDraft, "id">>) {
    setPrompts((ps) => ps.map((p) => (p.id === id ? { ...p, ...change } : p)));
  }

  function addPrompt() {
    const id = nextPromptId.current++;
    focusAfterRender.current = promptTextField(id);
    setPrompts((ps) => [...ps, { id, text: "", answers: "" }]);
  }

  function removePrompt(id: number) {
    setPrompts((ps) => ps.filter((p) => p.id !== id));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (inFlight.current) return;

    const parsed = CreateRoomRequestSchema.safeParse({
      password,
      timerSeconds,
      prompts: prompts.map((p) => ({
        text: p.text,
        answers: parseAnswerLines(p.answers),
      })),
    });
    if (!parsed.success) {
      const errors = collectErrors(parsed.error.issues, prompts);
      setFieldErrors(errors.fields);
      setFormError(errors.form);
      const first = fieldOrder(prompts).find((key) => key in errors.fields);
      if (first) document.getElementById(first)?.focus();
      return;
    }

    setFieldErrors({});
    setFormError(null);
    inFlight.current = true;
    setSubmitting(true);
    const result = await createRoom(parsed.data);
    if (result.ok) {
      const { roomId, hostToken } = result.data;
      saveSession(roomId, { role: "host", token: hostToken });
      router.push(`/r/${roomId}`);
      return;
    }
    inFlight.current = false;
    setSubmitting(false);
    setFormError(result.error.message);
  }

  const errorProps = (key: string) =>
    fieldErrors[key] === undefined
      ? {}
      : { "aria-invalid": true, "aria-describedby": `${key}-error` };

  const errorText = (key: string) =>
    fieldErrors[key] === undefined ? null : (
      <p id={`${key}-error`} className="wrap-anywhere text-sm text-red-700 dark:text-red-400">
        {fieldErrors[key]}
      </p>
    );

  const inputClass =
    "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-base dark:border-zinc-700 dark:bg-zinc-900";
  const secondaryButtonClass =
    "rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium disabled:opacity-40 dark:border-zinc-700";

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      {formError !== null && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950 dark:text-red-200"
        >
          {formError}
        </p>
      )}

      <div className="flex flex-col gap-1">
        <label htmlFor={PASSWORD_FIELD} className="font-medium">
          Room password
        </label>
        <input
          id={PASSWORD_FIELD}
          type="password"
          autoComplete="off"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputClass}
          {...errorProps(PASSWORD_FIELD)}
        />
        {errorText(PASSWORD_FIELD)}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={TIMER_FIELD} className="font-medium">
          Answer timer
        </label>
        <select
          id={TIMER_FIELD}
          value={timerSeconds}
          onChange={(e) => setTimerSeconds(Number(e.target.value))}
          className={inputClass}
          {...errorProps(TIMER_FIELD)}
        >
          {TIMER_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s} seconds
            </option>
          ))}
        </select>
        {errorText(TIMER_FIELD)}
      </div>

      {prompts.map((p, i) => {
        const textKey = promptTextField(p.id);
        const answersKey = promptAnswersField(p.id);
        return (
          <fieldset
            key={p.id}
            className="flex flex-col gap-2 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800"
          >
            <legend className="px-1 text-sm font-semibold">Prompt {i + 1}</legend>
            <label htmlFor={textKey} className="text-sm font-medium">
              Prompt {i + 1} text
            </label>
            <input
              id={textKey}
              type="text"
              placeholder="Name a US state"
              value={p.text}
              onChange={(e) => updatePrompt(p.id, { text: e.target.value })}
              className={inputClass}
              {...errorProps(textKey)}
            />
            {errorText(textKey)}
            <label htmlFor={answersKey} className="text-sm font-medium">
              Prompt {i + 1} accepted answers, one per line (optional); separate aliases with |
            </label>
            <textarea
              id={answersKey}
              rows={4}
              placeholder={"New York\nCalifornia"}
              value={p.answers}
              onChange={(e) => updatePrompt(p.id, { answers: e.target.value })}
              className={inputClass}
              {...errorProps(answersKey)}
            />
            {errorText(answersKey)}
            <button
              type="button"
              onClick={() => removePrompt(p.id)}
              disabled={prompts.length <= 1}
              aria-label={`Remove prompt ${i + 1}`}
              className={`self-start ${secondaryButtonClass}`}
            >
              Remove
            </button>
          </fieldset>
        );
      })}

      <button
        type="button"
        onClick={addPrompt}
        disabled={prompts.length >= MAX_PROMPTS}
        className={secondaryButtonClass}
      >
        Add prompt
      </button>

      <button
        type="submit"
        disabled={submitting}
        className="rounded-lg bg-zinc-900 px-4 py-3 text-base font-semibold text-white disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {submitting ? "Creating room…" : "Create room"}
      </button>
    </form>
  );
}
