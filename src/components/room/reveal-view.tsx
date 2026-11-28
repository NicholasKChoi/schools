"use client";

import type { RoomStateHook } from "@/lib/client/use-room-state";
import type { RevealEntry, RoomView, Session } from "@/lib/game/types";
import { HostControls } from "./host-controls";
import { MergeSuggestions } from "./merge-suggestions";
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

function Phrase({ entry }: { entry: RevealEntry }) {
  if (entry.phrase === undefined) return null;
  return <p className="text-sm italic text-zinc-600 dark:text-zinc-400">{entry.phrase}</p>;
}

function runHeading(run: RevealEntry[]): string {
  if (run[0].rejected) return "Rejected";
  if (run[0].answer === null) return "No answer";
  return run[0].heading ?? run[0].answer;
}

function RejectedSection({ run, review }: { run: RevealEntry[]; review: Review | null }) {
  return (
    <section className="flex flex-col gap-1">
      <h3 className="text-lg font-bold">{runHeading(run)}</h3>
      <Phrase entry={run[0]} />
      <strong>Schooled!</strong>
      <ul className="flex flex-col gap-1">
        {run.map((entry) => (
          <li key={entry.playerId} className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{entry.name}</span>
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

function SchooledSection({ run, review }: { run: RevealEntry[]; review: Review | null }) {
  const [first] = run;
  const heading = runHeading(run);
  const group = first.answer === null ? null : first.group;
  return (
    <section className="flex flex-col gap-1">
      <h3 className="text-lg font-bold">{heading}</h3>
      <Phrase entry={first} />
      <strong>Schooled!</strong>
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
      <ul className="flex flex-wrap gap-2">
        {run.map((entry) => (
          <li key={entry.playerId} className="flex items-center gap-2 font-medium">
            <span>{entry.name}</span>
            <RejectButton entry={entry} review={review} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function UnschooledRow({ run, review }: { run: RevealEntry[]; review: Review | null }) {
  return (
    <ul className="flex flex-col gap-1">
      {run.map((entry) => (
        <li key={entry.playerId} className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{entry.name}</span>
          <span>{entry.answer}</span>
          {review && entry.group !== null && (
            <SelectToggle review={review} group={entry.group} label={`Select ${entry.name}'s answer`} />
          )}
          <RejectButton entry={entry} review={review} />
        </li>
      ))}
    </ul>
  );
}

function EntryRun({ run, review }: { run: RevealEntry[]; review: Review | null }) {
  if (run[0].rejected) return <RejectedSection run={run} review={review} />;
  if (run[0].schooled) return <SchooledSection run={run} review={review} />;
  return <UnschooledRow run={run} review={review} />;
}

function EntryList({ entries, review }: { entries: RevealEntry[]; review: Review | null }) {
  return (
    <ol className="flex flex-col gap-2">
      {groupRuns(entries).map((run) => (
        <li
          key={run[0].playerId}
          className="rounded-lg border border-zinc-300 p-2 dark:border-zinc-700"
        >
          <EntryRun run={run} review={review} />
        </li>
      ))}
    </ol>
  );
}

export function RevealView(props: RevealViewProps) {
  const { view } = props;
  if (view.reveal === null) return null;
  const { entries, suggestions } = view.reveal;
  const isHost = view.viewer.role === "host";

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-2xl font-semibold">{view.round?.prompt}</h2>
      {isHost && view.phase === "revealed" && view.round !== null ? (
        <HostReview {...props} roundIndex={view.round.index}>
          {(review) => (
            <>
              <MergeSuggestions suggestions={suggestions} review={review} />
              <EntryList entries={entries} review={review} />
            </>
          )}
        </HostReview>
      ) : (
        <EntryList entries={entries} review={null} />
      )}
      {view.phase === "revealed" &&
        (isHost ? <HostControls {...props} /> : <p>Waiting for the host</p>)}
    </section>
  );
}
