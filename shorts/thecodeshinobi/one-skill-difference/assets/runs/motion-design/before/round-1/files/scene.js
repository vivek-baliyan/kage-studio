// Kage CI — three notification cards slide in, stack, then settle.
// One drawing function, shared by index.html (browser canvas) and render.mjs (Node, @napi-rs/canvas).
// drawFrame(ctx, t) paints the 1080×1080 frame at time t seconds (0..6; anything later holds the last frame).
(function (root) {
  const SIZE = 1080, DURATION = 6.0;
  const CW = 760, H = 148, GAP = 22, R = 28, CX = 540;
  const ARRIVE = [0.45, 1.55, 2.65];
  const COLLAPSE_AT = 3.95, COLLAPSE_LEN = 0.95;
  const FOOTER_AT = 4.55;

  const SANS = 'Inter, "Helvetica Neue", Arial, sans-serif';
  const MONO = '"JetBrains Mono", Menlo, monospace';

  const CARDS = [
    { kind: 'ok', grad: ['#34d399', '#0f9f6e'], glow: 'rgba(52,211,153,0.55)',
      source: 'kage/runner', title: 'Build passed',
      body: [['m', 'main'], ['s'], ['m', 'a3f9c1e'], ['s'], ['t', '248 tests in 2m 14s']] },
    { kind: 'pr', grad: ['#a78bfa', '#6d4ae8'], glow: 'rgba(139,92,246,0.55)',
      source: 'Review', title: 'PR #128 approved',
      body: [['m', 'feat/runner-cache'], ['s'], ['t', '2 approvals, ready to merge']] },
    { kind: 'dep', grad: ['#60a5fa', '#2563eb'], glow: 'rgba(59,130,246,0.55)',
      source: 'Deploy', title: 'Deployed to production',
      body: [['m', 'v2.14.0'], ['s'], ['t', 'us-east, eu-west'], ['s'], ['t', 'live in 41s']] },
  ];

  // ---------- easing ----------
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const prog = (t, start, len) => clamp((t - start) / len);
  const easeOutCubic = x => 1 - Math.pow(1 - x, 3);
  const easeOutQuint = x => 1 - Math.pow(1 - x, 5);
  const easeInOutCubic = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  // Damped spring step response, guaranteed to land exactly on 1 at the end of `len`.
  function spring(t, start, len, zeta = 0.68, freq = 2.1) {
    const x = (t - start) / len;
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const w = 2 * Math.PI * freq, wd = w * Math.sqrt(1 - zeta * zeta);
    const s = 1 - Math.exp(-zeta * w * x) * (Math.cos(wd * x) + (zeta * w / wd) * Math.sin(wd * x));
    return lerp(s, 1, x > 0.8 ? easeInOutCubic((x - 0.8) / 0.2) : 0);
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
  function font(ctx, weight, size, family) { ctx.font = `${weight} ${size}px ${family}`; }

  // ---------- background ----------
  function background(ctx, t, c) {
    ctx.fillStyle = '#0a0c11';
    ctx.fillRect(0, 0, SIZE, SIZE);

    const glow = (x, y, rx, ry, color, a) => {
      if (a <= 0.001) return;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(x, y);
      ctx.scale(rx / ry, 1);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, ry);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-ry, -ry, ry * 2, ry * 2);
      ctx.restore();
    };
    glow(540, 520, 560, 470, 'rgba(70,110,255,0.20)', easeOutCubic(prog(t, 0, 1.2)) * lerp(1, 0.7, c));
    glow(540, 560, 420, 330, 'rgba(52,211,153,0.13)', c);

    // dot grid, fading towards the edges
    ctx.fillStyle = '#ffffff';
    const intro = easeOutCubic(prog(t, 0, 1.0));
    for (let y = 18; y < SIZE; y += 36) {
      for (let x = 18; x < SIZE; x += 36) {
        const d = Math.hypot((x - 540) / 540, (y - 540) / 540);
        const a = 0.075 * clamp((0.95 - d) / 0.6) * intro;
        if (a < 0.004) continue;
        ctx.globalAlpha = a;
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  // ---------- icon glyphs (drawn in a 40×40 box) ----------
  function glyph(ctx, kind, d) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const dashed = (len, fn) => {
      ctx.setLineDash([len * d, len + 1]);
      ctx.beginPath(); fn(); ctx.stroke();
      ctx.setLineDash([]);
    };
    if (kind === 'ok') {
      ctx.lineWidth = 4.2;
      dashed(29.8, () => { ctx.moveTo(10, 21); ctx.lineTo(17, 28); ctx.lineTo(30, 13); });
    } else if (kind === 'pr') {
      ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(12, 10, 4, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(12, 30, 4, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(12, 14); ctx.lineTo(12, 26); ctx.stroke();
      ctx.beginPath(); ctx.arc(28, 30, 4 * Math.min(1, d * 3), 0, Math.PI * 2); ctx.stroke();
      dashed(21.9, () => { ctx.moveTo(28, 26); ctx.lineTo(28, 17); ctx.arc(23, 17, 5, 0, -Math.PI / 2, true); ctx.lineTo(18, 12); });
      ctx.globalAlpha *= clamp((d - 0.7) / 0.3);
      ctx.beginPath(); ctx.moveTo(21, 8.5); ctx.lineTo(17.6, 12); ctx.lineTo(21, 15.5); ctx.stroke();
    } else {
      ctx.lineWidth = 3.6;
      const lift = (1 - d) * 6;
      ctx.save(); ctx.globalAlpha *= 0.7;
      ctx.beginPath(); ctx.moveTo(10, 32); ctx.lineTo(30, 32); ctx.stroke();
      ctx.restore();
      ctx.save(); ctx.translate(0, lift);
      dashed(19, () => { ctx.moveTo(20, 29); ctx.lineTo(20, 10); });
      ctx.beginPath(); ctx.moveTo(12.5, 17); ctx.lineTo(20, 9.5); ctx.lineTo(27.5, 17); ctx.stroke();
      ctx.restore();
    }
  }

  // ---------- one notification card (origin = top-left of card) ----------
  function card(ctx, spec, st) {
    // Shadows, drawn as their own passes so the card surface stays crisp.
    ctx.save();
    ctx.fillStyle = '#14161d';
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 70; ctx.shadowOffsetY = 34;
    rrect(ctx, 0, 0, CW, H, R); ctx.fill();
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
    ctx.fill();
    ctx.restore();

    // Surface
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#22262f'); g.addColorStop(1, '#171a22');
    ctx.fillStyle = g;
    rrect(ctx, 0, 0, CW, H, R); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1.5;
    rrect(ctx, 0.75, 0.75, CW - 1.5, H - 1.5, R - 0.75); ctx.stroke();
    // top highlight
    const hl = ctx.createLinearGradient(0, 0, CW, 0);
    hl.addColorStop(0, 'rgba(255,255,255,0)'); hl.addColorStop(0.5, 'rgba(255,255,255,0.16)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = hl; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(R, 1.2); ctx.lineTo(CW - R, 1.2); ctx.stroke();

    // Content
    if (st.content > 0.002) {
      ctx.save();
      ctx.globalAlpha *= st.content;

      // Icon tile
      const IX = 30 + 38, IY = H / 2;
      ctx.save();
      ctx.translate(IX, IY);
      ctx.rotate(st.iconRot);
      ctx.scale(st.iconScale, st.iconScale);
      const ig = ctx.createLinearGradient(-20, -38, 20, 38);
      ig.addColorStop(0, spec.grad[0]); ig.addColorStop(1, spec.grad[1]);
      ctx.save();
      ctx.shadowColor = spec.glow; ctx.shadowBlur = 26; ctx.shadowOffsetY = 8;
      ctx.fillStyle = ig; rrect(ctx, -38, -38, 76, 76, 22); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.2;
      rrect(ctx, -37.4, -37.4, 74.8, 74.8, 21.4); ctx.stroke();
      ctx.scale(1.12, 1.12);
      ctx.translate(-20, -20);
      glyph(ctx, spec.kind, st.draw);
      ctx.restore();

      // Text
      const TX = 132, RIGHT = CW - 34;
      const part = (i, fn) => {
        const q = st.parts[i];
        if (q <= 0.002) return;
        ctx.save();
        ctx.globalAlpha *= q;
        ctx.translate(lerp(18, 0, q), 0);
        fn();
        ctx.restore();
      };
      ctx.textBaseline = 'alphabetic';
      part(0, () => {
        let x = TX;
        font(ctx, 500, 19, SANS); ctx.fillStyle = '#b7bdcc';
        ctx.fillText('Kage CI', x, 45); x += ctx.measureText('Kage CI').width + 11;
        ctx.fillStyle = '#4b5163'; ctx.beginPath(); ctx.arc(x + 2, 39, 2.2, 0, Math.PI * 2); ctx.fill(); x += 15;
        font(ctx, 500, 19, SANS); ctx.fillStyle = '#8a91a3'; ctx.fillText(spec.source, x, 45);
        font(ctx, 500, 18, SANS); ctx.fillStyle = '#6c7386'; ctx.textAlign = 'right';
        ctx.fillText('now', RIGHT, 45); ctx.textAlign = 'left';
      });
      part(1, () => {
        font(ctx, 600, 31, SANS); ctx.fillStyle = '#f4f6fb';
        try { ctx.letterSpacing = '-0.4px'; } catch (e) {}
        ctx.fillText(spec.title, TX - 1, 86);
        try { ctx.letterSpacing = '0px'; } catch (e) {}
      });
      part(2, () => {
        let x = TX;
        for (const [k, s] of spec.body) {
          if (k === 's') {
            ctx.fillStyle = '#4b5163'; ctx.beginPath(); ctx.arc(x + 9, 113, 2.2, 0, Math.PI * 2); ctx.fill(); x += 18; continue;
          }
          if (k === 'm') { font(ctx, 400, 18.5, MONO); ctx.fillStyle = '#c4c9d6'; }
          else { font(ctx, 400, 20, SANS); ctx.fillStyle = '#9aa1b2'; }
          ctx.fillText(s, x, 120); x += ctx.measureText(s).width;
        }
      });
      ctx.restore();
    }

    // Darkening for cards tucked behind the pile
    if (st.shade > 0.002) {
      ctx.fillStyle = `rgba(10,12,17,${st.shade})`;
      rrect(ctx, 0, 0, CW, H, R); ctx.fill();
    }
  }

  function footer(ctx, t, y) {
    const f = easeOutQuint(prog(t, FOOTER_AT, 0.7));
    if (f <= 0.002) return;
    ctx.save();
    ctx.globalAlpha = f;
    ctx.translate(0, lerp(14, 0, f));
    font(ctx, 500, 19, SANS);
    const a = 'All checks green';
    const wa = ctx.measureText(a).width;
    font(ctx, 400, 17, MONO);
    const b = 'v2.14.0';
    const wb = ctx.measureText(b).width;
    const w = 18 + 10 + 12 + wa + 22 + wb + 22, h = 48;
    const x = 540 - w / 2;
    ctx.fillStyle = 'rgba(52,211,153,0.08)';
    rrect(ctx, x, y, w, h, 24); ctx.fill();
    ctx.strokeStyle = 'rgba(52,211,153,0.24)'; ctx.lineWidth = 1.2;
    rrect(ctx, x + 0.6, y + 0.6, w - 1.2, h - 1.2, 23.4); ctx.stroke();
    // status dot with a single soft pulse ring
    const px = x + 23, py = y + h / 2;
    const ring = prog(t, FOOTER_AT + 0.25, 1.0);
    if (ring > 0 && ring < 1) {
      ctx.strokeStyle = `rgba(52,211,153,${0.5 * (1 - ring)})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(px, py, 5 + 12 * easeOutCubic(ring), 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(52,211,153,0.2)'; ctx.beginPath(); ctx.arc(px, py, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#34d399'; ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
    let tx = x + 40;
    font(ctx, 500, 19, SANS); ctx.fillStyle = '#a7ecd0'; ctx.textBaseline = 'middle';
    ctx.fillText(a, tx, py + 1); tx += wa + 11;
    ctx.fillStyle = 'rgba(52,211,153,0.45)'; ctx.beginPath(); ctx.arc(tx, py, 2.2, 0, Math.PI * 2); ctx.fill(); tx += 11;
    font(ctx, 400, 17, MONO); ctx.fillStyle = '#7fcfae';
    ctx.fillText(b, tx, py + 1);
    ctx.textBaseline = 'alphabetic';
    ctx.restore();
  }

  // ---------- frame ----------
  function drawFrame(ctx, tIn) {
    const t = clamp(tIn, 0, DURATION);
    const c = easeInOutCubic(prog(t, COLLAPSE_AT, COLLAPSE_LEN));
    const cs = spring(t, COLLAPSE_AT, COLLAPSE_LEN + 0.35, 0.8, 1.6);
    ctx.save();
    background(ctx, t, c);

    const enter = ARRIVE.map(a => spring(t, a, 1.05));
    const fade = ARRIVE.map(a => easeOutCubic(prog(t, a, 0.35)));
    const n = enter.reduce((s, v) => s + v, 0);
    const listTop = CX - (n * (H + GAP) - GAP) / 2;
    const pileFront = CX - H / 2 - 30;
    const tuck = easeOutCubic(prog(t, COLLAPSE_AT - 0.05, 0.38)); // back cards dim before they slide under

    for (let i = 0; i < 3; i++) {
      if (fade[i] <= 0.001) continue;
      let slot = 0;
      for (let k = i + 1; k < 3; k++) slot += enter[k];          // newer cards push older ones down
      const listY = listTop + slot * (H + GAP) - (1 - enter[i]) * 80;
      const listScale = lerp(0.9, 1, enter[i]);
      const depth = 2 - i;                                          // 0 = front of the pile
      const pileY = pileFront + depth * 26;
      const pileScale = 1 - depth * 0.055;
      const y = lerp(listY, pileY, cs);
      const s = lerp(listScale, pileScale, c);

      const ip = spring(t, ARRIVE[i] + 0.12, 0.8, 0.5, 2.0);
      const st = {
        content: 1 - tuck * Math.min(1, depth),
        shade: tuck * depth * 0.2,
        iconScale: lerp(0.4, 1, ip),
        iconRot: lerp(-18, 0, ip) * Math.PI / 180,
        draw: easeOutCubic(prog(t, ARRIVE[i] + 0.3, 0.45)),
        parts: [0, 1, 2].map(j => easeOutQuint(prog(t, ARRIVE[i] + 0.16 + j * 0.07, 0.55))),
      };

      ctx.save();
      ctx.globalAlpha = fade[i];
      const blur = (1 - fade[i]) * 10;
      if (blur > 0.05) ctx.filter = `blur(${blur.toFixed(2)}px)`;
      ctx.translate(CX, y);
      ctx.scale(s, s);
      ctx.translate(-CW / 2, 0);
      card(ctx, CARDS[i], st);
      ctx.restore();
    }

    footer(ctx, t, pileFront + 2 * 26 + H + 70);
    ctx.restore();
  }

  const api = { drawFrame, SIZE, DURATION };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KageScene = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
