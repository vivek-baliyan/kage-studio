// Where things live. A video is films/<channel>/<slug>/ or shorts/<channel>/<slug>/; fixtures (slug starting with _)
// are engine/fixtures/<slug>/. Inside a video: data files at the top, inputs in assets/, generated media in out/.
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

export const ROOT = new URL('../..', import.meta.url).pathname;
export const GLOBAL_ASSETS = join(ROOT, 'assets');
const KINDS = ['films', 'shorts'];

const subdirs = d => existsSync(d) ? readdirSync(d).filter(n => !n.startsWith('.') && statSync(join(d, n)).isDirectory()) : [];

// Every real video: [{ slug, channel, kind, dir }]
export function allVideos(root = ROOT) {
  return KINDS.flatMap(kind => subdirs(join(root, kind)).flatMap(channel =>
    subdirs(join(root, kind, channel)).map(slug => ({ slug, channel, kind, dir: join(root, kind, channel, slug) }))));
}

// The folder for a slug, or null. Throws if two channels use the same slug.
export function videoDir(slug, root = ROOT) {
  if (slug.startsWith('_')) return join(root, 'engine', 'fixtures', slug);
  const hits = allVideos(root).filter(v => v.slug === slug);
  if (hits.length > 1) throw new Error(`slug '${slug}' exists more than once: ${hits.map(h => relative(root, h.dir)).join(', ')}`);
  return hits[0]?.dir ?? null;
}
