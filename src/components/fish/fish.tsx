import type { CSSProperties } from "react";
import { fishColorVar, type FishColor } from "@/lib/game/fish-color";

type FishSize = "sm" | "md" | "lg";

const SIZES: Record<FishSize, { width: number; height: number }> = {
  sm: { width: 18, height: 9 },
  md: { width: 28, height: 14 },
  lg: { width: 40, height: 20 },
};

const OVERLAP_PX = 9;

export function Fish({
  color,
  variant = "solid",
  size = "md",
  flip = false,
  bob = false,
  className,
  style,
}: {
  color: FishColor | "muted";
  variant?: "solid" | "outline";
  size?: FishSize;
  flip?: boolean;
  bob?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  // The bob keyframes carry their own mirror, so a mirror class beside them would flip twice.
  const motion = bob ? (flip ? "motion-safe:animate-bobflip" : "motion-safe:animate-bob") : flip ? "-scale-x-100" : "";
  const classes = ["inline-block shrink-0 align-middle", motion, className].filter(Boolean).join(" ");

  return (
    <svg
      viewBox="0 0 28 14"
      {...SIZES[size]}
      aria-hidden="true"
      className={classes}
      style={{ color: color === "muted" ? "var(--ink-soft)" : fishColorVar(color), ...style }}
    >
      {variant === "solid" ? (
        <>
          <path d="M1 7 C 4 1.2, 14 0.4, 19.5 7 C 14 13.6, 4 12.8, 1 7 Z" fill="currentColor" />
          <path d="M18.5 7 L 27 1.5 L 25 7 L 27 12.5 Z" fill="currentColor" />
          <circle cx="6" cy="5.6" r="1.4" style={{ fill: "var(--eye)" }} />
        </>
      ) : (
        <>
          <path d="M1.5 7 C 4 1.8, 14 1, 19 7 C 14 13, 4 12.2, 1.5 7 Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path
            d="M19 7 L 26.5 2 L 24.6 7 L 26.5 12 Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M4.6 4.4 l2.4 2.4 M7 4.4 l-2.4 2.4" stroke="currentColor" strokeWidth="1.3" />
        </>
      )}
    </svg>
  );
}

export function FishSchool({ colors, max = 8 }: { colors: FishColor[]; max?: number }) {
  return (
    <span aria-hidden="true" className="flex max-w-full flex-wrap items-center">
      {colors.slice(0, max).map((color, index) => (
        <Fish key={index} color={color} style={index > 0 ? { marginLeft: -OVERLAP_PX } : undefined} />
      ))}
      {colors.length > max && <span className="ml-2 text-sm text-ink-soft">×{colors.length}</span>}
    </span>
  );
}
