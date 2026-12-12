"use client";

import { useState } from "react";
import { advanceRoom, endGame, endRound, skipPrompt, type ApiResult } from "@/lib/client/api";
import { useMounted } from "@/lib/client/use-mounted";
import type { RoomStateHook } from "@/lib/client/use-room-state";
import { MIN_PLAYERS_TO_START } from "@/lib/game/limits";
import type { AdvanceRequest, EndRequest } from "@/lib/game/schemas";
import type { RoomView, Session } from "@/lib/game/types";
import { ConfirmAction } from "./confirm-action";

type From = AdvanceRequest["from"];
type EndFrom = EndRequest["from"];

type HostControlsProps = Pick<RoomStateHook, "applyView" | "refresh"> & {
  view: RoomView;
  roomId: string;
  session: Session;
};

const buttonClass =
  "rounded-lg bg-teal px-4 py-3 text-base font-semibold text-bg disabled:opacity-60";

function advanceFrom(view: RoomView): From | null {
  if (view.phase === "lobby") return { phase: "lobby", roundIndex: null };
  if (view.phase === "revealed" && view.round !== null) {
    return { phase: "revealed", roundIndex: view.round.index };
  }
  return null;
}

function endFrom(view: RoomView): EndFrom | null {
  if (view.round === null) return null;
  if (view.phase === "answering") return { phase: "answering", roundIndex: view.round.index };
  if (view.phase === "revealed" && view.round.index < view.promptCount - 1) {
    return { phase: "revealed", roundIndex: view.round.index };
  }
  return null;
}

function buttonLabel(view: RoomView, from: From): string {
  if (from.phase === "lobby") return "Start game";
  return from.roundIndex < view.promptCount - 1 ? "Next prompt" : "End game";
}

export function HostControls(props: HostControlsProps) {
  const { view } = props;
  if (view.viewer.role !== "host") return null;
  const advance = advanceFrom(view);
  const end = endFrom(view);
  if (advance === null && end === null) return null;
  const skipIndex = view.phase === "answering" ? view.round?.index ?? null : null;
  return (
    <ControlPanel
      key={`${view.phase}:${view.round?.index ?? null}`}
      {...props}
      advance={advance}
      end={end}
      skipIndex={skipIndex}
    />
  );
}

function ControlPanel({
  view,
  advance,
  end,
  skipIndex,
  roomId,
  session,
  applyView,
  refresh,
}: HostControlsProps & { advance: From | null; end: EndFrom | null; skipIndex: number | null }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mounted = useMounted();

  const tooFewPlayers =
    advance?.phase === "lobby" && view.players.length < MIN_PLAYERS_TO_START;

  async function send(request: () => Promise<ApiResult<RoomView>>) {
    setBusy(true);
    setError(null);
    const result = await request();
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
      <div className="flex flex-wrap gap-2">
        {advance !== null && (
          <button
            type="button"
            onClick={() => !tooFewPlayers && send(() => advanceRoom(roomId, session, { from: advance }))}
            disabled={busy || tooFewPlayers}
            className={buttonClass}
          >
            {buttonLabel(view, advance)}
          </button>
        )}
        {skipIndex !== null && (
          <>
            <button
              type="button"
              onClick={() => send(() => skipPrompt(roomId, session, { roundIndex: skipIndex }))}
              disabled={busy}
              className={buttonClass}
            >
              Skip prompt
            </button>
            <ConfirmAction
              label="Pencils down"
              confirmLabel="Yes, pencils down"
              cancelLabel="Never mind"
              disabled={busy}
              onConfirm={() => send(() => endRound(roomId, session, { roundIndex: skipIndex }))}
              className={buttonClass}
            />
          </>
        )}
        {end !== null && (
          <ConfirmAction
            label={end.phase === "answering" ? "End game" : "End game early"}
            confirmLabel="Yes, end it"
            cancelLabel="Never mind"
            disabled={busy}
            onConfirm={() => send(() => endGame(roomId, session, { from: end }))}
            className={buttonClass}
          />
        )}
      </div>
      {tooFewPlayers && (
        <p className="text-sm">
          Waiting for at least {MIN_PLAYERS_TO_START} players to join. A school of one is just a fish.
        </p>
      )}
      {error !== null && (
        <p role="alert" className="text-sm text-red">
          {error}
        </p>
      )}
    </div>
  );
}
