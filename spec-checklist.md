# Spec-review checklist

The review gate holds every diff to this list in addition to INVARIANTS.md. Group by area; each
item is something a reviewer can confirm or refute from the diff. An area or item with a `Paths:`
line applies only to diffs touching those globs.

## Contracts

- [ ] Field, API, and metric names match the Key surfaces section of CONTEXT.md exactly.

## Scope

- [ ] Nothing listed under Out of scope in CONTEXT.md or the project's PROJECT.md is implemented.
- [ ] No open question from PROJECT.md is answered with an invented constant.

## Naming

- [ ] Names state intent, not the one mode that is true today. No dead or aspirational enum values.

## Game rules

- [ ] No component renders another player's answer for an unrevealed round.
  Paths: src/app/**, src/components/**
- [ ] Every sameness decision calls the one shared server-side matching function; no client code compares answers.
  Paths: src/**
- [ ] Every new route handler or server action that reads or writes a room checks the room password (or a session derived from it).
  Paths: src/app/**/route.ts, src/app/**/actions.ts, src/lib/**
- [ ] Room-state payloads sent to players omit unplayed prompts and the accepted-answer lists; the only entry text a player receives is the single `suggestion` on their own `/answer` call.
  Paths: src/**
