"use client";

import type { RoomView } from "@/lib/game/types";

export const drinkLabel = (drinks: number) => `${drinks} ${drinks === 1 ? "drink" : "drinks"}`;

export function PlayerList({ view }: { view: RoomView }) {
  const myId = view.viewer.role === "player" ? view.viewer.playerId : null;
  const showDrinks = view.phase !== "lobby";
  return (
    <ul aria-label="Players" className="flex flex-col gap-1">
      {view.players.map((p) => (
        <li key={p.playerId} className="flex gap-2">
          <span>{p.name}</span>
          {p.playerId === myId && <span className="font-semibold">you</span>}
          {showDrinks && <span className="ml-auto tabular-nums">{drinkLabel(p.drinks)}</span>}
        </li>
      ))}
    </ul>
  );
}
