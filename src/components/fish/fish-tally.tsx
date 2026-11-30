import { Fish } from "./fish";
import type { FishColor } from "@/lib/game/fish-color";

const GROUP_SIZE = 5;
const LINE_HEIGHT_PX = 12;

export function FishTally({ count, color, cap = 10 }: { count: number; color: FishColor; cap?: number }) {
  const drawn = Math.max(0, Math.min(count, cap));
  const groups = Array.from({ length: Math.ceil(drawn / GROUP_SIZE) }, (_, g) =>
    Math.min(GROUP_SIZE, drawn - g * GROUP_SIZE),
  );

  return (
    <span aria-hidden="true" className="flex flex-wrap items-center gap-0.5" style={{ minHeight: LINE_HEIGHT_PX }}>
      {groups.map((size, g) => (
        <span key={g} className="relative inline-flex gap-px pr-0.5">
          {Array.from({ length: size }, (_, i) => (
            <Fish key={i} color={color} size="sm" />
          ))}
          {size === GROUP_SIZE && (
            <span
              data-slash=""
              className="absolute -left-0.5 -right-0.5 top-1/2"
              style={{ height: 2, background: "var(--red)", transform: "rotate(-12deg)" }}
            />
          )}
        </span>
      ))}
      {count > cap && (
        <span className="text-xs text-ink-soft" style={{ lineHeight: `${LINE_HEIGHT_PX}px` }}>
          +{count - cap}
        </span>
      )}
    </span>
  );
}
