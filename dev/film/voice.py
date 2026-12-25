"""B1999: speaks the lines of a chapter of the film with Chatterbox Estonian and the game's own synthetic voices.

  voice.py <lines.json> <folder> [seconds]     (dev/film/voices starts it with every browser slot taken)
  voice.py <lines.json> <folder> hear          picks the takes and marks the mouth's shapes
  voice.py <lines.json> <folder> mix <sound>   whether every line is still understood in the finished sound
  voice.py - <folder> apart                    how far apart the speakers are

lines.json: [{id, who, text, read?, mood?}], written by `node dev/film/film.mjs lines <chapter>`. Several takes of each line are
made; the ones too long, too short or hardly voiced are thrown away at once. Then an Estonian speech recogniser writes the
rest down and the take is kept whose words are nearest to the line (then the liveliest). Resumable: a line with takes is
skipped; delete takes/<id>-*.wav to have it said again, or set "take" in the chapter to choose one by ear. Everything goes to <folder>, nothing into the game."""
import difflib, json, os, re, sys, time
os.environ.setdefault("TQDM_DISABLE", "1")
REPO = "/home/karl/tts-compare/chatterbox/repo"
sys.path.insert(0, "/home/karl/tts-compare"); sys.path.insert(0, REPO)
import numpy as np, soundfile as sf, torch, librosa
from scipy.signal import butter, sosfiltfilt
torch.set_num_threads(4)

HEARER = "TalTechNLP/whisper-large-v3-turbo-et-verbatim"
# who: the game's synthetic voice, how many semitones its sample is moved before the model hears it (pitch and throat together: the model
# then speaks as somebody else, cleanly, where moving the finished speech left them alike and rough), and the pitch to expect in Hz.
# Two who talk much with each other: `voice.py - <folder> apart` measures how far apart they are.
VOICES = {"rasmus": ("albert_nr", 3, (92, 230)), "tauri": ("kalev_nr", -2.5, (60, 140)), "liis": ("mari_nr", 0, (140, 300)),
          "helve": ("vesta_nr", -2, (120, 300)), "linda": ("vesta_nr", 2, (140, 360)), "maasik": ("mari_nr", -3, (110, 260)),
          "aivo": ("albert_nr", -2, (65, 180)), "raivo": ("kalev_nr", 2, (70, 190)), "paasik": ("kalev_nr", 4, (75, 220)), "ulo": ("albert_nr", -4, (55, 160))}
LIVELY = {"rasmus": .12, "tauri": -.08}  # added to the mood's exaggeration
MOODS = {None: (.5, .4), "low": (.35, .5), "loud": (.75, .35)}
TAKES = 4


def words(s):
    return re.sub(r"[^a-zõäöüšž0-9 ]", "", s.lower().replace("-", " ")).split()


NUMBERS = {"0": "null", "1": "üks", "2": "kaks", "3": "kolm", "4": "neli", "5": "viis", "6": "kuus", "7": "seitse", "8": "kaheksa", "9": "üheksa"}


def near(a, b):
    b = re.sub(r"\d", lambda m: " " + NUMBERS[m.group()] + " ", b)
    return difflib.SequenceMatcher(None, "".join(words(a)), "".join(words(b))).ratio()


def trim(x, sr):
    on = np.flatnonzero(librosa.feature.rms(y=x, frame_length=1024, hop_length=256)[0] > .012 * max(1e-3, np.max(np.abs(x))) + .002)
    return x if not len(on) else x[max(0, on[0] * 256 - int(.14 * sr)):min(len(x), on[-1] * 256 + int(.16 * sr))]


def clean(x, sr):  # the samples have a mains hum that the model learns with the voice
    return sosfiltfilt(butter(4, 75, "high", fs=sr, output="sos"), x).astype(np.float32)


def reference(who, out):
    sample, move, _ = VOICES[who]
    to = f"{out}/ref-{sample}{move:+g}.wav"
    if not os.path.exists(to):
        x, sr = sf.read(f"{REPO}/samples/{sample}.wav", dtype="float32"); x = clean(x, sr); r = 2 ** (move / 12)
        sf.write(to, librosa.resample(librosa.effects.time_stretch(x, rate=1 / r), orig_sr=int(sr * r), target_sr=sr), sr)
    return to


def speak(rows, out, limit):
    end = time.time() + limit; os.makedirs(f"{out}/takes", exist_ok=True)
    todo = [r for r in rows if not os.path.exists(f"{out}/takes/{r['id']}.json")]
    if not todo: return print("nothing left")
    from chatterbox_et import EstonianTTS
    tts = EstonianTTS.from_local(REPO, device="cuda")
    for i, r in enumerate(todo):
        if time.time() > end: return print(f"{len(todo) - i} left")
        low, high = VOICES[r["who"]][2]; ref = reference(r["who"], out)
        text = r.get("read") or r["text"]; ex, cfg = MOODS[r.get("mood")]; ex += LIVELY.get(r["who"], 0)
        most = 1.3 + .125 * len(text) + .6 * sum(c in ".,!?" for c in text); got = []
        for k in range(TAKES + 5):
            if len(got) >= TAKES: break
            try: wav, sr = tts.synth(text, audio_prompt_path=ref, seed=1000 * r.get("seed", 1) + 37 * k + i, exaggeration=ex + (k % 3 - 1) * .1, cfg_weight=cfg)
            except Exception as e: print("failed", r["id"], repr(e)[:160], flush=True); continue
            x = trim(clean(np.asarray(wav, dtype=np.float32).squeeze(), sr), sr); secs = len(x) / sr
            if secs > most or secs < .032 * len(text): continue
            f0, on, _ = librosa.pyin(x, fmin=60, fmax=400, sr=sr)
            hz = float(np.nanmedian(f0)) if np.any(on) else 0
            if np.mean(on) < .12 or not low < hz < high: continue
            sf.write(f"{out}/takes/{r['id']}-{len(got)}.wav", x, sr, subtype="PCM_24")
            got.append(dict(secs=round(secs, 2), hz=round(hz), lively=round(float(np.nanstd(12 * np.log2(f0 / hz))), 2)))
        json.dump(got, open(f"{out}/takes/{r['id']}.json", "w"))
        print(r["id"], len(got), got, flush=True)
    print("nothing left")


def recogniser():
    from transformers import pipeline
    ear = pipeline("automatic-speech-recognition", model=os.environ.get("FILM_HEARER", HEARER), device="cuda", dtype=torch.float16)
    return lambda x, sr: ear({"raw": librosa.resample(x, orig_sr=sr, target_sr=16000), "sampling_rate": 16000}, generate_kwargs={"language": "et"})["text"].strip()


def mix(rows, sound):
    """Is every line still understood in the finished sound, with the town and the music under it?"""
    ear = recogniser(); x, sr = librosa.load(sound, sr=16000); got = []
    for r in rows:
        a, b = r["when"]; heard = ear(x[int(max(0, a - .15) * sr):int((b + .15) * sr)], sr); got.append(near(r.get("read") or r["text"], heard)); print(r["id"], round(got[-1], 3), heard, "|", r["text"], flush=True)
    print("words in the mix: mean %.3f, worst %.3f" % (np.mean(got), min(got)))


def score(got, k, usual):
    """The words first; then a take that does not drag and is said at the speaker's usual height."""
    q = got[k]; return 3 * min(q["near"], .97) - .25 * (q["secs"] / min(g["secs"] for g in got) - 1) - .03 * abs(12 * np.log2(q["hz"] / usual)) + .01 * min(q["lively"], 4)


def hear(rows, out):
    heights = {}
    for r in rows:
        if os.path.exists(f"{out}/takes/{r['id']}.json"): heights.setdefault(r["who"], []).extend(q["hz"] for q in json.load(open(f"{out}/takes/{r['id']}.json")))
    usual = {k: float(np.median(v or [100])) for k, v in heights.items()}
    ear = recogniser()
    for r in rows:
        meta = f"{out}/takes/{r['id']}.json"
        if not os.path.exists(meta): continue
        got = json.load(open(meta)); text = r.get("read") or r["text"]
        if not got: print("NOTHING", r["id"], text, flush=True); continue
        for k, q in enumerate(got):
            if "heard" in q: continue
            x, sr = sf.read(f"{out}/takes/{r['id']}-{k}.wav", dtype="float32")
            q["heard"] = ear(x, sr)
            q["near"] = round(near(text, q["heard"]), 3)
        json.dump(got, open(meta, "w"), ensure_ascii=False)
        k = r["take"] if "take" in r else max(range(len(got)), key=lambda k: score(got, k, usual[r["who"]]))
        keep(r, out, k); print(r["id"], k, got[k]["near"], got[k]["secs"], got[k]["heard"], "|", text, flush=True)


def tighten(x, sr, most):
    """The model leaves a second of nothing between two clauses: no silence inside a line is longer than `most` seconds."""
    hop = sr // 100; e = librosa.feature.rms(y=x, frame_length=4 * hop, hop_length=hop)[0]; quiet = e < .035 * np.percentile(e, 95); out = []; at = 0; i = 0
    edge = np.flatnonzero(np.diff(np.r_[1, quiet.astype(int), 1])); x = x.copy()  # a click alone in a silence is no word
    for k in range(2, len(edge) - 2, 2):
        a, b = edge[k], edge[k + 1]
        if b - a < 13 and a - edge[k - 1] > 14 and edge[k + 2] - b > 14: x[(a - 3) * hop:(b + 3) * hop] = 0; quiet[a:b] = True
    while i < len(quiet):
        j = i
        while j < len(quiet) and quiet[j]: j += 1
        if i > 0 and j < len(quiet) and (j - i) / 100 > most:
            a, b = i * hop + int(.6 * most * sr), j * hop - int(.4 * most * sr); n = int(.01 * sr); fade = np.linspace(1, 0, n)
            piece = x[at:a + n].copy(); piece[-n:] = piece[-n:] * fade + x[b:b + n] * (1 - fade); out.append(piece); at = b + n
        i = j + 1
    return np.concatenate(out + [x[at:]])


def keep(r, out, k):
    x, sr = sf.read(f"{out}/takes/{r['id']}-{k}.wav", dtype="float32")
    x = tighten(x, sr, .62 if r.get("mood") == "low" else .42)
    x = x * min(10 ** (-20 / 20) / (np.sqrt(np.mean(x ** 2)) + 1e-9), .9 / np.max(np.abs(x)))
    sf.write(f"{out}/{r['id']}.wav", x, sr, subtype="PCM_24")
    json.dump(lips(x, sr, r.get("read") or r["text"]), open(f"{out}/{r['id']}.json", "w"))


# ---- The mouth, from the sound itself and the letters of the line: Estonian is written as it is said.
# How far open and how wide (+) or round (-) each letter is, what sort of sound it is and how long it lasts, in hundredths of a second.
MOUTH = {"a": (1, 0), "ä": (1, .3), "e": (.62, .6), "i": (.34, 1), "o": (.66, -.7), "u": (.4, -1), "ö": (.58, -.7), "ü": (.34, -.9), "õ": (.52, .1),
         **{c: (0, 0) for c in "mbp"}, **{c: (.1, 0) for c in "vf"}, **{c: (.2, .25) for c in "szšžtdnlrj"}, **{c: (.3, 0) for c in "kgh"}}
SORT = {**{c: 0 for c in "aeiouõäöü"}, **{c: 1 for c in "mnlrvj"}, **{c: 2 for c in "szšžfh"}, **{c: 3 for c in "ptkbdg"}, " ": 4, "|": 4}
LONG = [9, 6, 9, 7, 3]


def align(loud, hiss, letters):
    """Where each letter begins and ends (hundredths): the way through the sound that suits loudness, hiss and usual lengths best."""
    T = len(loud); cost = np.stack([2.5 * (1 - loud) ** 2 + .8 * hiss, (loud - .55) ** 2 * 1.5 + .5 * hiss, 1.6 * (1 - hiss) ** 2 * .7 + .3 * loud, 1.4 * loud ** 2 + .1, 3.2 * loud ** 1.5])
    total = np.concatenate([np.zeros((5, 1)), np.cumsum(cost, 1)], 1); best = np.full(T + 1, np.inf); best[0] = 0; back = []
    for c in letters:
        k = SORT[c]; new = np.full(T + 1, np.inf); frm = np.zeros(T + 1, int)
        for d in range(0 if k == 4 else 3, 250 if k == 4 else 26):
            if d > T: break
            v = best[:T + 1 - d] + total[k, d:] - total[k, :T + 1 - d] + ((0 if c == "|" else .04 * max(0, d - 8)) if k == 4 else .9 * np.log(d / LONG[k]) ** 2)
            w = v < new[d:]; new[d:][w] = v[w]; frm[d:][w] = (np.arange(T + 1 - d))[w]
        best = new; back.append(frm)
    if not np.isfinite(best[T]): return None
    t = T; out = []
    for c, frm in zip(letters[::-1], back[::-1]): out.append((c, int(frm[t]), t)); t = int(frm[t])
    return out[::-1]


def lips(x, sr, text):
    """{hz, open, wide}: fifty times a second, 0..99 and -99..99; a mouth is shut in pauses, on m, b and p, and as open as the sound is loud."""
    y = librosa.resample(x, orig_sr=sr, target_sr=16000); S = np.abs(librosa.stft(y, n_fft=512, hop_length=160, win_length=400)) ** 2
    f = np.fft.rfftfreq(512, 1 / 16000); e = 10 * np.log10(S[f > 120].sum(0) + 1e-9); top = np.percentile(e, 95)
    loud = np.clip((e - top + 32) / 30, 0, 1); hiss = np.clip(S[f > 3400].sum(0) / (S[f > 120].sum(0) + 1e-9) * 1.6, 0, 1) * (loud > .15)
    letters = list("|" + re.sub(r"[^a-zõäöüšž| ]", "", re.sub(r" *[,.;:!?-]+ *", "|", text.lower().strip())).strip("|") + "|")  # |: a pause, as long as it is
    way = align(loud, hiss, letters); T = len(loud); op = np.zeros(T); wide = np.zeros(T)
    for c, a, b in way or []:
        if c not in " |": op[a:b], wide[a:b] = MOUTH.get(c, (.3, 0))
    if way is None: op[:] = .7
    op = op * np.clip((loud - .22) / .55, 0, 1)
    g = lambda v, s: np.convolve(np.pad(v, 12, mode="edge"), (lambda w: w / w.sum())(np.exp(-.5 * (np.arange(-12, 13) / s) ** 2)), "valid")
    op, wide = g(op, 2.6), g(wide, 5)
    return {"hz": 50, "open": [int(round(99 * v)) for v in op[::2]], "wide": [int(round(99 * v)) for v in wide[::2]], "way": [(c, a, b) for c, a, b in way or [] if c not in " |"]}


def apart(out):
    """Each speaker's pitch, throat (mean of the first four formants) and, between any two, how alike the voice encoder finds them (1: the same)."""
    from safetensors.torch import load_file
    from chatterbox.models.voice_encoder import VoiceEncoder
    ve = VoiceEncoder(); ve.load_state_dict(load_file(f"{REPO}/ve.safetensors")); ve.eval(); who = {}
    for name in sorted(os.listdir(out)):
        if not re.fullmatch(r"[a-z]\d+\.wav", name): continue
        x, sr = sf.read(f"{out}/{name}", dtype="float32"); y = clean(librosa.resample(x, orig_sr=sr, target_sr=16000), 16000); y *= .1 / np.sqrt(np.mean(y ** 2))
        if len(y) < 20000: continue
        f0 = librosa.pyin(y, fmin=60, fmax=400, sr=16000, frame_length=1024)[0]; z = librosa.effects.preemphasis(librosa.resample(y, orig_sr=16000, target_sr=10000)); found = []
        for i in range(0, len(z) - 300, 150):
            w = z[i:i + 300] * np.hamming(300)
            if np.sqrt(np.mean(w ** 2)) < .01: continue
            q = sorted(float(np.angle(p)) * 5000 / np.pi for p in np.roots(librosa.lpc(w, order=12)) if p.imag > 0 and -np.log(abs(p)) * 10000 / np.pi < 400); q = [f for f in q if f > 200]
            if len(q) > 3: found.append(np.mean(q[:4]))
        who.setdefault(name[0], []).append((np.nanmedian(f0), np.median(found), ve.embeds_from_wavs([y], sample_rate=16000)[0]))
    unit = {k: np.array([e / np.linalg.norm(e) for _, _, e in v]) for k, v in who.items()}
    for k, v in who.items(): print(k, len(v), "lines, pitch %.0f Hz, throat %.0f Hz;" % (np.median([a for a, _, _ in v]), np.median([b for _, b, _ in v])), " ".join("%s %.2f" % (j, np.mean((unit[k] @ unit[j].T)[~np.eye(len(unit[k]), dtype=bool)] if j == k else unit[k] @ unit[j].T)) for j in who))


if sys.argv[3:] == ["apart"]: sys.exit(apart(sys.argv[2]))
rows = json.load(open(sys.argv[1], encoding="utf-8"))
if sys.argv[3:4] == ["mix"]: mix(rows, sys.argv[4])
elif sys.argv[3:] == ["hear"]: hear(rows, sys.argv[2])
else: speak(rows, sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else 120)
