F = "src/components/room/lobby-view.tsx"
T = "src/components/room/lobby-view.test.tsx"
V = "npx vitest run " + T
P = r"lobby-view\.test\.tsx:(\d+):\d+"
HOSTTANK = "<RoomLink roomId={roomId} />\n          <LobbyTank players={view.players} />"
BREAKS = [
    ("63 heading", F, "Class is in session.</h2>", "Class is in recess.</h2>", V + ' -t "shows a player viewer"', P),
    ("64 status period", F, "<p>Waiting for the host to start.</p>", "<p>Waiting for the host to start</p>", V + ' -t "shows a player viewer"', P),
    ("78 host status", F, HOSTTANK, HOSTTANK + "\n          <p>Waiting for the host to start.</p>", V + ' -t "shows a host viewer"', P),
    ("79 host heading", F, HOSTTANK, HOSTTANK + "\n          <h3>Class is in session.</h3>", V + ' -t "shows a host viewer"', P),
    ("80 host line (80)", F, HOSTTANK, HOSTTANK + "\n          <LobbyRotatingLine />", V + ' -t "shows a host viewer"', P),
    ("95 order line before tank", F, "<LobbyTank players={view.players} />\n          <LobbyRotatingLine />", "<LobbyRotatingLine />\n          <LobbyTank players={view.players} />", V + ' -t "shows a guest the heading"', P),
    ("95 order status before heading", F, '<h2 className="text-2xl font-semibold">Class is in session.</h2>\n          <p>Waiting for the host to start.</p>', '<p>Waiting for the host to start.</p>\n          <h2 className="text-2xl font-semibold">Class is in session.</h2>', V + ' -t "shows a guest the heading"', P),
    ("112 tank before link", F, HOSTTANK, "<LobbyTank players={view.players} />\n          <RoomLink roomId={roomId} />", V + ' -t "shows the host the tank"', P),
    ("113 tank after count", F, [HOSTTANK, "      <PlayerList {...props} />"], ["<RoomLink roomId={roomId} />", "      {isHost && <LobbyTank players={view.players} />}\n      <PlayerList {...props} />"], V + ' -t "shows the host the tank"', P),
    ("114 host line", F, HOSTTANK, HOSTTANK + "\n          <LobbyRotatingLine />", V + ' -t "shows the host the tank"', P),
]
