# -*- coding: utf-8 -*-
"""渲染前自检：逐镜抽「中段 + 定格」两帧，并拼一张总览图。

用法:
    python preview.py .                       # 全部镜头，中段 0.62、定格 0.94
    python preview.py . --shots s11,s13       # 只查这几镜
    python preview.py . --times 0.5,0.9       # 自定义两个采样点（占总时长比例）
    python preview.py . --sheet-only          # 不重抽，只用已有帧重拼总览

帧落在 .film/_check/，总览图 .film/_check/sheet.png。
先看总览图找疑点，再单独看原尺寸帧核对——只看末帧会漏掉生长/打开/逐项出现的中间态。
"""
import argparse
import glob
import os
import re
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from _sheet import make_sheet  # noqa: E402


def find_openfilm():
    home = os.path.expanduser('~/.workbuddy/skills/openfilm/bin')
    cands = [
        os.environ.get('OPENFILM_BIN'),
        os.path.join(home, 'openfilm.cmd'),     # Windows 包装脚本
        os.path.join(home, 'openfilm'),
        shutil.which('openfilm'),
    ]
    for c in cands:
        if c and os.path.exists(c):
            return c
    sys.exit('找不到 openfilm，可用 OPENFILM_BIN 指定路径')


def wrap(binary, args):
    """.cmd 需要经 cmd.exe 启动"""
    if binary.lower().endswith('.cmd'):
        return ['cmd', '/c', binary] + args
    return [binary] + args


def read_shots(proj):
    s = open(os.path.join(proj, 'build.py'), encoding='utf-8').read()
    m = re.search(r'SHOTS = \[(.*?)\n\]', s, flags=re.S)
    if not m:
        sys.exit('build.py 里没找到 SHOTS')
    return [(n, float(d)) for n, d in re.findall(r"\('(\w+)',\s*([\d.]+)\)", m.group(1))]


def one_frame(binary, proj, shot, t, dst):
    cache = os.path.join(proj, '.film', 'cache', 'look')
    os.makedirs(cache, exist_ok=True)
    for f in glob.glob(os.path.join(cache, '*')):
        os.remove(f)
    r = subprocess.run(wrap(binary, ['look', shot + '.html', '%.2f' % t]),
                       cwd=proj, capture_output=True, text=True)
    got = sorted(glob.glob(os.path.join(cache, '*.png')), key=os.path.getmtime)
    if not got:
        print('  !! %s %.2fs 抽帧失败: %s' % (shot, t, (r.stderr or r.stdout)[-160:]))
        return None
    shutil.copy(got[-1], dst)
    return dst


def sheet(proj, shots, cols=4):
    cells = []
    for name, dur in shots:
        p = os.path.join(proj, '.film', '_check', name + '_end.png')
        if os.path.exists(p):
            cells.append((p, '%s  %.1fs' % (name, dur)))
    if not cells:
        print('没有可拼的帧，先去掉 --sheet-only 抽一次')
        return
    out = os.path.join(proj, '.film', '_check', 'sheet.png')
    if make_sheet(cells, out, cols=cols):
        print('总览图: %s (%d 镜)' % (out, len(cells)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('proj', nargs='?', default='.')
    ap.add_argument('--shots', default=None, help='逗号分隔，如 s11,s13')
    ap.add_argument('--times', default='0.62,0.94')
    ap.add_argument('--sheet-only', action='store_true')
    a = ap.parse_args()

    proj = os.path.abspath(a.proj)
    shots = read_shots(proj)
    if a.shots:
        want = set(x.strip() for x in a.shots.split(','))
        shots = [s for s in shots if s[0] in want]
    os.makedirs(os.path.join(proj, '.film', '_check'), exist_ok=True)

    if not a.sheet_only:
        binary = find_openfilm()
        fracs = [float(x) for x in a.times.split(',')]
        names = ['mid', 'end'] if len(fracs) == 2 else ['f%d' % i for i in range(len(fracs))]
        for name, dur in shots:
            for k, f in enumerate(fracs):
                t = max(0.1, min(dur - 0.1, dur * f))
                dst = os.path.join(proj, '.film', '_check', '%s_%s.png' % (name, names[k]))
                one_frame(binary, proj, name, t, dst)
            print('  %s %.1fs ok' % (name, dur))
    sheet(proj, shots)


if __name__ == '__main__':
    main()
