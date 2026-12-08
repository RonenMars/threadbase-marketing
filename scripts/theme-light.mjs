#!/usr/bin/env node
// Derive the light variant of a drawn video from its dark source:
//   node scripts/theme-light.mjs threadbase-hero-drawn
// writes compositions/<video>-light/ with every colour mapped to the website's light palette.
// The dark folder stays the single source of truth; re-run this after changing it and commit both.
// Mapping is by literal, never by filter or inversion, and the run fails on any colour it has no rule for.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const video = process.argv[2];
if (!video) {
  console.error("usage: node scripts/theme-light.mjs <video>");
  process.exit(1);
}
const src = join("compositions", video);
const out = join("compositions", `${video}-light`);

// dark hex -> light hex. Keys are upper-case.
const HEX = {
  "#070B11": "#FFFFFF", // stage ground
  "#0B1220": "#F6F8FA", // terminal, search field, machine pill surface
  "#0F1A2C": "#F6F8FA", // list row, approval card surface
  "#1A2D47": "#D0D7DE", // hairline borders
  "#243A59": "#AFB8C1", // terminal dots, machine and deny borders
  "#4A5F7D": "#AFB8C1", // pill border
  "#F4F7FB": "#1F2328", // primary text
  "#C9D6E8": "#1F2328", // terminal and pill text
  "#9FB0C8": "#57606A", // secondary text, search icon
  "#6C809B": "#636C76", // dim text
  "#63B3FF": "#0969DA", // accent
  "#A3C9FF": "#0550AE", // cursor, caret, thread line, wordmark, tap ring
  "#1C68C4": "#0969DA", // Allow button
  "#F5A14A": "#9A6700", // waiting amber
  "#F8C48A": "#9A6700", // thread amber
  "#4CD58A": "#1A7F37", // running green
  // kept: the provider dots are brand colours, and white text sits on the blue button.
  "#D97757": "#D97757",
  "#7B5EA7": "#7B5EA7",
  "#FFFFFF": "#FFFFFF",
};

// "r, g, b" -> "r, g, b" for rgba() literals; alpha is kept unless a rule below changes it.
const RGB = {
  "99, 179, 255": "9, 105, 218", // accent
  "245, 161, 74": "154, 103, 0", // waiting amber
  "76, 213, 138": "26, 127, 55", // running green
  "240, 138, 36": "154, 103, 0", // stage amber orb
  "255, 255, 255": "31, 35, 40", // stage grid lines
  "0, 0, 0": "31, 35, 40", // shadows
};

// Context rules, run after the mapping above, for the few places one dark colour needs another light one.
// Each names the rule block it edits and the text it expects there, so a drifted source fails loudly.
const CONTEXT = [
  // chat bubble: a raised surface on the white stage
  [".msg-user", "background: #F6F8FA", "background: #EAEEF2"],
  // highlighted words: dark text on a lighter accent wash, not white on blue
  [".hl", "color: #FFFFFF", "color: #1F2328"],
  [".hl", "rgba(9, 105, 218, 0.32)", "rgba(9, 105, 218, 0.16)"],
];

// Shadows read heavier on white, so scale a black shadow's alpha down.
const SHADOW_ALPHA = 0.3;

function theme(text) {
  let s = text.replace(/#[0-9a-fA-F]{6}\b/g, (m) => {
    const to = HEX[m.toUpperCase()];
    if (!to) throw new Error(`no light colour for ${m}`);
    return to;
  });
  s = s.replace(/rgba\(\s*(\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/g, (m, r, g, b, a) => {
    const key = `${r}, ${g}, ${b}`;
    const to = RGB[key];
    if (!to) throw new Error(`no light colour for ${m}`);
    const alpha = key === "0, 0, 0" ? Math.round(Number(a) * SHADOW_ALPHA * 100) / 100 : a;
    return `rgba(${to}, ${alpha})`;
  });
  if (/#[0-9a-fA-F]{3}\b(?![0-9a-fA-F])/.test(s.replace(/&#\d+;/g, ""))) throw new Error("short hex colour found");
  for (const [selector, from, to] of CONTEXT) {
    const block = new RegExp(`${selector.replace(".", "\\.")} \\{[^}]*\\}`, "g");
    if (!block.test(s)) continue; // this frame does not use the selector
    s = s.replace(block, (b) => {
      if (!b.includes(from)) throw new Error(`${selector} no longer contains "${from}"`);
      return b.replaceAll(from, to);
    });
  }
  return s;
}

// Point the copied files at the light folder; fonts stay in the dark folder.
// Frame composition ids (01-hook ...) are unchanged, so the two videos are rendered one at a time, never mounted in one reel.
// assemble.sh is not copied: it rebuilds the dark index, so re-run this script instead.
const FONTS = `compositions/${video}/assets/fonts`;
function rename(text) {
  return text
    .replaceAll(FONTS, "@@FONTS@@")
    .replaceAll(video, `${video}-light`)
    .replaceAll("@@FONTS@@", FONTS);
}

function copyThemed(from, to) {
  mkdirSync(to, { recursive: true });
  for (const e of readdirSync(from, { withFileTypes: true })) {
    if (e.isDirectory()) {
      // assets (fonts) are not copied: the light variant reads them from the dark folder.
      if (e.name === "assets" || e.name === "scripts") continue;
      copyThemed(join(from, e.name), join(to, e.name));
    } else if (e.name.endsWith(".html")) {
      writeFileSync(join(to, e.name), rename(theme(readFileSync(join(from, e.name), "utf8"))));
    }
    // the storyboard and brief stay in the dark folder; the plan is not forked.
  }
}

rmSync(out, { recursive: true, force: true });
copyThemed(src, out);
console.log(`wrote ${out}`);
