#!/bin/bash
# render.sh <stills-dir>: every keyframe page -> <name>.png (1080x1920) plus its frame check, then board.png.
# Exits 1 if any frame fails the check (text under the floor, outside the safe box, or more than one leak item).
set -uo pipefail
dir=$(cd "$1" && pwd)
C=${CHROME:-"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"}
prof=$(mktemp -d); trap 'rm -rf "$prof"' EXIT
run() { "$C" --headless=new --user-data-dir="$prof" --allow-file-access-from-files --hide-scrollbars "$@" 2>/dev/null; }
fail=0
for f in "$dir"/*.html; do
  n=$(basename "$f" .html); [ "$n" = board ] && continue
  run --window-size=1080,1920 --screenshot="$dir/$n.png" "file://$f" >/dev/null
  t=$(run --window-size=1080,1920 --virtual-time-budget=3000 --dump-dom "file://$f" | sed -n 's:.*<title>\(.*\)</title>.*:\1:p')
  if [ "$t" = ok ]; then echo "$n ok"; else echo "$n FAIL: $t"; fail=1; fi
done
size=$(sed -n 's:.*name="size" content="\([0-9]*,[0-9]*\)".*:\1:p' "$dir/board.html")
run --window-size="$size" --screenshot="$dir/board.png" "file://$dir/board.html" >/dev/null
echo "board: $dir/board.png"
exit $fail
