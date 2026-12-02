"use client";

import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { createRoom, draftAnswers, type ApiResult } from "@/lib/client/api";
import { saveSession } from "@/lib/client/session";
import {
  ANSWER_MAX_LEN,
  DEFAULT_TIMER_SECONDS,
  DRAFT_CONCURRENCY,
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
  PromptListSchema,
  type CreateRoomRequest,
  type SavedPack,
} from "@/lib/game/schemas";
import type { DraftAnswersResponse, Prompt } from "@/lib/game/types";
import { BubbleLoader } from "@/components/fish/bubble-loader";
import { PromptPackPicker, secondaryButtonClass, type PromptPackPickerProps } from "./prompt-pack-picker";
import { SavedPackList } from "./saved-pack-list";
import { SAVE_PACK_BUTTON_ID, SavePackControl } from "./save-pack-control";

type PromptDraft = {
  id: number;
  text: string;
  answers: string;
  draft: "idle" | "drafted" | "failed";
  /** The button that started the card's in-flight request: a card-button result overwrites typed answers, a queued one does not. */
  pending: "queue" | "card" | null;
  redraftFailed: boolean;
};
type DraftResult = ApiResult<DraftAnswersResponse>;
type DraftJob = { id: number; prompt: string };
type FieldErrors = Record<string, string>;
type Issue = z.core.$ZodIssue;
type CollectedErrors = ReturnType<typeof collectErrors>;

const CardsSchema = z.object({ prompts: PromptListSchema });
const isCardField = (key: string) => key.startsWith("prompt-");

const PASSWORD_FIELD = "password";
const TIMER_FIELD = "timerSeconds";
const promptTextField = (id: number) => `prompt-${id}-text`;
const promptAnswersField = (id: number) => `prompt-${id}-answers`;

const PROMPT_PLACEHOLDERS = ["Name a US state", "Name a pizza topping", "Name a sea creature"];

const RATE_LIMITED_MESSAGE =
  "Too many drafts for now. Wait a while, or type the answers yourself.";

function newCard(id: number, text: string, answers: string): PromptDraft {
  return { id, text, answers, draft: "idle", pending: null, redraftFailed: false };
}

function toDrafts(prompts: CreateRoomRequest["prompts"]): PromptDraft[] {
  return prompts.map((p, id) => newCard(id, p.text, formatAnswerLines(p.answers)));
}

/** The cards a pack replaces the form's cards with; ids continue from `nextId` so no earlier card's late draft result can land on one. */
export function packCards(cards: readonly PromptDraft[], prompts: readonly Prompt[], nextId: number) {
  return {
    removedIds: cards.map((c) => c.id),
    cards: prompts.map(
      (p, i): PromptDraft => ({ ...newCard(nextId + i, p.text, formatAnswerLines(p.answers)), draft: "drafted" }),
    ),
    nextId: nextId + prompts.length,
  };
}

function isDraftTarget(p: PromptDraft): boolean {
  return (
    p.text.trim() !== "" && p.answers.trim() === "" && p.draft !== "drafted" && p.pending === null
  );
}

/** Mirrors the draft request schema's prompt length bounds, so the card button sends no request the server rejects for length. */
function canDraftCard(p: PromptDraft): boolean {
  const text = p.text.trim();
  return p.pending === null && text !== "" && text.length <= PROMPT_MAX_LEN;
}

function applyDraft(p: PromptDraft, result: DraftResult): PromptDraft {
  const settled = { ...p, pending: null, redraftFailed: false };
  if (!result.ok) {
    return p.draft === "drafted" ? { ...settled, redraftFailed: true } : { ...settled, draft: "failed" };
  }
  if (p.pending === "queue" && p.answers.trim() !== "") return { ...settled, draft: "idle" };
  return { ...settled, answers: formatAnswerLines(result.data.answers), draft: "drafted" };
}

function draftStatus(p: PromptDraft): string | null {
  if (p.pending !== null) return "Making a list of acceptable answers…";
  if (p.draft === "failed") return "Could not draft answers. Type them below.";
  if (p.redraftFailed) return "Could not redraft. The answers are unchanged.";
  return null;
}

function entryCount(answers: string): string {
  const n = parseAnswerLines(answers).length;
  return `${n} ${n === 1 ? "entry" : "entries"}`;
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
  unlock,
}: {
  initialPrompts?: CreateRoomRequest["prompts"];
  unlock?: PromptPackPickerProps["unlock"];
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
  const [openPromptId, setOpenPromptId] = useState<number | null>(null);
  const [rateLimited, setRateLimited] = useState(false);
  const [prefillName, setPrefillName] = useState("");
  const [loadCount, setLoadCount] = useState(0);
  const inFlight = useRef(false);
  const nextPromptId = useRef(prompts.length);
  const focusAfterRender = useRef<string | null>(null);
  const draftQueue = useRef<DraftJob[]>([]);
  const activeDrafts = useRef(0);
  const removedIds = useRef(new Set<number>());

  const drafting = prompts.some((p) => p.pending !== null);
  const hasContent = prompts.some((p) => p.text.trim() !== "" || p.answers.trim() !== "");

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
    setPrompts((ps) => [...ps, newCard(id, "", "")]);
  }

  function removePrompt(id: number) {
    removedIds.current.add(id);
    draftQueue.current = draftQueue.current.filter((job) => job.id !== id);
    if (openPromptId === id) setOpenPromptId(null);
    setPrompts((ps) => ps.filter((p) => p.id !== id));
  }

  function noteRateLimit(result: DraftResult) {
    if (result.ok) setRateLimited(false);
    else if (result.error.code === "rate_limited") setRateLimited(true);
  }

  function settleDraft(id: number, result: DraftResult) {
    if (removedIds.current.has(id)) return;
    noteRateLimit(result);
    setPrompts((ps) => ps.map((p) => (p.id === id ? applyDraft(p, result) : p)));
  }

  function finishDraft(id: number, result: DraftResult) {
    activeDrafts.current--;
    settleDraft(id, result);
    startQueuedDrafts();
  }

  function startQueuedDrafts() {
    while (activeDrafts.current < DRAFT_CONCURRENCY) {
      const job = draftQueue.current.shift();
      if (job === undefined) return;
      activeDrafts.current++;
      void draftAnswers({ prompt: job.prompt, regenerate: false }).then((result) =>
        finishDraft(job.id, result),
      );
    }
  }

  function draftAll() {
    const targets = prompts.filter(isDraftTarget);
    const ids = new Set(targets.map((p) => p.id));
    setRateLimited(false);
    setPrompts((ps) =>
      ps.map((p) => (ids.has(p.id) ? { ...p, pending: "queue" } : p)),
    );
    draftQueue.current.push(...targets.map((p) => ({ id: p.id, prompt: p.text })));
    startQueuedDrafts();
  }

  async function draftCard(card: PromptDraft) {
    if (!canDraftCard(card)) return;
    updatePrompt(card.id, { pending: "card" });
    const result = await draftAnswers({ prompt: card.text, regenerate: card.draft === "drafted" });
    settleDraft(card.id, result);
  }

  function loadPrompts(packPrompts: readonly Prompt[], source: { savedPackName: string } | null) {
    const next = packCards(prompts, packPrompts, nextPromptId.current);
    nextPromptId.current = next.nextId;
    for (const id of next.removedIds) removedIds.current.add(id);
    draftQueue.current = [];
    setOpenPromptId(null);
    setFieldErrors({});
    setFormError(null);
    setRateLimited(false);
    setPrefillName(source?.savedPackName ?? "");
    setLoadCount((n) => n + 1);
    const [first] = next.cards;
    if (first !== undefined) focusAfterRender.current = promptTextField(first.id);
    setPrompts(next.cards);
  }

  function toggleOpen(id: number) {
    if (openPromptId === id) {
      setOpenPromptId(null);
      return;
    }
    setOpenPromptId(id);
    focusAfterRender.current = promptAnswersField(id);
  }

  /** "submit" replaces every field error; "save" replaces only the card errors and keeps the password and timer ones. */
  function showErrors(errors: CollectedErrors, mode: "submit" | "save") {
    setFieldErrors((prev) =>
      mode === "submit"
        ? errors.fields
        : { ...Object.fromEntries(Object.entries(prev).filter(([key]) => !isCardField(key))), ...errors.fields },
    );
    setFormError(errors.form);
    const first = fieldOrder(prompts).find((key) => key in errors.fields);
    const collapsed = prompts.find(
      (p) => p.draft === "drafted" && p.id !== openPromptId && promptAnswersField(p.id) === first,
    );
    if (collapsed) {
      setOpenPromptId(collapsed.id);
      focusAfterRender.current = promptAnswersField(collapsed.id);
    } else if (first) {
      document.getElementById(first)?.focus();
    }
  }

  function validateCards(): Prompt[] | null {
    const parsed = CardsSchema.safeParse({
      prompts: prompts.map((p) => ({ text: p.text, answers: parseAnswerLines(p.answers) })),
    });
    if (parsed.success) {
      showErrors({ fields: {}, form: null }, "save");
      return parsed.data.prompts;
    }
    showErrors(collectErrors(parsed.error.issues, prompts), "save");
    return null;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (inFlight.current || drafting) return;

    const parsed = CreateRoomRequestSchema.safeParse({
      password,
      timerSeconds,
      prompts: prompts.map((p) => ({
        text: p.text,
        answers: parseAnswerLines(p.answers),
      })),
    });
    if (!parsed.success) {
      showErrors(collectErrors(parsed.error.issues, prompts), "submit");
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
      <p id={`${key}-error`} className="wrap-anywhere text-sm text-red">
        {fieldErrors[key]}
      </p>
    );

  const inputClass =
    "w-full rounded-lg border border-rule bg-paper px-3 py-2 text-base text-ink";

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      {formError !== null && (
        <p
          role="alert"
          className="rounded-lg bg-red-soft px-3 py-2 text-sm text-red"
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

      <SavedPackList
        confirm={hasContent}
        disabled={submitting || drafting}
        onLoad={(pack: SavedPack) => loadPrompts(pack.prompts, { savedPackName: pack.name })}
        onEmptied={() => document.getElementById(SAVE_PACK_BUTTON_ID)?.focus()}
      />

      <PromptPackPicker
        confirm={hasContent}
        disabled={submitting || drafting}
        onPick={(pack) => loadPrompts(pack.prompts, null)}
        unlock={unlock}
      />

      <div className="flex flex-col gap-1">
        <button
          type="button"
          onClick={draftAll}
          disabled={submitting || drafting || !prompts.some(isDraftTarget)}
          className={secondaryButtonClass}
        >
          Draft answers
        </button>
        {rateLimited && (
          <p className="text-sm text-teal">{RATE_LIMITED_MESSAGE}</p>
        )}
      </div>

      {prompts.map((p, i) => {
        const textKey = promptTextField(p.id);
        const answersKey = promptAnswersField(p.id);
        const drafted = p.draft === "drafted";
        const open = openPromptId === p.id;
        const status = draftStatus(p);
        return (
          <fieldset
            key={p.id}
            className="flex flex-col gap-2 rounded-xl border border-rule p-3"
          >
            <legend className="px-1 text-sm font-semibold">Prompt {i + 1}</legend>
            <label htmlFor={textKey} className="text-sm font-medium">
              Prompt {i + 1} text
            </label>
            <input
              id={textKey}
              type="text"
              placeholder={PROMPT_PLACEHOLDERS[i % PROMPT_PLACEHOLDERS.length]}
              value={p.text}
              onChange={(e) => updatePrompt(p.id, { text: e.target.value })}
              className={inputClass}
              {...errorProps(textKey)}
            />
            {errorText(textKey)}
            {status !== null && (
              <p role="status" className="text-sm text-ink-soft">
                {status}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              {drafted && (
                <>
                  <p className="text-sm">{entryCount(p.answers)}</p>
                  <button
                    type="button"
                    onClick={() => toggleOpen(p.id)}
                    aria-expanded={open}
                    aria-label={`Edit prompt ${i + 1} answers`}
                    className={secondaryButtonClass}
                  >
                    Edit
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => void draftCard(p)}
                disabled={!canDraftCard(p)}
                className={secondaryButtonClass}
              >
                {drafted ? "Redraft" : "Draft"} prompt {i + 1} answers
              </button>
            </div>
            {(!drafted || open) && (
              <>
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
              </>
            )}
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

      <SavePackControl
        key={loadCount}
        disabled={submitting || drafting}
        initialName={prefillName}
        validateCards={validateCards}
      />

      <button
        type="submit"
        disabled={submitting || drafting}
        className="rounded-lg bg-teal px-4 py-3 text-base font-semibold text-bg disabled:opacity-60 [&_i]:border-current"
      >
        {submitting ? (
          <>
            <BubbleLoader />
            Filling the tank…
          </>
        ) : (
          "Create room"
        )}
      </button>
    </form>
  );
}
