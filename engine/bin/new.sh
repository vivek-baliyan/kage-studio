#!/usr/bin/env bash
# Start a film or a Short from the templates in engine/templates.
# Usage: engine/bin/new.sh <channel-id> <film|short> <slug> "<title>"
# Creates films/<channel>/<slug>/ or shorts/<channel>/<slug>/ with brief.md, script.md, publish.md, assets/.
set -euo pipefail
root="$(cd "$(dirname "$0")/../.." && pwd)"
channel="${1:?channel id}"; kind="${2:?film or short}"; slug="${3:?slug}"; title="${4:?title}"
[[ -d "$root/channels/$channel" ]] || { echo "no channel: $channel (add it to channels/ first)" >&2; exit 1; }
case "$kind" in film) dir_kind=films ;; short) dir_kind=shorts ;; *) echo "kind must be film or short" >&2; exit 1 ;; esac
[[ "$slug" =~ ^[a-z0-9-]+$ ]] || { echo "slug must be lowercase a-z, 0-9, -" >&2; exit 1; }
existing="$(find "$root/films" "$root/shorts" -mindepth 2 -maxdepth 2 -type d -name "$slug" 2>/dev/null | head -1)"
[[ -z "$existing" ]] || { echo "slug already used: $existing" >&2; exit 1; }
date="$(date +%F)"
dir="$root/$dir_kind/$channel/$slug"
mkdir -p "$dir/assets"
for f in "$root"/engine/templates/*.md; do
  TITLE="$title" CHANNEL="$channel" SLUG="$slug" DATE="$date" KIND="$kind" python3 -c '
import os, sys
t = open(sys.argv[1]).read()
for k in ("TITLE", "CHANNEL", "SLUG", "DATE", "KIND"):
    t = t.replace("{{" + k + "}}", os.environ[k])
open(sys.argv[2], "w").write(t)' "$f" "$dir/$(basename "$f")"
done
echo "$dir"
