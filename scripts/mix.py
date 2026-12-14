# -*- coding: utf-8 -*-
"""成片混音 + 音频体检。

把无声的 qianti.mp4（openfilm render 的产物）与 BGM、SFX 轨合成交付版，并打印
时长 / 真峰值 / 整体响度。峰值必须按声道测（不要加 -ac 1，mono 下混会把电平抬高约 5dB）。

用法:
    python mix.py .                                  # 用 defaults
    python mix.py . --video 直人和怪人.mp4 --out 直人和怪人_成片.mp4
    python mix.py . --bgm-gain 0.42 --sfx-gain 1.15 --fade 3.0
"""
import argparse
import array
import json
import math
import os
import re
import shutil
import subprocess
import sys


def find_tool(name):
    p = shutil.which(name)
    if p:
        return p
    home = os.path.expanduser('~/.workbuddy/skills/openfilm/bin')
    for cand in (os.path.join(home, name), os.path.join(home, name + '.exe')):
        if os.path.exists(cand):
            return cand
    b = os.environ.get('OPENFILM_BIN')
    if b:
        for cand in (os.path.join(os.path.dirname(b), name),
                     os.path.join(os.path.dirname(b), name + '.exe')):
            if os.path.exists(cand):
                return cand
    sys.exit('找不到 ' + name)


def run(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, text=True, **kw)


def duration(ffprobe, path):
    r = run([ffprobe, '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path])
    try:
        return float(r.stdout.strip())
    except ValueError:
        return 0.0


def measure(ffmpeg, path):
    """按声道解码，返回 (peak_dbfs, integrated_LUFS, true_peak_dbtp)"""
    # 不指定 -ac：按声道取最大值，才是真实峰值
    raw = subprocess.run([ffmpeg, '-v', 'error', '-i', path, '-f', 'f32le', '-'],
                         capture_output=True).stdout
    a = array.array('f')
    a.frombytes(raw)
    pk = max(abs(x) for x in a) if a else 0.0
    peak = 20 * math.log10(pk) if pk > 0 else -99.0
    r = run([ffmpeg, '-hide_banner', '-nostats', '-i', path,
             '-af', 'ebur128=peak=true', '-f', 'null', '-'])
    txt = r.stderr
    # ebur128 每帧都打印一次瞬时 I，只有最后 Summary 里那次是真的整体响度
    Is = re.findall(r'I:\s*(-?[\d.]+)\s*LUFS', txt)
    TP = re.findall(r'(?:True peak|Peak):\s*(-?[\d.]+)\s*dBFS', txt)
    return peak, (float(Is[-1]) if Is else float('nan')), (float(TP[-1]) if TP else float('nan'))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('proj', nargs='?', default='.')
    ap.add_argument('--video', default=None, help='openfilm render 的无声成片')
    ap.add_argument('--bgm', default='assets/bgm.mp3')
    ap.add_argument('--sfx', default='sfx.wav')
    ap.add_argument('--out', default=None)
    ap.add_argument('--bgm-gain', type=float, default=0.42)
    ap.add_argument('--sfx-gain', type=float, default=1.15)
    ap.add_argument('--fade', type=float, default=3.0, help='片尾 BGM 渐弱秒数')
    ap.add_argument('--no-limit', action='store_true', help='不挂限幅器（不建议）')
    a = ap.parse_args()

    proj = os.path.abspath(a.proj)
    ffmpeg, ffprobe = find_tool('ffmpeg'), find_tool('ffprobe')

    video = a.video
    if not video:
        cands = [f for f in os.listdir(proj) if f.endswith('.mp4') and not f.startswith('_')]
        cands.sort(key=lambda f: os.path.getmtime(os.path.join(proj, f)), reverse=True)
        if not cands:
            sys.exit('工程里没有 mp4，先跑 openfilm render')
        video = cands[0]
    video = os.path.join(proj, video)

    bgm = os.path.join(proj, a.bgm)
    sfx = os.path.join(proj, a.sfx)
    for f in (video, bgm, sfx):
        if not os.path.exists(f):
            sys.exit('缺文件: ' + f)

    dur = duration(ffprobe, video)
    fade_at = max(0.0, dur - a.fade)
    out = os.path.join(proj, a.out or ('成片_' + os.path.basename(video)))

    chain = (
        '[1:a]volume=%.3f,afade=t=out:st=%.2f:d=%.1f[bgm];'
        '[2:a]volume=%.3f,highshelf=f=3200:g=4[sfx];'
        '[bgm][sfx]amix=inputs=2:duration=longest:normalize=0'
    ) % (a.bgm_gain, fade_at, a.fade, a.sfx_gain)
    if not a.no_limit:
        chain += ',alimiter=limit=0.78:attack=1:release=40:level=0'
    chain += '[a]'

    cmd = [ffmpeg, '-y', '-v', 'error', '-i', video, '-i', bgm, '-i', sfx,
           '-filter_complex', chain, '-map', '0:v', '-map', '[a]',
           '-c:v', 'copy', '-c:a', 'aac_mf', '-b:a', '192k', '-shortest', out]
    r = run(cmd)
    if r.returncode != 0:
        sys.exit('混音失败:\n' + r.stderr[-1200:])

    peak, I, TP = measure(ffmpeg, out)
    print('成片   :', out)
    print('时长   : %.1f s' % duration(ffprobe, out))
    print('声道峰值: %.2f dBFS   (需 < 0)' % peak)
    print('真峰值 : %.2f dBTP' % TP)
    print('响度   : %.1f LUFS   (目标 -16 ± 1)' % I)
    warn = []
    if peak > -0.05:
        warn.append('峰值越界，调低 --bgm-gain / --sfx-gain')
    if I > -14.5 or I < -18:
        warn.append('响度偏离 -16 LUFS，微调增益')
    if warn:
        print('!! ' + '；'.join(warn))
    else:
        print('OK')


if __name__ == '__main__':
    main()
