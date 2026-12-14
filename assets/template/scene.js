// page scaffold + 复用图形件：一个镜头 = 纯黑底 + 左上角角标 + 自定义绘制
import { initPage, loadFonts, drawBg, setFont, rr, C, clamp, lerp, fadeIn, easeOutCubic } from './common.js';
import { mount, cornerTag, block, pill } from './ui.js';

// 一个镜头 = 纯黑底 + 左上角角标 + 自定义绘制
export function shot({ dur, tag = '', paint }) {
  const P = initPage();
  const ready = loadFonts();
  function frame(t) {
    const { ctx, W, H } = P;
    P.begin(t);
    drawBg(ctx, W, H, t);
    if (tag) cornerTag(ctx, tag, fadeIn(t, 0.05, 0.4));
    paint(ctx, t, W, H);
  }
  mount(frame, dur, ready);
  return P;
}

export const T = block;

// 灰色小注释（只用于一句话以内的补充）
export function note(ctx, text, x, y, size, t, opt = {}) {
  const { start = 0, align = 'center', color = 'rgba(243,236,216,0.72)' } = opt;
  const a = fadeIn(t, start, 0.4);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  setFont(ctx, 700, size);
  ctx.fillStyle = color;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + lerp(12, 0, easeOutCubic(a)));
  ctx.restore();
}

// 台词气泡（尾巴朝下）
export function speech(ctx, x, y, w, h, text, size, t, start = 0) {
  const a = fadeIn(t, start, 0.36);
  if (a <= 0) return;
  const s = lerp(0.86, 1, easeOutCubic(a));
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y); ctx.scale(s, s);
  rr(ctx, -w / 2, -h / 2, w, h, 24);
  ctx.fillStyle = 'rgba(10,14,24,0.94)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(243,236,216,0.85)'; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-30, h / 2 - 2); ctx.lineTo(-16, h / 2 + 34); ctx.lineTo(4, h / 2 - 2);
  ctx.closePath(); ctx.fillStyle = 'rgba(10,14,24,0.94)'; ctx.fill();
  ctx.strokeStyle = 'rgba(243,236,216,0.85)'; ctx.stroke();
  setFont(ctx, 800, size);
  ctx.fillStyle = C.cream;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 2);
  ctx.restore();
}

// 观众：一排排圆脑袋 + 肩线
export function audience(ctx, x0, x1, y0, rows, perRow, a = 1, opt = {}) {
  const { r = 22, gap = 118, rowGap = 74, color = 'rgba(243,236,216,0.30)' } = opt;
  if (a <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let j = 0; j < rows; j++) {
    const y = y0 + j * rowGap;
    const n = perRow;
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + (j % 2) * 0.5) * gap;
      if (x > x1) continue;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y + r + 30, r * 1.55, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// 链条：沿折线画串联的椭圆环
export function chain(ctx, pts, a = 1, opt = {}) {
  const { step = 44, rx = 22, ry = 13, color = C.gold, lw = 5 } = opt;
  if (a <= 0.01 || pts.length < 2) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = color; ctx.lineWidth = lw;
  let acc = 0, k = 0;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    const len = Math.hypot(x1 - x0, y1 - y0);
    const ang = Math.atan2(y1 - y0, x1 - x0);
    let d = step - (acc % step);
    while (d < len) {
      const px = x0 + (d / len) * (x1 - x0);
      const py = y0 + (d / len) * (y1 - y0);
      ctx.save();
      ctx.translate(px, py); ctx.rotate(ang + (k % 2 ? Math.PI / 2 : 0));
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      d += step; k++;
    }
    acc += len;
  }
  ctx.restore();
}

// 汗滴（慌乱）
export function sweat(ctx, x, y, a = 1, color = C.blue) {
  if (a <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = color;
  [[0, 0, 1], [26, 18, 0.75], [-22, 26, 0.6]].forEach(([dx, dy, k]) => {
    ctx.beginPath();
    ctx.moveTo(x + dx, y + dy - 14 * k);
    ctx.quadraticCurveTo(x + dx + 7 * k, y + dy + 2 * k, x + dx, y + dy + 9 * k);
    ctx.quadraticCurveTo(x + dx - 7 * k, y + dy + 2 * k, x + dx, y + dy - 14 * k);
    ctx.fill();
  });
  ctx.restore();
}

// 金色下划线（标题强调）
export function underline(ctx, x, y, w, a = 1, color = C.gold, lw = 6) {
  if (a <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
  ctx.restore();
}

export { pill, cornerTag, C };
