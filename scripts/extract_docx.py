# -*- coding: utf-8 -*-
"""把 docx 拆成「文本 + 图」的可读稿，并可选生成配图总览图。

用法:
    python extract_docx.py 文稿.docx                 # 只输出文本
    python extract_docx.py 文稿.docx --out ./_doc    # 文本和图片都落到 ./_doc
    python extract_docx.py 文稿.docx --out ./_doc --sheet   # 额外拼一张配图总览

输出按文档顺序标注段落号与图片位置，便于判断「哪张图属于哪一段」。
"""
import argparse
import os
import re
import shutil
import sys
import zipfile

NS_R = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}'
NS_A = '{http://schemas.openxmlformats.org/drawingml/2006/main}'


def parse(docx_path, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    tmp = os.path.join(out_dir, '_unzip')
    if os.path.isdir(tmp):
        shutil.rmtree(tmp)
    with zipfile.ZipFile(docx_path) as z:
        z.extractall(tmp)

    doc = open(os.path.join(tmp, 'word', 'document.xml'), encoding='utf-8').read()
    rels_path = os.path.join(tmp, 'word', '_rels', 'document.xml.rels')
    rels = {}
    if os.path.exists(rels_path):
        for m in re.finditer(r'Id="([^"]+)"[^>]*Target="([^"]+)"', open(rels_path, encoding='utf-8').read()):
            rels[m.group(1)] = m.group(2)
        for m in re.finditer(r'Target="([^"]+)"[^>]*Id="([^"]+)"', open(rels_path, encoding='utf-8').read()):
            rels.setdefault(m.group(2), m.group(1))

    # 以段落为单位遍历，保留图文相对顺序
    lines = []
    order = []          # [(kind, payload)]
    p_idx = 0
    for p in re.findall(r'<w:p[ >].*?</w:p>|<w:p/>', doc, flags=re.S):
        p_idx += 1
        texts = re.findall(r'<w:t[^>]*>(.*?)</w:t>', p, flags=re.S)
        txt = ''.join(texts)
        txt = (txt.replace('&amp;', '&').replace('&lt;', '<')
                  .replace('&gt;', '>').replace('&quot;', '"').replace('&apos;', "'")).strip()
        embeds = re.findall(r'r:embed="([^"]+)"', p) + re.findall(NS_R + r'id="([^"]+)"', p)
        if txt:
            order.append(('text', txt))
        for rid in embeds:
            tgt = rels.get(rid, '')
            name = os.path.basename(tgt)
            if name:
                order.append(('img', name))

    media_dir = os.path.join(tmp, 'word', 'media')
    out_media = os.path.join(out_dir, 'media')
    os.makedirs(out_media, exist_ok=True)
    imgs = []
    if os.path.isdir(media_dir):
        for f in sorted(os.listdir(media_dir)):
            if f.lower().endswith(('.png', '.jpg', '.jpeg', '.gif', '.bmp')):
                shutil.copy(os.path.join(media_dir, f), os.path.join(out_media, f))
                imgs.append(f)

    # 只保留在文档中出现过的图，按出现顺序编号
    seen, seq = set(), []
    for kind, val in order:
        if kind == 'img' and val not in seen:
            seen.add(val)
            seq.append(val)
    for f in imgs:
        if f not in seen:
            seq.append(f)

    md = []
    n_text = n_img = 0
    for kind, val in order:
        if kind == 'text':
            n_text += 1
            md.append('[%02d] %s' % (n_text, val))
        else:
            n_img += 1
            md.append('    <<图 %s>>' % val)
    body = '\n'.join(md)
    open(os.path.join(out_dir, 'script.txt'), 'w', encoding='utf-8').write(body + '\n')

    print('段落 %d 段，配图 %d 张' % (n_text, n_img))
    print('图片顺序:', ', '.join(seq) if seq else '(无)')
    print('文本已写入:', os.path.join(out_dir, 'script.txt'))
    return out_dir, seq


def sheet(out_dir, seq, cols=3, cell=(640, 360)):
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from _sheet import make_sheet
    items = [(os.path.join(out_dir, 'media', n), '%d. %s' % (i + 1, n))
             for i, n in enumerate(seq)]
    return make_sheet(items, os.path.join(out_dir, 'sheet.png'), cols=cols, cell=cell)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('docx')
    ap.add_argument('--out', default=None)
    ap.add_argument('--sheet', action='store_true')
    a = ap.parse_args()
    out = a.out or os.path.join(os.path.dirname(os.path.abspath(a.docx)), '_doc')
    out, seq = parse(a.docx, out)
    if a.sheet and seq:
        sheet(out, seq)
