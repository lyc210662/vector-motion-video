# -*- coding: utf-8 -*-
"""统一各镜头 DUR、生成 film.html、把总时长写进音效脚本"""
import re

SHOTS = [
    ('s01', 5.2), ('s02', 3.6), ('s03', 3.0), ('s04', 4.0), ('s05', 3.4),
    ('s06', 5.4), ('s07', 2.8), ('s08', 4.0), ('s09', 3.2), ('s10', 3.0),
    ('s11', 4.2), ('s12', 4.0), ('s13', 4.4), ('s14', 4.0), ('s15', 3.4),
    ('s16', 3.0), ('s17', 4.0), ('s18', 2.2), ('s19', 3.6), ('s20', 3.4),
    ('s21', 3.8), ('s22', 3.2), ('s23', 3.6), ('s24', 4.0), ('s25', 4.0),
    ('s26', 3.6), ('s27', 3.8), ('s28', 4.2), ('s29', 3.6), ('s30', 3.0),
]

total = sum(d for _, d in SHOTS)

for name, dur in SHOTS:
    p = name + '.html'
    s = open(p, encoding='utf-8').read()
    s2 = re.sub(r'const DUR = [0-9.]+;', 'const DUR = %.1f;' % dur, s, count=1)
    if s2 == s and 'const DUR = %.1f;' % dur not in s:
        print('!! DUR 未替换', p)
    open(p, 'w', encoding='utf-8').write(s2)

lines = []
lines.append('<!doctype html>')
lines.append('<html>')
lines.append('<head>')
lines.append('<meta charset="utf-8">')
lines.append('<meta name="viewport" content="width=1920, height=1080">')
lines.append('<style>')
lines.append('  html, body { margin: 0; background: #000; }')
lines.append('</style>')
lines.append('</head>')
lines.append('<body>')
lines.append('<section>')
lines.append('  <!-- 直人怪人 · %.1fs · %d 镜 -->' % (total, len(SHOTS)))
t = 0.0
for name, dur in SHOTS:
    lines.append('  <iframe id="%s" src="%s.html#t=0,%.1f" at="%.2f" overrides=\'[{"fade":[0.12,0.16]}]\'></iframe>'
                 % (name, name, dur, t))
    t += dur
lines.append('</section>')
lines.append('')
lines.append('<section>')
lines.append('  <audio id="bgm" src="assets/bgm.mp3"></audio>')
lines.append('</section>')
lines.append('</body>')
lines.append('</html>')
open('film.html', 'w', encoding='utf-8').write('\n'.join(lines) + '\n')

for f in ('extract_events.py', 'make_sfx.py'):
    try:
        s = open(f, encoding='utf-8').read()
        s = re.sub(r'TOTAL = [0-9.]+', 'TOTAL = %.1f' % total, s)
        open(f, 'w', encoding='utf-8').write(s)
    except FileNotFoundError:
        pass

print('total %.1fs, %d shots' % (total, len(SHOTS)))
