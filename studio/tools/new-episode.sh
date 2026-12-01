#!/usr/bin/env bash
# Create an episode folder from templates.
# Usage: tools/new-episode.sh <channel-id> <slug> "<title>"
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
channel="${1:?channel id}"; slug="${2:?slug}"; title="${3:?title}"
[[ -d "$root/channels/$channel" ]] || { echo "no channel: $channel" >&2; exit 1; }
[[ "$slug" =~ ^[a-z0-9-]+$ ]] || { echo "slug must be lowercase a-z, 0-9, -" >&2; exit 1; }
date="$(date +%F)"
dir="$root/channels/$channel/episodes/$date-$slug"
[[ -e "$dir" ]] && { echo "exists: $dir" >&2; exit 1; }
mkdir -p "$dir"
for f in "$root"/templates/episode/*.md; do
  TITLE="$title" CHANNEL="$channel" SLUG="$slug" DATE="$date" python3 -c '
import os, sys
t = open(sys.argv[1]).read()
for k in ("TITLE", "CHANNEL", "SLUG", "DATE"):
    t = t.replace("{{" + k + "}}", os.environ[k])
open(sys.argv[2], "w").write(t)' "$f" "$dir/$(basename "$f")"
done
echo "$dir"
