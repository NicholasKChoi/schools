"use client";

import type { RoomView } from "@/lib/game/types";
import { drinkLabel } from "./player-list";

const TWO_COLUMN_FROM = 16;

export function SummaryView({ view }: { view: RoomView }) {
  const myId = view.viewer.role === "player" ? view.viewer.playerId : null;
  const ranked = [...view.players].sort((a, b) => b.drinks - a.drinks);
  const columns = ranked.length >= TWO_COLUMN_FROM ? 2 : 1;
  return (
    <ul aria-label="Drinks per player" className="gap-1" style={{ columnCount: columns }}>
      {ranked.map((p) => (
        <li key={p.playerId} className="flex gap-2 break-inside-avoid">
          <span>{p.name}</span>
          {p.playerId === myId && <span className="font-semibold">you</span>}
          <span className="ml-auto tabular-nums">{drinkLabel(p.drinks)}</span>
        </li>
      ))}
    </ul>
  );
}
