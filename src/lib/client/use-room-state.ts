import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchRoomState,
  type ApiResult,
  type ClientErrorCode,
} from "@/lib/client/api";
import { POLL_INTERVAL_MS, ROUND_GRACE_MS } from "@/lib/game/limits";
import { useWakeLock } from "@/lib/client/use-wake-lock";
import type { RoomView, Session } from "@/lib/game/types";

export type RoomStateHook = {
  view: RoomView | null;
  error: ClientErrorCode | null;
  clockOffsetMs: number;
  applyView(v: RoomView): void;
  refresh(): void;
};

type Snapshot = Pick<RoomStateHook, "view" | "error" | "clockOffsetMs">;

type Poller = {
  applyView(v: RoomView): void;
  refresh(): void;
  dispose(): void;
};

const INITIAL: Snapshot = { view: null, error: null, clockOffsetMs: 0 };

/** Margin past the server's grace window, so the deadline poll arrives after the round can close. */
const DEADLINE_MARGIN_MS = 250;

const TERMINAL_CODES: ReadonlySet<ClientErrorCode> = new Set([
  "unauthorized",
  "room_not_found",
  "player_removed",
]);

function isVisible(): boolean {
  return document.visibilityState === "visible";
}

function startPoller(
  roomId: string,
  session: Session,
  publish: (s: Snapshot) => void,
): Poller {
  let snapshot = INITIAL;
  let disposed = false;
  let stopped = false;
  let lastSeq = 0;
  let appliedSeq = 0;
  let inFlight = false;
  let followUp = false;
  let interval: ReturnType<typeof setInterval> | null = null;
  let deadlineTimer: ReturnType<typeof setTimeout> | null = null;
  const spentDeadlines = new Set<string>();

  const active = () => !disposed && !stopped;

  function update(patch: Partial<Snapshot>) {
    snapshot = { ...snapshot, ...patch };
    publish(snapshot);
  }

  function start() {
    const seq = ++lastSeq;
    inFlight = true;
    void fetchRoomState(roomId, session).then((result) => settle(seq, result));
  }

  function request() {
    if (inFlight) followUp = true;
    else start();
  }

  function settle(seq: number, result: ApiResult<RoomView>) {
    if (disposed) return;
    inFlight = false;
    if (seq > appliedSeq) {
      appliedSeq = seq;
      if (result.ok) show(result.data);
      else if (TERMINAL_CODES.has(result.error.code)) stop(result.error.code);
      else update({ error: result.error.code });
    }
    if (followUp) {
      followUp = false;
      request();
    }
  }

  function show(v: RoomView) {
    update({ view: v, error: null, clockOffsetMs: v.serverNow - Date.now() });
    scheduleDeadline(v);
  }

  function clearDeadline() {
    if (deadlineTimer !== null) clearTimeout(deadlineTimer);
    deadlineTimer = null;
  }

  function scheduleDeadline(v: RoomView) {
    clearDeadline();
    if (v.phase !== "answering" || v.round === null) return;
    const key = `${v.round.index}:${v.round.deadline}`;
    if (spentDeadlines.has(key)) return;
    const fire = () => {
      deadlineTimer = null;
      spentDeadlines.add(key);
      if (isVisible()) request();
    };
    const due =
      v.round.deadline + ROUND_GRACE_MS + DEADLINE_MARGIN_MS - snapshot.clockOffsetMs;
    const delay = due - Date.now();
    if (delay <= 0) fire();
    else deadlineTimer = setTimeout(fire, delay);
  }

  function startInterval() {
    interval = setInterval(() => {
      if (!inFlight) start();
    }, POLL_INTERVAL_MS);
  }

  function stopInterval() {
    if (interval !== null) clearInterval(interval);
    interval = null;
  }

  function stop(code: ClientErrorCode) {
    stopped = true;
    followUp = false;
    stopInterval();
    clearDeadline();
    update({ error: code });
  }

  function onVisibilityChange() {
    if (!active()) return;
    if (!isVisible()) {
      stopInterval();
      return;
    }
    if (interval !== null) return;
    request();
    startInterval();
  }

  document.addEventListener("visibilitychange", onVisibilityChange);
  start();
  if (isVisible()) startInterval();

  return {
    applyView(v) {
      if (!active() || v.roomId !== roomId) return;
      appliedSeq = ++lastSeq;
      show(v);
    },
    refresh() {
      if (active()) request();
    },
    dispose() {
      disposed = true;
      stopInterval();
      clearDeadline();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    },
  };
}

export function useRoomState(roomId: string, session: Session): RoomStateHook {
  const { token } = session;
  const playerId = session.role === "player" ? session.playerId : null;
  const key = JSON.stringify([roomId, playerId, token]);
  const [state, setState] = useState({ key, snapshot: INITIAL });
  const pollerRef = useRef<Poller | null>(null);

  useEffect(() => {
    const credential: Session =
      playerId === null
        ? { role: "host", token }
        : { role: "player", playerId, token };
    const poller = startPoller(roomId, credential, (snapshot) =>
      setState({ key, snapshot }),
    );
    pollerRef.current = poller;
    return () => {
      poller.dispose();
      pollerRef.current = null;
    };
  }, [key, roomId, playerId, token]);

  const applyView = useCallback((v: RoomView) => pollerRef.current?.applyView(v), []);
  const refresh = useCallback(() => pollerRef.current?.refresh(), []);

  if (state.key !== key) setState({ key, snapshot: INITIAL });
  useWakeLock(state.key === key && state.snapshot.view?.phase === "answering");
  return { ...state.snapshot, applyView, refresh };
}
