# -*- coding: utf-8 -*-
"""拼总览图：优先用 PIL（可带文字标签），没有 PIL 就用 ffmpeg 的 tile 滤镜。

make_sheet([(path, label), ...], out_png, cols=4, cell=(480, 270)) -> 输出路径或 None
"""
import os
import shutil
import subprocess
import tempfile


def _ffmpeg():
    p = shutil.which('ffmpeg')
    if p:
        return p
    p = os.path.expanduser('~/.workbuddy/skills/openfilm/bin/ffmpeg.exe')
    if os.path.exists(p):
        return p
    p = os.path.expanduser('~/.workbuddy/skills/openfilm/bin/ffmpeg')
    return p if os.path.exists(p) else None


def _with_pil(items, out, cols, cell, label_h):
    from PIL import Image, ImageDraw
    n = len(items)
    rows = (n + cols - 1) // cols
    pad = 10
    W = cols * cell[0] + (cols + 1) * pad
    H = rows * (cell[1] + label_h) + (rows + 1) * pad
    canvas = Image.new('RGB', (W, H), (16, 16, 18))
    d = ImageDraw.Draw(canvas)
    for i, (p, label) in enumerate(items):
        im = Image.open(p).convert('RGB')
        im.thumbnail(cell)
        x = pad + (i % cols) * (cell[0] + pad)
        y = pad + (i // cols) * (cell[1] + label_h + pad)
        canvas.paste(im, (x + (cell[0] - im.width) // 2, y + (cell[1] - im.height) // 2))
        if label:
            d.text((x + 3, y + cell[1] + 6), label, fill=(235, 230, 215))
    canvas.save(out)
    return out


def _with_ffmpeg(items, out, cols, cell):
    ff = _ffmpeg()
    if not ff:
        return None
    import glob
    n = len(items)
    rows = (n + cols - 1) // cols
    tmp = tempfile.mkdtemp(prefix='sheet_')
    dst = tempfile.mkdtemp(prefix='sheetout_')
    try:
        for i, (p, _) in enumerate(items):
            shutil.copy(p, os.path.join(tmp, '%03d.png' % i))
        vf = 'scale=%d:%d,tile=%dx%d:padding=8:margin=8:color=0x101012' % (
            cell[0], cell[1], cols, rows)
        # tile 每收一帧就吐一帧（逐格填），所以不能 -frames:v 1，取最后一帧才是满格
        r = subprocess.run([ff, '-y', '-v', 'error', '-framerate', '1',
                            '-i', os.path.join(tmp, '%03d.png'),
                            '-vf', vf, os.path.join(dst, 's_%03d.png')],
                           capture_output=True, text=True)
        frames = sorted(glob.glob(os.path.join(dst, 's_*.png')))
        if r.returncode != 0 or not frames:
            print('  !! ffmpeg 拼图失败:', r.stderr[-200:])
            return None
        shutil.move(frames[-1], out)
        return out
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
        shutil.rmtree(dst, ignore_errors=True)


def make_sheet(items, out, cols=4, cell=(480, 270), label_h=26):
    items = [(p, l) for p, l in items if p and os.path.exists(p)]
    if not items:
        return None
    try:
        return _with_pil(items, out, cols, cell, label_h)
    except ImportError:
        pass
    got = _with_ffmpeg(items, out, cols, cell)
    if got:
        print('（无 PIL，用 ffmpeg 拼图；顺序为行优先: %s）'
              % ' '.join(l or '?' for _, l in items))
    return got
