# SCH-075 re-spec 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-075-saved-pack-storage.md

Changes (the [mechanical] gap from SCH-075-spec-gate-2.md, plus the two optional notes):
- The `normalizePackName` criterion no longer says "a test fails if the folding is not shared". It now has a parity rule, tagged (respec 1). For every input in a table that fits both limits, `normalizePackName` and `normalizeName` return equal `name` and `nameKey`. The table includes padded, multi-space, tab, newline, fullwidth (`ＢＯＢ`) and ligature (`ﬁsh`) inputs. The separate rows stay: exactly 30 characters is accepted, 31 and blank give null, and a name over `NAME_MAX_LEN` (20) but within 30 is accepted by `normalizePackName` and null from `normalizeName`.
- The Scope shared-helper wording is unchanged.
- Scope now pins the tie-break as a plain code-unit comparison, with ASCII names in the test.
- Scope and the `readSavedPacks` criterion now add a `{v:1, packs:<non-array>}` row to the read table, which gives `[]`.
- Appended `## Re-spec 1 - 2026-12-01`.

ticket-lint with --graph and --spec printed no errors or warnings. Diagrams: none. Open questions: 0. No overlap with other tickets.

verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-075-saved-pack-storage.md
risk: standard
questions: 0
