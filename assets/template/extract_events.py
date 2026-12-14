import re, json
from collections import Counter

film = open('film.html', encoding='utf-8').read()
clips = re.findall(r'<iframe id="([^"]+)" src="([^"#]+)#t=0,([0-9.]+)" at="([0-9.]+)"', film)
clips = [(n, s, float(d), float(a)) for n, s, d, a in clips]
TOTAL = 110.6

# 每个镜头的内部动画节拍（局部时间）
LOOP = {
    's01': [(2.90, 'lock'), (3.60, 'tick')],
    's02': [(0.10, 'pop'), (0.35, 'pop'), (0.75, 'pop')],
    's03': [(0.05, 'pop'), (0.45, 'pop')],
    's04': [(0.15, 'pop'), (0.85, 'pop')],
    's05': [(0.10, 'pop'), (0.35, 'pop'), (0.70, 'pop')],
    's06': [(0.10, 'pop'), (0.30, 'pop'), (0.85, 'pop'), (1.10, 'pop'), (1.35, 'tick')],
    's07': [(0.10, 'pop'), (0.55, 'pop')],
    's08': [(0.15, 'pop'), (0.50, 'pop'), (0.95, 'pop')],
    's09': [(0.10, 'pop'), (0.35, 'pop')],
    's10': [(0.05, 'pop'), (0.30, 'pop'), (0.90, 'pop'), (1.20, 'pop')],
    's11': [(0.05, 'pop'), (0.30, 'pop'), (0.50, 'pop'), (0.95, 'pop')],
    's12': [(0.10, 'pop'), (1.00, 'pop')],
    's13': [(0.10, 'pop'), (0.85, 'pop'), (1.35, 'pop'), (1.85, 'pop')],
    's14': [(0.10, 'pop'), (0.90, 'pop')],
    's15': [(0.05, 'pop'), (0.50, 'pop'), (0.95, 'pop')],
    's16': [(0.10, 'pop'), (0.45, 'pop')],
    's17': [(0.05, 'pop'), (0.35, 'pop'), (0.85, 'pop')],
    's18': [(0.05, 'drum_heavy')],
    's19': [(0.10, 'pop'), (0.50, 'pop')],
    's20': [(0.10, 'pop'), (0.30, 'pop'), (0.95, 'tick')],
    's21': [(0.10, 'pop'), (0.90, 'pop')],
    's22': [(0.10, 'pop'), (0.45, 'pop'), (1.00, 'tick')],
    's23': [(0.10, 'pop'), (0.55, 'pop')],
    's24': [(0.10, 'pop'), (0.90, 'pop')],
    's25': [(0.10, 'pop'), (0.35, 'pop'), (0.60, 'pop')],
    's26': [(0.10, 'pop'), (0.80, 'pop')],
    's27': [(0.05, 'pop'), (0.35, 'pop'), (0.85, 'pop'), (1.30, 'pop')],
    's28': [(0.20, 'pop'), (0.50, 'pop'), (1.00, 'pop'), (1.30, 'pop'), (1.50, 'tick')],
    's29': [(0.10, 'pop'), (0.80, 'pop')],
    's30': [(0.30, 'pop'), (0.85, 'drum_light')],
}

out = []
for name, src, dur, at in clips:
    for t, cat in LOOP.get(name, []):
        g = round(at + t, 2)
        if g <= TOTAL - 0.05:
            out.append({'t': g, 'k': cat})

# 片头老虎机
out.append({'t': 0.06, 'k': 'slot'})
# 每个剪辑点一个 whoosh
for name, src, dur, at in clips:
    if at > 0:
        out.append({'t': round(max(0.0, at - 0.05), 2), 'k': 'whoosh'})
# 收尾
out.append({'t': TOTAL - 1.1, 'k': 'lock'})

out.sort(key=lambda e: e['t'])
print(Counter(e['k'] for e in out))
print(len(out), 'events')
json.dump(out, open('events.json', 'w'), indent=0)
