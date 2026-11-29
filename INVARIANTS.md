# Invariants

Rules no change may break, whichever project makes it. Spec-review blocks on a violation; tech-lead
escalates one to a human. Write each as a checkable statement, the paths it guards (`Paths:`, globs;
omit only for a rule that holds everywhere), and the most likely way it gets broken.

<!--
Example:

## Refunds never exceed the charge
The total refunded on an order is at most the amount captured.
Paths: src/billing/**, src/orders/refund*.ts
Likely break: a partial refund that checks only its own amount, not the running total.
-->

## No answer shown before the reveal
Until a round is revealed, no player's screen shows another player's answer to the current prompt.
(Players are assumed honest: this is a UI rule, not a server-side secrecy guarantee.)
Paths: src/app/**, src/components/**
Likely break: a lobby or progress view that renders submitted answers instead of only who has answered.

## One server-side matching function
Whether two answers are the same is decided on the server only: by one shared matching function,
applied identically to every pair, plus the host's explicit merge and split ops, which the server
applies when it builds the reveal. No client computes or infers sameness.
Paths: src/**
Likely break: a component that re-normalizes or compares answers itself to highlight matches.

## Room password gates the room
A client without the room's password cannot join, read the room's state, or submit an answer.
Paths: src/app/**/route.ts, src/app/**/actions.ts, src/lib/**
Likely break: a new read endpoint or server action that loads room state by room id alone.

## Prompts stay hidden until played
Players see a prompt only once its round starts; the prompt list and accepted answers reach only the host. One exception: a player's own submit may return the single entry name their typed answer is corrected to (M3 submit correction), never the list. Pack exception (M4, owner 2026-11-28): a ready-made pack's prompts and lists reach the browser of whoever enters the pack password on the create form, before any room exists; never through a room payload.
Paths: src/**
Likely break: a room-state payload that includes the full prompt list for every client.
