"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { clearSession, loadSession } from "@/lib/client/session";
import { useRoomState } from "@/lib/client/use-room-state";
import { ROOM_ID_PATTERN } from "@/lib/game/limits";
import type { RoomView, Session } from "@/lib/game/types";
import { LoadingStatus } from "@/components/fish/bubble-loader";
import { HowToPlay } from "@/components/how-to-play";
import { JoinForm } from "./join-form";
import { LobbyView } from "./lobby-view";
import { PlayerList } from "./player-list";
import { RevealView } from "./reveal-view";
import { RoundView } from "./round-view";
import { SummaryView } from "./summary-view";

type Gate =
  | { kind: "loading" }
  | { kind: "join"; removed: boolean }
  | { kind: "active"; session: Session }
  | { kind: "gone" };

type TerminalCode = "unauthorized" | "room_not_found" | "player_removed";

export const LOADING_LABEL = "Finding the tank…";

const linkClass = "font-medium underline";
const REPORT_CARD_ID = "report-card-heading";

function NotFound() {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-2xl font-semibold">No such room. Check the link, or the person who sent it.</h2>
      <Link href="/" className={linkClass}>
        Back to the home page
      </Link>
    </section>
  );
}

function Loading() {
  return <LoadingStatus label={LOADING_LABEL} />;
}

export function RoomScreen({ roomId: rawRoomId }: { roomId: string }) {
  const roomId = rawRoomId.toLowerCase();
  if (!ROOM_ID_PATTERN.test(roomId)) return <NotFound />;
  return <RoomGate key={roomId} roomId={roomId} />;
}

function RoomGate({ roomId }: { roomId: string }) {
  const [gate, setGate] = useState<Gate>({ kind: "loading" });

  useEffect(() => {
    const session = loadSession(roomId);
    // localStorage exists only in the browser, so reading it during render would not match the server HTML.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setGate(session === null ? { kind: "join", removed: false } : { kind: "active", session });
  }, [roomId]);

  const onTerminal = useCallback((code: TerminalCode) => {
    if (code === "room_not_found") setGate({ kind: "gone" });
    else setGate({ kind: "join", removed: code === "player_removed" });
  }, []);

  switch (gate.kind) {
    case "loading":
      return <Loading />;
    case "gone":
      return <NotFound />;
    case "join":
      return (
        <div className="flex flex-col gap-4">
          {gate.removed && (
            <p role="status" className="font-medium">
              The host removed you from this room. Hall pass revoked. You can join again with a new name.
            </p>
          )}
          <JoinForm
            roomId={roomId}
            onJoined={(session) => setGate({ kind: "active", session })}
          />
          <HowToPlay />
        </div>
      );
    case "active":
      return (
        <div className="flex flex-col gap-4">
          <ActiveRoom roomId={roomId} session={gate.session} onTerminal={onTerminal} />
          <HowToPlay />
        </div>
      );
  }
}

function ActiveRoom({
  roomId,
  session,
  onTerminal,
}: {
  roomId: string;
  session: Session;
  onTerminal(code: TerminalCode): void;
}) {
  const { view, error, clockOffsetMs, applyView, refresh } = useRoomState(roomId, session);
  const terminal =
    error === "unauthorized" || error === "room_not_found" || error === "player_removed"
      ? error
      : null;

  useEffect(() => {
    if (terminal === null) return;
    clearSession(roomId);
    onTerminal(terminal);
  }, [terminal, roomId, onTerminal]);

  if (terminal !== null) return null;
  if (view === null) {
    return error === null ? <Loading /> : <Reconnecting />;
  }

  const props = { view, roomId, session, applyView, refresh, clockOffsetMs };
  return (
    <div className="flex flex-col gap-4">
      {error !== null && <Reconnecting />}
      <PhaseView {...props} />
    </div>
  );
}

function Reconnecting() {
  return <p role="status">Lost you for a second. Looking.</p>;
}

type PhaseViewProps = {
  view: RoomView;
  roomId: string;
  session: Session;
  clockOffsetMs: number;
  applyView(v: RoomView): void;
  refresh(): void;
};

function PhaseView(props: PhaseViewProps) {
  switch (props.view.phase) {
    case "lobby":
      return <LobbyView {...props} />;
    case "answering":
      return (
        <div className="flex flex-col gap-4">
          <RoundView {...props} />
          <PlayerList {...props} />
        </div>
      );
    case "revealed":
      return (
        <div className="flex flex-col gap-4">
          <RevealView {...props} />
          <PlayerList {...props} />
        </div>
      );
    case "ended":
      return (
        <div className="flex flex-col gap-4">
          <section aria-labelledby={REPORT_CARD_ID} className="flex flex-col gap-1">
            <h2 id={REPORT_CARD_ID} className="text-xl">
              Report card
            </h2>
            <p className="font-pencil text-lg leading-5 text-ink-soft">Class dismissed.</p>
            <SummaryView view={props.view} />
            <p className="font-pencil text-lg leading-5 text-teal">Water is also a beverage.</p>
            <Link href="/" className={linkClass}>
              Start a new term
            </Link>
          </section>
          <RevealView {...props} />
        </div>
      );
  }
}
