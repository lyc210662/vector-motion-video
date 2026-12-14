# -*- coding: utf-8 -*-
"""新建一个视频工程：拷脚手架、字体、可选 BGM，并写一版空镜表。

用法:
    python init_project.py ../新片名
    python init_project.py ../新片名 --bgm "C:/.../xxx.mp3"
    python init_project.py ../新片名 --title "直人怪人" --shots 30

生成后需要做的：改 build.py 的 SHOTS、逐页写 sNN.html、跑 build.py。
"""
import argparse
import os
import shutil

SKILL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TPL = os.path.join(SKILL, 'assets', 'template')
FONT = os.path.join(SKILL, 'assets', 'fonts', 'NotoSansSC-VF.ttf')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('out')
    ap.add_argument('--bgm', default=None)
    ap.add_argument('--title', default='未命名')
    ap.add_argument('--shots', type=int, default=24)
    ap.add_argument('--no-font', action='store_true')
    a = ap.parse_args()

    out = os.path.abspath(a.out)
    os.makedirs(os.path.join(out, 'assets'), exist_ok=True)

    for f in ('common.js', 'ui.js', 'scene.js', 'build.py', 'extract_events.py', 'make_sfx.py'):
        shutil.copy(os.path.join(TPL, f), os.path.join(out, f))

    if not a.no_font and os.path.exists(FONT):
        dst = os.path.join(out, 'assets', 'NotoSansSC-VF.ttf')
        if not os.path.exists(dst):
            shutil.copy(FONT, dst)

    if a.bgm:
        shutil.copy(a.bgm, os.path.join(out, 'assets', 'bgm_src.mp3'))

    # 空镜表：先给等长占位，写完内容再按真实时长改
    shots = "\n".join("    ('s%02d', 3.0)," % (i + 1) for i in range(a.shots))
    s = open(os.path.join(out, 'build.py'), encoding='utf-8').read()
    import re
    s = re.sub(r"SHOTS = \[.*?\n\]", "SHOTS = [\n" + shots + "\n]", s, count=1, flags=re.S)
    s = s.replace('<!-- 直人怪人 ·', '<!-- %s ·' % a.title)
    open(os.path.join(out, 'build.py'), 'w', encoding='utf-8').write(s)

    print('工程已建:', out)
    print('  脚手架 6 个文件 + 字体' + (' + bgm_src.mp3' if a.bgm else ''))
    print('  镜表占位: %d 镜 × 3.0s' % a.shots)
    print('下一步: 写 sNN.html（参考 assets/examples/），再 python build.py')


if __name__ == '__main__':
    main()
