"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";

const TICK_MS = 1000;

type CountdownProps = {
  /** Epoch ms on the server clock. */
  deadline: number;
  /** Server time minus client time. */
  clockOffsetMs: number;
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

function DeadlineCountdown({ deadline, clockOffsetMs, onExpire }: CountdownProps) {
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

  return (
    <p role="timer" className="text-3xl font-semibold tabular-nums">
      {seconds}
    </p>
  );
}
