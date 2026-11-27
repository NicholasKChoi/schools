"use client";

import type { RoomView } from "@/lib/game/types";
import { drinkLabel } from "./player-list";

const TWO_COLUMN_FROM = 16;
const COLUMN_GUTTER = "1.5rem";
const NO_WRAP = { whiteSpace: "nowrap", flexShrink: 0 } as const;

export function SummaryView({ view }: { view: RoomView }) {
  const myId = view.viewer.role === "player" ? view.viewer.playerId : null;
  const ranked = [...view.players].sort((a, b) => b.drinks - a.drinks);
  const columns = ranked.length >= TWO_COLUMN_FROM ? 2 : 1;
  return (
    <ul aria-label="Drinks per player" style={{ columnCount: columns, columnGap: COLUMN_GUTTER }}>
      {ranked.map((p) => (
        <li key={p.playerId} className="flex gap-2 break-inside-avoid">
          <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>
            {p.name}
          </span>
          {p.playerId === myId && (
            <span className="font-semibold" style={NO_WRAP}>
              you
            </span>
          )}
          <span className="ml-auto tabular-nums" style={NO_WRAP}>
            {drinkLabel(p.drinks)}
          </span>
        </li>
      ))}
    </ul>
  );
}
