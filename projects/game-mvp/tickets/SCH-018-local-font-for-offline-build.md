# SCH-018: Build without fetching Google Fonts

- **Type**: Chore
- **Component**: web-app
- **Milestone**: none
- **Priority**: low
- **Risk**: low
- **Invariants**: No answer shown before the reveal; One server-side matching function; Prompts stay hidden until played (path-adjacent only: `src/app/layout.tsx` matches their `Paths:`, the change touches no answers, matching, or prompts)
- **Unverified assumptions**: Tailwind CSS 4's default theme defines `font-sans` and `font-mono` as system font stacks, so removing the `@theme` overrides leaves usable stacks
- **LOC estimate**: 10 (remove the font imports and variables in `src/app/layout.tsx`, remove two `@theme` lines in `src/app/globals.css`; no application logic)
- **Depends on**: SCH-011
- **On merge**: none
- **Source**: follow-up from SCH-005: `npm run build` fails offline or sandboxed because `next/font/google` fetches fonts.googleapis.com at build time

## Context

`src/app/layout.tsx` calls `Geist` and `Geist_Mono` from `next/font/google`, which downloads the font files from fonts.googleapis.com during `next build`, so the build fails with no network. This ticket drops the build-time fetch by using the system font stacks; no game behavior changes, only the typeface the page falls back to.

## Scope

This is a Chore: it changes no behavior the owner sees beyond the typeface (Geist becomes the platform's system UI and monospace fonts). Chosen over `next/font/local` because a local font needs a vendored font binary, which nothing in the repo or `node_modules` provides, and the system stack needs no file and no network. The installed Next guide (the fonts page in the `next` package's getting-started docs) confirms `next/font/google` is the fetching path and `next/font/local` the file-based one; neither is needed for a system stack.

- `src/app/layout.tsx`: remove the `next/font/google` import, the `geistSans` and `geistMono` constants, and their `.variable` class names on `<html>`. Keep everything else on `<html>` and `<body>`, the `metadata` export (SCH-011 rewrites it), and the `LayoutProps<"/">` signature.
- `src/app/globals.css`: the `@theme inline` block maps `--font-sans` and `--font-mono` to the removed `--font-geist-sans` and `--font-geist-mono` variables. Remove those mappings so Tailwind's default system stacks apply to the `font-sans` and `font-mono` utilities that `src/app/page.tsx` and later components use. Leave the `body` `font-family` rule alone.
- Any test, mock, or comment that refers to `next/font/google` or the Geist variables (SCH-011 adds a `vi.mock("next/font/google")` for tests that import the layout; examples only, search for the rest): remove it, since the layout no longer calls the module. Tests keep their other assertions.
- Docs: search `README.md`, `CONTEXT.md`, `design/`, and code comments for "Geist", "next/font", and the font variables; none is known to mention them at the base, but fix any the search finds (a statement that the app loads Google Fonts becomes untrue).

**Out of scope:** adding a vendored font file or `next/font/local`; changing the page's visual design, colors, or the `body` `font-family`; touching `next.config.ts`; changing `REPO.md` or CI.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `npm run build` completes with no network access to fonts.googleapis.com (the implementer runs it with that host unreachable, for example in the offline sandbox, and records the result in the report); the build at the base fails in the same environment.
- [ ] The layout renders without calling any `next/font` module, and the `font-sans` and `font-mono` utilities still resolve to a non-empty font stack in the built CSS (the implementer checks the built stylesheet once and records it).
- [ ] Every test that imports `src/app/layout.tsx` still passes after its `next/font/google` mock is removed; pre-existing tests keep their assertions.
- [ ] `npm run lint`, `npm run typecheck`, and `npm test` pass.
- [ ] No doc or comment says the app loads Google Fonts or Geist.
- [ ] No INVARIANTS.md regressions

## Open questions

none
