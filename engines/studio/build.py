#!/usr/bin/env python3
"""Studio explainer data: scans shorts/<channel>/<slug>/ and films/<channel>/<slug>/ and writes data.js for index.html.

    python3 engines/studio/build.py      # then open http://127.0.0.1:8123/engines/studio/ (launch.json "frame")

One video = one folder. One step = one markdown file plus the media it points the owner at.
Paths in data.js are relative to the repo root; the page prefixes ../../."""
import json, re, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]

# step id, label, its markdown file, the media the owner reviews it with (first that exists of each group)
STEPS = [
    ('research', 'Research', 'research.md', []),
    ('script', 'Script', 'script.md', [['out/voice/preview.wav']]),
    ('voice', 'Voice', 'voice.md', [['out/voice.wav']]),
    ('directions', 'Directions', 'directions.md', [['out/directions/board.png']]),
    ('shots', 'Shots', 'shots.md', [['out/3d/world-voice.mp4'], ['out/stills/board.png']]),
    ('motion', 'Motion', 'motion.md', [['out/motion-preview/preview.mp4']]),
    ('sound', 'Sound', 'sound.md', [['out/sound/preview-video.mp4'], ['out/mix.wav', 'out/final-audio.wav']]),
    ('render', 'Render', 'render.md', [['out/video.mp4', 'out/final.mp4']]),
    ('publish', 'Publish', 'publish.md', [['out/thumbnail.png']]),
]


def status(md):
    m = re.findall(r'^Status:\s*(.+)$', md, re.M)
    return m[-1].strip() if m else ''


def shots(d, md):
    """the shots.md table as rows, each with its a/b stills and its time span (for playing the line)."""
    out, cols = [], None
    for line in md.splitlines():
        if not line.startswith('|'):
            cols = None if not line.strip() else cols
            continue
        cells = [c.strip() for c in line.strip().strip('|').split('|')]
        if cells[0] == '#':
            cols = [c.lower() for c in cells] if 'line(s)' in [c.lower() for c in cells] else None; continue
        if not cols or set(cells[0]) <= set('-: ') or not cells[0].isdigit():
            continue
        row = dict(zip(cols, cells)); n = int(cells[0])
        t = re.findall(r'[\d.]+', row.get('time', ''))
        st = lambda k: f'{d}/out/stills/{n:02d}{k}.png' if (ROOT / d / f'out/stills/{n:02d}{k}.png').exists() else None
        out.append({'n': n, 'row': row, 'span': [float(t[0]), float(t[1])] if len(t) >= 2 else None, 'a': st('a'), 'b': st('b')})
    return out


def video(kind, ch, folder):
    d = folder.relative_to(ROOT).as_posix(); steps = []
    for sid, label, f, media in STEPS:
        p = folder / f
        md = p.read_text() if p.exists() else ''
        found = [next((m for m in grp if (folder / m).exists()), None) for grp in media]
        steps.append({'id': sid, 'label': label, 'file': f, 'md': md, 'status': status(md),
                      'media': [f'{d}/{m}' for m in found if m]})
    script = (folder / 'script.md').read_text() if (folder / 'script.md').exists() else ''
    title = next(iter(re.findall(r'^#\s+(.+)$', script, re.M)), folder.name)
    title = re.sub(r'\s*\([^)]*\d{4}-\d\d-\d\d\)$', '', re.sub(r'^Script v\d+[^:]*:\s*', '', title))  # 'Script v7: idempotency, ...' -> 'idempotency, ...'
    sh = next(s for s in steps if s['id'] == 'shots')
    return {'kind': kind, 'channel': ch, 'slug': folder.name, 'dir': d, 'title': title, 'steps': steps,
            'voice': f'{d}/out/voice.wav' if (folder / 'out/voice.wav').exists() else None,
            'shots': shots(d, sh['md']) if sh['md'] else [],
            'mtime': max((p.stat().st_mtime for p in folder.glob('*.md')), default=0)}


def build():
    chans = json.loads((ROOT / 'channels/channels.json').read_text())['channels']
    vids = [video(kind, c.name, v) for kind in ('shorts', 'films') for c in sorted((ROOT / kind).glob('*')) if c.is_dir()
            for v in sorted(c.glob('*')) if v.is_dir() and not v.name.startswith(('_', '.'))]
    vids.sort(key=lambda v: -v['mtime'])
    data = {'channels': [{'id': c['id'], 'name': c['name']} for c in chans], 'videos': vids}
    (ROOT / 'engines/studio/data.js').write_text('window.STUDIO = ' + json.dumps(data, ensure_ascii=False) + ';\n')
    return data


if __name__ == '__main__':
    d = build()
    assert all(v['steps'][0]['id'] == 'research' for v in d['videos'])
    print(f"{len(d['videos'])} videos -> engines/studio/data.js")
