PAT = r"at [^\n]*look-lobby-round\.spec\.ts:(\d+):\d+"
BREAKS = [
    ("197 red equals water", "src/app/globals.css", "--red: #ff9d92;", "--red: #6cc8c0;", 'npx playwright test e2e/look-lobby-round.spec.ts -g "the water bar sits" --reporter=line', PAT),
]
