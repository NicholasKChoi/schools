F = "src/components/room/round-view.tsx"
T = "src/components/room/room-rejoin.test.tsx"
BREAKS = [
    ("76 slip", F, "</strong>. No take-backs.", "</strong>. No takebacks.", "npx vitest run " + T, r"room-rejoin\.test\.tsx:(\d+):\d+"),
    ("76 answer outside element", F, "Locked in: <strong className=\"font-bold\">{round.myAnswer}</strong>. No take-backs.", "Locked in: {round.myAnswer}. No take-backs.", "npx vitest run " + T, r"room-rejoin\.test\.tsx:(\d+):\d+"),
]
