# SCH-064 acceptance-test report 9

Branch sch-064-chalkboard-fonts, tip 52f4365351f4fd17fc3a049d45d6e718ef04e85b, task checkout reused.

## Tests written

None. The diff already adds `e2e/look-fonts.spec.ts` and edits `e2e/look-home.spec.ts`. Together they cover
the e2e criteria: face variables set on `<html>`, loaded generated first entry for h1 and body with no
`Fallback` family and `Chalkboard SE` kept, the three woff2 families with weights {400,700}, {400,700},
{600,700}, swap, no `local(`, same-origin fetches, and no Google font host request. The `RootLayout`
unit test (`src/app/layout-fonts.test.tsx`) is also in the diff. Nothing is left uncovered through the
browser boundary, so I committed nothing.

## Run

`npx playwright install chromium` ran through run.sh (acceptanceSetup). Then I ran
`e2e/look-fonts.spec.ts`, `look-home.spec.ts`, `look-report-card.spec.ts`, `look-lobby-round.spec.ts`
and `look-copy.spec.ts` against the harness's own dev server on port 3100. Result: 31 passed, 0 failed.
This includes the report card one-screen-fit specs with the faces loaded.

## Mutation checks

None run. I added and changed no test, row, or assertion, so there is no unit of mine to check. The
implementer's mutation record covers the spec files it added or edited, and review checked it. The
task checkout was not edited, so no scratch checkout or tree-record was needed.

## Failures

None.

## Criteria not expressible in this harness

`npm ci` success, the `package.json` devDependency pins, and `npm run build` are not e2e-observable. I
did not run them.

## Verdict

verdict: PASS
tip: 52f4365351f4fd17fc3a049d45d6e718ef04e85b
