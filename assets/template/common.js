// shared look & helpers — 三角喜剧法则 (every value is a function of t only)
// whole-scene vertical shift (0 = content sits where written; layouts are tuned per shot)
export const Y_SHIFT = 0;

export const C = {
  bg: '#000000',
  cream: '#f3ecd8',
  creamDim: 'rgba(243,236,216,0.55)',
  red: '#e04a34',
  gold: '#dfa64a',
  goldSoft: 'rgba(223,166,74,0.85)',
  gray: '#7d8496',
  blue: '#78b4ff',
  line: 'rgba(243,236,216,0.92)',
  lineDim: 'rgba(243,236,216,0.35)',
};

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const easeOutCubic = k => 1 - Math.pow(1 - clamp(k), 3);
export const easeOutQuint = k => 1 - Math.pow(1 - clamp(k), 5);
export const easeOutBack = k => { k = clamp(k); const c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
export const easeInOut = k => { k = clamp(k); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
export const fadeIn = (t, start, dur) => clamp((t - start) / dur);

export function initPage(id = 'c') {
  const cv = document.getElementById(id);
  const dpr = window.devicePixelRatio || 1;
  const W = window.innerWidth, H = window.innerHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const ctx = cv.getContext('2d');
  return {
    cv, ctx, W, H, dpr,
    begin(t) {
      _T = t || 0;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.translate(0, Y_SHIFT);
    },
  };
}

export function loadFonts() {
  const f = new FontFace('NotoSC', 'url(assets/NotoSansSC-VF.ttf)', { weight: '100 900' });
  return f.load().then(face => {
    document.fonts.add(face);
    return Promise.all([
      document.fonts.load('900 140px NotoSC'),
      document.fonts.load('700 40px NotoSC'),
      document.fonts.load('500 30px NotoSC'),
    ]);
  });
}

export function setFont(ctx, weight, size, family = 'NotoSC') {
  ctx.font = `${weight} ${size}px ${family}, "Microsoft YaHei", sans-serif`;
}

export function drawBg(ctx, W, H, t = 0) {
  // 意见：纯黑背景，去掉所有同心圆与径向光晕
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, -Y_SHIFT, W, H + Y_SHIFT);
}

// rounded-rect path
export function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function seg(ctx, pts, w = 8, color = C.line) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
  ctx.restore();
}

export function dot(ctx, x, y, r, color = C.red) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// big kinetic text with per-char pop-in; hl = substring in hlColor
export function popText(ctx, text, opt) {
  const {
    x, y, size, t, weight = 900, color = C.cream, hl = '', hlColor = C.red,
    align = 'center', start = 0, stagger = 0.055, ls = 4, shadow = true, alpha = 1,
  } = opt;
  ctx.save();
  setFont(ctx, weight, size);
  const chars = [...text];
  const widths = chars.map(ch => ctx.measureText(ch).width + ls);
  const total = widths.reduce((a, b) => a + b, 0) - ls;
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  const hlSet = new Set();
  if (hl) {
    const i = text.indexOf(hl);
    if (i >= 0) for (let k = i; k < i + hl.length; k++) hlSet.add(k);
  }
  ctx.textBaseline = 'alphabetic';
  chars.forEach((ch, i) => {
    const p = easeOutBack((t - start - i * stagger) / 0.42);
    if (p <= 0) { cx += widths[i]; return; }
    const a = clamp(p * 1.15) * alpha;
    const s = lerp(0.82, 1, clamp(p));
    const dy = lerp(46, 0, clamp(p));
    ctx.save();
    ctx.translate(cx + widths[i] / 2, y + dy);
    ctx.scale(s, s);
    ctx.globalAlpha = a;
    if (shadow) {
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 26; ctx.shadowOffsetY = 8;
    }
    ctx.fillStyle = hlSet.has(i) ? hlColor : color;
    ctx.textAlign = 'center';
    setFont(ctx, weight, size);
    ctx.fillText(ch, 0, 0);
    ctx.restore();
    cx += widths[i];
  });
  ctx.restore();
}

// right-side headline block (kicker + lines) sliding in from left
export function sideText(ctx, opt) {
  const {
    x, y, kicker, lines, t, size = 76, kickerColor = C.gold, color = C.cream,
    hl = '', hlColor = C.gold, start = 0, lineGap = 104,
  } = opt;
  const Z = 1.16; // right-column text one size bigger
  const sz = size * Z, lg = lineGap * Z;
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  // kicker
  const ka = fadeIn(t, start, 0.32);
  if (ka > 0) {
    ctx.save();
    ctx.globalAlpha = ka;
    ctx.translate(lerp(-40, 0, easeOutCubic(ka)), 0);
    setFont(ctx, 700, Math.round(34 * Z));
    ctx.fillStyle = kickerColor;
    ctx.fillText(kicker, x, y);
    ctx.restore();
  }
  lines.forEach((line, li) => {
    const st = start + 0.14 + li * 0.12;
    const p = easeOutCubic(fadeIn(t, st, 0.5));
    if (p <= 0) return;
    ctx.save();
    ctx.globalAlpha = p;
    ctx.translate(lerp(-56, 0, p), 0);
    // draw char by char to color the highlight
    const hlSet = new Set();
    if (hl) {
      const i = line.indexOf(hl);
      if (i >= 0) for (let k = i; k < i + hl.length; k++) hlSet.add(k);
    }
    setFont(ctx, 900, sz);
    let cx = x;
    const yy = y + 88 * Z + li * lg;
    [...line].forEach((ch, i) => {
      ctx.fillStyle = hlSet.has(i) ? hlColor : color;
      if (hlSet.has(i)) { ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5; }
      else { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }
      ctx.fillText(ch, cx, yy);
      cx += ctx.measureText(ch).width + 3;
    });
    ctx.restore();
  });
  ctx.restore();
}

// a sheet of paper
export function paper(ctx, x, y, w, h, rot = 0, opt = {}) {
  const { fill = 'rgba(243,236,216,0.10)', stroke = C.lineDim, lw = 3, alpha = 1, scribble = 0 } = opt;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = alpha;
  ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = lw;
  rr(ctx, -w / 2, -h / 2, w, h, 6); ctx.fill(); ctx.stroke();
  if (scribble > 0) {
    ctx.strokeStyle = 'rgba(243,236,216,0.28)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      if (scribble < 0.3 + i * 0.25) break;
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 14, -h / 2 + 18 + i * 16);
      ctx.lineTo(-w / 2 + 14 + (w - 28) * (0.75 - i * 0.18), -h / 2 + 18 + i * 16);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function trashBin(ctx, x, y, s = 1, alpha = 1) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha = alpha;
  ctx.strokeStyle = C.line; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // body (slightly tapered)
  ctx.beginPath();
  ctx.moveTo(-70, -110); ctx.lineTo(-52, 90); ctx.lineTo(52, 90); ctx.lineTo(70, -110);
  ctx.stroke();
  // lid
  ctx.beginPath(); ctx.moveTo(-84, -110); ctx.lineTo(84, -110); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-30, -132); ctx.lineTo(30, -132); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -132); ctx.lineTo(0, -110); ctx.stroke();
  // ribs
  ctx.lineWidth = 4; ctx.strokeStyle = C.lineDim;
  ctx.beginPath(); ctx.moveTo(-18, -80); ctx.lineTo(-12, 60); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(18, -80); ctx.lineTo(12, 60); ctx.stroke();
  // red accent dots (reference style)
  dot(ctx, -62, -70, 5, C.red);
  dot(ctx, 62, -70, 5, C.red);
  dot(ctx, -56, 20, 5, C.red);
  dot(ctx, 56, 20, 5, C.red);
  ctx.restore();
}

export function desk(ctx, x, y, w, opt = {}) {
  const { alpha = 1 } = opt;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = C.line; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x + w / 2, y); ctx.stroke();
  ctx.lineWidth = 7; ctx.strokeStyle = C.lineDim;
  ctx.beginPath(); ctx.moveTo(x - w / 2 + 30, y); ctx.lineTo(x - w / 2 + 18, y + 150); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + w / 2 - 30, y); ctx.lineTo(x + w / 2 - 18, y + 150); ctx.stroke();
  ctx.restore();
}

// line-art person: feet at (x,y), height ~260 at s=1
// ===== global film time + beat-reactive glow (neon-tube) person =====
let _T = 0;
const BEAT_HZ = 1.82; // ≈109 BPM, matches 三角法则.mp3

// parse '#rrggbb' or 'rgba(r,g,b,a)' → [r,g,b,a?]
function _rgbaParts(c) {
  if (c[0] === '#') {
    const h = c.slice(1);
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 1];
  }
  const m = c.match(/rgba?\(([^)]+)\)/);
  if (m) {
    const p = m[1].split(',').map(Number);
    return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
  }
  return [243, 236, 216, 1];
}
function rgba(c, a) {
  const [r, g, b] = _rgbaParts(c);
  return `rgba(${r},${g},${b},${a})`;
}
function _mixWhite(c, k) {
  const [r, g, b] = _rgbaParts(c);
  return `rgb(${Math.round(lerp(r, 255, k))},${Math.round(lerp(g, 255, k))},${Math.round(lerp(b, 255, k))})`;
}
function _lum(c) {
  const [r, g, b] = _rgbaParts(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

// neon-tube stroke: haze → glow → tube → hot core (additive)
function _neon(ctx, drawFn, color, coreW, boost = 1) {
  const core = _mixWhite(color, 0.72);
  // bright (white/cream) tubes bloom fatter than red ones — trim their haze (三稿意见1)
  const bloom = 1 - 0.38 * _lum(color);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = rgba(color, 0.13 * boost);
  ctx.lineWidth = coreW * 3.0 * bloom;
  ctx.shadowColor = rgba(color, 0.9); ctx.shadowBlur = coreW * 7 * bloom;
  drawFn(ctx);
  ctx.strokeStyle = rgba(color, 0.36 * boost);
  ctx.lineWidth = coreW * 1.55 * bloom;
  ctx.shadowBlur = coreW * 3 * bloom;
  drawFn(ctx);
  ctx.strokeStyle = rgba(color, 0.95 * boost);
  ctx.lineWidth = coreW;
  ctx.shadowBlur = coreW * 1.2;
  drawFn(ctx);
  ctx.strokeStyle = core;
  ctx.lineWidth = coreW * 0.42;
  ctx.shadowBlur = coreW * 0.4;
  drawFn(ctx);
  ctx.restore();
}
function _poly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
}

// glow person — same skeleton API as before (armLA/armRA/legLA/legRA/lean/headTilt/face/…)
export function person(ctx, opt) {
  const {
    x, y, s = 1, lean = 0, headTilt = 0, face = 'calm',
    armLA, armRA, legLA, legRA, lw = 8, color = C.line, headR = 30,
  } = opt;
  // skeleton
  const hip = [lean * 26, -128];
  const sh = [lean * 10, -212];
  const head = [sh[0] + lean * 12 + headTilt * 8, sh[1] - 58];
  const aL1 = armLA ? [armLA[0], armLA[1]] : [-38, -150];
  const aL2 = armLA && armLA[2] !== undefined ? [armLA[2], armLA[3] === undefined ? armLA[1] : armLA[3]] : [-30, -96];
  const aR1 = armRA ? [armRA[0], armRA[1]] : [38, -150];
  const aR2 = armRA && armRA[2] !== undefined ? [armRA[2], armRA[3] === undefined ? armRA[1] : armRA[3]] : [30, -96];
  const lL1 = legLA ? [legLA[0], legLA[1]] : [-32, -60];
  const lL2 = legLA && legLA[2] !== undefined ? [legLA[2], legLA[3] === undefined ? legLA[1] : legLA[3]] : [-38, 0];
  const lR1 = legRA ? [legRA[0], legRA[1]] : [32, -60];
  const lR2 = legRA && legRA[2] !== undefined ? [legRA[2], legRA[3] === undefined ? legRA[1] : legRA[3]] : [38, 0];

  // 三稿意见1: white tubes read fatter than red ones at the same lw — thin bright colors
  const coreW = (lw || 8) * (2.57 - 1.58 * _lum(color));
  const pulse = 1 + 0.05 * Math.sin(_T * Math.PI * 2 * BEAT_HZ);

  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);

  // ambient fluorescent fog + floor glow
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const amb = ctx.createRadialGradient(0, -150, 24, 0, -150, 250);
  amb.addColorStop(0, rgba(color, 0.12));
  amb.addColorStop(0.55, rgba(color, 0.05));
  amb.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = amb;
  ctx.fillRect(-280, -420, 560, 460);
  // 地面光晕：压扁的径向渐变，淡到全透明后不再填充，避免出现灰色矩形块
  ctx.save();
  ctx.translate(0, 6); ctx.scale(1, 0.30);
  const fl = ctx.createRadialGradient(0, 0, 6, 0, 0, 150);
  fl.addColorStop(0, rgba(color, 0.22));
  fl.addColorStop(0.55, rgba(color, 0.09));
  fl.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = fl;
  ctx.fillRect(-150, -150, 300, 300);
  ctx.restore();
  ctx.restore();

  // limbs + torso as neon tubes
  const drawBody = (c2) => {
    _poly(c2, [sh, hip]); c2.stroke();
    _poly(c2, [sh, aL1, aL2]); c2.stroke();
    _poly(c2, [sh, aR1, aR2]); c2.stroke();
    _poly(c2, [hip, lL1, lL2]); c2.stroke();
    _poly(c2, [hip, lR1, lR2]); c2.stroke();
  };
  _neon(ctx, drawBody, color, coreW * pulse);

  // head: hollow glowing ring + tiny dark center dot
  _neon(ctx, (c2) => {
    c2.beginPath(); c2.arc(head[0], head[1], headR, 0, Math.PI * 2); c2.stroke();
  }, color, coreW * 0.92 * pulse);
  if (face !== 'none') {
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(11,15,26,0.88)';
    ctx.beginPath();
    ctx.arc(head[0] + headTilt * 6, head[1] - 2, headR * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function sunIcon(ctx, x, y, r, alpha = 1, color = C.gold) {
  ctx.save();
  ctx.translate(x, y); ctx.globalAlpha = alpha;
  ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8);
    ctx.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15);
    ctx.stroke();
  }
  ctx.restore();
}

export function moonIcon(ctx, x, y, r, alpha = 1, color = C.cream) {
  ctx.save();
  ctx.translate(x, y); ctx.globalAlpha = alpha;
  ctx.strokeStyle = color; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.8, Math.PI * 0.35, Math.PI * 1.65); ctx.stroke();
  ctx.beginPath(); ctx.arc(r * 0.42, 0, r * 0.62, Math.PI * 0.62, Math.PI * 1.38); ctx.stroke();
  ctx.restore();
}

// glowing text (used for flying quote / special words)
export function glowText(ctx, text, x, y, size, opt = {}) {
  const {
    weight = 900, color = C.cream, glow = 'rgba(223,166,74,0.55)', blur = 34, alpha = 1,
    align = 'center', rot = 0,
  } = opt;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = alpha;
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  setFont(ctx, weight, size);
  ctx.shadowColor = glow; ctx.shadowBlur = blur;
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 0);
  ctx.shadowBlur = blur * 0.5;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

// gold-bordered rounded card (ref-image style panels)
export function chipCard(ctx, x, y, w, h, opt = {}) {
  const {
    alpha = 1, r = 18, fill = 'rgba(15,20,38,0.82)',
    stroke = 'rgba(223,166,74,0.6)', lw = 3, glow = false,
  } = opt;
  ctx.save();
  ctx.globalAlpha = alpha;
  rr(ctx, x - w / 2, y - h / 2, w, h, r);
  ctx.fillStyle = fill; ctx.fill();
  if (glow) { ctx.shadowColor = 'rgba(223,166,74,0.35)'; ctx.shadowBlur = 26; }
  ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke();
  ctx.restore();
}

// numbered gold badge ①②③
export function numBadge(ctx, x, y, n, r = 26, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = C.gold;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  setFont(ctx, 900, Math.round(r * 1.15));
  ctx.fillStyle = '#141a2c';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(n), x, y + 1);
  ctx.restore();
}

// thought bubble: rounded cloud + trail circles
export function thoughtBubble(ctx, x, y, w, h, alpha = 1, opt = {}) {
  const { fill = 'rgba(20,26,44,0.88)', stroke = C.lineDim, lw = 4, trailX = 0, trailY = 0 } = opt;
  ctx.save();
  ctx.globalAlpha = alpha;
  rr(ctx, x - w / 2, y - h / 2, w, h, Math.min(w, h) / 2.6);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke();
  // tail puffs
  const r1 = 16, r2 = 9;
  const tx = trailX || x - w * 0.22, ty = trailY || y + h / 2 + 22;
  ctx.beginPath(); ctx.arc(tx, ty, r1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(tx - 14, ty + 26, r2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// speech bubble with tail pointing down-left
export function speechBubble(ctx, x, y, w, h, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(20,26,44,0.92)';
  ctx.strokeStyle = C.line; ctx.lineWidth = 5;
  rr(ctx, x - w / 2, y - h / 2, w, h, 22); ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 26, y + h / 2 - 2); ctx.lineTo(x - 12, y + h / 2 + 30); ctx.lineTo(x + 4, y + h / 2 - 2);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// desktop monitor line-art, screen center at (x,y)
export function monitor(ctx, x, y, w, h, alpha = 1, opt = {}) {
  const { screenFill = 'rgba(223,166,74,0.08)' } = opt;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = C.line; ctx.lineWidth = 7; ctx.lineJoin = 'round';
  rr(ctx, x - w / 2, y - h / 2, w, h, 10);
  ctx.fillStyle = screenFill; ctx.fill(); ctx.stroke();
  // stand
  ctx.beginPath(); ctx.moveTo(x, y + h / 2); ctx.lineTo(x, y + h / 2 + 36); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 46, y + h / 2 + 36); ctx.lineTo(x + 46, y + h / 2 + 36); ctx.stroke();
  ctx.restore();
}

// labeled brick
export function brick(ctx, x, y, label, alpha = 1, opt = {}) {
  const { w = 128, h = 54, rot = 0, fill = 'rgba(223,166,74,0.14)', stroke = C.gold } = opt;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = alpha;
  rr(ctx, -w / 2, -h / 2, w, h, 8);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = 3.5; ctx.stroke();
  setFont(ctx, 700, 26);
  ctx.fillStyle = C.gold; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, 1);
  ctx.restore();
}

// example overlay: "举个例子" badge + step chip + a line that wraps the whole frame
export function exampleFrame(ctx, W, H, t, stepLabel, start = 0) {
  const a = fadeIn(t, start, 0.5);
  if (a <= 0) return;
  const M = 34; // margin from frame edge (in Y_SHIFT space, H is full canvas)
  ctx.save();
  ctx.globalAlpha = a;
  // wrap line — rounded rect around whole picture
  ctx.strokeStyle = 'rgba(223,166,74,0.75)';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([]);
  rr(ctx, M, M - Y_SHIFT, W - M * 2, H + Y_SHIFT * 2 - M * 2, 26);
  ctx.stroke();
  // top-left badge "举个例子"
  const bx = M + 8, by = M - Y_SHIFT + 8;
  const bw = 176, bh = 56;
  rr(ctx, bx, by, bw, bh, 28);
  ctx.fillStyle = C.gold; ctx.fill();
  setFont(ctx, 900, 30);
  ctx.fillStyle = '#0b0f1a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('举个例子', bx + bw / 2, by + bh / 2 + 1);
  // step chip to the right of badge
  if (stepLabel) {
    const sw = 250, sx = bx + bw + 16, sy = by;
    rr(ctx, sx, sy, sw, bh, 28);
    ctx.fillStyle = 'rgba(223,166,74,0.18)'; ctx.fill();
    ctx.strokeStyle = C.gold; ctx.lineWidth = 2.5; ctx.stroke();
    setFont(ctx, 800, 26);
    ctx.fillStyle = C.gold;
    ctx.fillText(stepLabel, sx + sw / 2, sy + bh / 2 + 1);
  }
  ctx.restore();
}
