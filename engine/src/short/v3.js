// Look v3 Shorts scenes (owner decision 2026-12-05, channels/thecodeshinobi/channel.md section 3; reference frames in
// channels/thecodeshinobi/look-v3/storyboard.jpg). Styled by the .v3 rules at the end of short.css.
//   score    (E) the scoreboard: a run grid fixed at y 320, then rows, a log or the result columns.
//   playbook (E) numbered steps and the shuriken stamp; the last frame.
//   shot     (B) a real log, doc or post shown flat: path bar, one persimmon box, a credit line.
//   poster   (D) huge words for the first 3 s; also the thumbnail.
//   rig      (E) placed items around the isometric bar rig (rig.js).
// Colours and fonts: the video's theme from the brand (src/brand.js), leak colour only for the leak; the .v3 div carries
// the theme's CSS variables, read by the .v3 rules in short.css.
// Motion: profile('thecodeshinobi'): arrivals easeOut, slide 40 px + scale 0.96 -> 1, no overshoot; hard cuts.
import { at } from './beats.js';
import { rigScene, rigErrors } from './rig.js';
import { THEME_NAMES, theme as brandTheme, cssVars } from '../brand.js';

// the channel mark: a faceted shuriken (owner decision 2026-12-05, replaces the 忍 seal)
export const SHURIKEN = '<svg viewBox="-110 -110 220 220"><path class="lit" d="M0,-104 L34,-34 L104,0 L34,34 L0,104 L-34,34 L-104,0 L-34,-34Z"/><path class="mid" d="M0,0 L0,-104 L34,-34Z M0,0 L104,0 L34,34Z M0,0 L0,104 L-34,34Z M0,0 L-104,0 L-34,-34Z"/><circle class="hole" r="16"/></svg>';
import { clamp01, easeOut, stagger, profile } from '../kit/motion.js';

export const V3_TYPES = ['score', 'playbook', 'shot', 'poster', 'rig'];
// Themes the owner rotates (2026-12-05), from brand.json; no theme in scenes.json is the brand default (Indigo).
export const V3_THEMES = THEME_NAMES;
const TEMPLATE = { score: 'E', playbook: 'E', shot: 'B', poster: 'D', rig: 'E' };

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const lerp = (a, b, p) => a + (b - a) * p;
// arrival: slide up 40 px and scale 0.96 -> 1 over the base duration (0.35 s)
const enter = (t, t0, d = 0.35) => { const a = easeOut((t - t0) / d); return `opacity:${a.toFixed(3)};transform:translateY(${lerp(40, 0, a).toFixed(1)}px) scale(${lerp(0.96, 1, a).toFixed(4)})`; };
// Wrap each listed phrase of already-escaped text in a tag.
const mark = (html, list, open, close) => { for (const h of list ?? []) html = html.split(esc(h)).join(open + esc(h) + close); return html; };

// The run grid. runs [{id, value, worst?}], now: a run id, null (before the first run) or 'result'.
// Runs before `now` show their value; `now` is the dark cell and its value appears at revealAt; later runs wait.
function board(S, scene, ctx, t) {
  const runs = S.runs, k = S.now === 'result' ? runs.length : S.now == null ? -1 : runs.findIndex(r => r.id === S.now);
  const done = S.now === 'result' ? runs.length : Math.max(0, k + 1), shown = at(S.revealAt, scene, ctx, ctx.start + 0.6);
  const head = S.now === 'result' ? 'RESULT' : `RUN ${done} OF ${runs.length}`;
  const pips = runs.map((_, i) => `<i${i < done ? ' class="f"' : ''}></i>`).join('');
  const cells = runs.map((r, i) => {
    const isNow = S.now === 'result' ? !!r.worst : i === k, past = S.now === 'result' || i < k;
    const val = past || (isNow && t >= shown) ? esc(r.value) : '–';
    return `<div class="${isNow ? 'now' : past ? '' : 'wait'}">RUN ${esc(r.id)}<b${r.worst && val !== '–' ? ' class="worst"' : ''}>${val}</b></div>`;
  }).join('');
  return `<div class="board" style="grid-template-columns:250px repeat(${runs.length},1fr)"><div>${head}<div class="pips">${pips}</div></div>${cells}</div>`;
}

function score(scene, ctx, t) {
  const S = scene.score, t0 = ctx.start;
  let o = board(S, scene, ctx, t) + '<div class="flow3">';
  if (S.head) o += `<h2 style="${enter(t, t0 + 0.1)}">${esc(S.head)}</h2>`;
  if (S.sub) o += `<div class="sub" style="${enter(t, t0 + 0.2)}">${esc(S.sub)}</div>`;
  if (S.rows) o += `<div class="rows">${S.rows.map((r, i) => `<div style="${enter(t, at(r.at, scene, ctx, t0 + 0.3 + i * 0.12))}"><b>${esc(r.k)}</b><span>${esc(r.text)}</span></div>`).join('')}</div>`;
  if (S.log) {
    const lit = t >= at(S.hlAt, scene, ctx, t0 + 0.8);
    o += `<div class="log" style="${enter(t, t0 + 0.25)}">${lit ? mark(esc(S.log), S.hl, `<em${S.hlRed ? ' class="r"' : ' data-leak'}>`, '</em>') : esc(S.log)}</div>`;
  }
  o += '</div>';
  if (S.now === 'result') {
    // the big count fills its column: about 0.6 em per Inter digit, 44 px of padding
    const fs = Math.min(230, Math.floor((858 / S.runs.length - 44) / (0.6 * Math.max(...S.runs.map(r => String(r.value).length)))));
    o += `<div class="cols" style="grid-template-columns:repeat(${S.runs.length},1fr)">${S.runs.map((r, i) => {
      const a = stagger(t, t0 + 0.2, i, S.runs.length, 0.35);
      return `<div class="col${r.worst ? ' worst' : r.best ? ' best' : ''}"><h4>${esc(r.id)}</h4><p>${esc(r.note ?? '')}</p>` +
        `<div class="n" style="font-size:${fs}px;opacity:${a.toFixed(3)};transform:scale(${lerp(0.96, 1, easeOut(a)).toFixed(4)})">${esc(r.value)}</div>${r.chip ? `<div class="chip">${esc(r.chip)}</div>` : ''}</div>`;
    }).join('')}</div>`;
  }
  return o;
}

function playbook(scene, ctx, t) {
  const P = scene.playbook, t0 = ctx.start, ts = at(P.stampAt, scene, ctx, ctx.end - 1.5);
  // verdict {text, at}: at its anchor the steps cut away and the verdict fills the frame, biggest type on the channel
  const tv = P.verdict ? at(P.verdict.at, scene, ctx, ctx.end - 3) : Infinity;
  let o;
  if (t >= tv) o = `<div class="verdict3" style="${enter(t, tv)}">${P.verdict.text.split('\n').map(l => `<span>${esc(l)}</span>`).join('')}</div>`;
  else o = `<h2 style="top:340px;${enter(t, t0)}">${esc(P.head ?? 'What I do now')}</h2><div class="play">` +
    P.steps.map((s, i) => `<div style="${enter(t, at(s.at, scene, ctx, t0 + 0.3 + i * 0.15))}"><b>${i + 1}</b><p>${esc(s.text)}${s.note ? `<small>${esc(s.note)}</small>` : ''}</p></div>`).join('') + '</div>';
  // the one punch on the channel: the shuriken stamps at 1.06 and settles to 1 (punch 0.06, profile thecodeshinobi)
  if (t >= ts) { const a = easeOut((t - ts) / 0.18); o += `<div class="stamp3" style="opacity:${a.toFixed(3)};transform:rotate(-14deg) scale(${lerp(1.06, 1, a).toFixed(4)})">${SHURIKEN}</div>`; }
  return o;
}

// shot.text is the real evidence; for a command's output, save it with `cli.mjs evidence` and leave text out.
export const shotText = (scene, evidence) => scene.shot?.text ?? evidence?.output ?? null;

function shot(scene, ctx, t, evidence) {
  const S = scene.shot, text = shotText(scene, evidence);
  if (text == null) throw new Error(`scene ${scene.id}: shot has no text and no saved evidence; add shot.text or run: node engine/src/cli.mjs evidence <slug>`);
  const t0 = ctx.start, boxed = t >= at(S.boxAt, scene, ctx, t0 + 0.7);
  let body = esc(text.replace(/\n+$/, ''));
  if (S.box) body = body.split(esc(S.box)).join(`<span${boxed ? ' class="box"' : ''}>${esc(S.box)}</span>`);
  let o = S.head ? `<h2 style="${enter(t, t0)}">${esc(S.head)}</h2>` : '';
  o += `<div class="shot" style="${enter(t, t0 + 0.12)}"><div class="bar">${esc(S.path ?? '')}</div><pre>${body}</pre></div>`;
  if (S.credit) o += `<div class="cred" style="top:${S.creditTop ?? 1130}px;opacity:${easeOut((t - t0 - 0.3) / 0.35).toFixed(3)}">${esc(S.credit)}</div>`;
  return o;
}

function poster(scene, ctx, t) {
  const P = scene.poster, words = P.big.split('\n'), t0 = ctx.start;
  // one gesture: every line inside 0.5 s total
  let o = `<div class="big3">${words.map((w, i) => { const a = easeOut(stagger(t, t0, i, words.length, 0.18)); return `<span style="opacity:${a.toFixed(3)};transform:translateY(${lerp(40, 0, a).toFixed(1)}px)">${esc(w)}</span>`; }).join('')}</div>`;
  if (P.band) o += `<div class="band" style="transform:scaleX(${easeOut((t - t0 - 0.3) / 0.35).toFixed(4)});transform-origin:left">${esc(P.band)}</div>`;
  if (P.small) o += `<div class="small3">${esc(P.small)}</div>`;
  return o;
}

function caption(groups, t, top) {
  const g = groups.find(x => t >= x.show && t < x.hide); if (!g) return '';
  return `<div class="cap3"${top != null ? ` style="top:${top}px"` : ''}>${g.lines[0].map(w => `<span class="${t < w.start ? 'todo' : w.em ? 'em' : ''}"${w.em ? ' data-leak' : ''}>${esc(w.text)}</span>`).join(' ')}</div>`;
}

// "pulse": "beat" on a scene: the stage scales by profile.pulse on each beat and settles back (needs a beat grid; none, no pulse)
const pulse = (scene, ctx, t) => {
  if (scene.pulse !== 'beat' || !ctx.grid) return '';
  const k = profile('thecodeshinobi').pulse * (1 - easeOut(ctx.beatPhase(t) * 2));   // kick, then back to rest by half a beat
  return k > 1e-4 ? ` style="transform:scale(${(1 + k).toFixed(4)})"` : '';
};

// One v3 frame. ctx as in frame.js; groups are the caption groups; source is the current source line or null.
// No push-in and no white flash: v3 cuts hard between beats.
// hud is the HUD layer from hud.js (or null): it replaces the corner mark and draws the source as a small tag.
export function renderV3Frame(scene, ctx, t, { groups, source, evidence, mock, theme, hud }) {
  const kind = TEMPLATE[scene.type];
  const inner = scene.type === 'rig' ? rigScene(scene, ctx, t, theme) : scene.type === 'score' ? score(scene, ctx, t) : scene.type === 'playbook' ? playbook(scene, ctx, t)
    : scene.type === 'shot' ? shot(scene, ctx, t, evidence) : poster(scene, ctx, t);
  // a poster's small line sits in the caption slot, so a poster with one shows no caption
  const cap = scene.type === 'poster' && scene.poster.small ? '' : caption(groups, t, scene.capTop ?? (kind === 'D' ? 1316 : kind === 'B' ? 1290 : null));
  const th = brandTheme(theme);
  return `<div style="${cssVars(th.name)}" class="v3 ${kind} t-${th.name}${th.light ? ' light' : ''}${scene.type === 'rig' ? ' rg' : ''}${hud ? ' hud' : ''}"><div class="stage3"${pulse(scene, ctx, t)}>${inner}</div>` +
    (hud ?? `<div class="mark3"><div class="seal">${SHURIKEN}</div>THE CODE SHINOBI</div>`) + cap +
    (source && !hud ? `<div class="src3"${scene.srcTop ? ` style="top:${scene.srcTop}px"` : ''}>${esc(source)}</div>` : '') +
    (mock ? `<div class="mock3">${esc(mock)}</div>` : '') + '</div>';
}

// Problems with a v3 scene, for validateShort.
export function v3Errors(sc, evidence) {
  const e = [];
  if (sc.type === 'score') {
    const S = sc.score ?? {};
    if (!S.runs?.length) e.push(`${sc.id}: score scene has no runs`);
    else if (S.now != null && S.now !== 'result' && !S.runs.some(r => r.id === S.now)) e.push(`${sc.id}: score.now '${S.now}' is not one of its runs`);
    if (S.log) for (const h of S.hl ?? []) if (!S.log.includes(h)) e.push(`${sc.id}: highlight '${h}' is not in the log`);
  }
  if (sc.type === 'rig') e.push(...rigErrors(sc));
  if (sc.type === 'playbook' && !sc.playbook?.steps?.length) e.push(`${sc.id}: playbook scene has no steps`);
  if (sc.type === 'poster' && !sc.poster?.big) e.push(`${sc.id}: poster scene has no big text`);
  if (sc.type === 'shot') {
    const text = shotText(sc, evidence);
    if (text != null && sc.shot?.box && !text.includes(sc.shot.box)) e.push(`${sc.id}: box '${sc.shot.box}' is not in the shot's text`);
    if (!sc.shot?.credit) e.push(`${sc.id}: shot has no credit line (who, what, date)`);
  }
  return e;
}
