# threadbase-marketing

Marketing videos for the Threadbase app: one HyperFrames workspace, three
videos, all 1080×1080 and silent.

| Video | `data-composition-id` | Length | What it sells |
|---|---|---|---|
| [`compositions/threadbase-hero-drawn/`](compositions/threadbase-hero-drawn/) | `threadbase-hero-drawn` | 19s | The threadbase.sh homepage hero: search-first, illustrated |
| [`compositions/threadbase-hero/`](compositions/threadbase-hero/) | `threadbase-hero` | 35.3s | The screenshot hero, every claim in `CLAIMS.md` |
| [`compositions/threadbase-pairing/`](compositions/threadbase-pairing/) | `threadbase-pairing` | 26.7s | LinkedIn promo: pairing is one command and one scan |

The iOS App Store preview is separate: [`compositions/threadbase-app-preview/`](compositions/threadbase-app-preview/) (`threadbase-app-preview`, 886×1920, 28.5s) is a standalone page, not in the reel, built from four real iPhone screen recordings.
`scripts/app-preview.sh prep` turns the `.mov` clips in its gitignored `source-footage/` into constant-30fps `.mp4`, cropping the status bar off.
`scripts/app-preview.sh render` writes `renders/threadbase-app-preview/app-preview-iphone-en.mp4` (H.264 High L4.0, ~10 Mbps, silent stereo AAC).

`index.html` at the root is the master reel (`main`, 81s): it mounts the
three back to back. Each video's own `index.html` is a `<template>`
sub-composition, and every path inside it resolves from the repo root
(`compositions/<video>/assets/...`).

Standalone project — no dependency on the `tb-mobile` app repo. The captured
app screens the videos are built from are committed next to each video.

## Workflow

```bash
npm run dev       # Studio — preview / scrub (long-running; never pipe it through head/tail)
npm run lint      # HyperFrames lint
npm run check     # lint, runtime, layout, motion, WCAG contrast
npm run render -- --quality high --output renders/reel.mp4
```

`render` renders the master reel; cut one video out of it by its start and
length (drawn 0s/19s, hero 19s/35.3s, pairing 54.3s/26.7s):

```bash
ffmpeg -ss 19 -t 35.3 -i renders/reel.mp4 -c:v libx264 -crf 18 renders/threadbase-hero/video.mp4
```

Every render lives under the root `renders/`, one folder per video (`renders/<video>/`), and is committed: re-render and commit them together with the composition change.

A video rebuilt from its storyboard (`compositions/<video>/scripts/assemble.sh`)
comes out as a standalone page and is turned back into a template by
`scripts/to-subcomposition.mjs <video>`, which `assemble.sh` runs last.

## Light hero

`compositions/threadbase-hero-drawn-light/` is the homepage hero for the site's light theme. It is generated, not hand-edited:

```bash
bash scripts/render-hero-light.sh   # writes renders/threadbase-hero-drawn-light/{hero.mp4,hero-540.mp4,poster.jpg}
```

`scripts/theme-light.mjs` copies the dark composition and maps its colour literals to the light palette (no filter, no inversion), and throws on any colour it has no rule for. Geometry, copy and timing are untouched, so a dark change reaches the light copy by re-running the script.

The CLI renders only a composition that the project's `index.html` mounts, so the script renders from a throwaway project that mounts the light copy. It renders at 60fps and plays that back at half speed as 30fps (38s, 1140 frames): that reproduces the committed dark `hero.mp4` (46.7 dB against it) where doubling a 30fps render does not. The encode is x264 crf 23, bt709, faststart, no audio, the same as the dark set. No `hero.webm`: the site uses the two MP4s and the poster.

`npm run check` does not cover the light copy, as the master reel does not mount it. `check` on a project that mounts it (the one the render script builds) gives the dark and light copies identical results (lint, runtime, motion and contrast clean, 0 layout findings by default). With `--samples 15 --at-transitions` both report the same 21 `text_occluded` errors on the ghost words behind the search card, so that finding is the dark composition's own.

## Pairing promo

`compositions/threadbase-pairing/` — a 22.5s, 1080×1080 LinkedIn promo answering one
objection: *is this a pain to set up?* Six frames, `tb pair` → QR → "Thread is
live." → the populated hub → CTA. Silent by design; LinkedIn autoplays muted, so
every beat reads from burned-in text alone.

Nothing here is hand-timed in an editor. The whole timeline is
HTML with `data-*` timing attributes, and `render` is reproducible.

**The plan is the source of truth, in four layers:** `BRIEF.md` (why, and every
confirmed decision) → `STORYBOARD.md` (what, frame by frame, plus the
video-wide direction) → `frame.md` (the design system) → `compositions/frames/`
(the frames themselves), all inside the video's folder. Read them in that order; a decision that lives only in
chat is a decision the next session never sees.

### State

The six frames are **wireframes**. Each phone is a labelled placeholder block,
not yet the real screen — the current render is for judging pacing and reading
order, not for publishing.

To finish: drop the real screens from `source-screens/` into the phone slots,
and replace Frame 3's placeholder with the iPhone footage described in
[`CAPTURE-IPHONE.md`](compositions/threadbase-pairing/CAPTURE-IPHONE.md). That capture
is the one shot the simulator cannot produce — `expo-camera` gets no frame in a
simulator, so a real QR scan has to be filmed on a device.

### Where the screens come from

`source-screens/` holds seven real captures from an iPhone 17 / iOS 26.4
simulator, produced deterministically by Maestro against a mock server rather
than filmed by hand. They regenerate in `tb-mobile` with:

```bash
npm run test:e2e:promo:pairing        # and :multi-machine
```

Those flows also record the simulator to MP4. They landed in
[tb-mobile#635](https://github.com/RonenMars/threadbase-mobile/pull/635) and go
past this repo's original non-goal — the full-compositor spec assumed a human
would always drive and record the app.
