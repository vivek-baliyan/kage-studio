#!/bin/sh
# ref.sh <url> <outdir> [lang]: download a reference reel or Short and print its transcript.
# Needs yt-dlp, ffmpeg, whisper-cli. Model: $WHISPER_MODEL or ~/models/whisper/ggml-small.bin.
set -eu
url=$1
out=$2
lang=${3:-en}  # en also gives English text for Hinglish reels; auto garbles them
model=${WHISPER_MODEL:-$HOME/models/whisper/ggml-small.bin}
mkdir -p "$out"

id=$(yt-dlp --no-playlist --print id "$url")
yt-dlp -q --no-playlist --write-info-json -o "$out/%(id)s.%(ext)s" "$url"
ffmpeg -loglevel error -y -i "$out/$id.mp4" -ar 16000 -ac 1 "$out/$id.wav"
whisper-cli -m "$model" -f "$out/$id.wav" -l "$lang" -otxt -of "$out/$id" >/dev/null 2>&1
rm "$out/$id.wav"

python3 -I -c 'import json,sys; d=json.load(open(sys.argv[1])); print(d.get("uploader"), "|", d.get("upload_date"), "|", "likes", d.get("like_count"), "|", "comments", d.get("comment_count"))' "$out/$id.info.json"
cat "$out/$id.txt"
