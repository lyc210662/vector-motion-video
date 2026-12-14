# API 速查

三个库都在工程根目录：`common.js`（画布 / 基础图形）、`ui.js`（版式件）、`scene.js`（镜头脚手架 + 场景件）。

## 一个镜头的最小骨架

```html
<!doctype html>
<html><head><meta charset="utf-8"><style>html,body{margin:0;background:#000}</style></head>
<body><canvas id="c"></canvas>
<script type="module">
import { C, fadeIn, lerp, easeOutCubic } from './common.js';
import { block, pill } from './ui.js';
import { shot } from './scene.js';

const DUR = 3.6;                        // build.py 会重写这里

shot({ dur: DUR, tag: '直人', paint(ctx, t, W, H) {
  block(ctx, '直人是什么？', 960, 480, 104, t, { start: 0.1, hl: '直人', hlColor: C.gold });
  block(ctx, '认真对待那件荒唐事的人', 960, 640, 72, t, { start: 0.5 });
}});
</script></body></html>
```

`shot()` 已处理：画布初始化、字体加载、纯黑背景、左上角角标（`tag`）、每帧 `P.begin(t)`、适配 `DUR`。
`paint(ctx, t, W, H)` 里只画内容，不要自己 `clearRect` 或画背景。

---

## common.js

```js
C                      // 调色板，见 style-guide.md
clamp(v,a=0,b=1) lerp(a,b,k)
easeOutCubic(k) easeOutQuint(k) easeOutBack(k) easeInOut(k)
fadeIn(t, start, dur)  // → 0..1，最常用
initPage(id='c') → { ctx, W, H, begin(t) }
loadFonts() → Promise
setFont(ctx, weight, size, family='NotoSC')
drawBg(ctx, W, H, t)
rr(ctx, x, y, w, h, r)              // 内部 beginPath，画环形需自写
seg(ctx, pts, w, color)             // 折线
dot(ctx, x, y, r, color)
glowText(ctx, text, x, y, size, opt)
person(ctx, opt)                    // 火柴人
```

### person(ctx, opt)

```js
person(ctx, {
  x: 560, y: 820,        // y = 脚底
  s: 1.2,                // 整体缩放
  lean: -0.15,           // 整体倾斜
  headTilt: 0.2,         // 头部水平偏移
  color: C.blue,
  lw: 8,
  headR: 30,
  face: 'calm',          // 'none' 关闭面部小点
  armLA: [-38, -150, -30, -96],   // [肘x, 肘y, 手x, 手y]
  armRA: [38, -150, 30, -96],
  legLA: [-32, -60, -38, 0],
  legRA: [32, -60, 38, 0],
});
```

**坐标语义**：四肢点位是相对**脚底原点**的绝对坐标，不是相对关节。
肩在 `y≈-212`，髋在 `y≈-128`，头心在 `y≈-270`。
抬手 → y 比 -212 更负（-300）；前伸 → x 加大（±110）。

**倒立**：`ctx.translate(x, y); ctx.rotate(Math.PI)` 后调用，anchor 仍在脚底（此时脚在最上方）。倒立时手臂要明显外张（如 `[-34,-150,-96,-302]`），贴身体会糊成一根柱子。

其他图形件：`paper / desk / trashBin / monitor / speechBubble / thoughtBubble / chipCard / numBadge / brick / sunIcon / moonIcon / sideText / popText / exampleFrame`。

---

## ui.js

### block(ctx, text, x, y, size, t, opt) — 逐字升起的主文字

```js
block(ctx, '第一行\n第二行', 960, 480, 104, t, {
  start: 0.1,        // 起始时间
  weight: 900,
  color: C.cream,
  hl: '关键',        // 高亮子串（第一处匹配）
  hlColor: C.gold,
  hl2: '次要', hl2Color: C.red,   // 第二个高亮
  marks: [['直人', C.blue], ['怪人', C.red]],  // 多处/多词着色：命中该行的所有出现位置
  align: 'center',   // 'left' | 'right'
  gap: 1.28,         // 行距 = size * gap
  stagger: 0.03,     // 逐字间隔
  lineGap: 0,        // 额外行距
});
```

`y` 是**第一行的 alphabetic 基线**。不会自动折行，换行必须写 `\n`。

`marks` 按「所有出现位置」着色，优先级 marks > hl > hl2；同一句里出现「直人和怪人」这类两个角色词时用它，`hl` 只认第一处。

### cornerTag(ctx, label, alpha)
左上角角标，42pt，固定位置。`tag` 参数走 `shot()` 更省事。

### pill(ctx, text, cx, cy, alpha, opt)
胶囊标签，`{ size=40, color=C.gold, h=74, padX=34 }`。用于人名/角色/节目名。放在人物头顶时，底边距头顶 ≥ 40px。

### 其他版式件

| 函数 | 用途 |
|---|---|
| `wrapLines(ctx, text, size, maxW, weight)` | 手动折行，返回行数组 |
| `photoPanel(ctx, img, cx, cy, w, h, alpha, {cover})` | 剧照面板（带框） |
| `qaPanel(ctx, img, t, opt)` | 问 → 答 两段式剧照页 |
| `example(ctx, img, t, opt)` | 「举个例子」剧照页：顶部标题 + 剧照 + 直人/怪人两行 |
| `stairs(ctx, items, x, y, stepW, stepH, t, opt)` | 阶梯列表 |
| `chestnut(ctx, x, y, r, style, a, t)` | 栗子，`style: 'solid' | 'line' | 'crack'` |
| `speedLines(ctx, x, y, w, a, dir)` | 速度线 |
| `burger(ctx, x, y, s, a)` | 汉堡（模型图，长文档用） |
| `loadImg(src)` | 预加载图，返回 Promise |
| `mount(frame, dur, ready)` | 由 `shot()` 内部调用，一般不用手写 |

---

## scene.js

```js
shot({ dur, tag, paint })       // 镜头脚手架
T = block                       // 简写
note(ctx, text, x, y, size, t, {start, align, color})   // 一句话注释（唯一允许的灰字）
speech(ctx, cx, cy, w, h, text, size, t, start)         // 台词气泡，尾巴朝下
audience(ctx, x0, x1, y0, rows, perRow, a, {r, gap, rowGap, color})  // 台下观众
chain(ctx, pts, a, {step, rx, ry, color, lw})           // 铁链，沿折线串椭圆
sweat(ctx, x, y, a, color)                              // 汗滴
underline(ctx, x, y, w, a, color, lw)                   // 金色下划线
```

`audience` 的 `x0/x1` 是首末列中心的范围，`y0` 是第一排脑袋的 y。
`chain` 的 `pts` 是折线拐点，链条会按 `step` 均分画环。

---

## build.py

改 `SHOTS = [('s01', 5.2), ...]` 后运行 `python build.py`，它会：

1. 把每镜的 `const DUR = x;` 改成表里的值
2. 生成 `film.html`：`<iframe src="sNN.html#t=0,DUR" at="起点">` + 一个 `<audio src="assets/bgm.mp3">`
3. 把总时长写进 `extract_events.py` / `make_sfx.py` 的 `TOTAL`

**片长由 BGM 决定**：`film.html` 的时长跟 audio 走。所以 `assets/bgm.mp3` 必须裁成正好等于总时长。

## extract_events.py / make_sfx.py

`extract_events.py` 里的 `LOOP` 是「每镜内部的节拍表」：`{ 's01': [(0.10,'pop'), (0.35,'pop')] }`，时间相对该镜起点。可用的音型：`pop / tick / scroll / lock / drum_heavy / drum_light / slot`。
`python extract_events.py && python make_sfx.py` → `events.json` + `sfx.wav`。
