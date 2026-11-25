"use client";

import { useEffect, useRef, useState } from "react";
import { advanceRoom } from "@/lib/client/api";
import type { RoomStateHook } from "@/lib/client/use-room-state";
import { MIN_PLAYERS_TO_START } from "@/lib/game/limits";
import type { AdvanceRequest } from "@/lib/game/schemas";
import type { RoomView, Session } from "@/lib/game/types";

type From = AdvanceRequest["from"];

type HostControlsProps = Pick<RoomStateHook, "applyView" | "refresh"> & {
  view: RoomView;
  roomId: string;
  session: Session;
};

function advanceFrom(view: RoomView): From | null {
  if (view.viewer.role !== "host") return null;
  if (view.phase === "lobby") return { phase: "lobby", roundIndex: null };
  if (view.phase === "revealed" && view.round !== null) {
    return { phase: "revealed", roundIndex: view.round.index };
  }
  return null;
}

function buttonLabel(view: RoomView, from: From): string {
  if (from.phase === "lobby") return "Start game";
  return from.roundIndex < view.promptCount - 1 ? "Next prompt" : "End game";
}

export function HostControls(props: HostControlsProps) {
  const from = advanceFrom(props.view);
  if (from === null) return null;
  return <AdvanceButton key={`${from.phase}:${from.roundIndex}`} {...props} from={from} />;
}

function AdvanceButton({
  view,
  from,
  roomId,
  session,
  applyView,
  refresh,
}: HostControlsProps & { from: From }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const tooFewPlayers =
    from.phase === "lobby" && view.players.length < MIN_PLAYERS_TO_START;

  async function advance() {
    if (busy || tooFewPlayers) return;
    setBusy(true);
    setError(null);
    const result = await advanceRoom(roomId, session, { from });
    if (!mounted.current) {
      if (result.ok || result.error.code === "stale_state") refresh();
      return;
    }
    if (result.ok) {
      applyView(result.data);
      return;
    }
    setBusy(false);
    if (result.error.code === "stale_state") refresh();
    else setError(result.error.message);
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={advance}
        disabled={busy || tooFewPlayers}
        className="rounded-lg bg-zinc-900 px-4 py-3 text-base font-semibold text-white disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {buttonLabel(view, from)}
      </button>
      {tooFewPlayers && (
        <p className="text-sm">
          Waiting for at least {MIN_PLAYERS_TO_START} players to join.
        </p>
      )}
      {error !== null && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
