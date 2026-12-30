"""B2291: the song a car plays after a tyre change (public/tyre-song.ogg): own words, own tune, sung by the game's own voices.

Two steps, with the chatterbox venv (see voice-gen.py):
  python tools/tyre-song.py say  --work DIR [--device cuda]   every line spoken by a man and a woman, DIR/<voice>-<n>.wav
  python tools/tyre-song.py make --work DIR --out public/tyre-song.ogg
The refrain and the bridge are sung: each spoken line is cut into its syllables, laid on the beat and moved to the notes of the
tune (pitch-synchronous grains). The verse stays spoken, on the beat. The band is made here of plain waves.
The loop is whole bars; tails run over its end into its beginning. The file has PAD seconds of the loop's other end on
either side, so that a coder's edges are never heard: play from PAD to PAD + loop (public/tyre-song-rules.js).
"""
import argparse, os, subprocess, sys
import numpy as np

BPM, BARS, SR, PAD = 104, 24, 44100, .25
BEAT = 60 / BPM
LOOP = BARS * 4 * BEAT
# bar, words cut into syllables (- inside a word), notes (MIDI, C major, moved by KEY), chord
REFRAIN = [("Üks ja kaks ja kolm ja ne-li,", [67, 67, 69, 67, 72, 71, 69, 67]),
           ("reh-ve va-he-tab mu ve-li!", [65, 65, 69, 72, 71, 69, 67, 69]),
           ("Kee-ra pol-ti, klõps ja kõps,", [67, 67, 71, 74, 72, 71, 67]),
           ("ta-ga-ist-mel hau-gub Tõps!", [72, 71, 69, 67, 65, 62, 60])]
VERSE = ["Vana rehv on kiilas nagu kuu,", "iga lombi järel ehmub puu!",
         "Talverehvil muster nagu vahvel,", "ära tule ligi, kallis kahvel!",
         "Kruusatee on auklik nagu juust,", "laul käib põrinaga välja suust!",
         "Meister pühib käed ja joob nüüd teed,", "neli ratast, korras on kõik need!"]
BRIDGE = [("Vihm ja lu-mi, jää ja kruus,", [69, 69, 72, 72, 76, 74, 72]),
          ("mi-nu au-to on kui uus!", [65, 69, 72, 72, 74, 72, 69]),
          ("La-se a-ken al-la sa,", [71, 71, 74, 74, 71, 69, 67]),
          ("naa-ber lau-lab kaa-sa ka!", [67, 69, 71, 72, 74, 71, 72])]
KEY = -5
C, F, G, A = [60, 64, 67], [60, 65, 69], [59, 62, 67], [60, 64, 69]
CHORDS = [C, F, G, C] * 2 + [A, F, C, G] * 2 + [A, F, G, C] + [C, F, G, C]
ROOT = {id(C): 36, id(F): 41, id(G): 43, id(A): 45}
HOOK = [[72, None, 76, 74, 72, None, 67, None], [69, None, 72, 71, 69, None, 65, None],
        [71, None, 74, 72, 71, 69, 67, 71], [72, None, 67, None, 72, 72, None, None]]
SPOKEN = [t.replace("-", "") for t, _ in REFRAIN] + VERSE + [t.replace("-", "") for t, _ in BRIDGE]
VOICES = {"m": "albert_nr", "w": "mari_nr"}
hz = lambda n: 440 * 2 ** ((n - 69) / 12)


def say(a):
    repo = "/home/karl/tts-compare/chatterbox/repo"
    sys.path[:0] = ["/home/karl/tts-compare", repo]
    import soundfile as sf
    from chatterbox_et import EstonianTTS
    tts = EstonianTTS.from_local(repo, device=a.device)
    for v, name in VOICES.items():
        for i, text in enumerate(SPOKEN):
            best = None
            for k in range(4):  # the shortest of a few takes: the model sometimes babbles on
                wav, sr = tts.synth(text, audio_prompt_path=f"{repo}/samples/{name}.wav", seed=100 * k + a.seed)
                x = np.asarray(wav, np.float32).squeeze()
                if best is None or len(x) < len(best):
                    best = x
            sf.write(f"{a.work}/{v}-{i}.wav", best, sr)
            print(v, i, round(len(best) / sr, 2), text, flush=True)


def load(path):
    import librosa
    x, _ = librosa.load(path, sr=SR, mono=True)
    x, _ = librosa.effects.trim(x, top_db=32)
    return x / (np.max(np.abs(x)) + 1e-9)


# Where each of n syllables begins in x: the n strongest swells of the voice's loudness, their dips between.
def syllables(x, n):
    from scipy.signal import butter, sosfiltfilt, find_peaks
    band = sosfiltfilt(butter(2, [250, 3200], "band", fs=SR, output="sos"), x)
    env = sosfiltfilt(butter(2, 9, "low", fs=SR, output="sos"), np.abs(band))
    peaks, info = find_peaks(env, distance=int(.085 * SR), prominence=.002)
    keep = sorted(peaks[np.argsort(-info["prominences"])[:n]])
    while len(keep) < n:  # two that ran together: the longest gap is halved
        edges = [0] + list(keep) + [len(x) - 1]
        i = int(np.argmax(np.diff(edges)))
        keep = sorted(keep + [(edges[i] + edges[i + 1]) // 2])
    cuts = [0] + [a + int(np.argmin(env[a:b])) if b > a else a for a, b in zip(keep, keep[1:])] + [len(x)]
    return np.array(cuts) / SR


# x sung: syllable i from src[i]..src[i+1] at dst[i]..dst[i+1] on note[i] (Hz; None: its own pitch).
def sing(x, src, dst, notes):
    import librosa
    f0, voiced, _ = librosa.pyin(x, fmin=70, fmax=420, sr=SR, frame_length=2048, hop_length=256)
    has = np.nan_to_num(f0) > 0
    mid = float(np.median(f0[has])) if has.any() else 150
    track = np.interp(np.arange(len(f0)), np.flatnonzero(has), f0[has]) if has.any() else np.full(len(f0), mid)
    at = lambda s: min(len(track) - 1, int(s * SR / 256))
    marks, t = [], 0.
    while t < len(x) / SR:  # one mark a period, on the loudest point near it
        P = 1 / track[at(t)]
        a, b = int((t - .25 * P) * SR), int((t + .25 * P) * SR)
        a = max(0, a)
        if has[at(t)] and b < len(x):
            t = (a + int(np.argmax(x[a:b + 1]))) / SR
        marks.append((t, P, bool(has[at(t)])))
        t += P
    times = np.array([m[0] for m in marks])
    out = np.zeros(int((dst[-1] + .1) * SR))
    t, glide, rng = 0., None, np.random.default_rng(3)
    while t < dst[-1]:
        k = max(0, min(len(notes) - 1, int(np.searchsorted(dst, t, "right")) - 1))
        u = (t - dst[k]) / (dst[k + 1] - dst[k])
        s = src[k] + u * (src[k + 1] - src[k])
        m, P, v = marks[int(np.argmin(np.abs(times - s)))]
        if notes[k] is None or not v:
            step = P if v else .006 + .002 * rng.random()
        else:
            glide = notes[k] if glide is None else glide + (notes[k] - glide) * .22  # a quick slide into the note
            step = 1 / (glide * (1 + .008 * np.sin(2 * np.pi * 5.4 * t) * min(1, u * 1.5)))
        half = int(min(P, 1.6 * step if v else P) * SR)
        c, o = int(m * SR), int(t * SR)
        lo, hi = max(-half, -c, -o), min(half, len(x) - c, len(out) - o)
        if hi > lo:
            w = .5 + .5 * np.cos(np.pi * np.arange(lo, hi) / half)
            out[o + lo:o + hi] += x[c + lo:c + hi] * w * (step * SR / half) ** .5
        t += step
    return out


class Mix:
    def __init__(self):
        self.n = int(round(LOOP * SR))
        self.x = np.zeros((self.n,))

    def add(self, t, y, g=1.):
        i = (int(round(t * SR)) + np.arange(len(y))) % self.n
        np.add.at(self.x, i, y * g)


def low(x, f, kind="low"):
    from scipy.signal import butter, sosfilt
    return sosfilt(butter(2, f, kind, fs=SR, output="sos"), x)


def env(n, attack, fall):
    t = np.arange(n) / SR
    return np.minimum(1, t / attack) * np.exp(-t / fall)


def tone(n, secs, kind="saw", fall=.3, attack=.004, bright=2400):
    m = int(secs * SR)
    t = np.arange(m) / SR
    y = 0
    for d in (-.05, .05):
        ph = (t * hz(n + d)) % 1
        y = y + {"saw": 2 * ph - 1, "square": np.sign(ph - .5) * .7, "sine": np.sin(2 * np.pi * ph), "tri": 4 * np.abs(ph - .5) - 1}[kind]
    y = low(y, min(bright, 18000)) * env(m, attack, fall)
    y[-300:] *= np.linspace(1, 0, 300)
    return y / 2


def band():
    m, rng = Mix(), np.random.default_rng(5)
    noise = rng.standard_normal(SR)
    t = np.arange(int(.3 * SR)) / SR
    kick = np.sin(2 * np.pi * (48 * t + 5.5 * (1 - np.exp(-t / .03)))) * np.exp(-t / .1)
    snare = low(noise[:int(.2 * SR)], 1500, "high") * env(int(.2 * SR), .001, .05) * .5 + np.sin(2 * np.pi * 190 * t[:int(.2 * SR)]) * env(int(.2 * SR), .001, .05) * .5
    hat = low(noise[:int(.06 * SR)], 7500, "high") * env(int(.06 * SR), .001, .018)
    for b in range(BARS):
        t0, chord, sung = b * 4 * BEAT, CHORDS[b], b < 8 or 16 <= b < 20
        root = ROOT[id(chord)] + KEY
        for q in range(4):
            if q % 2 == 0 or b % 4 == 3 and q == 3:
                m.add(t0 + q * BEAT, kick, .75)
            if q % 2:
                m.add(t0 + q * BEAT, snare, .42)
            for h in (0, .5):
                m.add(t0 + (q + h) * BEAT, hat, .2 if h else .1)
            m.add(t0 + q * BEAT, tone(root + (0, 7, 12, 7)[q], .32, "tri", .25, bright=900), .5)
            for n in chord:  # the strum off the beat
                m.add(t0 + (q + .5) * BEAT, tone(n + KEY + 12, .2, "saw", .07, bright=3000), .085)
        if b % 4 == 3:  # the wheel brace: a rattle up into the next line
            for i in range(6):
                m.add(t0 + (3 + i / 6) * BEAT, tone(84 + 2 * i, .05, "square", .02, bright=6000), .05)
        line = HOOK[b % 4]
        for i, n in enumerate(line):
            if n is not None and (b >= 20 or not sung and i in (2, 3, 6) and b % 2):
                m.add(t0 + i / 2 * BEAT, tone(n + KEY + 12, .4, "square", .16, bright=3600), .13 if b >= 20 else .05)
    # The horn, twice, at the end of the hook.
    for i in (4, 5):
        for n in (65, 69):
            m.add(23 * 4 * BEAT + i / 2 * BEAT, tone(n, .16, "square", .5, bright=2600), .09)
    return m


def make(a):
    import soundfile as sf
    voices, m = Mix(), band()

    def sung(v, i, bar, text, notes, octave, g):
        x, n = load(f"{a.work}/{v}-{i}.wav"), len(notes)
        dst = np.array([k * BEAT / 2 for k in range(n)] + [n * BEAT / 2 if n == 8 else 3.75 * BEAT])
        y = sing(x, syllables(x, n), dst, [hz(q + KEY + octave) for q in notes])
        voices.add(bar * 4 * BEAT, y / (np.sqrt(np.mean(y ** 2)) + 1e-9) * .1, g)

    for rnd in (0, 1):
        for i, (text, notes) in enumerate(REFRAIN):
            sung("w", i, rnd * 4 + i, text, notes, 0, 1.)
            sung("m", i, rnd * 4 + i, text, notes, -12, .75 if rnd else .55)
    for i, text in enumerate(VERSE):
        v = "m" if i % 4 < 2 else "w"
        x = load(f"{a.work}/{v}-{4 + i}.wav")
        secs = len(x) / SR
        y = sing(x, np.array([0, secs]), np.array([0, 3.7 * BEAT]), [None])
        voices.add((8 + i) * 4 * BEAT, y / (np.sqrt(np.mean(y ** 2)) + 1e-9) * .12, 1.)
        print("verse", i, round(secs, 2), "→", round(3.7 * BEAT, 2))
    for i, (text, notes) in enumerate(BRIDGE):
        sung("m", 12 + i, 16 + i, text, notes, -12, 1.)
        sung("w", 12 + i, 16 + i, text, notes, 0, .8)
    v = low(voices.x, 120, "high")
    echo = np.roll(v, int(.75 * BEAT * SR)) * .14
    x = m.x * a.band + v * a.voice + low(echo, 2500)
    x = np.tanh(x / np.percentile(np.abs(x), 99.7) * .95)
    x *= 10 ** (-15 / 20) / np.sqrt(np.mean(x ** 2))
    x = np.clip(x, -.97, .97)
    p = int(PAD * SR)
    sf.write(f"{a.work}/loop.wav", x, SR)
    sf.write(f"{a.work}/voices.wav", voices.x / np.max(np.abs(voices.x)) * .9, SR)
    sf.write(f"{a.work}/padded.wav", np.concatenate([x[-p:], x, x[:p]]), SR)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{a.work}/padded.wav", "-ac", "1", "-c:a", "libopus", "-b:a", "72k", "-map_metadata", "-1", a.out], check=True)
    print("loop", round(LOOP, 4), "s, from", PAD, os.path.getsize(a.out) // 1024, "KB")


if __name__ == "__main__":
    q = argparse.ArgumentParser()
    q.add_argument("what", choices=["say", "make"])
    q.add_argument("--work", required=True)
    q.add_argument("--out", default="public/tyre-song.ogg")
    q.add_argument("--device", default="cuda")
    q.add_argument("--seed", type=int, default=0)
    q.add_argument("--voice", type=float, default=1.6)
    q.add_argument("--band", type=float, default=.5)
    a = q.parse_args()
    {"say": say, "make": make}[a.what](a)
