# SCH-039 spec gate (report 3)

**Verdict: READY**

ticket-lint printed no errors or warnings. Code read at `origin/main`.

All three gaps from report 2 are closed:

1. Store tie. The spec now joins through the UI and asserts the lobby. In `src/components/room/room-screen.tsx` a fresh browser shows `JoinForm` for any well-formed id. Only the join POST and the state poll read the store, so a missing room shows `JoinForm`'s error and never reaches `LobbyView`. `PlayerList` renders `p.name`, so the lobby assertion on the joined name is observable. The mutation criterion (join a well-formed id the create call did not return) can fail on the post-join assertion.
2. Env blanking. The criterion now has an observable check: a run with the four store variables set in the shell. `reuseExistingServer: false` is required. `storeEnv()` in `src/lib/store/index.ts` uses `||`, so empty strings count as unset, as the ticket says.
3. Unverified assumptions now list Playwright's env merge, Next's `.env*` loading, the dev lock, `next dev` sharing the `globalThis` store, and the browser install.

Other items checked and fine:

- Files in Scope exist at base: `vitest.config.mts` (uses `configDefaults.exclude` plus `.claude/**`), `src/lib/store/index.ts`, `CreateRoomRequestSchema` (`password`, `timerSeconds`, `prompts`), `JoinRoomRequestSchema` (`password`, `name`), `lobby-view.tsx`, `join-form`, and the README Development section.
- `package.json` has no Playwright dependency, and the new script name fits the existing `redis-test:*` style.
- `.gitignore` has no Playwright outputs yet, so adding them is correct.
- Docs: the README's "Open http://localhost:3000" (line 14), "Run the unit tests with `npm test`" (line 16) and the Room store paragraph stay true, as the ticket says. No other doc names a browser harness.
- Tests: no unit test pins `package.json` scripts, `.gitignore` or a port. The Vitest exclude covers the default include of `*.spec.ts`.
- Risk `standard` is right: no `src/**` change and `criticalPaths` is empty. There is no hotspot section for a standard ticket.
- Input validation: the spec builds a fixed body; no input is added at a trust boundary.
- On merge: the fields are `;`-separated REPO.md items, which the manager applies.
- No rule exceptions and no overlap with other open tickets.

## Notes (non-blocking)

- The criterion "result unchanged from the base (same set of Vitest files)" is a property check, not a pinned count. Keep it that way.
- Chromium in WSL or CI may need `--with-deps`, which Scope already documents.
