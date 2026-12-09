# threadbase-marketing — Claude Instructions

One HyperFrames workspace for the Threadbase marketing videos. Standalone
project — **not** part of the `tb-mobile` Expo app.

Optional AI-assistant tooling this repo declares (plugins, MCP servers, and how to install them for Claude Code or Codex): [docs/agents/tooling.md](docs/agents/tooling.md)

## Hard boundaries

- **Never import from `tb-mobile`** (or any app repo). This project stands alone;
  app screens and brand values are copied in, never linked.
- **Recordings are never committed.** `*.mov` / `*.mp4` are gitignored, except
  under the root `renders/`, which holds the committed published videos.
- **No Expo / Metro / React Native deps**, and no build step: the videos are
  plain HTML + GSAP.

## Layout

- `index.html` — the master reel (`main`, 1080×1080, 81s): mounts the three
  videos back to back on track 1.
- `compositions/<video>/index.html` — each video's root, a `<template>`
  sub-composition with a unique `data-composition-id`:
  `threadbase-hero-drawn` (19s), `threadbase-hero` (35.3s),
  `threadbase-pairing` (26.7s). Its frames sit in
  `compositions/<video>/compositions/frames/`, its plan in `BRIEF.md` /
  `STORYBOARD.md` / `frame.md` next to it.
- `compositions/components/` — registry components shared by the videos
  (`hyperframes.lock.json` pins them).
- `assets/vendor/gsap.min.js` — the one GSAP copy, loaded by `index.html`.
- `scripts/to-subcomposition.mjs <video>` — turns a standalone video
  `index.html` into the template and prefixes its paths. The video
  `scripts/assemble.sh` runs it last.

**Paths resolve from the repo root**, inside every video:
`compositions/<video>/assets/...`, never `assets/...`.

## Editorial images: export at 2x

Header and cover images for articles (blog hero, Medium cover, the 16:9
cover masters) are exported at **2x their display size**, so the text baked
into them stays sharp on Retina screens and when a browser downscales them on
a 1x 2K screen.

| Placement | Size | Format |
|---|---|---|
| threadbase.sh blog hero | 3200×1800 (16:9) | lossless WebP |
| Medium cover | 3200×1800 (16:9) | PNG (Medium rejects WebP) |
| DEV Community cover | 1000×420 | PNG; DEV re-encodes every cover to 1000×420, so a larger file gains nothing |

Render the 2x file from the same source as the approved 1x one (headless
Chrome at `--force-device-scale-factor=2` with the 1x window size), never by
upscaling the 1x file. Check that the 1x render of the same source still
matches the approved file before shipping the 2x one.

The threadbase.sh hero is also served as a responsive `srcset`, so each
screen loads a file close to its real pixel width. Next to the 1600-wide
`hero.webp`, ship `hero-640.webp`, `hero-960.webp`, `hero-1280.webp`,
`hero-1920.webp`, `hero-2560.webp` and `hero-3200.webp` (lossless WebP, same
source) and list the widths in the post's `heroImageWidths` frontmatter.
Render each at `--force-device-scale-factor=<width>/1600`; Chrome renders no
smaller than half size, so make the 640 file by downscaling the 1280 render.
Medium and DEV take a single image, so they get only the file in the table.

## Issue status updates

Any change traceable to an existing issue ends with a status update on that issue — code, docs, tests, config, a revert, or a deletion all count. The issue is the record; a commit message, a PR body, or a chat reply is not a substitute.

- **Completed** — close the issue, with a comment naming what landed and where (PR or commit).
- **Partly completed** — leave it open and comment with what is done, what remains, and anything the remainder now depends on.
- **Not done** — leave it open and comment with why: blocked, superseded, out of scope, or a precondition that has to change first.

Never close an issue that was not actually finished, and never leave finished work with the issue still open. If one change resolves several issues, update each of them.

## HyperFrames: Skills — USE THESE FIRST

**Always invoke the relevant skill before writing or modifying compositions.** Skills encode framework-specific patterns (e.g., `window.__timelines` registration, `data-*` attribute semantics, shader-compatible CSS rules) that are NOT in generic web docs. Skipping them produces broken compositions.

**Doing anything with HyperFrames?** Start at `/hyperframes` — it tells you what HyperFrames can do and which skill or workflow handles your intent (make a video, TTS / BGM, prep footage, author / animate, render, install blocks), confirms your brief up front (the intent layer), and routes every "make me a…" request (a video, a deck, a composition port) to the right workflow. Read it first, especially when there's no project context to orient you. The workflows it routes to:

- `/product-launch-video` — any **website** URL or brief / script → a product launch / SaaS / promo video, or a site tour / showcase featuring the site's own captured visuals.
- `/faceless-explainer` — arbitrary text (topic / article / notes), **no URL, no website capture** → 60-90s faceless explainer.
- `/embedded-captions` — an existing talking-head video (MP4) → the same footage with captions / subtitles added (rail + embed, or pure-cinematic embed); the footage itself is untouched.
- `/talking-head-recut` — an existing talking-head / interview / podcast video (MP4) → the same footage **packaged with designed graphic overlays** (kinetic titles, lower-thirds, data callouts, pull-quotes, side panels, pip) synced to the transcript; the clip plays unchanged underneath. (Plain captions/subtitles → `/embedded-captions`.)
- `/pr-to-video` — a GitHub PR (URL / `owner/repo#N` / "this PR") → 30-90s code-change explainer (changelog / feature reveal / fix / refactor).
- `/motion-graphics` — a short (typically under 10s) design-led **motion graphic**, motion-is-the-message, no narration: kinetic type, a stat / number count-up, a chart, a logo sting, a lower-third / overlay, or an animated tweet / headline / captured-page highlight; rendered to MP4 or a transparent overlay. Longer / narrated / custom → `/general-video`.
- `/music-to-video` — a **music track** (audio file, video to pull audio from, or one generated from a mood brief) → beat-synced video (lyric / slideshow / kinetic promo). Music drives pacing; user-supplied images / videos are cut onto the same beat grid.
- `/slideshow` — a **presentation / pitch deck / interactive deck** — discrete slides, fragment reveals, branching, hotspot navigation, presenter mode. Output is a navigable deck, not a rendered video.
- `/general-video` — fallback for any other video (title card, longer brand / sizzle reel, multi-scene montage, static loop, custom composition) and the home of **companion mode** — co-create with the full HyperFrames toolbox; the original hyperframes authoring flow, any length.

**Porting an existing composition?** `/remotion-to-hyperframes` translates a Remotion (React) composition into HyperFrames HTML — a source migration, separate from the creation workflows above.

The domain skills (`/hyperframes-core`, `/hyperframes-animation`, `/hyperframes-keyframes`, `/hyperframes-creative`, `/hyperframes-cli`, `/media-use`, `/hyperframes-audio`, `/hyperframes-registry`, `/figma`) and the full capability map live inside `/hyperframes` — it is the single source of truth for which skill handles which intent.

**Changing how real footage or images look or reveal?** Load `/media-use` and read its `references/media-treatments.md` before editing, even when the request only says dark, flat, boring, retro, private, or “make the reveal cooler.” It governs how footage is treated, never whether media may be used. Use canonical media treatments and seek-safe motion; do not improvise equivalent CSS/SVG filters or overlays.

> **Tailwind v4 projects** (`hyperframes init --tailwind`): see `/hyperframes-core` → `references/tailwind.md`.

> **Skill missing or stale?** Run `npx hyperframes skills update <name>` to install/refresh
> the specific skill you need (the `/hyperframes` router does this automatically before
> entering a workflow), or bare `npx hyperframes skills update` to refresh the core set plus
> everything already installed — neither pulls the full set. Restart the agent session so
> newly installed skills load.

## HyperFrames: Commands

```bash
npm run dev          # start the preview server (long-running — keep it alive in background)
npm run check        # lint + runtime + layout + motion + contrast (one command)
npm run render       # render to MP4
npm run publish      # publish and get a shareable link
npx hyperframes lint --verbose  # include info-level findings
npx hyperframes lint --json     # machine-readable output for CI
npx hyperframes docs <topic> # reference docs in terminal
```

> **`npm run dev` is a long-running server, not a one-shot command.** It blocks until stopped.
> In Claude Code, always run it with `run_in_background: true`. Never run it as a foreground
> command — it will time out and the server will die, breaking the browser preview.

> **Pinned CLI version.** These scripts pin an exact `hyperframes@X.Y.Z` so this project re-renders identically over time. Weeks later that pin lags fixes shipped since. To move up: `npx hyperframes@latest upgrade --project . --check` (shows the delta), then `npx hyperframes@latest upgrade --project .` to rewrite the pins. Always unpinned — the pinned script re-runs the old version against itself.

## HyperFrames: Documentation

**For quick reference**, use the local CLI docs command (no network required):

```bash
npx hyperframes docs <topic>
```

Topics: `data-attributes`, `gsap`, `compositions`, `rendering`, `examples`, `troubleshooting`

**For full documentation**, discover pages via the machine-readable index — do NOT guess URLs:

```
https://hyperframes.heygen.com/llms.txt
```

## HyperFrames: Linting — ALWAYS RUN AFTER CHANGES

After creating or editing any `.html` composition, **always** run the full check before considering the task complete:

```bash
npm run check
```

Fix all errors before presenting the result. Warnings should be reviewed before rendering.

CI (`.github/workflows/ci.yml`) runs `npm run lint` on every push to `main` and every pull request, and fails on any lint error.
It ignores one case: a clip missing under `compositions/*/source-footage/`, because recordings are never committed.
CI does not run `check`, which needs a browser and reports 21 known `text_occluded` errors on the hero composition.

## HyperFrames: Key Rules

1. Every timed element needs `data-start`, `data-duration`, and `data-track-index`
2. Elements with timing **MUST** have `class="clip"` — the framework uses this for visibility control
3. Timelines must be paused and registered on `window.__timelines`:
   ```js
   window.__timelines = window.__timelines || {};
   window.__timelines["composition-id"] = gsap.timeline({ paused: true });
   ```
4. Videos use `muted` with a separate `<audio>` element for the audio track
5. Sub-compositions use `data-composition-src="compositions/file.html"` to reference other HTML files
6. Only deterministic logic — no `Date.now()`, no `Math.random()`, no network fetches
