"use client";

import { FishTally } from "@/components/fish/fish-tally";
import { playerColor } from "@/lib/game/fish-color";
import type { PlayerView, RoomView } from "@/lib/game/types";
import { PlayerName } from "./player-name";
import { drinkLabel } from "./player-list";
import { superlatives } from "./superlatives";

const TWO_COLUMN_FROM = 16;
const COLUMN_GUTTER = "1.5rem";
const ONE_COLUMN_CAP = 10;
const TWO_COLUMN_CAP = 6;
const NO_WRAP = { whiteSpace: "nowrap", flexShrink: 0 } as const;

function Superlative({ label }: { label: string | null }) {
  if (label === null) return null;
  return <span className="font-pencil text-red">{label}</span>;
}

function Row({
  player,
  label,
  isViewer,
  compact,
  color,
}: {
  player: PlayerView;
  label: string | null;
  isViewer: boolean;
  compact: boolean;
  color: PlayerView["color"];
}) {
  return (
    <li
      className={`grid break-inside-avoid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2.5 border-b border-rule ${
        compact ? "py-px text-sm leading-4" : "py-1.5"
      }`}
    >
      <span className="flex min-w-0 flex-wrap items-baseline gap-x-1.5">
        <PlayerName
          name={player.name}
          color={color}
          className="font-bold"
          style={{ minWidth: 0, overflowWrap: "anywhere" }}
        />
        {isViewer && (
          <span className="rounded-full border border-teal px-1.5 text-[11px] font-bold leading-4 text-teal" style={NO_WRAP}>
            you
          </span>
        )}
        {!compact && <Superlative label={label} />}
      </span>
      <span className="tabular-nums text-ink-soft" style={NO_WRAP}>
        {drinkLabel(player.drinks)}
      </span>
      <span className="col-span-2 flex flex-wrap items-center justify-between gap-x-2">
        <FishTally count={player.drinks} color={color} cap={compact ? TWO_COLUMN_CAP : ONE_COLUMN_CAP} />
        {compact && <Superlative label={label} />}
      </span>
    </li>
  );
}

export function SummaryView({ view }: { view: RoomView }) {
  const myId = view.viewer.role === "player" ? view.viewer.playerId : null;
  const ranked = [...view.players].sort((a, b) => b.drinks - a.drinks);
  const compact = ranked.length >= TWO_COLUMN_FROM;
  const { mostSchooled, teachersPet } = superlatives(view.players);
  const labelOf = (id: string) => (mostSchooled.has(id) ? "Most schooled" : teachersPet.has(id) ? "Teacher's pet" : null);

  return (
    <ul aria-label="Drinks per player" style={{ columnCount: compact ? 2 : 1, columnGap: COLUMN_GUTTER }}>
      {ranked.map((p) => (
        <Row
          key={p.playerId}
          player={p}
          label={labelOf(p.playerId)}
          isViewer={p.playerId === myId}
          compact={compact}
          color={playerColor(view.players, p.playerId)}
        />
      ))}
    </ul>
  );
}
