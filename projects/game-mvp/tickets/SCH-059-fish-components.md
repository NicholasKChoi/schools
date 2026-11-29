# SCH-059: Add the shared Fish and FishSchool components and put a fish and the tagline on the home header

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M5
- **Priority**: medium
- **Risk**: low
- **Invariants**: No answer shown before the reveal; One server-side matching function; Room password gates the room; Prompts stay hidden until played (their `Paths:` match `src/**`; the change draws decorative SVG and one fixed sentence and reads no answer, prompt, or matching result)
- **Unverified assumptions**: a Tailwind `motion-safe:animate-bob` / `motion-safe:animate-bobflip` utility, generated from the `--animate-*` theme keys the dependency ticket adds, produces a running CSS animation on an inline SVG in Chromium with no reduced-motion preference and none under `reduce` (jsdom runs no CSS, so only the e2e check exercises it)
- **LOC estimate**: ~80 (`fish.tsx` ~70, `page.tsx` ~10; tests excluded)
- **Depends on**: SCH-057, SCH-058
- **On merge**: none
- **Source**: outline C of `plans/M5.md`; design `design/M5.md` Contracts "Components" (`Fish`, `FishSchool`) and the criteria map rows M5.1, M5.2, M5.6; SVG paths from `discovery/flair-2026-11-28-1.mockup.html` (the `fish` and `fish-o` symbols); the tagline from discovery A1

## Context

M5 draws every player as a fish, and the reveal, lobby, round, and report-card tickets all import one shared drawing, so it lands first with its tests. The home page, which no later screen ticket restyles, gets one small decorative fish after its "Schools" heading and the screen's one pun as a tagline. No data or server change.

## Scope

Names below come from the design's Contracts and from the end state of the two dependencies: SCH-057 (token classes `text-ink-soft`, the `--eye` and `--f1` to `--f5` properties, the `motion-safe:animate-bob` and `motion-safe:animate-bobflip` utilities, and the `expectFitsBothThemes` and `expectStillUnderReducedMotion` helpers in `e2e/helpers.ts`, plus the new `e2e/look-home.spec.ts`) and SCH-058 (`FishColor`, `fishColorVar`, from the new file `src/lib/game/fish-color.ts` that SCH-058 adds).

1. `src/components/fish/fish.tsx` (new, no `"use client"`: no hooks, so server pages can render it). Exports, with the design's prop shapes exactly:
   - `Fish` with props `{ color: FishColor | "muted"; variant?: "solid" | "outline"; size?: "sm" | "md" | "lg"; flip?: boolean; bob?: boolean; className?: string; style?: CSSProperties }`. It renders an inline `<svg viewBox="0 0 28 14" aria-hidden="true">` (never `<use href>`; each SVG stands alone). Solid draws the mockup's `fish` paths (two filled body and tail paths plus an eye circle filled with `var(--eye)`); outline draws the mockup's `fish-o` paths (stroked, unfilled, with the X eye and no filled eye circle). Fill and stroke use `currentColor`, with the element's text color set to `fishColorVar(color)`, or `var(--ink-soft)` for `"muted"`. Sizes: `sm` 18x9, `md` (default) 28x14, `lg` 40x20. `flip` mirrors it horizontally. `bob` animates through `motion-safe:` utilities only (`animate-bobflip` when also flipped, `animate-bob` otherwise), and the mirror applies once when a fish is both flipped and bobbing. `className` and `style` merge with, never replace, the component's own (a caller passes `style={{ animationDelay }}`).
   - `FishSchool` with props `{ colors: FishColor[]; max?: number }` (`max` default 8). It renders the first `max` fish (`md` size, solid), each after the first overlapping its neighbor by 9 px, and when `colors.length > max` follows them with the text `×<colors.length>` (U+00D7, the total, not the overflow). The wrapper is `aria-hidden`, wraps (`flex-wrap`), and is never wider than its container.
2. `src/app/page.tsx`: in the header, one small `Fish` (the design's `bob`, a fixed `FishColor`) directly after the "Schools" `h1` text, inline, so the `h1` never wraps to a second line at 375 px; the `h1` stays the heading's accessible name (the fish is `aria-hidden`). Add the tagline "Name what everyone else names. Get schooled." as the header's one pun; the existing subhead sentence stays. Placement and classes of the tagline are the implementer's, using SCH-057's token classes.
3. `src/components/fish/fish.test.tsx` (new, beside the component): the cases under Acceptance criteria.
4. `src/app/page.test.tsx`: one new row for the tagline. Existing rows keep their assertions (the "no img role" row stays true because the fish is `aria-hidden`).
5. `e2e/look-home.spec.ts` (a new file SCH-057 adds, so absent at the base): add the cases of the last three criteria for the home page. Edit no other spec.

Docs and tests searched: no README or doc describes the home header or names a tagline (searched `README.md`, `docs/`, the design). No test pins the home `h1`'s text beyond `page.test.tsx` (`/\S/`) and no spec queries the heading "Schools", so no existing assertion changes. `page.test.tsx` asserts `queryAllByRole("img")` is empty, which an `aria-hidden` SVG keeps true.

**Out of scope:** `FishTally`, `LobbyTank`, and `BubbleLoader`; placing `Fish` on any screen other than the home header; `how-to-play.tsx` and the subhead wording (the voice-pass ticket); `PlayerView.color` and `fish-color.ts`; any new keyframe or token (SCH-057 owns them).

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `Fish` renders an `aria-hidden` `svg` with viewBox `0 0 28 14` that holds no `<use>` element; a test fails if the `aria-hidden` or the viewBox is dropped, or if the drawing is a `<use href>` reference.
- [ ] Color: for a `FishColor` value, the fish's color is `fishColorVar` of it (a test covers at least two different colors and fails if every fish gets the same one); `"muted"` gives `var(--ink-soft)`.
- [ ] Variant: solid draws a filled eye circle with `var(--eye)`; outline draws no such circle and no filled body, and draws the stroked X eye; the default is solid. A test fails if the variants are swapped or `variant` is ignored.
- [ ] Size: `sm`, `md`, `lg`, and the default give the design's pixel sizes (18x9, 28x14, 40x20, and 28x14); a test fails if one size is wrong or the default is not `md`.
- [ ] `flip` mirrors the fish and `bob` adds the bob animation through a `motion-safe:` utility only; a bobbing flipped fish uses the flipped animation, not a plain bob plus a second mirror. A test fails if `bob` adds an animation class without the `motion-safe:` prefix, or if a flipped bobbing fish carries a mirror class beside the flipped animation (which would mirror twice).
- [ ] A caller's `className` and `style` appear on the SVG alongside the component's own; a test fails if `style` replaces the color or `className` replaces the size.
- [ ] `FishSchool` with 8 colors shows no `×` text and 8 fish; with 12 colors it draws 8 fish followed by the text `×12`; with 9 colors it draws 8 fish and `×9`; with `max` given it uses that max. A test fails if the text shows the overflow count instead of the total, or the cap is off by one.
- [ ] `FishSchool` draws each fish in the color at its index (a test with distinct colors fails if the order or the colors are lost), draws nothing and no `×` for an empty list, and its wrapper is `aria-hidden` and wraps.
- [ ] Home page (`page.test.tsx`): the tagline "Name what everyone else names. Get schooled." renders, the existing subhead still renders, the `h1`'s accessible name is "Schools", and the header fish is `aria-hidden` (no `img` role). A test fails if the fish text or alt leaks into the heading name.
- [ ] In `look-home.spec.ts` at 375 px, under both color schemes, the home `h1` stays on one line with the fish beside it (the fish's box lies within the `h1` row and the `h1`'s height is one line), and `expectFitsBothThemes` passes. A test fails if the fish pushes the heading onto a second line.
- [ ] In `look-home.spec.ts`, the header fish has a running animation when no reduced-motion preference is emulated and none under `reduce` (`expectStillUnderReducedMotion` passes on the home page); a test fails if `bob` runs outside `motion-safe:`, or if the fish never animates.
- [ ] `npm run lint`, `npm run typecheck`, `npm test`, and `npm run test:e2e` pass; existing tests keep their assertions.
- [ ] No INVARIANTS.md regressions

## Open questions

none
