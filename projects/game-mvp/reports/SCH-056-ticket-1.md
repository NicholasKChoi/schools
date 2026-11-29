# SCH-056 ticket report 1

No ticket written. Verdict NEEDS_DESIGN.

## Why

- Launch Type was Chore, Milestone none. The Scope (rewrite owner-visible copy: loading, error, join, round,
  submit, reveal, report card, lobby, countdown, confirm labels) changes what users see, and it edits
  pre-existing exact-string test assertions. Both break the Chore definition, so the author rules force a
  different Type.
- Bug does not fit: today's copy is not wrong behavior, it is a new tone.
- Feature needs a milestone, and a Milestone `none` ticket that adds new behavior has no Type that fits. The
  author rules say to report it for owner planning instead of writing it.
- The item also adds new visible behavior beyond rewording (for example a "4 of 6 locked in" progress line,
  "Locked in: X. No take-backs."), which the discovery report says needs the round and reveal screens
  reworked, and a README tone guide (a Docs change).
- Size is likely well over one chunk: copy across about a dozen components plus server messages in
  src/lib, plus every exact-string unit and e2e test.

## Suggested way forward

- Plan it as a small milestone (for example "voice pass") from the agreed mockup
  (discovery/flair-2026-11-28-1.mockup.html). Split it by screen group: (1) loading, error and join lines;
  (2) round and submit copy; (3) reveal, report card, lobby, countdown; (4) confirm-button labels. Add a
  Docs ticket for the README tone guide: one pun per screen, none on the round screen or destructive
  controls, never mention drinking outright. Error codes stay unchanged, and each ticket updates its
  exact-string tests.
- Alternative: if the owner accepts a Chore with a narrower Scope (no visible change), there is nothing
  left to do, so this is not offered.

No files were written other than this report. No checkouts were made.

## Verdict
verdict: NEEDS_DESIGN
