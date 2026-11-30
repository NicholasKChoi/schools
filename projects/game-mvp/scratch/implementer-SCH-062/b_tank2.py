F = "src/components/room/lobby-tank.tsx"
T = "src/components/room/lobby-tank.test.tsx"
V = "npx vitest run " + T
P = r"lobby-tank\.test\.tsx:(\d+):\d+"
BREAKS = [
    ("51 list", F, ["<span\n            key={player.playerId}", "          </span>\n        );"], ["<li\n            key={player.playerId}", "          </li>\n        );"], V + ' -t "hidden from assistive"', P),
]
