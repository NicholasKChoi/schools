import type { CSSProperties } from "react";
import { fishColorVar, type FishColor } from "@/lib/game/fish-color";

type PlayerNameProps = {
  name: string;
  color: FishColor;
  className?: string;
  style?: CSSProperties;
};

export function PlayerName({ name, color, className, style }: PlayerNameProps) {
  return (
    <span className={className} style={{ ...style, color: fishColorVar(color) }}>
      {name}
    </span>
  );
}
