# SCH-011 spec gate (report 4)

Verdict: READY

ticket-lint (graph, spec, origin/main): no errors, no warnings.
Read at origin/main plus the SCH-004 and SCH-008 ticket texts and design/M1.md (neither dependency is integrated; zod and the client wrappers are not on main yet).

Both gaps from report 2 are closed:
- Risk is now `high`, with the order-of-operations rationale in Scope.
- The client-safe criterion now rests on `npm run build` and the node-environment test with no `server-only` stub, not on a reviewer reading the diff.

## Checks

- Grounded scope: `src/app/page.tsx` (starter, `next/image`, `next.svg` and `vercel.svg`), `src/app/layout.tsx` (title "Create Next App", `Geist` and `Geist_Mono` from `next/font/google`, `LayoutProps<"/">`) and the five `public/*.svg` files exist at base. A search of `src` and `README.md` finds svg references only in `page.tsx`. The new files are marked new. `vitest.config.mts` uses the jsdom default with `vite-tsconfig-paths`. `@testing-library/react` is installed; `user-event` is not, and the ticket says to use `fireEvent`.
- Contracts: `parseAnswerLines` signature, the answer-line rules, the UI table rows (initial state, add/remove, inline errors, submit, keyboard), `TIMER_OPTIONS`, `DEFAULT_TIMER_SECONDS`, `MAX_PROMPTS`, `ANSWER_MAX_LEN`, the `initialPrompts` extension point, `CreateRoomResponse`, and `saveSession`/`createRoom`/`ApiResult` (`ok: false` with `error.code` and `error.message`, `network_error`) all match design/M1.md and SCH-008.
- Item 16 (high risk): each hotspot has a failing-test criterion.
  - Validate before any request: criterion 4.
  - `saveSession` before push, with a call-order assertion: criterion 5.
  - One request in flight: criterion 6.
  - Payload built through the parser and schema, no extra key: criterion 2.
  - No session saved and no push on failure: criterion 6.
- Item 14: no other open ticket rewrites `page.tsx`, `layout.tsx`, or the form. Items 3, 4, 5, 6, 7, 8, 9, 11, 12, 15, and 17 pass. Item 12: the form uses the SCH-004 schema and adds no hand-rolled validator. Item 11: README does not describe the home page. Existing tests: only `harness-fixture.test.tsx`, which is unrelated.

## Notes (non-blocking)

- Criterion 2 says the `createRoom` argument "equals the typed password, timer, and prompts", but `CreateRoomRequestSchema` trims password and prompt text. The ticket does not say whether the form sends the built request or `safeParse(...).data`. The implementer should send the parsed data. Pick test inputs whose expected values hold either way, or state the expectation as "the schema's output".
- The timer `<select>` yields a string; the request needs the number from `TIMER_OPTIONS`. The schema check catches this, so no ticket change is needed.
- The success response is `{ ok: true, data: { roomId, hostToken } }` per `ApiResult`. Criterion 5's "ok: true with a roomId and hostToken" is read from `data`.
- The TASK-GRAPH row for SCH-011 shows an empty Component column in the earlier read; it now shows `web-app`.
- SCH-004 and SCH-008 are still `needs_spec` in the graph. The build cannot start until they integrate, as Depends-on states.
