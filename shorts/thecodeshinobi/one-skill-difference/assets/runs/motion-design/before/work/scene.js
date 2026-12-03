// Kage CI — three notification cards drop in, newest on top, then the stack settles.
// One drawing function, shared by index.html (browser canvas) and render.mjs (Node, @napi-rs/canvas).
// drawFrame(ctx, t) paints the 1080×1080 frame at time t seconds (0..6; later times hold the last frame).
(function (root) {
  const SIZE = 1080, DURATION = 6.0;
  const CW = 960, H = 212, R = 36, CX = SIZE / 2;
  const ARRIVE = [0.2, 1.3, 2.4];        // each card starts its drop
  const DROP = 330;                      // fall distance (px)
  const SETTLE = 3.65;                   // stack tightens, focus dimming lifts
  const PILL = 4.45;                     // closing status pill
  const PILL_H = 72, PILL_GAP = 34;

  const SANS = 'Inter, "Helvetica Neue", Arial, sans-serif';
  const MONO = '"JetBrains Mono", Menlo, monospace';

  const CARDS = [
    { kind: 'ok', grad: ['#3ee0a5', '#0e9f6c'], accent: [52, 211, 153], tilt: -1,
      source: 'kage/runner', title: 'Build passed',
      body: [['m', 'main'], ['m', 'a3f9c1e'], ['t', '248 tests in 2m 14s']] },
    { kind: 'pr', grad: ['#b49cff', '#6a45ea'], accent: [139, 92, 246], tilt: 1,
      source: 'Review', title: 'PR #128 approved',
      body: [['m', 'feat/runner-cache'], ['t', '2 approvals']] },
    { kind: 'dep', grad: ['#6cb0ff', '#2360ea'], accent: [59, 130, 246], tilt: -1,
      source: 'Deploy', title: 'Deployed to production',
      body: [['m', 'v2.14.0'], ['t', 'us-east, eu-west · live in 41s']] },
  ];

  // ---------- easing ----------
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const prog = (t, start, len) => clamp((t - start) / len);
  const easeOutCubic = x => 1 - Math.pow(1 - x, 3);
  const easeInOutCubic = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  // Damped spring step response from rest (so it starts slow, like a weight being let go),
  // overshoots, and is blended to land exactly on 1 at the end of `len`.
  function spring(t, start, len, zeta, freq) {
    const x = (t - start) / len;
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const w = 2 * Math.PI * freq, wd = w * Math.sqrt(1 - zeta * zeta);
    const s = 1 - Math.exp(-zeta * w * x) * (Math.cos(wd * x) + (zeta * w / wd) * Math.sin(wd * x));
    return lerp(s, 1, x > 0.75 ? easeInOutCubic((x - 0.75) / 0.25) : 0);
  }

  // ---------- primitives ----------
  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  const font = (ctx, weight, size, family) => { ctx.font = `${weight} ${size}px ${family}`; };
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  // ---------- background: mid-tone navy, tinted by whatever is in focus ----------
  function background(ctx, focus, centerY) {
    const g = ctx.createLinearGradient(0, 0, 0, SIZE);
    g.addColorStop(0, '#323c66');
    g.addColorStop(1, '#1f2642');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, SIZE, SIZE);

    const glow = (x, y, r, color, a) => {
      if (a <= 0.002) return;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, rgba(color, a));
      rg.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, SIZE, SIZE);
    };
    glow(540, 300, 760, [120, 140, 230], 0.22);
    for (const [color, a] of focus) glow(540, centerY, 620, color, 0.27 * a);

    // fine dot grid
    ctx.fillStyle = '#ffffff';
    for (let y = 18; y < SIZE; y += 36) {
      for (let x = 18; x < SIZE; x += 36) {
        const d = Math.hypot((x - 540) / 540, (y - 540) / 540);
        const a = 0.07 * clamp((1.1 - d) / 0.6);
        if (a < 0.004) continue;
        ctx.globalAlpha = a;
        ctx.fillRect(x - 1.25, y - 1.25, 2.5, 2.5);
      }
    }
    ctx.globalAlpha = 1;
    // soft vignette to hold the eye in the centre
    const v = ctx.createRadialGradient(540, 540, 380, 540, 540, 800);
    v.addColorStop(0, 'rgba(12,15,30,0)');
    v.addColorStop(1, 'rgba(12,15,30,0.35)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, SIZE, SIZE);
  }

  // ---------- icon glyphs (drawn in a 40×40 box) ----------
  function glyph(ctx, kind, d) {
    ctx.strokeStyle = '#ffffff';
    ctx.fillStyle = '#ffffff';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const dashed = (len, fn) => {
      if (d < 0.03) return;
      ctx.setLineDash([len * d, len + 1]);
      ctx.beginPath(); fn(); ctx.stroke();
      ctx.setLineDash([]);
    };
    if (kind === 'ok') {
      ctx.lineWidth = 4.6;
      dashed(29.8, () => { ctx.moveTo(10, 21); ctx.lineTo(17, 28); ctx.lineTo(30, 13); });
    } else if (kind === 'pr') {
      ctx.lineWidth = 3.6;
      ctx.beginPath(); ctx.arc(12, 10, 4, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(12, 30, 4, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(12, 14); ctx.lineTo(12, 26); ctx.stroke();
      ctx.beginPath(); ctx.arc(28, 30, 4, 0, Math.PI * 2); ctx.stroke();
      dashed(21.9, () => { ctx.moveTo(28, 26); ctx.lineTo(28, 17); ctx.arc(23, 17, 5, 0, -Math.PI / 2, true); ctx.lineTo(18, 12); });
      ctx.save();
      ctx.globalAlpha *= clamp((d - 0.7) / 0.3);
      ctx.beginPath(); ctx.moveTo(21, 8.5); ctx.lineTo(17.6, 12); ctx.lineTo(21, 15.5); ctx.stroke();
      ctx.restore();
    } else {
      ctx.lineWidth = 3.8;
      ctx.save(); ctx.globalAlpha *= 0.75;
      ctx.beginPath(); ctx.moveTo(10, 32); ctx.lineTo(30, 32); ctx.stroke();
      ctx.restore();
      ctx.save(); ctx.translate(0, (1 - d) * 6);
      dashed(19, () => { ctx.moveTo(20, 28.5); ctx.lineTo(20, 10); });
      ctx.beginPath(); ctx.moveTo(12.5, 17); ctx.lineTo(20, 9.5); ctx.lineTo(27.5, 17); ctx.stroke();
      ctx.restore();
    }
  }

  // ---------- one notification card (origin = top-left of card) ----------
  function card(ctx, spec, st) {
    // Shadow grows and softens while the card is lifted.
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = `rgba(8,10,28,${0.42 + 0.12 * st.lift})`;
    ctx.shadowBlur = 36 + 60 * st.lift;
    ctx.shadowOffsetY = 16 + 36 * st.lift;
    rrect(ctx, 0, 0, CW, H, R); ctx.fill();
    ctx.shadowColor = 'rgba(8,10,28,0.35)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2;
    ctx.fill();
    ctx.restore();

    // Surface
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#eef1f7');
    ctx.fillStyle = g;
    rrect(ctx, 0, 0, CW, H, R); ctx.fill();
    ctx.strokeStyle = 'rgba(20,28,60,0.10)'; ctx.lineWidth = 2;
    rrect(ctx, 1, 1, CW - 2, H - 2, R - 1); ctx.stroke();

    // Icon tile
    const T = 116, IX = 36 + T / 2, IY = H / 2;
    ctx.save();
    ctx.translate(IX, IY);
    ctx.scale(st.iconScale, st.iconScale);
    const ig = ctx.createLinearGradient(-T / 4, -T / 2, T / 4, T / 2);
    ig.addColorStop(0, spec.grad[0]); ig.addColorStop(1, spec.grad[1]);
    ctx.save();
    ctx.shadowColor = rgba(spec.accent, 0.5); ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
    ctx.fillStyle = ig; rrect(ctx, -T / 2, -T / 2, T, T, 32); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2;
    rrect(ctx, -T / 2 + 1, -T / 2 + 1, T - 2, T - 2, 31); ctx.stroke();
    ctx.scale(1.8, 1.8);
    ctx.translate(-20, -20);
    glyph(ctx, spec.kind, st.draw);
    ctx.restore();

    // Text
    const TX = 36 + T + 34, RIGHT = CW - 40;
    ctx.textBaseline = 'alphabetic';
    let x = TX;
    font(ctx, 700, 25, SANS); ctx.fillStyle = '#1a2033';
    ctx.fillText('Kage CI', x, 62); x += ctx.measureText('Kage CI').width + 13;
    ctx.fillStyle = '#9aa2b6'; ctx.beginPath(); ctx.arc(x + 2.5, 53, 3, 0, Math.PI * 2); ctx.fill(); x += 18;
    font(ctx, 500, 25, SANS); ctx.fillStyle = '#5a6378'; ctx.fillText(spec.source, x, 62);
    ctx.textAlign = 'right'; ctx.fillStyle = '#6b7489'; ctx.fillText('now', RIGHT, 62); ctx.textAlign = 'left';

    font(ctx, 700, 52, SANS); ctx.fillStyle = '#0b1022';
    try { ctx.letterSpacing = '-1px'; } catch (e) {}
    ctx.fillText(spec.title, TX - 2, 126);
    try { ctx.letterSpacing = '0px'; } catch (e) {}

    x = TX;
    for (const [k, s] of spec.body) {
      if (k === 'm') {
        font(ctx, 500, 25, MONO);
        const w = ctx.measureText(s).width + 22;
        ctx.fillStyle = '#e3e8f2'; rrect(ctx, x, 148, w, 40, 10); ctx.fill();
        ctx.fillStyle = '#26304a'; ctx.fillText(s, x + 11, 176);
        x += w + 10;
      } else {
        font(ctx, 500, 28, SANS); ctx.fillStyle = '#4a5368';
        ctx.fillText(s, x + 6, 177);
        x += ctx.measureText(s).width + 16;
      }
    }

    // Focus dimming for older cards (lifted during the settle).
    if (st.dim > 0.002) {
      ctx.fillStyle = `rgba(30,38,70,${0.4 * st.dim})`;
      rrect(ctx, 0, 0, CW, H, R); ctx.fill();
    }
  }

  // ---------- closing status pill ----------
  function pill(ctx, t, y) {
    const a = prog(t, PILL, 0.12);
    if (a <= 0.002) return;
    const pop = spring(t, PILL, 0.9, 0.45, 1.7);
    font(ctx, 700, 30, SANS);
    const label = 'All checks green';
    const wl = ctx.measureText(label).width;
    font(ctx, 500, 25, MONO);
    const ver = 'v2.14.0';
    const wv = ctx.measureText(ver).width;
    const w = 24 + 36 + 16 + wl + 26 + wv + 30;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(CX, y + PILL_H / 2);
    ctx.scale(lerp(0.55, 1, pop), lerp(0.55, 1, pop));
    ctx.translate(-w / 2, -PILL_H / 2);
    ctx.save();
    ctx.shadowColor = 'rgba(16,185,129,0.55)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 10;
    const g = ctx.createLinearGradient(0, 0, 0, PILL_H);
    g.addColorStop(0, '#4ff0b4'); g.addColorStop(1, '#22c98b');
    ctx.fillStyle = g; rrect(ctx, 0, 0, w, PILL_H, PILL_H / 2); ctx.fill();
    ctx.restore();
    // check badge
    const bx = 24 + 18, by = PILL_H / 2;
    ctx.fillStyle = '#06301f'; ctx.beginPath(); ctx.arc(bx, by, 18, 0, Math.PI * 2); ctx.fill();
    const d = easeOutCubic(prog(t, PILL + 0.15, 0.35));
    ctx.strokeStyle = '#4ff0b4'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.setLineDash([22 * d, 23]);
    if (d > 0.03) { ctx.beginPath(); ctx.moveTo(bx - 8, by + 0.5); ctx.lineTo(bx - 2.5, by + 6); ctx.lineTo(bx + 8, by - 6); ctx.stroke(); }
    ctx.setLineDash([]);
    let x = 24 + 36 + 16;
    ctx.textBaseline = 'middle';
    font(ctx, 700, 30, SANS); ctx.fillStyle = '#04261a';
    ctx.fillText(label, x, by + 1); x += wl + 13;
    ctx.fillStyle = 'rgba(4,38,26,0.45)'; ctx.beginPath(); ctx.arc(x, by, 3, 0, Math.PI * 2); ctx.fill(); x += 13;
    font(ctx, 500, 25, MONO); ctx.fillStyle = '#0a3d2a';
    ctx.fillText(ver, x, by + 1);
    ctx.restore();
  }

  // ---------- frame ----------
  function drawFrame(ctx, tIn) {
    const t = clamp(tIn, 0, DURATION);

    // Layout: the stack recentres as room opens for each new card (and finally the pill).
    const room = [1, ...ARRIVE.slice(1).map(a => easeInOutCubic(prog(t, a - 0.12, 0.5)))];
    const settle = spring(t, SETTLE, 1.0, 0.5, 1.6);
    const gap = lerp(30, 20, settle);
    const pillRoom = easeInOutCubic(prog(t, PILL - 0.2, 0.5));
    const n = room[0] + room[1] + room[2];
    const stackH = n * H + (n - 1) * gap + pillRoom * (PILL_GAP + PILL_H);
    const top = (SIZE - stackH) / 2;

    const drop = ARRIVE.map(a => spring(t, a, 1.1, 0.55, 1.8));
    const ys = [0, 1, 2].map(i => {
      let above = 0;
      for (let k = i + 1; k < 3; k++) above += room[k];
      return top + above * (H + gap) - (1 - drop[i]) * DROP;
    });
    // Contact: a landing card shoves the cards beneath it.
    for (let i = 2; i > 0; i--) if (t >= ARRIVE[i]) ys[i - 1] = Math.max(ys[i - 1], ys[i] + H + 10);

    // Focus: the newest card is bright, older ones step back until the settle.
    const arrived = ARRIVE.map(a => easeOutCubic(prog(t, a + 0.05, 0.35)));
    const release = easeOutCubic(prog(t, SETTLE, 0.55));
    const focus = [0, 1, 2].map(i => [CARDS[i].accent, arrived[i] * (i < 2 ? 1 - arrived[i + 1] : 1) * (1 - release)]);
    focus.push([[52, 211, 153], release]);
    const visibleTop = ys[2] > -H ? ys[2] : ys[1];
    background(ctx, focus, clamp((visibleTop + top + stackH) / 2, 300, 780));

    for (let i = 0; i < 3; i++) {
      const alpha = prog(t, ARRIVE[i], 0.12);
      if (alpha <= 0.001) continue;
      const lift = clamp(1 - drop[i]);
      let dim = 0;
      for (let k = i + 1; k < 3; k++) dim = Math.max(dim, arrived[k]);
      dim *= 1 - release;
      const s = (1 + 0.05 * lift) * (1 - 0.02 * dim);
      const rot = (1 - drop[i]) * CARDS[i].tilt * 2.5 * Math.PI / 180;
      const ip = spring(t, ARRIVE[i] + 0.2, 0.8, 0.42, 2.0);
      const st = {
        lift, dim,
        iconScale: lerp(0.7, 1, ip),
        draw: easeOutCubic(prog(t, ARRIVE[i] + 0.3, 0.4)),
      };
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(CX, ys[i] + H / 2);
      ctx.rotate(rot);
      ctx.scale(s, s);
      ctx.translate(-CW / 2, -H / 2);
      card(ctx, CARDS[i], st);
      ctx.restore();
    }

    pill(ctx, t, ys[0] + H + PILL_GAP);
  }

  const api = { drawFrame, SIZE, DURATION };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KageScene = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
