---
name: vector-motion-video
description: 把中文文稿（docx/md/txt）做成「纯黑底 + 米白大字 + 红金高亮 + 荧光火柴人」的知识类短视频，产出 1920×1080 MP4。当用户给一篇文稿说「按这个做视频」「按之前的要求制作」「根据这篇文稿出片」，或给一份修改意见 docx 要求改片时使用。也适用于该风格的改稿、加镜头、调节奏。无口播、无滚动字幕、音效分层、渲染前必须抽帧自检。
agent_created: true
---

# 文稿 → 矢量知识短片

把一篇中文文稿拆成 25–35 个镜头，每镜一个独立 HTML 画布动画，用 OpenFilm 串成时间轴并渲染，再与 BGM + 分层音效混音成片。

**风格是硬约定**：纯黑背景、米白大字、金/红高亮、荧光火柴人、左上角角标、老虎机开场定格标题、无口播、无滚动字幕（句子只以关键词短句呈现）。不要自作主张加渐变背景、圆环、光晕层、字幕条。

## 环境

- OpenFilm CLI：`~/.workbuddy/skills/openfilm/bin/openfilm`（同目录有 `ffmpeg` / `ffprobe`）
- Python 3 + Pillow（拼总览图）
- 本 skill 自带：`assets/template/`（脚手架 6 个文件）、`assets/fonts/NotoSansSC-VF.ttf`、`assets/examples/`（6 个版式范例）

## 全流程

### 1. 拆稿

```bash
python <skill>/scripts/extract_docx.py 文稿.docx --out ./_doc --sheet
```

读 `_doc/script.txt`（按文档顺序标了段落号和图片位置），看 `_doc/sheet.png` 判断配图性质：

- **实拍剧照** → 用 `photoPanel` / `example` / `qaPanel` 放到画面上
- **往期视频截图（风格参考）** → 不放进成片，只用来对齐风格；全部画面自己矢量绘制

文稿里的「第 X 条意见 + 截图」是修改稿，走文末「改稿流程」。

### 2. 定镜表

把文稿切成镜头，先写表再写代码。原则：

- 一个观点一镜；出现「而且 / 另外 / 还有 / 其次」就拆
- 每镜一句话摘要 + 预计时长（参照 `references/style-guide.md` 第 6 节的时长表）
- 30 镜 ≈ 110s；用户给了时长上限就按比例压，优先删重复例子和过渡页，不删定义与结论
- 标注每镜的 `tag`（角标文案）与镜头类型（开场 / 大字 / 图形 / 例子 / 提问 / 总结）

镜表写成表格给用户确认，再动代码。总时长超目标 10% 以上要主动提出删减方案。

### 3. 建工程

```bash
python <skill>/scripts/init_project.py ../新片名 --title "标题" --shots 30 \
    --bgm "<你的BGM路径.mp3>"
```

**BGM 自备**：`--bgm` 传一段本地 mp3（约 170s 最省事，脚本会按总时长裁切 + 片尾渐弱）。用户没指定时沿用上一部片子的曲目，不要临时换曲风；手头没有曲目就用 [Pixabay Music](https://pixabay.com/music/) 的免版税曲，别用有版权的商业音轨。

生成 `common.js / ui.js / scene.js / build.py / extract_events.py / make_sfx.py` + `assets/`。

### 4. 写镜头

每镜一个 `sNN.html`，用 `scene.js` 的 `shot({ dur, tag, paint })`。骨架与全部函数签名见 `references/api.md`。

开工前先看 `assets/examples/` 里的 6 个范例：`ex_opening`（老虎机）、`ex_bigtext`（大字页）、`ex_define`（胶囊定义）、`ex_formula`（公式）、`ex_twocol`（两栏对比）、`ex_scene`（舞台场景）。

**字号只从阶梯里取**：104 / 96 / 84 / 72 / 68 / 66 / 62 / 58 / 46 / 42。一页最多 3 种。层级规则见 `references/style-guide.md` 第 2 节——标题性质的文字绝不降成「辅助说明」。

**高度先算再落笔**：`总高 = 行数 × size × gap`，首行基线取 `540 − (行数−1) × size × gap / 2`，保证视觉重心落在 46%–54%。

写的过程中每 4–6 镜抽一次帧看，不要攒到最后。

### 5. 时间轴与音效

1. 改 `build.py` 的 `SHOTS`（真实时长）→ `python build.py`
2. 按每镜的出场节拍改 `extract_events.py` 的 `LOOP`（时间相对该镜起点）
3. `python extract_events.py && python make_sfx.py`
4. 裁 BGM 到正好总时长：`ffmpeg -i assets/bgm_src.mp3 -t <总长> -c:a libmp3lame -b:a 192k assets/bgm.mp3`

改了任何一镜的出场时间，同步改 `LOOP`，否则音画错位。

### 6. 抽帧自检（不可跳过）

```bash
python <skill>/scripts/preview.py .
```

先看 `.film/_check/sheet.png` 总览，对疑点页单独看 `_mid` / `_end` 原尺寸帧。

**逐条对照 `references/layout-checklist.md` 的九条红线**：字号层级倒挂、灰字滥用、装饰压字、重心偏上、符号代替语义、实物画成抽象块、系列图形复制、错别字、只看末帧。

发现问题就改，改完重抽。全部通过才进渲染。

### 7. 渲染

```bash
openfilm render          # 后台跑，产物名 = 工程目录名
```

用 `TaskOutput` 等它真正返回，不要 sleep 猜。渲染前确保自检已过——一次渲染 30 镜要几分钟。

### 8. 混音与体检

```bash
python <skill>/scripts/mix.py . --out 成片.mp4
```

输出时长、声道峰值、真峰值、LUFS。判据：峰值 < 0 dBFS、响度 −16 ± 1 LUFS。不达标按脚本提示调 `--bgm-gain` / `--sfx-gain`。

脚本已内置必须的三件事：`alimiter=limit=0.78`、`highshelf=f=3200:g=4`、`-c:a aac_mf`。手写命令时别漏，见 `references/pitfalls.md`。

### 9. 交付

从成片抽 6–8 帧复核（含开场、例子页、结尾），确认与自检帧一致后 `present_files`。回复里写清：片长、镜数、结构表、音频指标、本轮没做的事。

## 改稿流程

用户发来 `XXX修改意见.docx` 时：

1. `extract_docx.py` 拆出条目与截图，把截图拷到工程 `_ref/` 后逐张看（判断它指的是哪一镜）
2. 逐条定位到 `sNN.html`，改数值
3. **只抽改动过的镜**：`preview.py . --shots s11,s13`
4. 改了时长就重跑 `build.py` → `extract_events.py` → `make_sfx.py`
5. `render` → `mix.py` → 命名 `原名_修改版N.mp4`

拿不准的（比如「两分钟改成一分钟」到底是改字幕还是真剪片长）先问，不要猜。每次改完在回复里给一张「意见 → 镜头 → 改动数值」的表。

## 交付前必答

- [ ] 每镜都有 `_mid` + `_end` 两帧，九条红线逐条过
- [ ] `build.py` 跑过，`film.html` 的 `at` 与 `SHOTS` 一致
- [ ] BGM 长度 = 总时长，片尾 3s 渐弱
- [ ] 峰值 < 0 dBFS（按声道测，不加 `-ac 1`）、响度 −16 ± 1 LUFS
- [ ] 全部页面文字通读一遍（错别字、同音字、节目名、人名）
- [ ] 成片抽帧复核 6–8 帧

## 参考文件

| 文件 | 何时读 |
|---|---|
| `references/style-guide.md` | 定字号、配色、断行、节奏、开场结尾 |
| `references/layout-checklist.md` | 第 6 步自检，逐条对照 |
| `references/api.md` | 写镜头时查函数签名与参数 |
| `references/pitfalls.md` | 遇到缓存、削波、硬边、错位等具体故障 |
