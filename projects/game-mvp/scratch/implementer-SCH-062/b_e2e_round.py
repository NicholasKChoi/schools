TANK = "src/components/room/lobby-tank.tsx"
CD = "src/components/room/countdown.tsx"
RV = "src/components/room/round-view.tsx"
CSS = "src/app/globals.css"
SPEC = "look-lobby-round.spec.ts"
PAT = r"at [^\n]*look-lobby-round\.spec\.ts:(\d+):\d+"


def E(name):
    return f'npx playwright test e2e/{SPEC} -g "{name}" --reporter=line'


T4 = E("the rotating line advances")
R1 = E("the round fits both themes")
R2 = E("the water bar sits")
R3 = E("three bubbles are displayed")
PULSE = "const pulsing = urgent && seconds > 0;"
URG = "const urgent = seconds <= URGENT_SECONDS;"
BUB = "absolute bottom-px hidden size-[5px] rounded-full border-[1.5px] border-paper motion-safe:block motion-safe:animate-bub"
BREAKS = [
    ("132 interval 60 s", TANK, "const ROTATE_MS = 8_000;", "const ROTATE_MS = 60_000;", T4, PAT),
    ("162 no timer role", CD, 'role="timer"\n', 'data-role="timer"\n', R1, PAT),
    ("182 kicker", RV, " of {view.promptCount} · No conferring.", " of {view.promptCount}.", R1, PAT),
    ("183 count", RV, "{locked} of {round.playerIds.length} locked in", "{locked + 1} of {round.playerIds.length} locked in", R1, PAT),
    ("197 red equals water", CSS, "--red: #ff9d92;", "--red: #6cc8c0;", R2, PAT),
    ("201 bar beside number", CD, '<div className="flex flex-col gap-2">', '<div className="flex flex-row items-center gap-2">', R2, PAT),
    ("202 number off", CD, "Math.ceil(remainingMs / 1000)", "(Math.ceil(remainingMs / 1000) - 10)", R2, PAT),
    ("203 always red", CD, 'urgent ? "bg-red" : "bg-water"', '"bg-red"', R2, PAT),
    ("204 always pulsing", CD, PULSE, "const pulsing = true;", R2, PAT),
    ("206 never shows 1-5", CD, "        {seconds}\n      </p>", "        {Math.max(seconds, 6)}\n      </p>", R2, PAT),
    ("207 urgent only at 0", CD, "const URGENT_SECONDS = 5;", "const URGENT_SECONDS = 0;", R2, PAT),
    ("208 never pulses", CD, PULSE, "const pulsing = false;", R2, PAT),
    ("214 never reaches 0", CD, "return Math.max(0, Math.ceil(remainingMs / 1000));", "return Math.max(1, Math.ceil(remainingMs / 1000));", R2, PAT),
    ("215 calm at 0", CD, URG, "const urgent = seconds <= URGENT_SECONDS && seconds > 0;", R2, PAT),
    ("216 pulse at 0", CD, PULSE, "const pulsing = urgent;", R2, PAT),
    ("217 time-up text", RV, "Time&apos;s up. Pencils down.", "Time&apos;s up.", R2, PAT),
    ("227 two bubbles", CD, "[20, 46, 70]", "[20, 46]", R3, PAT),
    ("228 bubbles hidden", CD, BUB, BUB.replace(" motion-safe:block", ""), R3, PAT),
    ("230 bubbles still", CD, BUB, BUB.replace(" motion-safe:animate-bub", ""), R3, PAT),
    ("233 bubbles shown under reduce", CD, BUB, BUB.replace("hidden ", "").replace(" motion-safe:block", " block"), R3, PAT),
]
