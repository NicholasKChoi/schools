# SCH-075 spec gate, round 2

Checked at origin/main. ticket-lint printed no errors or warnings. Read `schemas.ts`, `limits.ts`, `session.ts`, `session.test.ts` neighbours, `use-room-state.imports.test.ts`, `eslint.config.mjs`, the M6 design, and INVARIANTS.md.

## Notes

- Scope grounding holds: `PromptSchema` is private today and `CreateRoomRequestSchema.prompts` is the inline `z.array(PromptSchema).min(1).max(MAX_PROMPTS)`. `schemas.ts` and `limits.ts` are in the eslint shared-module file list, and the `normalizeName` table sits at `schemas.test.ts` ~248. No test pins the export set of either file; the limits imports in tests are by name.
- Contracts match design/M6.md. Invariants are untouched (no server code, no render). No `criticalPaths` are set, so `standard` risk is right. The LOC estimate is under 400.
- Criterion 50 says "ties by name" without a comparison rule. The design says the same, so it is not a gap. The implementer should use a plain code-unit compare and the test should use ASCII names.
- Read of `{v:1, packs:<non-array>}` is covered by `SavedPacksFileSchema` failing, which gives `[]`. Adding one row to the read table would pin it.

## Spec gaps

- Acceptance criteria 46 - "a test fails if the folding is not shared with `normalizeName`" cannot be met by a test, because no input distinguishes a shared helper from a copy; only a reviewer reading the diff can confirm it, which is a gap at standard risk for runnable code. An implementer would guess what such a test looks like. Fix: keep the shared-helper wording in Scope and replace the criterion's last clause with an observable parity rule: for every input in a table that includes padded, multi-space, tab and newline, fullwidth (`ＢＯＢ`) and ligature (`ﬁsh`) cases and fits both limits, `normalizePackName(x)` and `normalizeName(x)` return equal `name` and `nameKey`. Keep the separate rows for the 30-char limit and for a name that is over `NAME_MAX_LEN` but under `SAVED_PACK_NAME_MAX_LEN` (accepted by `normalizePackName`, null from `normalizeName`). [mechanical]

## Verdict

verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=1
