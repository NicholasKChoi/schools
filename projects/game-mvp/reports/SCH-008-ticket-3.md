# SCH-008 ticket re-spec (report 3)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-008-client-api-and-session-storage.md

## Summary

SCH-008 "Add client API wrappers and per-room session storage" is in the web-app component, Risk `standard`. The LOC estimate went from 150 to 160 because of the new error-body schema. It depends on SCH-004. This is Re-spec 1 and folds in spec-gate report 2:

- **Blocking gap (Scope).** The non-2xx error body is now checked with a small zod schema for `{ error: { code, message } }`. zod becomes `schemaLibrary` when SCH-004 merges, and the body is nested, so it is past the hand-written threshold.
  - `code` must be an own key of `ERROR_STATUS` from `src/lib/game/errors.ts`. The list is read at runtime, not hand-copied, and the check does not use `in`, so inherited names such as `"toString"` are rejected.
  - `message` must be a string.
  - Any other body gives `network_error` with status 0.
  - Scope now says that this extends the design's network_error rule. That covers the spec-gate note about the design extension, so the design is not edited.
- **Blocking gap (criterion 4).** Criterion 4 (respec 1) adds three not-the-shape cases: an unknown code (`not_a_real_code`), an inherited-property-name code, and a valid code with a non-string `message`. Each must resolve `network_error` with status 0.
- **Note: room-id encoding (criterion 2).** Criterion 2 (respec 1) adds a row that calls a wrapper with a room id holding a reserved path character. It asserts the id is encoded as one path segment.
- **Note: `server-only` alias (criterion 8).** Criterion 8 (respec 1) drops the clause that cannot be met about passing "without the `server-only` alias". The review-against-diff check stays.
- **Notes left as is.** The note on `window` being undefined was left as the gate accepted it.

## Checks

- Diagrams: none. It is a single-component change outside the core control loop.
- Lint: `ticket-lint.py --graph --spec origin/main` passes with exit 0 and no warnings. The first run flagged `src/lib/game/errors.ts` as missing at the base; it is now marked "(new in SCH-004)".
- Spec-gate items: not self-checked. The ticket is `standard`, so spec-gate runs on it.

## Open questions

None.

## Overlap

None with other tickets. SCH-012 consumes `fetchRoomState` and is unchanged.
