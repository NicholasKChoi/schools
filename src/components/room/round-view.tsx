"use client";

import { useRef, useState, type FormEvent } from "react";
import { isAnswerSuggestion, submitAnswer, type ClientErrorCode } from "@/lib/client/api";
import { useMounted } from "@/lib/client/use-mounted";
import type { RoomStateHook } from "@/lib/client/use-room-state";
import { ANSWER_MAX_LEN } from "@/lib/game/limits";
import type { RoomView, Session } from "@/lib/game/types";
import { Countdown } from "./countdown";
import { HostControls } from "./host-controls";

type Round = NonNullable<RoomView["round"]>;

type RoundViewProps = Pick<RoomStateHook, "applyView" | "refresh" | "clockOffsetMs"> & {
  view: RoomView;
  roomId: string;
  session: Session;
};

/** Failures after which the server's round state has changed or may have. */
const SERVER_CHANGED: ReadonlySet<ClientErrorCode> = new Set([
  "already_answered",
  "round_closed",
  "player_removed",
]);

export function RoundView(props: RoundViewProps) {
  const { round } = props.view;
  if (round === null) return null;
  return <RoundPanel key={round.index} {...props} round={round} />;
}

function RoundPanel({
  view,
  round,
  roomId,
  session,
  clockOffsetMs,
  applyView,
  refresh,
}: RoundViewProps & { round: Round }) {
  const [timeUp, setTimeUp] = useState(false);
  const mounted = useMounted();

  const viewer = view.viewer;
  const inRound = viewer.role === "player" && round.playerIds.includes(viewer.playerId);

  return (
    <section className="flex flex-col gap-4">
      <p className="text-sm font-medium">
        Prompt {round.index + 1} of {view.promptCount}
      </p>
      <h2 className="text-2xl font-semibold">{round.prompt}</h2>
      <Countdown
        deadline={round.deadline}
        clockOffsetMs={clockOffsetMs}
        onExpire={() => setTimeUp(true)}
      />
      {timeUp && <p className="font-semibold">Time&apos;s up</p>}
      {viewer.role === "player" &&
        (!inRound ? (
          <p>You joined mid-round; you play from the next round.</p>
        ) : round.myAnswer !== null ? (
          <p>Your answer: {round.myAnswer}</p>
        ) : (
          <AnswerForm
            timeUp={timeUp}
            mounted={mounted}
            send={(text) => submitAnswer(roomId, session, { roundIndex: round.index, text })}
            applyView={applyView}
            refresh={refresh}
          />
        ))}
      <ProgressList view={view} round={round} />
      <HostControls view={view} roomId={roomId} session={session} applyView={applyView} refresh={refresh} />
    </section>
  );
}

function AnswerForm({
  timeUp,
  mounted,
  send,
  applyView,
  refresh,
}: Pick<RoomStateHook, "applyView" | "refresh"> & {
  timeUp: boolean;
  mounted: { readonly current: boolean };
  send: (text: string) => ReturnType<typeof submitAnswer>;
}) {
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<{ from: string; to: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const canSubmit = !submitting && !timeUp && text.trim() !== "";

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canSubmit) return;
    const sent = suggestion !== null && text === suggestion.from ? suggestion.to : text;
    setSubmitting(true);
    setError(null);
    const result = await send(sent);
    if (!mounted.current) {
      // A suggestion stored nothing, so the server's round state is unchanged.
      const serverChanged = result.ok
        ? !isAnswerSuggestion(result.data)
        : SERVER_CHANGED.has(result.error.code);
      if (serverChanged) refresh();
      return;
    }
    if (result.ok) {
      if (isAnswerSuggestion(result.data)) {
        setSuggestion({ from: sent, to: result.data.suggestion });
        setSubmitting(false);
        inputRef.current?.focus();
      } else {
        applyView(result.data);
      }
      return;
    }
    setSuggestion(null);
    if (result.error.code === "already_answered") {
      refresh();
      return;
    }
    if (SERVER_CHANGED.has(result.error.code)) refresh();
    setError(result.error.message);
    setSubmitting(false);
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-label="Answer" className="flex flex-col gap-2">
      <label htmlFor="answer" className="font-medium">
        Your answer
      </label>
      <input
        id="answer"
        type="text"
        autoComplete="off"
        autoFocus
        ref={inputRef}
        maxLength={ANSWER_MAX_LEN}
        value={text}
        disabled={timeUp}
        onChange={(e) => {
          setText(e.target.value);
          setSuggestion(null);
        }}
        className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-base disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900"
      />
      <p aria-live="polite" className="min-h-5 wrap-anywhere text-sm">
        {suggestion !== null && `${suggestion.from} -> ${suggestion.to}`}
      </p>
      {error !== null && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={!canSubmit}
        className="rounded-lg bg-zinc-900 px-4 py-3 text-base font-semibold text-white disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
      >
        Submit
      </button>
    </form>
  );
}

function ProgressList({ view, round }: { view: RoomView; round: Round }) {
  const names = new Map(view.players.map((p) => [p.playerId, p.name]));
  const answered = new Set(round.answeredPlayerIds);
  return (
    <ul aria-label="Answers in" className="flex flex-col gap-1">
      {round.playerIds.map((id) => (
        <li key={id} className="flex justify-between gap-2">
          <span>{names.get(id) ?? "Unknown player"}</span>
          <span>{answered.has(id) ? "answered" : "waiting"}</span>
        </li>
      ))}
    </ul>
  );
}
