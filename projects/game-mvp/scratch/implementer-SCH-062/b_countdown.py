F = "src/components/room/countdown.tsx"
T = "src/components/room/countdown.test.tsx"
V = "npx vitest run " + T
P = r"countdown\.test\.tsx:(\d+):\d+"
FILL = "return Math.min(1, Math.max(0, seconds / totalSeconds));"
BREAKS = [
    ("120 mid", F, FILL, "return Math.min(1, Math.max(0, seconds / (totalSeconds + 1)));", V + ' -t "fills a mid value"', P),
    ("120 over", F, FILL, "return Math.max(0, seconds / totalSeconds);", V + ' -t "more seconds left"', P),
    ("120 zero left", F, FILL, "return Math.min(1, Math.max(0.1, seconds / totalSeconds));", V + ' -t "no seconds left"', P),
    ("120 total 0", F, "if (!(totalSeconds > 0)) return 0;", "if (!(totalSeconds >= 0)) return 0;", V + ' -t "a total of 0"', P),
    ("120 missing", F, "if (!(totalSeconds > 0)) return 0;", "if (totalSeconds === 0) return 0;", V + ' -t "a missing total"', P),
    ("130 urgent<5", F, "seconds <= URGENT_SECONDS", "seconds < URGENT_SECONDS", V + ' -t "is urgent and pulsing"', P),
    ("130 urgent<=6", F, "seconds <= URGENT_SECONDS", "seconds <= URGENT_SECONDS + 1", V + ' -t "is urgent and pulsing"', P),
    ("130 calm at 0", F, "const urgent = seconds <= URGENT_SECONDS;", "const urgent = seconds <= URGENT_SECONDS && seconds > 0;", V + ' -t "is urgent and pulsing"', P),
    ("130 pulse at 0", F, "const pulsing = urgent && seconds > 0;", "const pulsing = urgent;", V + ' -t "is urgent and pulsing"', P),
    ("144 timer text", F, "        {seconds}\n      </p>", "        {seconds}s\n      </p>", V + ' -t "keeps the timer"', P),
    ("146 bubbles", F, "[20, 46, 70]", "[20, 46]", V + ' -t "keeps the timer"', P),
    ("147 hidden", F, "absolute bottom-px hidden size", "absolute bottom-px size", V + ' -t "keeps the timer"', P),
]
