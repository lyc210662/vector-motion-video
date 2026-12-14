# vector-motion-video

把一篇中文文稿（docx / md / txt）做成 **1920×1080 知识类短视频** 的 WorkBuddy Skill。

风格是硬约定：**纯黑底 + 米白大字 + 红金高亮 + 荧光火柴人 + 左上角角标 + 老虎机开场定格标题**，无口播、无滚动字幕，音效分层输出，渲染前强制抽帧自检。

产出：30 镜左右 / 约 110s 的 MP4，附可编辑的 HTML 镜头工程。

---

## 前置依赖

| 依赖 | 说明 |
|---|---|
| **WorkBuddy** | Skill 宿主，会读取本目录的 `SKILL.md` |
| **OpenFilm skill** | 渲染引擎。需先安装到 `~/.workbuddy/skills/openfilm/`，自带 `openfilm` / `ffmpeg` / `ffprobe` |
| **Python 3.9+** | 跑 `scripts/*.py`，只用标准库 |
| **Pillow**（可选） | 拼抽帧总览图更清晰；没有则回退 ffmpeg tile |
| **一段 BGM（mp3）** | **自备**，约 170s 最省事，脚本按成片总时长裁切 + 片尾 3s 渐弱。免费可用：[Pixabay Music](https://pixabay.com/music/) · [YouTube Audio Library](https://studio.youtube.com/channel/UC/music)（商用前请各自核对条款） |

> 本仓库**不附带任何音频**——原片用的那首 BGM 来源无法确认授权，公开分发有版权风险，故不收录。换别的曲子不影响流程，`mix.py` 会按总时长自动裁切 + 渐弱。
>
> 渲染引擎（OpenFilm + ffmpeg）在配套仓库：[**openfilm-skill**](https://github.com/lyc210662/openfilm-skill)

---

## 安装

```bash
git clone <本仓库地址> ~/.workbuddy/skills/vector-motion-video
```

Windows（PowerShell）：

```powershell
git clone <本仓库地址> "$env:USERPROFILE\.workbuddy\skills\vector-motion-video"
```

装完在 WorkBuddy 里新开一个会话，说「按这个做视频」并把文稿丢进去即可触发。

---

## 用法

标准流程（细节见 `SKILL.md`）：

```bash
# 1. 拆稿
python <skill>/scripts/extract_docx.py 文稿.docx --out ./_doc --sheet

# 2. 建工程
python <skill>/scripts/init_project.py ../新片名 --title "标题" --shots 30 \
    --bgm "<你的BGM路径.mp3>"

# 3. 写镜头 → 时间轴 → 音效
python build.py && python extract_events.py && python make_sfx.py

# 4. 抽帧自检（不可跳过）
python <skill>/scripts/preview.py .

# 5. 渲染 + 混音
openfilm render
python <skill>/scripts/mix.py . --out 成片.mp4
```

---

## 目录结构

```
.
├── SKILL.md                    # 主流程，WorkBuddy 自动读取
├── references/
│   ├── style-guide.md          # 字号阶梯、配色、断行、节奏
│   ├── layout-checklist.md     # 排版九条红线（自检用）
│   ├── api.md                  # scene.js 全部函数签名
│   └── pitfalls.md             # 缓存、削波、硬边、错位等故障处理
├── scripts/
│   ├── extract_docx.py         # 拆 docx → 文本 + 图片位置
│   ├── init_project.py         # 生成镜头工程骨架
│   ├── preview.py              # 抽 _mid / _end 帧并拼总览图
│   ├── mix.py                  # BGM + 音效分层混音，打印响度/峰值
│   └── _sheet.py               # 总览图拼接
└── assets/
    ├── template/               # 工程脚手架（common.js / ui.js / scene.js / build.py ...）
    ├── examples/               # 6 个版式范例：老虎机 / 大字 / 胶囊定义 / 公式 / 两栏 / 舞台
    └── fonts/NotoSansSC-VF.ttf # 思源黑体可变字重（OFL 1.1）
```

---

## 授权

- 本仓库代码与文档：MIT，见 [LICENSE](LICENSE)
- `assets/fonts/NotoSansSC-VF.ttf`：SIL Open Font License 1.1，允许再分发与嵌入，见 [assets/fonts/LICENSE.txt](assets/fonts/LICENSE.txt)

### MIT

Copyright (c) 2026 lyc210662

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
