# SCH-059 acceptance-test 4

Branch sch-059-fish-components, tip 0f01295161fb173a6676955bf4292fca1a76459f.

## Tests written

None. `e2e/look-home.spec.ts` (added by the diff) already covers the three e2e criteria (one-line header with the fish inside the h1 row, fits both themes, the fish animates with no preference and is still under reduce). I judged it complete against them and added nothing, so there is no commit. Tip unchanged.

## Run

- `npx playwright install chromium` (acceptanceSetup) ran; port 3100 was free beforehand.
- `npx playwright test e2e/look-home.spec.ts`: 12 passed (harness booted its own dev server).
- `npm run lint`, `npm run typecheck`: clean. `vitest run src/components/fish src/app/page.test.tsx`: 3 files, 30 tests passed.

## Mutation checks

All run in the `mutate-sch-059` scratch (provisioned with `npm ci` and `npx playwright install chromium` through run.sh), each reset with `git checkout -- .` and `git diff --exit-code` before the next.

| Break | Item checked | Failing assertion |
|-------|--------------|-------------------|
| `src/components/fish/fish.tsx` class `inline-block` replaced by `block` | "header fish sits beside the Schools text on one line": h1 one-line height | `light h1 height`, expected <= 37, received 50 |
| `fish.tsx` `align-middle` replaced by `align-[-30px]` (fish drops below the row) | same test, h1 height (a taller line box) | `light h1 height`, expected <= 37, received 58 |
| `src/app/page.tsx` h1 `whitespace-nowrap` and fish `ml-[400px]` | same test, fish right within h1 | `light fish right`, expected <= 359, received 578.6 |
| `page.tsx` fish `className="relative -top-8"` (layout unchanged) | same test, fish top within h1 | `light fish top`, expected >= 31, received 12.5 |
| `page.tsx` fish `className="relative top-8"` | same test, fish bottom within h1 | `light fish bottom`, expected <= 69, received 90.3 |
| `page.tsx` drop `bob` from the header fish | "header fish bobs ...": running animation with no preference | `toBeGreaterThan(0)`, received 0 |
| `fish.tsx` `motion-safe:animate-bob` replaced by plain `animate-bob` (the rejected alternative) | "header fish bobs ...": still under reduce; and the "fits ... still under reduced motion" test | NOT failed: both still pass, because the `globals.css` reduced-motion backstop (`animation: none !important`) stops the fish anyway |
| the plain `animate-bob` break plus `src/app/globals.css:117` backstop replaced by `animation-duration: 2s` | "header fish bobs ...": still under reduce | `expect(running).toBe(0)`, received 1 |

The plain-`animate-bob` break alone cannot be observed in the browser, so the e2e "still under reduce" assertion is only failable when both layers are broken (last row). The `motion-safe:` prefix itself is pinned by the implementer's unit test in `fish.test.tsx`, which I did not mutate (outside this gate's scope). The dark-scheme iteration of the one-line test was not independently failed: no break I could make differs between light and dark (the row breaks fail on the light pass first).

Task checkout record (`tree-record.sh`) before and after: status listing empty both times, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times; they match. The scratch was removed with `checkout.sh remove`.

## Failures

None.

## Criteria not expressible

None for the e2e criteria. The `motion-safe:`-only requirement cannot fail in the browser given the global backstop (see above); it rests on the unit test.

## Verdict
verdict: PASS
tip: 0f01295161fb173a6676955bf4292fca1a76459f
