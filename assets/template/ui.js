// shared UI pieces for 什么是Sketch喜剧 — every value derives from t
import {
  C, Y_SHIFT, clamp, lerp, rr, seg, setFont, fadeIn,
  easeOutCubic, easeOutBack, easeOutQuint, glowText,
} from './common.js';

// ---------- boot helpers ----------
export function loadImg(src) {
  const img = new Image();
  const ready = new Promise(res => { img.onload = res; img.onerror = res; });
  img.src = src;
  return { img, ready };
}

export function mount(frame, dur, ready) {
  window.film = { frame, duration: dur, ready };
  if (!window.filmHost) {
    const t0 = performance.now();
    const loop = () => { frame(((performance.now() - t0) / 1000) % dur); requestAnimationFrame(loop); };
    Promise.resolve(ready).then(loop);
  }
}

// ---------- text ----------
export function wrapLines(ctx, text, size, maxW, weight = 900) {
  setFont(ctx, weight, size);
  const lines = [];
  let cur = '';
  for (const ch of [...text]) {
    if (ch === '\n') { lines.push(cur); cur = ''; continue; }
    if (ctx.measureText(cur + ch).width > maxW && cur) { lines.push(cur); cur = ch; }
    else cur += ch;
  }
  if (cur) lines.push(cur);
  return lines;
}

// 一句话里多处着色：[['直人', C.blue], ['怪人', C.red]]
function markColorAt(line, i, marks) {
  for (const m of marks) {
    const mt = Array.isArray(m) ? m[0] : m.text;
    const mc = Array.isArray(m) ? m[1] : m.color;
    let p = line.indexOf(mt);
    while (p >= 0) {
      if (i >= p && i < p + mt.length) return mc;
      p = line.indexOf(mt, p + 1);
    }
  }
  return null;
}

// centered multi-line word block, char-by-char rise-in
export function block(ctx, text, x, y, size, t, opt = {}) {
  const {
    start = 0, weight = 900, color = C.cream, hl = '', hlColor = C.gold,
    hl2 = '', hl2Color = C.gold, marks = [],
    align = 'center', gap = 1.28, stagger = 0.03, lineGap = 0,
  } = opt;
  const lines = text.split('\n');
  const lh = size * gap + lineGap;
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  lines.forEach((line, li) => {
    const st = start + li * 0.12;
    const p = fadeIn(t, st, 0.42);
    if (p <= 0) return;
    const yy = y + li * lh + lerp(26, 0, easeOutCubic(p));
    const e = clamp(p * 1.2);
    setFont(ctx, weight, size);
    let w = 0;
    [...line].forEach(ch => { w += ctx.measureText(ch).width + 2; });
    const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    let cx = x0;
    [...line].forEach((ch, i) => {
      const cp = easeOutBack((t - st - i * stagger) / 0.4);
      const cw = ctx.measureText(ch).width + 2;
      if (cp > 0) {
        const hi = hl && line.indexOf(hl) >= 0 && i >= line.indexOf(hl) && i < line.indexOf(hl) + hl.length;
        const hi2 = hl2 && line.indexOf(hl2) >= 0 && i >= line.indexOf(hl2) && i < line.indexOf(hl2) + hl2.length;
        const mc = marks.length ? markColorAt(line, i, marks) : null;
        ctx.save();
        ctx.globalAlpha = clamp(cp) * e;
        ctx.translate(cx + cw / 2, yy + lerp(18, 0, clamp(cp)));
        ctx.scale(lerp(0.86, 1, clamp(cp)), lerp(0.86, 1, clamp(cp)));
        ctx.textAlign = 'center';
        ctx.fillStyle = mc || (hi ? hlColor : hi2 ? hl2Color : color);
        if (mc) {
          ctx.shadowColor = mc[0] === '#' ? mc + 'aa' : mc;
          ctx.shadowBlur = 24;
        } else if (hi || hi2) { ctx.shadowColor = 'rgba(223,166,74,0.55)'; ctx.shadowBlur = 26; }
        else { ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 6; }
        setFont(ctx, weight, size);
        ctx.fillText(ch, 0, 0);
        ctx.restore();
      }
      cx += cw;
    });
  });
  ctx.restore();
}

// ---------- top-left section tag (文稿要求：左上角固定标注) ----------
export function cornerTag(ctx, label, alpha = 1) {
  if (!label || alpha <= 0.01) return;
  const x = 64, y = -Y_SHIFT + 82;
  ctx.save();
  ctx.globalAlpha = alpha;
  setFont(ctx, 800, 42);
  const w = ctx.measureText(label).width;
  rr(ctx, x, y - 42, w + 82, 84, 18);
  ctx.fillStyle = 'rgba(8,10,16,0.9)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(223,166,74,0.7)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = C.gold;
  ctx.fillRect(x + 18, y - 20, 5, 40);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(243,236,216,0.96)';
  ctx.fillText(label, x + 40, y + 2);
  ctx.restore();
}

// ---------- pills ----------
export function pill(ctx, text, cx, cy, alpha = 1, opt = {}) {
  const {
    size = 40, color = C.gold, fill = 'rgba(223,166,74,0.16)', padX = 34, h = 74, weight = 800,
    strokeAlpha = 1,
  } = opt;
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  setFont(ctx, weight, size);
  const w = ctx.measureText(text).width + padX * 2;
  rr(ctx, cx - w / 2, cy - h / 2, w, h, h / 2);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.globalAlpha = alpha * strokeAlpha; ctx.stroke();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 2);
  ctx.restore();
  return w;
}

// ---------- photos ----------
export function photoPanel(ctx, img, cx, cy, w, h, alpha = 1, opt = {}) {
  if (alpha <= 0.01) return;
  const { border = C.gold, r = 16, glow = true, pad = 12, cover = false } = opt;
  ctx.save();
  ctx.globalAlpha = clamp(alpha * 1.15);
  rr(ctx, cx - w / 2 - pad, cy - h / 2 - pad, w + pad * 2, h + pad * 2, r + 8);
  ctx.fillStyle = 'rgba(223,166,74,0.14)';
  if (glow) { ctx.shadowColor = 'rgba(223,166,74,0.35)'; ctx.shadowBlur = 32; }
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = border; ctx.lineWidth = 4; ctx.stroke();

  ctx.beginPath(); rr(ctx, cx - w / 2, cy - h / 2, w, h, r); ctx.clip();
  ctx.fillStyle = 'rgba(6,9,16,0.95)';
  ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
  if (img && img.width) {
    const s = cover ? Math.max(w / img.width, h / img.height)
                    : Math.min(w / img.width, h / img.height);
    const dw = img.width * s, dh = img.height * s;
    ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
  }
  ctx.restore();
}

// 一心不二用 template: photo left, question → answer right
export function qaPanel(ctx, img, t, opt = {}) {
  const {
    q = '', a = '', qStart = 0.25, aStart = 1.45,
    px = 520, py = 546, pw = 800, ph = 500, tx = 1010, ty = 520, qs = 92, as = 60,
    hl = '', hlColor = C.red,
  } = opt;
  const ia = fadeIn(t, 0.1, 0.45);
  if (ia > 0) {
    ctx.save();
    ctx.translate(0, lerp(26, 0, easeOutCubic(ia)));
    photoPanel(ctx, img, px, py, pw, ph, ia);
    ctx.restore();
  }
  const qa = fadeIn(t, qStart, 0.4);
  const aa = fadeIn(t, aStart, 0.45);
  if (qa > 0) {
    const sh = easeOutCubic(clamp((t - aStart) / 0.45));
    const size = lerp(qs, 62, sh);
    ctx.save();
    ctx.globalAlpha = qa;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    setFont(ctx, 900, size);
    ctx.shadowColor = 'rgba(223,166,74,0.45)'; ctx.shadowBlur = lerp(28, 14, sh);
    ctx.fillStyle = sh > 0.5 ? C.gold : C.cream;
    ctx.fillText(q, tx, lerp(ty, ty - 96, sh));
    ctx.restore();
  }
  if (aa > 0) {
    ctx.save();
    ctx.globalAlpha = aa;
    ctx.translate(0, lerp(30, 0, easeOutCubic(aa)));
    const lines = wrapLines(ctx, a, as, 830, 900);
    setFont(ctx, 900, as);
    lines.forEach((line, i) => {
      let cx = tx;
      const hi0 = hl ? line.indexOf(hl) : -1;
      [...line].forEach((ch, ci) => {
        const isNum = /[0-9]/.test(ch);
        const inHl = hi0 >= 0 && ci >= hi0 && ci < hi0 + hl.length;
        ctx.fillStyle = isNum || inHl ? hlColor : C.cream;
        ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5;
        ctx.fillText(ch, cx, ty + 34 + i * as * 1.34);
        cx += ctx.measureText(ch).width + 2;
      });
    });
    ctx.restore();
  }
}

// ---------- drawings ----------
export function burger(ctx, x, y, s = 1, a = 1) {
  if (a <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y); ctx.scale(s, s);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = C.gold; ctx.lineWidth = 7;
  ctx.fillStyle = 'rgba(223,166,74,0.12)';
  // top bun
  ctx.beginPath();
  ctx.moveTo(-150, -20);
  ctx.quadraticCurveTo(-150, -130, 0, -130);
  ctx.quadraticCurveTo(150, -130, 150, -20);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // sesame
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(243,236,216,0.75)';
  [[-70, -80], [-20, -95], [40, -78], [92, -60], [-110, -52]].forEach(([sx, sy]) => {
    ctx.beginPath(); ctx.ellipse(sx, sy, 9, 5, 0, 0, Math.PI * 2); ctx.stroke();
  });
  // lettuce
  ctx.strokeStyle = C.gold; ctx.lineWidth = 7;
  ctx.beginPath();
  for (let i = 0; i <= 12; i++) {
    const px = -150 + i * 25;
    const py = i === 0 ? -18 : -18 + (i % 2 ? -12 : 10);
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.stroke();
  // patty
  ctx.fillStyle = 'rgba(224,74,52,0.30)';
  rr(ctx, -148, 0, 296, 34, 16); ctx.fill();
  ctx.strokeStyle = C.red; ctx.lineWidth = 5; ctx.stroke();
  // bottom bun
  ctx.fillStyle = 'rgba(223,166,74,0.12)';
  ctx.strokeStyle = C.gold; ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-150, 46);
  ctx.lineTo(150, 46);
  ctx.quadraticCurveTo(150, 108, 0, 108);
  ctx.quadraticCurveTo(-150, 108, -150, 46);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// ---------- 栗子（🌰）：三种不同画风，用于「例子」页 ----------
function chestnutBody(ctx, r) {
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.98);
  ctx.bezierCurveTo(r * 0.60, -r * 0.90, r * 0.88, -r * 0.14, r * 0.63, r * 0.60);
  ctx.bezierCurveTo(r * 0.44, r * 0.99, -r * 0.44, r * 0.99, -r * 0.63, r * 0.60);
  ctx.bezierCurveTo(-r * 0.88, -r * 0.14, -r * 0.60, -r * 0.90, 0, -r * 0.98);
  ctx.closePath();
}

function chestnutCap(ctx, r) {
  ctx.beginPath();
  ctx.moveTo(-r * 0.60, -r * 0.46);
  ctx.quadraticCurveTo(-r * 0.64, -r * 1.03, 0, -r * 0.99);
  ctx.quadraticCurveTo(r * 0.64, -r * 1.03, r * 0.60, -r * 0.46);
  ctx.quadraticCurveTo(r * 0.30, -r * 0.24, 0, -r * 0.24);
  ctx.quadraticCurveTo(-r * 0.30, -r * 0.24, -r * 0.60, -r * 0.46);
  ctx.closePath();
}

// style: 'solid' 平涂写实 | 'line' 线稿排线 | 'crack' 裂开两半
export function chestnut(ctx, x, y, r, style = 'solid', a = 1, t = 0) {
  if (a <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = clamp(a);
  ctx.translate(x, y);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  if (style === 'line') {
    // 线稿：奶白轮廓 + 金帽 + 斜排线
    ctx.strokeStyle = 'rgba(243,236,216,0.95)';
    ctx.lineWidth = r * 0.06;
    chestnutBody(ctx, r); ctx.stroke();
    // 帽：浅金填充 + 描边
    ctx.save();
    chestnutCap(ctx, r);
    ctx.fillStyle = 'rgba(223,166,74,0.16)'; ctx.fill();
    ctx.strokeStyle = C.gold; ctx.lineWidth = r * 0.05; ctx.stroke();
    ctx.restore();
    // 帽上的短竖线
    ctx.save();
    chestnutCap(ctx, r); ctx.clip();
    ctx.strokeStyle = 'rgba(223,166,74,0.55)'; ctx.lineWidth = r * 0.028;
    for (let i = -3; i <= 3; i++) {
      const px = i * r * 0.16;
      ctx.beginPath(); ctx.moveTo(px, -r * 1.02); ctx.lineTo(px + r * 0.02, -r * 0.28); ctx.stroke();
    }
    ctx.restore();
    // 果肉斜排线（只在下半部）
    ctx.save();
    chestnutBody(ctx, r); ctx.clip();
    ctx.strokeStyle = 'rgba(243,236,216,0.24)'; ctx.lineWidth = r * 0.030;
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(i * r * 0.22 - r * 0.34, -r * 0.18);
      ctx.lineTo(i * r * 0.22 + r * 0.12, r);
      ctx.stroke();
    }
    ctx.restore();
    // 梗
    ctx.strokeStyle = 'rgba(243,236,216,0.9)'; ctx.lineWidth = r * 0.05;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.96);
    ctx.quadraticCurveTo(r * 0.06, -r * 1.12, r * 0.18, -r * 1.18);
    ctx.stroke();
  } else if (style === 'crack') {
    // 裂开两半：两半分开、露出奶白断面
    const open = lerp(0, 1, clamp(t / 0.55));
    const half = (dir) => {
      ctx.save();
      ctx.translate(dir * (r * 0.16 + open * r * 0.56), 0);
      ctx.rotate(dir * (0.10 + open * 0.30));
      const g = ctx.createLinearGradient(0, -r, 0, r);
      g.addColorStop(0, dir < 0 ? '#b8753c' : '#c07c40');
      g.addColorStop(1, dir < 0 ? '#7a4623' : '#7f4a25');
      ctx.fillStyle = g;
      chestnutBody(ctx, r * 0.90); ctx.fill();
      ctx.strokeStyle = 'rgba(223,166,74,0.85)'; ctx.lineWidth = r * 0.045;
      chestnutBody(ctx, r * 0.90); ctx.stroke();
      // 断面果肉（朝向中线的月牙）
      ctx.beginPath();
      ctx.moveTo(-dir * r * 0.04, -r * 0.86);
      ctx.bezierCurveTo(dir * r * 0.04, -r * 0.50, dir * r * 0.04, r * 0.36, -dir * r * 0.10, r * 0.86);
      ctx.lineTo(-dir * r * 0.46, r * 0.34);
      ctx.bezierCurveTo(-dir * r * 0.38, -r * 0.10, -dir * r * 0.34, -r * 0.58, -dir * r * 0.04, -r * 0.86);
      ctx.closePath();
      ctx.fillStyle = 'rgba(246,233,196,0.95)'; ctx.fill();
      ctx.strokeStyle = 'rgba(223,166,74,0.45)'; ctx.lineWidth = r * 0.022; ctx.stroke();
      ctx.restore();
    };
    half(-1); half(1);
    // 上方掉落的小碎屑
    ctx.fillStyle = 'rgba(223,166,74,0.7)';
    for (let i = 0; i < 4; i++) {
      const dx = (i - 1.5) * r * 0.26;
      const dy = -r * 1.34 - i * r * 0.12 + Math.sin(t * 3 + i) * 3;
      ctx.beginPath(); ctx.arc(dx, dy, r * 0.035, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // 平涂写实：带光泽、深色帽
    const g = ctx.createLinearGradient(0, -r, 0, r);
    g.addColorStop(0, '#c8823f');
    g.addColorStop(0.55, '#a35f2e');
    g.addColorStop(1, '#6f3f20');
    ctx.fillStyle = g;
    chestnutBody(ctx, r); ctx.fill();
    ctx.strokeStyle = 'rgba(223,166,74,0.9)'; ctx.lineWidth = r * 0.05;
    chestnutBody(ctx, r); ctx.stroke();
    // 帽
    const gc = ctx.createLinearGradient(0, -r, 0, -r * 0.2);
    gc.addColorStop(0, '#7b4d2a'); gc.addColorStop(1, '#5c3619');
    ctx.fillStyle = gc;
    chestnutCap(ctx, r); ctx.fill();
    ctx.strokeStyle = 'rgba(223,166,74,0.75)'; ctx.lineWidth = r * 0.035;
    chestnutCap(ctx, r); ctx.stroke();
    // 帽上的小点
    ctx.fillStyle = 'rgba(243,236,216,0.35)';
    [[-0.30, -0.66], [-0.10, -0.80], [0.14, -0.78], [0.34, -0.62], [-0.02, -0.56]].forEach(([ux, uy]) => {
      ctx.beginPath(); ctx.arc(ux * r, uy * r, r * 0.045, 0, Math.PI * 2); ctx.fill();
    });
    // 高光
    ctx.save();
    chestnutBody(ctx, r); ctx.clip();
    ctx.fillStyle = 'rgba(255,236,200,0.22)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.30, -r * 0.02, r * 0.20, r * 0.34, -0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // 梗
    ctx.strokeStyle = '#6f4325'; ctx.lineWidth = r * 0.10;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.96);
    ctx.quadraticCurveTo(r * 0.06, -r * 1.12, r * 0.16, -r * 1.20);
    ctx.stroke();
  }
  ctx.restore();
}

export function speedLines(ctx, x, y, w, a = 1, dir = -1) {
  if (a <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = 'rgba(223,166,74,0.55)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const yy = y - 160 + i * 40;
    const len = 90 + ((i * 53) % 130);
    ctx.lineWidth = 3 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(x, yy);
    ctx.lineTo(x + dir * (w + len), yy);
    ctx.stroke();
  }
  ctx.restore();
}

// steps rising to the right — used for 升级/三番
// ---------- example shot: photo left + 怪人/直人 right ----------
export function example(ctx, img, t, opt = {}) {
  const { title = '', guai = '', zhi = '', px = 560, py = 520, pw = 820, ph = 500,
    label = '举个例子' } = opt;
  // 意见10/14/15：顶部金黄「举个例子」四个大字
  const la = fadeIn(t, 0.05, 0.4);
  if (la > 0) {
    ctx.save();
    ctx.globalAlpha = la;
    setFont(ctx, 900, 104); ctx.fillStyle = C.gold;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(223,166,74,0.45)'; ctx.shadowBlur = 34;
    ctx.fillText(label, 960, 186);
    ctx.restore();
  }
  const ia = fadeIn(t, 0.15, 0.45);
  if (ia > 0) {
    ctx.save();
    ctx.translate(0, lerp(28, 0, easeOutCubic(ia)));
    photoPanel(ctx, img, px, py, pw, ph, ia);
    ctx.restore();
  }
  const ta = fadeIn(t, 0.6, 0.45);
  if (ta > 0) {
    ctx.save();
    ctx.globalAlpha = ta;
    glowText(ctx, title, 1046, 372, 88, { color: C.gold, glow: 'rgba(223,166,74,0.5)', blur: 32, align: 'left' });
    ctx.restore();
  }
  const rows = [
    ['怪人', guai, C.red, 'rgba(224,74,52,0.16)', 1.25, 466],
    ['直人', zhi, C.blue, 'rgba(120,180,255,0.14)', 1.75, 592],
  ];
  rows.forEach(([lab, txt, color, fill, st, yy]) => {
    const p = fadeIn(t, st, 0.4);
    if (p <= 0) return;
    ctx.save();
    ctx.globalAlpha = p;
    ctx.translate(0, lerp(22, 0, easeOutCubic(p)));
    pill(ctx, lab, 1108, yy, 1, { color, fill, size: 40, h: 74, padX: 34 });
    const lines = wrapLines(ctx, txt, 54, 620, 800);
    setFont(ctx, 800, 54);
    ctx.fillStyle = C.cream;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    lines.forEach((l, i) => ctx.fillText(l, 1210, yy + 2 + i * 66));
    ctx.restore();
  });
}

// steps rising to the right — used for 升级/三番
export function stairs(ctx, items, x, y, stepW, stepH, t, opt = {}) {
  const { start = 0, color = C.cream, hi = C.gold, size = 46 } = opt;
  items.forEach((label, i) => {
    const p = fadeIn(t, start + i * 0.45, 0.4);
    if (p <= 0) return;
    const bx = x + i * stepW;
    const by = y - i * stepH;
    ctx.save();
    ctx.globalAlpha = clamp(p);
    ctx.translate(0, lerp(24, 0, easeOutCubic(p)));
    rr(ctx, bx, by - 76, stepW - 26, 76, 10);
    ctx.fillStyle = 'rgba(223,166,74,0.13)';
    ctx.fill();
    ctx.strokeStyle = i === items.length - 1 ? hi : 'rgba(223,166,74,0.55)';
    ctx.lineWidth = 3; ctx.stroke();
    setFont(ctx, 800, size);
    ctx.fillStyle = i === items.length - 1 ? hi : color;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, bx + (stepW - 26) / 2, by - 38);
    ctx.restore();
  });
}
