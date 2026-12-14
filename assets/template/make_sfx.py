import math, wave, struct, json

SR = 48000
TOTAL = 110.6
EVENTS = json.load(open('events.json'))

def env_ar(t, attack, decay):
    return min(1.0, t / attack) * math.exp(-decay * t)

def noise_gen(state):
    state = (state * 1103515245 + 12345) & 0x7fffffff
    return state, (state / 0x3fffffff) - 1.0

def synth_tick(pitch=1.0):
    """crisp typewriter click: bright first-difference noise + 3.8k ping"""
    dur = 0.055
    n = int(SR * dur)
    out = [0.0] * n
    state = 12345
    prev = 0.0
    for i in range(n):
        t = i / SR
        state, raw = noise_gen(state)
        hp = raw - prev          # +6dB/oct tilt -> brighter, less 闷
        prev = raw
        e = math.exp(-85 * t) * min(1.0, t / 0.0010)
        click = math.sin(2 * math.pi * 3800 * pitch * t) * math.exp(-190 * t)
        ping = math.sin(2 * math.pi * 2100 * pitch * t) * math.exp(-260 * t) * 0.4
        out[i] = 0.46 * (0.85 * hp * e + 0.62 * click + ping)
    return out

def synth_pop(f0=620.0, f1=380.0):
    """bright bubble pop: sine sweep + HF onset crack"""
    dur = 0.13
    n = int(SR * dur)
    out = [0.0] * n
    phase = 0.0
    state = 555
    prev = 0.0
    for i in range(n):
        t = i / SR
        f = f0 + (f1 - f0) * (t / dur)
        phase += 2 * math.pi * f / SR
        state, raw = noise_gen(state)
        hp = raw - prev; prev = raw
        crack = hp * math.exp(-320 * t) * 0.55
        out[i] = 0.40 * (math.sin(phase) * env_ar(t, 0.003, 26) + crack)
    return out

def synth_ding():
    """bright bell: 4 partials, fast shimmer"""
    dur = 0.42
    n = int(SR * dur)
    out = [0.0] * n
    parts = [(740.0, 9.0, 1.0), (1480.0, 13.0, 0.50), (2220.0, 18.0, 0.24), (2960.0, 24.0, 0.12)]
    for f0, dec, w in parts:
        phase = 0.0
        for i in range(n):
            t = i / SR
            phase += 2 * math.pi * f0 / SR
            out[i] += 0.34 * w * math.sin(phase) * env_ar(t, 0.002, dec)
    return out

def synth_drum(heavy=True):
    """kick-tom hybrid: pitch-swept sine + noise thump + bright click"""
    dur = 0.55 if heavy else 0.38
    n = int(SR * dur)
    out = [0.0] * n
    amp = 0.78 if heavy else 0.48
    f_start, f_end = (150.0, 48.0) if heavy else (190.0, 70.0)
    phase = 0.0
    state = 777
    prev = 0.0
    for i in range(n):
        t = i / SR
        f = f_end + (f_start - f_end) * math.exp(-28 * t)
        phase += 2 * math.pi * f / SR
        body = math.sin(phase) * env_ar(t, 0.002, 9 if heavy else 13)
        state, raw = noise_gen(state)
        hp = raw - prev; prev = raw
        thump = raw * math.exp(-42 * t) * 0.35
        click = math.sin(2 * math.pi * 2200 * t) * math.exp(-300 * t) * 0.34
        crackle = hp * math.exp(-160 * t) * 0.30
        out[i] = amp * (body + thump + click + crackle)
    return out

def synth_whoosh(dur=0.30):
    """transition swish: bright airy noise with a soft bell shape"""
    n = int(SR * dur)
    out = [0.0] * n
    state = 9090
    prev = 0.0
    for i in range(n):
        t = i / SR
        state, raw = noise_gen(state)
        hp = raw - prev; prev = raw
        env = min(1.0, t / 0.05) * (1 - t / dur) ** 1.2
        am = 0.75 + 0.25 * math.sin(2 * math.pi * 9 * t)
        out[i] = 0.24 * hp * env * am
    return out

def synth_slot(dur=2.45):
    """slot-machine spin: decelerating ratchet clicks (easeOutQuint) + whirr bed"""
    n = int(SR * dur)
    out = [0.0] * n
    # whirr noise bed, ratchet AM slowing down
    state = 4242
    prev = 0.0
    for i in range(n):
        t = i / SR
        rollT = t / dur
        state, raw = noise_gen(state)
        hp = raw - prev; prev = raw
        rate = 30.0 - 22.0 * rollT           # 30Hz -> 8Hz
        ratchet = 0.5 + 0.5 * abs(math.sin(math.pi * rate * t))
        env = min(1.0, t / 0.05) * (1 - rollT) ** 0.7
        out[i] += 0.20 * hp * ratchet * env
    # discrete half-cell clicks, spacing stretched by easeOutQuint inverse
    click = synth_tick(1.05)
    half = [v * 0.62 for v in click]
    for k in range(1, 25):
        y = k / 24.0
        x = 1.0 - (1.0 - y) ** 0.2           # inverse easeOutQuint
        at = x * dur
        start = int(at * SR)
        for i, v in enumerate(half):
            j = start + i
            if 0 <= j < n:
                out[j] += v
    return out

def synth_lock():
    """jackpot lock: heavy ka-chunk thunk + bright ching"""
    dur = 0.60
    n = int(SR * dur)
    out = [0.0] * n
    # thunk: low pitch-swept sine
    phase = 0.0
    for i in range(n):
        t = i / SR
        f = 42.0 + 110.0 * math.exp(-30 * t)
        phase += 2 * math.pi * f / SR
        out[i] += 0.85 * math.sin(phase) * env_ar(t, 0.0015, 11)
    # ka: short noise burst
    state = 31337
    prev = 0.0
    for i in range(int(SR * 0.10)):
        t = i / SR
        state, raw = noise_gen(state)
        hp = raw - prev; prev = raw
        out[i] += 0.42 * hp * math.exp(-60 * t) + 0.30 * raw * math.exp(-90 * t)
    # ching: brighter ding layered on top
    ding = synth_ding()
    for i, v in enumerate(ding):
        if i < n:
            out[i] += v * 1.25
    return out

TICKS = [synth_tick(1.0), synth_tick(1.12), synth_tick(0.92)]
POPS = [synth_pop(620, 380), synth_pop(750, 470), synth_pop(520, 330), synth_pop(680, 420)]
DING = synth_ding()
DRUM_H = synth_drum(True)
DRUM_L = synth_drum(False)
WHOOSH = synth_whoosh(0.30)
SLOT = synth_slot(2.84)
LOCK = synth_lock()

n_total = int(SR * TOTAL)
buf = [0.0] * n_total

def place(pcm, at, gain=1.0):
    start = int(at * SR)
    for i, v in enumerate(pcm):
        j = start + i
        if 0 <= j < n_total:
            buf[j] += v * gain

k_tick = k_pop = 0
for e in EVENTS:
    t, kind = e['t'], e['k']
    if kind == 'tick':
        place(TICKS[k_tick % len(TICKS)], t, 1.25); k_tick += 1
    elif kind == 'pop':
        place(POPS[k_pop % len(POPS)], t, 1.30); k_pop += 1
    elif kind == 'whoosh':
        place(WHOOSH, t, 1.0)
    elif kind == 'slot':
        place(SLOT, t, 1.15)
    elif kind == 'lock':
        place(LOCK, t, 1.20)
    elif kind == 'drum_heavy':
        place(DRUM_H, t)
        place(DING, t, 0.9)
    elif kind == 'drum_light':
        place(DRUM_L, t)

# soft clip
for i, v in enumerate(buf):
    if v > 0.97: buf[i] = 0.97
    elif v < -0.97: buf[i] = -0.97

w = wave.open('sfx.wav', 'wb')
w.setnchannels(1)
w.setsampwidth(2)
w.setframerate(SR)
frames = bytearray()
for v in buf:
    frames += struct.pack('<h', int(v * 32767))
w.writeframes(bytes(frames))
w.close()
print('sfx.wav written,', len(EVENTS), 'events')
