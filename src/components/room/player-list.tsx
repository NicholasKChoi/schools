"use client";

import { useState } from "react";
import { removePlayer, type ClientErrorCode } from "@/lib/client/api";
import { useMounted } from "@/lib/client/use-mounted";
import type { RoomStateHook } from "@/lib/client/use-room-state";
import type { RoomView, Session } from "@/lib/game/types";
import { ConfirmAction } from "./confirm-action";
import { PlayerName } from "./player-name";

export const drinkLabel = (drinks: number) => `${drinks} ${drinks === 1 ? "drink" : "drinks"}`;

const REFRESH_WITHOUT_ERROR: ReadonlySet<ClientErrorCode> = new Set(["stale_state", "game_ended", "player_not_found"]);

type PlayerListProps = Pick<RoomStateHook, "applyView" | "refresh"> & {
  view: RoomView;
  roomId: string;
  session: Session;
};

export function PlayerList({ view, roomId, session, applyView, refresh }: PlayerListProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mounted = useMounted();
  const myId = view.viewer.role === "player" ? view.viewer.playerId : null;
  const showDrinks = view.phase !== "lobby";
  const canRemove = view.viewer.role === "host" && view.phase !== "ended";

  async function remove(playerId: string) {
    setBusy(true);
    setError(null);
    const result = await removePlayer(roomId, session, { playerId });
    if (!mounted.current) {
      if (result.ok || REFRESH_WITHOUT_ERROR.has(result.error.code)) refresh();
      return;
    }
    setBusy(false);
    if (result.ok) applyView(result.data);
    else if (REFRESH_WITHOUT_ERROR.has(result.error.code)) refresh();
    else setError(result.error.message);
  }

  return (
    <div className="flex flex-col gap-2">
      <ul aria-label="Players" className="flex flex-col gap-1">
        {view.players.map((p) => (
          <li key={p.playerId} className="flex items-center gap-2">
            <PlayerName name={p.name} color={p.color} />
            {p.playerId === myId && <span className="font-semibold">you</span>}
            {showDrinks && <span className="ml-auto tabular-nums">{drinkLabel(p.drinks)}</span>}
            {canRemove && (
              <span className={showDrinks ? undefined : "ml-auto"}>
                <ConfirmAction
                  label="Remove"
                  subject={p.name}
                  confirmLabel="Remove them"
                  cancelLabel="Never mind"
                  disabled={busy}
                  onConfirm={() => remove(p.playerId)}
                  className="rounded-lg border border-rule px-3 py-1 text-sm font-medium disabled:opacity-60"
                />
              </span>
            )}
          </li>
        ))}
      </ul>
      {error !== null && (
        <p role="alert" className="text-sm text-red">
          {error}
        </p>
      )}
    </div>
  );
}
