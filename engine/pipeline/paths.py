"""Where things live (twin of engine/src/paths.mjs).

A video is films/<channel>/<slug>/ or shorts/<channel>/<slug>/; fixtures (slug starting with _) are
engine/fixtures/<slug>/. Data files sit at the top of the video folder, generated media in out/.
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "assets"


def video_dir(slug):
    if slug.startswith("_"):
        return ROOT / "engine" / "fixtures" / slug
    hits = [d for kind in ("films", "shorts") for d in (ROOT / kind).glob(f"*/{slug}") if d.is_dir()]
    if len(hits) != 1:
        sys.exit(f"no video '{slug}' in films/*/ or shorts/*/" if not hits else f"slug '{slug}' exists more than once: {hits}")
    return hits[0]


def out_dir(vdir):
    d = vdir / "out"
    d.mkdir(exist_ok=True)
    return d
