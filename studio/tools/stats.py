#!/usr/bin/env python3
"""Snapshot public stats for every live channel in channels.json using yt-dlp.

Usage: tools/stats.py [channel-id ...]
Writes stats/<id>/<YYYY-MM-DD>.tsv and prints a table.
"""
import datetime
import json
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
FIELDS = "%(id)s\t%(title)s\t%(view_count)s\t%(duration_string)s"


def tab(url, tab_name):
    out = subprocess.run(
        ["yt-dlp", "--no-update", "--flat-playlist", "--print", FIELDS, f"{url}/{tab_name}"],
        capture_output=True, text=True,
    )
    rows = []
    for line in out.stdout.splitlines():
        parts = line.split("\t")
        if len(parts) == 4:
            vid, title, views, dur = parts
            rows.append({"kind": "short" if tab_name == "shorts" else "long",
                         "id": vid, "title": title,
                         "views": int(views) if views.isdigit() else 0,
                         "duration": "" if dur == "NA" else dur})
    return rows


def main(wanted):
    channels = json.loads((ROOT / "channels.json").read_text())["channels"]
    today = datetime.date.today().isoformat()
    for ch in channels:
        if wanted and ch["id"] not in wanted:
            continue
        if not ch.get("url"):
            print(f"== {ch['id']}: no URL yet, skipped")
            continue
        rows = tab(ch["url"], "videos") + tab(ch["url"], "shorts")
        out_dir = ROOT / "stats" / ch["id"]
        out_dir.mkdir(parents=True, exist_ok=True)
        with open(out_dir / f"{today}.tsv", "w") as f:
            f.write("kind\tid\tviews\tduration\ttitle\n")
            for r in rows:
                f.write(f"{r['kind']}\t{r['id']}\t{r['views']}\t{r['duration']}\t{r['title']}\n")
        total = sum(r["views"] for r in rows)
        print(f"== {ch['name']} ({today}): {len(rows)} uploads, {total} views")
        for r in sorted(rows, key=lambda r: -r["views"]):
            print(f"  {r['views']:>7}  {r['kind']:<5}  {r['title'][:70]}")


if __name__ == "__main__":
    main(set(sys.argv[1:]))
