"use client";

import type { RoomStateHook } from "@/lib/client/use-room-state";
import type { RevealEntry, RoomView, Session } from "@/lib/game/types";
import { HostControls } from "./host-controls";

type RevealViewProps = Pick<RoomStateHook, "applyView" | "refresh"> & {
  view: RoomView;
  roomId: string;
  session: Session;
};

function sameRun(a: RevealEntry, b: RevealEntry): boolean {
  if (a.answer === null || b.answer === null) return a.answer === b.answer;
  return a.group === b.group;
}

/** Splits entries into runs of neighbours that share a server-assigned group, or that all have no answer, keeping the server's order. */
function groupRuns(entries: RevealEntry[]): RevealEntry[][] {
  const runs: RevealEntry[][] = [];
  for (const entry of entries) {
    const last = runs.at(-1);
    if (last && sameRun(last[0], entry)) last.push(entry);
    else runs.push([entry]);
  }
  return runs;
}

export function RevealView(props: RevealViewProps) {
  const { view } = props;
  if (view.reveal === null) return null;

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-2xl font-semibold">{view.round?.prompt}</h2>
      <ol className="flex flex-col gap-2">
        {groupRuns(view.reveal.entries).map((run) => (
          <li
            key={run[0].playerId}
            className="rounded-lg border border-zinc-300 p-2 dark:border-zinc-700"
          >
            {run[0].schooled ? (
              <section className="flex flex-col gap-1">
                <h3 className="text-lg font-bold">
                  {run[0].answer === null
                    ? "No answer"
                    : (run[0].heading ?? run[0].answer)}
                </h3>
                {run[0].phrase !== undefined && (
                  <p className="text-sm italic text-zinc-600 dark:text-zinc-400">
                    {run[0].phrase}
                  </p>
                )}
                <strong>Schooled!</strong>
                <ul className="flex flex-wrap gap-2">
                  {run.map((entry) => (
                    <li key={entry.playerId} className="font-medium">
                      {entry.name}
                    </li>
                  ))}
                </ul>
              </section>
            ) : (
              <ul className="flex flex-col gap-1">
                {run.map((entry) => (
                  <li key={entry.playerId} className="flex flex-wrap gap-2">
                    <span className="font-medium">{entry.name}</span>
                    <span>{entry.answer}</span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
      {view.phase === "revealed" &&
        (view.viewer.role === "host" ? (
          <HostControls {...props} />
        ) : (
          <p>Waiting for the host</p>
        ))}
    </section>
  );
}
