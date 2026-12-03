#!/usr/bin/env python3
"""Find YouTube outlier videos for free with yt-dlp (our own Sandcastles-style search).

An outlier is a video whose views are N times its channel's usual views: the median of the
channel's last ~30 uploads of the same kind (long or Shorts), not counting the video itself.

Usage:
  engine/bin/outliers.py search "claude code" "vibe coding" [options]
  engine/bin/outliers.py search --queries-file channels/thecodeshinobi/queries.txt [options]
  engine/bin/outliers.py channels @handle UCxxxx https://www.youtube.com/@x [options]

Options:
  --window hour|today|week|month|year   upload window for search (default month)
  --kind long|short|any                 long = 3 min or more (default long)
  --min-outlier 5      --max-subs 100000      --min-views 3000
  --per-query 80       --baseline 30          --min-baseline 10
  --out PATH           write a TSV (and PATH with .json) of the qualifying videos
  --all                keep every scored video in the output, not only qualifiers

`channels` scans the given channels' recent uploads (a watchlist) instead of searching.
Each row gets a format guessed from the title (`format_guess`). It is a guess, not an analysis.
Channel fetches are cached for the day in ~/.cache/kage-outliers/.
"""
import argparse
import datetime
import json
import pathlib
import re
import statistics
import subprocess
import sys
import urllib.parse
from concurrent.futures import ThreadPoolExecutor

# YouTube search filter codes: upload window + type video.
WINDOWS = {"hour": "EgIIARAB", "today": "EgIIAhAB", "week": "EgIIAxAB", "month": "EgIIBBAB", "year": "EgIIBRAB"}
LONG_MIN = 180  # Shorts can run up to 3 min
CACHE = pathlib.Path.home() / ".cache" / "kage-outliers" / datetime.date.today().isoformat()

# First match wins. Ordered from most specific to most general.
FORMATS = [
    ("series / vlog", r"^(day|episode|ep\.?|part)\s*\d+"),
    ("incident / investigation", r"\b(incident|outage|leak(ed)?|hack(ed)?|breach|scandal|deleted|wiped|exposed|truth about|lost it|really sending|teardown|post-?mortem)\b"),
    ("free / cost hack", r"(\bfree\b|₹0|\$0|no subscription|stop paying|cheaper|unlimited|billion tokens)"),
    ("first-person experiment", r"\b(i (tried|tested|let|gave|built|made|ran|set up|spent|asked|designed)|we (tried|tested|gave|let|built)|until i|challenge|experiment|can (one|an?|ai)\b.*\?|so i tried|for \d+ days|in \d+ hours|one prompt|i did nothing)"),
    ("opinion / reversal", r"\b(i (cancelled|quit|stopped|switched|regret|hate|was wrong)|quitting|stop (using|shipping)|please stop|is dead|the end of|ruining|isn'?t (failing|working)|don'?t make my mistake|laid off|something strange|why you hate|is .* worth it|overrated)\b"),
    ("comparison", r"\b(vs\.?(?! code)|versus|showdown|compared|which (is|ai)|who wins)\b"),
    ("roundup / listicle", r"^\s*\d+\s|\b\d+ (things|ways|tools|tips|skills|mistakes|layers)\b"),
    ("news", r"\b(just (dropped|released|launched|became|killed|made|discovered)|breaking|new:|finally got|announced)\b"),
    ("tutorial / explainer", r"\b(how to|tutorial|guide|course|explained|learn|setup|step by step|beginner|in \d+ minutes|give me \d+ minutes|master|what is|introduction|class \d+)\b"),
]


def format_guess(title):
    t = title.lower()
    for name, pat in FORMATS:
        if re.search(pat, t):
            return name
    return "other"


def ytjson(url, end, cache_key=None):
    path = CACHE / f"{cache_key}.json" if cache_key else None
    if path and path.exists():
        return json.loads(path.read_text())
    r = subprocess.run(["yt-dlp", "--no-update", "--flat-playlist", "-J", "--playlist-end", str(end), url],
                       capture_output=True, text=True, timeout=240)
    try:
        data = json.loads(r.stdout)
    except json.JSONDecodeError:
        return None
    if path and data:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(data))
    return data


def keep(e, kind):
    if not e.get("id") or not e.get("view_count") or not e.get("channel_id"):
        return False
    dur = e.get("duration") or 0
    is_short = "/shorts/" in (e.get("url") or "") or (0 < dur < LONG_MIN)
    return kind == "any" or (kind == "short") == is_short


def search(queries, window, kind, per_query):
    sp = WINDOWS[window]

    def one(q):
        url = "https://www.youtube.com/results?search_query=" + urllib.parse.quote_plus(q) + "&sp=" + sp
        return q, (ytjson(url, per_query) or {}).get("entries") or []

    videos = {}
    with ThreadPoolExecutor(6) as ex:
        for q, entries in ex.map(one, queries):
            for e in entries:
                if keep(e, kind):
                    v = videos.setdefault(e["id"], {k: e.get(k) for k in ("id", "title", "duration", "channel_id", "channel", "view_count")})
                    v.setdefault("queries", []).append(q)
    return videos


def channel_id_of(ref):
    """Accept @handle, UC id or a channel URL; return a URL."""
    if ref.startswith("http"):
        return ref.rstrip("/")
    if ref.startswith("UC"):
        return f"https://www.youtube.com/channel/{ref}"
    return f"https://www.youtube.com/{ref if ref.startswith('@') else '@' + ref}"


def fetch_channel(cid_or_url, tab, n):
    url = cid_or_url if cid_or_url.startswith("http") else f"https://www.youtube.com/channel/{cid_or_url}"
    key = re.sub(r"\W", "_", url.split("youtube.com/")[-1]) + "_" + tab
    d = ytjson(f"{url}/{tab}", n, key) or {}
    vids = [{"id": e["id"], "title": e.get("title") or "", "view_count": e.get("view_count"), "duration": e.get("duration")}
            for e in d.get("entries") or [] if e.get("view_count") is not None]
    return {"subs": d.get("channel_follower_count"), "channel": d.get("channel") or d.get("title"),
            "channel_id": d.get("channel_id"), "vids": vids}


def score(v, chan, min_baseline):
    others = [x["view_count"] for x in chan["vids"] if x["id"] != v["id"]]
    if len(others) < min_baseline:
        return None
    med = statistics.median(others)
    if med <= 0:
        return None
    return {**v, "subs": chan["subs"], "median": med, "baseline_n": len(others),
            "outlier": round(v["view_count"] / med, 1), "format_guess": format_guess(v["title"])}


def upload_dates(rows):
    def one(r):
        out = subprocess.run(["yt-dlp", "--no-update", "--skip-download", "--print", "%(upload_date)s",
                              f"https://www.youtube.com/watch?v={r['id']}"], capture_output=True, text=True, timeout=120)
        d = out.stdout.strip()
        r["date"] = f"{d[:4]}-{d[4:6]}-{d[6:]}" if re.fullmatch(r"\d{8}", d) else ""
        return r
    with ThreadPoolExecutor(8) as ex:
        return list(ex.map(one, rows))


def qualifies(r, a):
    return (r["outlier"] >= a.min_outlier and r["view_count"] >= a.min_views
            and r["subs"] is not None and r["subs"] < a.max_subs)


def report(rows, a):
    print(f"\n{len(rows)} videos (outlier >= {a.min_outlier}x, subs < {a.max_subs:,}, views >= {a.min_views:,})\n")
    for r in rows:
        print(f"{r['outlier']:>7}x {r['view_count']:>9,} {r['subs'] or 0:>8,} {r.get('date', ''):10} "
              f"{r['format_guess'][:24]:24} {r['channel'][:20]:20} | {r['title'][:80]}")
    groups = {}
    for r in rows:
        groups.setdefault(r["format_guess"], []).append(r)
    print("\nBy format (title guess): videos / creators / median views / best")
    for name, rs in sorted(groups.items(), key=lambda kv: -len({r["channel_id"] for r in kv[1]})):
        best = max(rs, key=lambda r: r["outlier"])
        print(f"  {name:26} {len(rs):>3} / {len({r['channel_id'] for r in rs}):>3} / "
              f"{int(statistics.median(r['view_count'] for r in rs)):>9,} / {best['outlier']}x {best['title'][:50]}")


def write(rows, path):
    path = pathlib.Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    cols = ["outlier", "view_count", "subs", "median", "date", "format_guess", "channel", "title", "id"]
    with open(path, "w") as f:
        f.write("\t".join(cols + ["url"]) + "\n")
        for r in rows:
            f.write("\t".join(str(r.get(c, "")) for c in cols) + f"\thttps://youtu.be/{r['id']}\n")
    path.with_suffix(".json").write_text(json.dumps(rows, indent=1, ensure_ascii=False))
    print(f"\nwrote {path} and {path.with_suffix('.json')}")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("mode", choices=["search", "channels"])
    p.add_argument("terms", nargs="*", help="search queries, or channels (@handle, UC id, URL)")
    p.add_argument("--queries-file")
    p.add_argument("--window", choices=WINDOWS, default="month")
    p.add_argument("--kind", choices=["long", "short", "any"], default="long")
    p.add_argument("--min-outlier", type=float, default=5)
    p.add_argument("--max-subs", type=int, default=100_000)
    p.add_argument("--min-views", type=int, default=3000)
    p.add_argument("--per-query", type=int, default=80)
    p.add_argument("--baseline", type=int, default=30)
    p.add_argument("--min-baseline", type=int, default=10)
    p.add_argument("--out")
    p.add_argument("--all", action="store_true")
    a = p.parse_args()

    terms = list(a.terms)
    if a.queries_file:
        terms += [l.strip() for l in open(a.queries_file) if l.strip() and not l.startswith("#")]
    if not terms:
        p.error("give queries or channels")
    tab = "shorts" if a.kind == "short" else "videos"

    if a.mode == "search":
        videos = search(terms, a.window, a.kind, a.per_query)
        cands = [v for v in videos.values() if v["view_count"] >= a.min_views]
        print(f"{len(videos)} videos found, {len(cands)} with >= {a.min_views:,} views", file=sys.stderr)
        chan_ids = sorted({v["channel_id"] for v in cands})
        with ThreadPoolExecutor(8) as ex:
            chans = dict(zip(chan_ids, ex.map(lambda c: fetch_channel(c, tab, a.baseline), chan_ids)))
        scored = [s for v in cands if (s := score(v, chans[v["channel_id"]], a.min_baseline))]
    else:
        urls = [channel_id_of(t) for t in terms]
        with ThreadPoolExecutor(8) as ex:
            chans = list(ex.map(lambda u: fetch_channel(u, tab, a.baseline), urls))
        scored = []
        for c in chans:
            for v in c["vids"]:
                s = score({**v, "channel": c["channel"], "channel_id": c["channel_id"]}, c, a.min_baseline)
                if s:
                    scored.append(s)
        a.max_subs = max(a.max_subs, 10**12) if a.max_subs == 100_000 else a.max_subs  # watchlist: no sub cap by default
    print(f"{len(scored)} videos scored against their channel", file=sys.stderr)

    rows = scored if a.all else [r for r in scored if qualifies(r, a)]
    rows = sorted(upload_dates(rows), key=lambda r: -r["outlier"])
    report(rows, a)
    if a.out:
        write(rows, a.out)


if __name__ == "__main__":
    main()
