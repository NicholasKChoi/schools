F = "src/components/room/round-view.tsx"
T = "src/components/room/round-view.test.tsx"
V = "npx vitest run " + T
P = r"round-view\.test\.tsx:(\d+):\d+"
SLIP = "No take-backs.</p>"
OTHER = "return waiting.length === 1 && !(viewer.role === \"player\" && viewer.playerId === waiting[0]);"
FISHROW = "{round.playerIds.map((id) =>\n          answered.has(id) ? ("
BREAKS = [
    ("152 kicker", F, " of {view.promptCount} · No conferring.", " of {view.promptCount}.", V + ' -t "has no answer form"', P),
    ("196 slip", F, "</strong>. No take-backs.", "</strong>. No takebacks.", V + ' -t "player in the round"', P),
    ("228 slip", F, "</strong>. No take-backs.", "</strong>. No takebacks.", V + ' -t "Submit click sends"', P),
    ("499 timer", F, "deadline={round.deadline}", "deadline={round.deadline + 1000}", V + ' -t "passes the room"', P),
    ("500 total hard-coded", F, "totalSeconds={view.timerSeconds}", "totalSeconds={60}", V + ' -t "passes the room"', P),
    ("500 total from deadline", F, "totalSeconds={view.timerSeconds}", "totalSeconds={Math.ceil((round.deadline - Date.now()) / 1000)}", V + ' -t "passes the room"', P),
    ("513 count answered list", F, "const locked = round.playerIds.filter((id) => answered.has(id)).length;", "const locked = answered.size;", V + ' -t "counts only round players"', P),
    ("523 row visible", F, '<span aria-hidden="true" className="flex flex-wrap gap-0.5">', '<span className="flex flex-wrap gap-0.5">', V + ' -t "draws one fish"', P),
    ("528 row follows view.players", F, "{round.playerIds.map((id) =>\n          answered.has(id) ? (", "{view.players.map((p) => p.playerId).map((id) =>\n          answered.has(id) ? (", V + ' -t "draws one fish"', P),
    ("529 unanswered not outline", F, 'color="muted" variant="outline"', 'color="muted"', V + ' -t "draws one fish"', P),
    ("529 unanswered same color", F, 'color="muted" variant="outline"', 'color={playerColor(view.players, id)} variant="outline"', V + ' -t "draws one fish"', P),
    ("530 answered muted", F, '<Fish key={id} size="sm" color={playerColor(view.players, id)} />', '<Fish key={id} size="sm" color="muted" />', V + ' -t "draws one fish"', P),
    ("531 ghost unanswered", F, "answered.has(id) ? (\n            <Fish key={id} size=\"sm\"", "answered.has(id) && view.players.some((p) => p.playerId === id) ? (\n            <Fish key={id} size=\"sm\"", V + ' -t "draws one fish"', P),
    ("532 fallback 0", F, "color={playerColor(view.players, id)} />", "color={view.players.find((p) => p.playerId === id)?.color ?? 0} />", V + ' -t "draws one fish"', P),
    ("538 hint never", F, "{oneOtherPlayerLeft(round, viewer) &&", "{false &&", V + ' -t "shows the hint to a host"', P),
    ("541 two thinking", F, "waiting.length === 1 &&", "waiting.length >= 1 &&", V + ' -t "shows the hint to a host"', P),
    ("543 none thinking", F, "waiting.length === 1 &&", "waiting.length <= 1 &&", V + ' -t "shows the hint to a host"', P),
    ("545 counts answered list", F, OTHER, "return round.playerIds.length - round.answeredPlayerIds.length === 1;", V + ' -t "shows the hint to a host"', P),
    ("551 hint to the one left", F, OTHER, "return waiting.length === 1;", V + ' -t "hides the hint from"', P),
    ("554 hint hidden from players", F, OTHER, 'return waiting.length === 1 && viewer.role !== "player";', V + ' -t "hides the hint from"', P),
    ("561 hint missing", F, "{oneOtherPlayerLeft(round, viewer) &&", "{false &&", V + ' -t "shows no answer text"', P),
    ("562 answer in pill", F, ">locked in</span>", ">locked in {round.myAnswer}</span>", V + ' -t "shows no answer text"', P),
    ("pills locked in", F, ">locked in</span>", ">answered</span>", V, P),
    ("pills thinking", F, ">thinking</span>", ">waiting</span>", V, P),
]
