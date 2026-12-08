#!/usr/bin/env bash
# Rebuild and render the light hero: bash scripts/render-hero-light.sh
# Writes renders/threadbase-hero-drawn-light/{hero.mp4,hero-540.mp4,poster.jpg}.
#
# The recipe matches the dark set in renders/threadbase-hero-drawn (checked on the dark composition:
# 401.6 kbps against the committed 399.7 at 1080, 160.1 against 158.3 at 540, same profile, level and 1140 frames):
#   render at 60fps, play it at half speed as 30fps (38s), x264 crf 23, bt709, faststart, no audio.
# The poster is the frame at 3.6s of the 19s composition (7.2s of the video), as JPEG quality 2.
set -euo pipefail
cd "$(dirname "$0")/.."

VIDEO=threadbase-hero-drawn
LIGHT=$VIDEO-light
OUT=renders/$LIGHT

node scripts/theme-light.mjs "$VIDEO"

# The CLI renders only a composition that the project's index.html mounts, and the master reel does not mount the
# light copy, so render from a throwaway project whose index.html does.
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
{
  sed '/<body>/q' index.html
  cat <<EOF
    <div id="root" data-composition-id="main" data-start="0" data-duration="19" data-width="1080" data-height="1080">
      <div id="video-$LIGHT" class="video" data-composition-id="$LIGHT" data-composition-src="compositions/$LIGHT/index.html" data-start="0" data-duration="19" data-track-index="1"></div>
    </div>

    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
EOF
} > "$TMP/index.html"
cp hyperframes.json "$TMP/"
cp -R compositions assets "$TMP/"

(cd "$TMP" && npx --yes hyperframes@0.7.109 render . -c "compositions/$LIGHT/index.html" -q high --fps 60 -o "$TMP/raw.mp4")

mkdir -p "$OUT"
encode() { # <scale or empty> <output>
  ffmpeg -v error -y -i "$TMP/raw.mp4" -vf "setpts=2.0*PTS,fps=30${1:+,scale=$1:$1:flags=lanczos}" \
    -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p \
    -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
    -movflags +faststart -an "$2"
}
encode "" "$OUT/hero.mp4"
encode 540 "$OUT/hero-540.mp4"
ffmpeg -v error -y -ss 3.6 -i "$TMP/raw.mp4" -frames:v 1 -q:v 2 "$OUT/poster.jpg"

ls -l "$OUT"
