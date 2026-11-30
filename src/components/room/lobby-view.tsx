"use client";

import { useState } from "react";
import type { RoomStateHook } from "@/lib/client/use-room-state";
import type { RoomView, Session } from "@/lib/game/types";
import { HostControls } from "./host-controls";
import { LobbyRotatingLine, LobbyTank } from "./lobby-tank";
import { PlayerList } from "./player-list";

type LobbyViewProps = Pick<RoomStateHook, "applyView" | "refresh"> & {
  view: RoomView;
  roomId: string;
  session: Session;
};

export function LobbyView(props: LobbyViewProps) {
  const { view, roomId } = props;
  const isHost = view.viewer.role === "host";
  return (
    <section className="flex flex-col gap-4">
      {isHost ? (
        <>
          <h2 className="text-2xl font-semibold">You are hosting this room</h2>
          <RoomLink roomId={roomId} />
          <LobbyTank players={view.players} />
        </>
      ) : (
        <>
          <h2 className="text-2xl font-semibold">Class is in session.</h2>
          <p>Waiting for the host to start.</p>
          <LobbyTank players={view.players} />
          <LobbyRotatingLine />
        </>
      )}
      <p>
        {view.players.length} {view.players.length === 1 ? "player" : "players"}
      </p>
      <PlayerList {...props} />
      <p>
        {view.promptCount} {view.promptCount === 1 ? "prompt" : "prompts"}
      </p>
      {isHost && <HostControls {...props} />}
    </section>
  );
}

function RoomLink({ roomId }: { roomId: string }) {
  const link = `${window.location.origin}/r/${roomId}`;
  const [copyFailed, setCopyFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopyFailed(false);
      setCopied(true);
    } catch {
      setCopied(false);
      setCopyFailed(true);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">Room link</p>
      <code className="break-all select-all rounded-lg border border-rule p-2">
        {link}
      </code>
      <button
        type="button"
        onClick={copy}
        className="self-start rounded-lg border border-rule px-3 py-2 text-sm font-medium"
      >
        Copy
      </button>
      {copied && <p role="status">Copied</p>}
      {copyFailed && (
        <p role="status">Could not copy. Select the link and copy it by hand.</p>
      )}
    </div>
  );
}
