"use client";

import { useRef, useState, type FormEvent } from "react";
import {
  isAnswerStored,
  isAnswerSuggestion,
  submitAnswer,
  type ClientErrorCode,
} from "@/lib/client/api";
import { useMounted } from "@/lib/client/use-mounted";
import type { RoomStateHook } from "@/lib/client/use-room-state";
import { ANSWER_MAX_LEN } from "@/lib/game/limits";
import type { RoomView, Session } from "@/lib/game/types";
import { Fish } from "@/components/fish/fish";
import { playerColor } from "@/lib/game/fish-color";
import { Countdown } from "./countdown";
import { HostControls } from "./host-controls";
import { PlayerName } from "./player-name";

type Round = NonNullable<RoomView["round"]>;

export const UNLISTED_WARNING = "Off the answer key. Extra credit is up to the host. Submit again to hand it in.";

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
        Prompt {round.index + 1} of {view.promptCount} · No conferring.
      </p>
      <h2 className="text-2xl font-semibold">{round.prompt}</h2>
      <Countdown
        deadline={round.deadline}
        clockOffsetMs={clockOffsetMs}
        totalSeconds={view.timerSeconds}
        onExpire={() => setTimeUp(true)}
      />
      {timeUp && <p className="font-body text-lg font-bold text-red">Time&apos;s up. Pencils down.</p>}
      {viewer.role === "player" &&
        (!inRound ? (
          round.index < view.promptCount - 1 && <p>You joined mid-round; you play from the next round.</p>
        ) : round.myAnswer !== null ? (
          <p className="rounded-xl border-[1.5px] border-dashed border-teal bg-teal-soft px-2.5 py-2">
            Locked in: <strong className="font-bold">{round.myAnswer}</strong>. No take-backs.
          </p>
        ) : (
          <AnswerForm
            timeUp={timeUp}
            mounted={mounted}
            send={(text, confirmUnlisted) =>
              submitAnswer(roomId, session, {
                roundIndex: round.index,
                text,
                ...(confirmUnlisted && { confirmUnlisted }),
              })
            }
            applyView={applyView}
            refresh={refresh}
          />
        ))}
      <LockedInCount view={view} round={round} />
      <ProgressList view={view} round={round} />
      {oneOtherPlayerLeft(round, viewer) && <p className="font-medium">Just one more. We can wait.</p>}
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
  send: (text: string, confirmUnlisted: boolean) => ReturnType<typeof submitAnswer>;
}) {
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<{ from: string; to: string } | null>(null);
  // The text the server last warned matches no accepted answer; sending it again stores it.
  const [unlisted, setUnlisted] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const canSubmit = !submitting && !timeUp && text.trim() !== "";

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canSubmit) return;
    const sent = suggestion !== null && text === suggestion.from ? suggestion.to : text;
    setSubmitting(true);
    setError(null);
    const result = await send(sent, unlisted !== null && sent === unlisted);
    if (!mounted.current) {
      // A suggestion or an unlisted warning stored nothing, so the server's round state is unchanged.
      const serverChanged = result.ok
        ? isAnswerStored(result.data)
        : SERVER_CHANGED.has(result.error.code);
      if (serverChanged) refresh();
      return;
    }
    if (result.ok) {
      if (isAnswerStored(result.data)) {
        applyView(result.data);
        return;
      }
      if (isAnswerSuggestion(result.data)) {
        setSuggestion({ from: sent, to: result.data.suggestion });
        setUnlisted(null);
      } else {
        setSuggestion(null);
        setUnlisted(sent);
      }
      setSubmitting(false);
      inputRef.current?.focus();
      return;
    }
    setSuggestion(null);
    setUnlisted(null);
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
          setUnlisted(null);
        }}
        className="w-full rounded-lg border border-rule bg-paper px-3 py-2 text-base text-ink disabled:opacity-60"
      />
      <p aria-live="polite" className="min-h-5 text-sm">
        {suggestion !== null && `${suggestion.from} -> ${suggestion.to}`}
        {unlisted !== null && UNLISTED_WARNING}
      </p>
      {error !== null && (
        <p role="alert" className="text-sm text-red">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={!canSubmit}
        className="rounded-lg bg-teal px-4 py-3 text-base font-semibold text-bg disabled:opacity-60"
      >
        Submit
      </button>
    </form>
  );
}

function LockedInCount({ view, round }: { view: RoomView; round: Round }) {
  const answered = new Set(round.answeredPlayerIds);
  const locked = round.playerIds.filter((id) => answered.has(id)).length;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <strong>
        {locked} of {round.playerIds.length} locked in
      </strong>
      <span aria-hidden="true" className="flex flex-wrap gap-0.5">
        {round.playerIds.map((id) =>
          answered.has(id) ? (
            <Fish key={id} size="sm" color={playerColor(view.players, id)} />
          ) : (
            <Fish key={id} size="sm" color="muted" variant="outline" />
          ),
        )}
      </span>
    </div>
  );
}

/** Exactly one round player has not answered, and it is not the viewer. */
function oneOtherPlayerLeft(round: Round, viewer: RoomView["viewer"]): boolean {
  const answered = new Set(round.answeredPlayerIds);
  const waiting = round.playerIds.filter((id) => !answered.has(id));
  return waiting.length === 1 && !(viewer.role === "player" && viewer.playerId === waiting[0]);
}

const PILL = "rounded-full px-2 text-xs font-bold whitespace-nowrap";

function ProgressList({ view, round }: { view: RoomView; round: Round }) {
  const players = new Map(view.players.map((p) => [p.playerId, p]));
  const answered = new Set(round.answeredPlayerIds);
  return (
    <ul aria-label="Answers in" className="flex flex-col gap-1">
      {round.playerIds.map((id) => {
        const player = players.get(id);
        return (
          <li key={id} className="flex justify-between gap-2">
            {player ? <PlayerName name={player.name} color={player.color} /> : <span>Unknown player</span>}
            {answered.has(id) ? (
              <span className={`${PILL} bg-teal-soft text-teal`}>locked in</span>
            ) : (
              <span className={`${PILL} border-[1.5px] border-rule text-ink-soft`}>thinking</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
