"use client";

import { Fragment } from "react";
import { Fish, FishSchool } from "@/components/fish/fish";
import type { RoomStateHook } from "@/lib/client/use-room-state";
import { playerColor, type FishColor } from "@/lib/game/fish-color";
import type { PlayerView, RevealEntry, RoomView, Session } from "@/lib/game/types";
import { HostControls } from "./host-controls";
import { MergeSuggestions } from "./merge-suggestions";
import { PlayerName } from "./player-name";
import { HostReview, ReviewButton, SelectToggle, type Review } from "./review-controls";

type RevealViewProps = Pick<RoomStateHook, "applyView" | "refresh"> & {
  view: RoomView;
  roomId: string;
  session: Session;
};

function sameRun(a: RevealEntry, b: RevealEntry): boolean {
  if (a.rejected || b.rejected) return Boolean(a.rejected) && Boolean(b.rejected);
  if (a.answer === null || b.answer === null) return a.answer === b.answer;
  return a.group === b.group;
}

/** Splits entries into runs of neighbours that share a server-assigned group, or that all have no answer, or that are all rejected, keeping the server's order. */
function groupRuns(entries: RevealEntry[]): RevealEntry[][] {
  const runs: RevealEntry[][] = [];
  for (const entry of entries) {
    const last = runs.at(-1);
    if (last && sameRun(last[0], entry)) last.push(entry);
    else runs.push([entry]);
  }
  return runs;
}

function runHeading(run: RevealEntry[]): string {
  if (run[0].rejected) return "Rejected";
  if (run[0].answer === null) return "No answer";
  return run[0].heading ?? run[0].answer;
}

const CARD_STAGGER_MS = 80;
const STAMP_LAG_MS = 150;

type RunKind = "school" | "lone" | "none" | "rejected";

function runKind(run: RevealEntry[]): RunKind {
  const [first] = run;
  if (first.rejected) return "rejected";
  if (first.answer === null) return "none";
  return first.schooled ? "school" : "lone";
}

function Caption({ children }: { children: string }) {
  return <span className="font-pencil text-xl leading-none text-teal">{children}</span>;
}

function Stamp({ word, delayMs }: { word: string; delayMs: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex flex-none items-baseline gap-1 rounded-[10px_6px_12px_7px] border-[2.5px] border-red px-2 font-pencil text-xl font-bold tracking-wide text-red motion-safe:animate-stamp"
      style={{ transform: "rotate(-8deg)", animationDelay: `${delayMs}ms` }}
    >
      {word} <small className="text-[15px]">−1</small>
    </span>
  );
}

function HiddenSchooled() {
  return <strong className="sr-only">Schooled!</strong>;
}

function RejectButton({ entry, review }: { entry: RevealEntry; review: Review | null }) {
  if (!review || entry.answer === null) return null;
  return (
    <ReviewButton
      review={review}
      op={{ type: "reject", playerId: entry.playerId }}
      text="Reject"
      label={`Reject ${entry.name}'s answer`}
    />
  );
}

function Names({ run, review, players }: RunProps) {
  return (
    <p className="font-medium">
      {run.map((entry, i) => (
        <Fragment key={entry.playerId}>
          {i > 0 && " · "}
          <span className="inline-flex flex-wrap items-center gap-1">
            <PlayerName name={entry.name} color={playerColor(players, entry.playerId)} />
            <RejectButton entry={entry} review={review} />
          </span>
        </Fragment>
      ))}
    </p>
  );
}

function RejectedFish({ color }: { color: FishColor }) {
  return (
    <span className="relative inline-block">
      <Fish color={color} />
      <span
        aria-hidden="true"
        className="absolute inset-x-[-3px] top-1/2 h-[2.5px] rounded-sm bg-red"
        style={{ transform: "rotate(-14deg)" }}
      />
    </span>
  );
}

function RejectedSection({ run, review, players }: RunProps) {
  return (
    <section className="flex flex-col gap-1">
      <div className="flex min-h-[30px] items-center justify-between gap-2">
        <span className="flex flex-wrap items-center gap-1">
          {run.map((entry) => (
            <RejectedFish key={entry.playerId} color={playerColor(players, entry.playerId)} />
          ))}
        </span>
        <Caption>Disqualified by the host.</Caption>
      </div>
      <h3 className="text-lg font-bold">{runHeading(run)}</h3>
      <HiddenSchooled />
      <ul className="flex flex-col gap-1">
        {run.map((entry) => (
          <li key={entry.playerId} className="flex flex-wrap items-center gap-2">
            <PlayerName name={entry.name} color={playerColor(players, entry.playerId)} className="font-medium" />
            <del>{entry.answer}</del>
            {review && (
              <ReviewButton
                review={review}
                op={{ type: "unreject", playerId: entry.playerId }}
                text="Undo"
                label={`Undo rejecting ${entry.name}'s answer`}
              />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function SchooledSection({ run, review, players, stamp }: RunProps & { stamp: { word: string; delayMs: number } }) {
  const [first] = run;
  const heading = runHeading(run);
  const group = first.group;
  return (
    <section className="flex flex-col gap-1">
      <div className="flex min-h-[30px] items-center justify-between gap-2">
        <span className="min-w-0">
          <FishSchool colors={run.map((entry) => playerColor(players, entry.playerId))} />
        </span>
        <Stamp {...stamp} />
      </div>
      <h3 className="text-lg font-bold">{heading}</h3>
      <HiddenSchooled />
      {review && group !== null && (
        <div className="flex gap-2">
          <SelectToggle review={review} group={group} label={`Select ${heading}`} />
          {first.merged && (
            <ReviewButton
              review={review}
              op={{ type: "split", group }}
              text="Split"
              label={`Split ${heading}`}
            />
          )}
        </div>
      )}
      <Names run={run} review={review} players={players} />
    </section>
  );
}

function NoAnswerSection({ run, review, players }: RunProps) {
  return (
    <section className="flex flex-col gap-1">
      <div className="flex min-h-[30px] items-center justify-between gap-2">
        <Fish color="muted" variant="outline" style={{ transform: "rotate(180deg)" }} />
        <Caption>Floating.</Caption>
      </div>
      <h3 className="text-lg font-bold">{runHeading(run)}</h3>
      <HiddenSchooled />
      <Names run={run} review={review} players={players} />
    </section>
  );
}

function LoneAnswer({ run, review, players }: RunProps) {
  const [entry] = run;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex min-h-[30px] items-center justify-between gap-2">
        <Fish color={playerColor(players, entry.playerId)} flip bob />
        <Caption>Swam alone. Safe.</Caption>
      </div>
      <p className="flex flex-wrap items-center gap-2">
        <PlayerName name={entry.name} color={playerColor(players, entry.playerId)} className="font-medium" />
        <span>{entry.answer}</span>
        {review && entry.group !== null && (
          <SelectToggle review={review} group={entry.group} label={`Select ${entry.name}'s answer`} />
        )}
        <RejectButton entry={entry} review={review} />
      </p>
    </div>
  );
}

type RunProps = { run: RevealEntry[]; review: Review | null; players: PlayerView[] };

function EntryRun({ kind, stamp, ...props }: RunProps & { kind: RunKind; stamp: { word: string; delayMs: number } }) {
  if (kind === "rejected") return <RejectedSection {...props} />;
  if (kind === "school") return <SchooledSection {...props} stamp={stamp} />;
  if (kind === "none") return <NoAnswerSection {...props} />;
  return <LoneAnswer {...props} />;
}

function EntryList({ entries, review, players }: { entries: RevealEntry[]; review: Review | null; players: PlayerView[] }) {
  const runs = groupRuns(entries);
  const firstSchool = runs.findIndex((run) => runKind(run) === "school");
  // A card mid swim-in sits 26 px to the right, which would otherwise widen the page.
  return (
    <ol className="flex flex-col gap-2 overflow-x-clip">
      {runs.map((run, index) => {
        const delayMs = index * CARD_STAGGER_MS;
        const stamp = { word: index === firstSchool ? "SCHOOLED" : "SEE ME", delayMs: delayMs + STAMP_LAG_MS };
        return (
          <li
            key={run[0].playerId}
            className="relative rounded-lg border border-rule p-3 motion-safe:animate-swimin"
            style={{ animationDelay: `${delayMs}ms` }}
          >
            <EntryRun kind={runKind(run)} stamp={stamp} run={run} review={review} players={players} />
          </li>
        );
      })}
    </ol>
  );
}

export function RevealView(props: RevealViewProps) {
  const { view } = props;
  if (view.reveal === null) return null;
  const { entries, suggestions } = view.reveal;
  const isHost = view.viewer.role === "host";
  const viewer = view.viewer;
  const joinedLate =
    view.phase === "revealed" &&
    view.round !== null &&
    view.round.index < view.promptCount - 1 &&
    viewer.role === "player" &&
    !view.round.playerIds.includes(viewer.playerId);

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-2xl font-semibold">{view.round?.prompt}</h2>
      {isHost && view.phase === "revealed" && view.round !== null ? (
        <HostReview {...props} roundIndex={view.round.index}>
          {(review) => (
            <>
              <MergeSuggestions suggestions={suggestions} review={review} />
              <EntryList entries={entries} review={review} players={view.players} />
            </>
          )}
        </HostReview>
      ) : (
        <EntryList entries={entries} review={null} players={view.players} />
      )}
      {joinedLate && <p>You joined after this round started; you play from the next round.</p>}
      {view.phase === "revealed" &&
        (isHost ? <HostControls {...props} /> : <p>Waiting for the host</p>)}
    </section>
  );
}
