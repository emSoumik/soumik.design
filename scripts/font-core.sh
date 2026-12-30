#!/bin/sh
# the letters a page really shows, cut out of the full latin files: the first download is a third smaller. anything else
# (accents, fractions) still comes from the full file, by unicode-range (src/components/Fonts.astro). needs fonttools.
# usage: scripts/font-core.sh   (the names are cached for a year: a new cut needs a new name)
cd "$(dirname "$0")/../public/assets/fonts" || exit 1
CORE="U+0020-007E,U+00A0,U+00A9,U+00B0-00B3,U+00B5,U+00B7,U+00D7,U+00E9,U+2013-2014,U+2018-2019,U+201C-201D,U+2022,U+2026,U+2190-2199,U+2212,U+2318,U+2713,U+2715"
for f in allo allo-display allo-sharp allo-oblique-400 allo-oblique-500 pixelify-sans; do
  pyftsubset "$f-latin.woff2" --unicodes="$CORE" --layout-features="kern,mark,mkmk,calt,liga,ccmp,case,tnum,locl" --flavor=woff2 --no-hinting --desubroutinize --output-file="$f-core.woff2"
done
