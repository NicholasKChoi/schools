"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";

const TICK_MS = 1000;
const URGENT_SECONDS = 5;
const BUBBLE_LEFT_PERCENT = [20, 46, 70];

type CountdownProps = {
  /** Epoch ms on the server clock. */
  deadline: number;
  /** Server time minus client time. */
  clockOffsetMs: number;
  /** The round's full length, the bar's 100%. */
  totalSeconds: number;
  /** Called once per deadline, at the first tick at or after it (at once when mounted past it). */
  onExpire?: () => void;
};

function secondsLeft(deadline: number, clockOffsetMs: number): number {
  const remainingMs = deadline - (Date.now() + clockOffsetMs);
  return Math.max(0, Math.ceil(remainingMs / 1000));
}

export function Countdown(props: CountdownProps) {
  return <DeadlineCountdown key={props.deadline} {...props} />;
}

function fillFraction(seconds: number, totalSeconds: number): number {
  if (!(totalSeconds > 0)) return 0;
  return Math.min(1, Math.max(0, seconds / totalSeconds));
}

function DeadlineCountdown({ deadline, clockOffsetMs, totalSeconds, onExpire }: CountdownProps) {
  const [seconds, setSeconds] = useState(() => secondsLeft(deadline, clockOffsetMs));
  const reported = useRef(false);

  const read = useEffectEvent(() => secondsLeft(deadline, clockOffsetMs));
  const expire = useEffectEvent(() => {
    if (reported.current) return;
    reported.current = true;
    onExpire?.();
  });

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    const tick = () => {
      const left = read();
      setSeconds(left);
      if (left > 0) return;
      clearInterval(interval);
      expire();
    };
    tick();
    if (!reported.current) interval = setInterval(tick, TICK_MS);
    return () => clearInterval(interval);
  }, []);

  const urgent = seconds <= URGENT_SECONDS;
  const pulsing = urgent && seconds > 0;

  return (
    <div className="flex flex-col gap-2">
      <p
        role="timer"
        className={`w-fit font-body text-[34px] leading-none font-bold tabular-nums ${
          pulsing ? "text-red motion-safe:animate-pulse" : ""
        }`}
      >
        {seconds}
      </p>
      <div
        aria-hidden="true"
        className="relative h-3.5 overflow-hidden rounded-full border-[1.5px] border-rule bg-paper-2"
      >
        <div
          data-state={urgent ? "urgent" : "calm"}
          className={`absolute inset-0 origin-left motion-safe:transition-transform motion-safe:duration-1000 motion-safe:ease-linear ${
            urgent ? "bg-red" : "bg-water"
          }`}
          style={{ transform: `scaleX(${fillFraction(seconds, totalSeconds)})` }}
        />
        {BUBBLE_LEFT_PERCENT.map((left, index) => (
          <span
            key={left}
            className="absolute bottom-px hidden size-[5px] rounded-full border-[1.5px] border-paper motion-safe:block motion-safe:animate-bub"
            style={{ left: `${left}%`, animationDelay: `${index}s` }}
          />
        ))}
      </div>
    </div>
  );
}
