TANK = "src/components/room/lobby-tank.tsx"
VIEW = "src/components/room/lobby-view.tsx"
SPEC = "look-lobby-round.spec.ts"
PAT = r"at [^\n]*look-lobby-round\.spec\.ts:(\d+):\d+"


def E(name):
    return f'npx playwright test e2e/{SPEC} -g "{name}" --reporter=line'


T1 = E("the tank stays 96 px")
T2 = E("the host's lobby fits")
T3 = E("a fish bobs")
T4 = E("the rotating line advances")
T5 = E("under reduced motion the line is still")
SL = "const drawn = players.slice(0, MAX_FISH);"
HOSTTANK = "<RoomLink roomId={roomId} />\n          <LobbyTank players={view.players} />"
DATA = 'data-testid="lobby-tank"'
RM = "      if (prefersReducedMotion()) return;\n"
BREAKS = [
    ("40 heading", VIEW, "Class is in session.</h2>", "Class is in recess.</h2>", T5, PAT),
    ("62 one fish", TANK, SL, "const drawn = players.slice(1, MAX_FISH);", T1, PAT),
    ("63 height", TANK, "relative h-24 max-w-full", "relative h-28 max-w-full", T1, PAT),
    ("67 cap 19", TANK, "const MAX_FISH = 20;", "const MAX_FISH = 19;", T1, PAT),
    ("68 no more at 20", TANK, "players.length > MAX_FISH &&", "players.length >= MAX_FISH &&", T1, PAT),
    ("69 height at 20", TANK, DATA, DATA + " style={{ height: players.length >= 20 ? 112 : undefined }}", T1, PAT),
    ("72 overflow total", TANK, "{players.length - MAX_FISH} more", "{players.length} more", T1, PAT),
    ("73 uncapped", TANK, SL, "const drawn = players.slice(0);", T1, PAT),
    ("74 height over 20", TANK, DATA, DATA + " style={{ height: players.length > 20 ? 112 : undefined }}", T1, PAT),
    ("87 host heading", VIEW, "You are hosting this room", "You host this room", T2, PAT),
    ("88 host no tank", VIEW, HOSTTANK, "<RoomLink roomId={roomId} />", T2, PAT),
    ("89 host line", VIEW, HOSTTANK, HOSTTANK + "\n          <LobbyRotatingLine />", T2, PAT),
    ("90 host height", TANK, DATA, DATA + " style={{ height: players.length === 3 ? 112 : undefined }}", T2, PAT),
    ("102 one fish", TANK, SL, "const drawn = players.slice(1, MAX_FISH);", T3, PAT),
    ("103 no bob", TANK, "              bob\n", "", T3, PAT),
    ("112 new fish never drawn", TANK, SL, "const drawn = players.slice(0, 1);", T3, PAT),
    ("115 no drift", TANK, "arrivals.has(player.playerId) ?", "false ?", T3, PAT),
    ("115 every fish drifts", TANK, "arrivals.has(player.playerId) ?", "arrivals.size > 0 ?", T3, PAT),
    ("117 poll restarts drift", TANK, [SL, "key={player.playerId}"], ["const [renders] = useState({ n: 0 });\n  renders.n++;\n  " + SL, "key={`${player.playerId}-${renders.n}`}"], T3, PAT),
    ("129 starts on second line", TANK, "const [index, setIndex] = useState(0);", "const [index, setIndex] = useState(1);", T4, PAT),
    ("132 interval 9 s", TANK, "const ROTATE_MS = 8_000;", "const ROTATE_MS = 9_000;", T4, PAT),
    ("134 cycle of two", TANK, "(current + 1) % LINES.length", "(current + 1) % 2", T4, PAT),
    ("138 ignores reduced motion", TANK, RM, "", T4, PAT),
    ("150 ignores reduced motion", TANK, RM, "", T5, PAT),
]
