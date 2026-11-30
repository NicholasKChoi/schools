F = "src/components/room/lobby-tank.tsx"
T = "src/components/room/lobby-tank.test.tsx"
V = "npx vitest run " + T
P = r"lobby-tank\.test\.tsx:(\d+):\d+"
SL = "const drawn = players.slice(0, MAX_FISH);"
OV = "{players.length - MAX_FISH} more"
BREAKS = [
    ("27 row1 text (35)", F, "players.length > MAX_FISH &&", "players.length > 0 &&", V + ' -t "draws 1 players"', P),
    ("27 row1 count (34)", F, SL, "const drawn = players.slice(1, MAX_FISH);", V + ' -t "draws 1 players"', P),
    ("28 row20 text (35)", F, "players.length > MAX_FISH &&", "players.length >= MAX_FISH &&", V + ' -t "draws 20 players"', P),
    ("28 row20 count (34)", F, SL, "const drawn = players.slice(0, MAX_FISH - 1);", V + ' -t "draws 20 players"', P),
    ("29 row21 text", F, OV, "{players.length} more", V + ' -t "draws 21 players"', P),
    ("29 row21 count", F, SL, "const drawn = players.slice(0, MAX_FISH + 1);", V + ' -t "draws 21 players"', P),
    ("30 row26 text", F, OV, "{players.length} more", V + ' -t "draws 26 players"', P),
    ("30 row26 count", F, SL, "const drawn = players.slice(0, MAX_FISH - 1);", V + ' -t "draws 26 players"', P),
    ("34 count", F, SL, "const drawn = players.slice(0, MAX_FISH - 1);", V + ' -t "draws"', P),
    ("35 text", F, OV, "{players.length} more", V + ' -t "draws"', P),
    ("43 colors", F, "color={player.color}", "color={0}", V, P),
    ("49 aria-hidden", F, '      aria-hidden="true"\n      data-testid', '      data-testid', V + ' -t "hidden from assistive"', P),
    ("50 name", F, "<Fish\n", "{player.name}<Fish\n", V + ' -t "hidden from assistive"', P),
    ("51 list", F, "<span\n            key={player.playerId}", "<li\n            key={player.playerId}", V + ' -t "hidden from assistive"', P),
    ("51 list close", F, "          </span>\n        );", "          </li>\n        );", V + ' -t "hidden from assistive"', P),
    ("58 spots distinct", F, "  [30, 58],", "  [8, 18],", V + ' -t "seven-spot"', P),
    ("59 8th shares 1st", F, "const slot = (slots.get(player.playerId) ?? 0) % SPOTS.length;", "const slot = Math.min(slots.get(player.playerId) ?? 0, SPOTS.length - 1);", V + ' -t "seven-spot"', P),
    ("60 9th shares 2nd", F, "const slot = (slots.get(player.playerId) ?? 0) % SPOTS.length;", "const rawSlot = slots.get(player.playerId) ?? 0;\n        const slot = rawSlot < 8 ? rawSlot % SPOTS.length : 0;", V + ' -t "seven-spot"', P),
    ("69 first render drifts", F, "useState<ReadonlySet<string>>(new Set())", "useState<ReadonlySet<string>>(() => new Set(drawn.map((p) => p.playerId)))", V + ' -t "drifts in only"', P),
    ("72 rerender drifts", F, ["const drawn = players.slice(0, MAX_FISH);", 'arrivals.has(player.playerId) ? "motion-safe:animate-drift"'], ["const [renders] = useState({ n: 0 });\n  renders.n++;\n  const drawn = players.slice(0, MAX_FISH);", '(arrivals.has(player.playerId) || renders.n > 1) ? "motion-safe:animate-drift"'], V + ' -t "drifts in only"', P),
    ("75 every fish drifts", F, "arrivals.has(player.playerId) ?", "arrivals.size > 0 ?", V + ' -t "drifts in only"', P),
    ("78 nodes replaced", F, "key={player.playerId}", "key={`${player.playerId}-${players.length}`}", V + ' -t "drifts in only"', P),
    ("87 no drift", F, "arrivals.has(player.playerId) ?", "false ?", V + ' -t "removes a left"', P),
    ("91 others move", F, ["players.map", "x"][0:0] or "const slot = (slots.get(player.playerId) ?? 0) % SPOTS.length;", "const slot = drawn.indexOf(player) % SPOTS.length;", V + ' -t "removes a left"', P),
    ("111 line aria-hidden", F, '<p aria-hidden="true" className="min-h-6', '<p className="min-h-6', V + ' -t "starts on the first line"', P),
    ("120 interval 7s", F, "const ROTATE_MS = 8_000;", "const ROTATE_MS = 7_000;", V + ' -t "starts on the first line"', P),
    ("120 wrong cycle", F, "(current + 1) % LINES.length", "(current + 1) % (LINES.length - 1)", V + ' -t "starts on the first line"', P),
    ("136 ignores reduced", F, "      if (prefersReducedMotion()) return;\n", "", V + ' -t "stays on its first line"', P),
    ("144 reduces whenever matchMedia exists", F, 'return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;', 'return typeof window.matchMedia === "function";', V + ' -t "stays on its first line"', P),
    ("149 two timers", F, "    return () => clearInterval(interval);\n  }, []);", "    const extra = setInterval(() => {}, 1000);\n    return () => { clearInterval(interval); clearInterval(extra); };\n  }, []);", V + ' -t "no timer after unmount"', P),
    ("152 no cleanup", F, "    return () => clearInterval(interval);\n  }, []);", "  }, []);", V + ' -t "no timer after unmount"', P),
]
