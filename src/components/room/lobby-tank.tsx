"use client";

import { useEffect, useState } from "react";
import type { PlayerView } from "@/lib/game/types";
import { Fish } from "@/components/fish/fish";

const MAX_FISH = 20;
const ROTATE_MS = 8_000;

/**
 * Left and top, in percent of the tank. A fish keeps the spot it first took (its index in the players list
 * then), so a player leaving never moves the fish after them.
 */
const SPOTS: ReadonlyArray<readonly [number, number]> = [
  [8, 18],
  [52, 50],
  [30, 58],
  [70, 16],
  [16, 54],
  [78, 46],
  [44, 22],
];
const FLIPPED_SPOT = 3;

const LINES = ["Still filling up.", "Everyone is here that is coming.", "The host is stalling. Probably."];

export function LobbyTank({ players }: { players: PlayerView[] }) {
  const drawn = players.slice(0, MAX_FISH);
  const [slots, setSlots] = useState(() => new Map(drawn.map((p, index) => [p.playerId, index])));
  const [arrivals, setArrivals] = useState<ReadonlySet<string>>(new Set());
  const fresh = drawn.flatMap((p, index) => (slots.has(p.playerId) ? [] : [{ id: p.playerId, index }]));
  if (fresh.length > 0) {
    setSlots(new Map([...slots, ...fresh.map(({ id, index }) => [id, index] as const)]));
    setArrivals(new Set([...arrivals, ...fresh.map(({ id }) => id)]));
  }

  return (
    <div
      aria-hidden="true"
      data-testid="lobby-tank"
      className="relative h-24 max-w-full flex-none overflow-hidden rounded-2xl border-[1.5px] border-rule bg-linear-to-b from-water-2 to-[color-mix(in_srgb,var(--water)_35%,var(--paper))]"
    >
      {drawn.map((player) => {
        const slot = (slots.get(player.playerId) ?? 0) % SPOTS.length;
        const spot = SPOTS[slot];
        return (
          <span
            key={player.playerId}
            className={`absolute ${arrivals.has(player.playerId) ? "motion-safe:animate-drift" : ""}`}
            style={{ left: `${spot[0]}%`, top: `${spot[1]}%` }}
          >
            <Fish
              color={player.color}
              bob
              flip={slot === FLIPPED_SPOT}
              style={{ animationDelay: `${((slot * 0.37) % 1.2).toFixed(2)}s` }}
            />
          </span>
        );
      })}
      {players.length > MAX_FISH && (
        <span className="absolute right-2 top-1 text-sm text-ink-soft">+{players.length - MAX_FISH} more</span>
      )}
      <div className="absolute inset-x-0 bottom-0 h-2.5 bg-[color-mix(in_srgb,var(--f5)_30%,var(--paper))]" />
    </div>
  );
}

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function LobbyRotatingLine() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      if (prefersReducedMotion()) return;
      setIndex((current) => (current + 1) % LINES.length);
    }, ROTATE_MS);
    return () => clearInterval(interval);
  }, []);

  return (
    <p aria-hidden="true" className="min-h-6 font-pencil text-[19px] text-teal">
      {LINES[index]}
    </p>
  );
}
