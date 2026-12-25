"""B1999: speaks the lines of a chapter of the film with Chatterbox Estonian and the game's own synthetic voices.

  voice.py <lines.json> <folder> [seconds]     (dev/film/voices starts it with every browser slot taken)
  voice.py <lines.json> <folder> hear          picks the takes

lines.json: [{id, who, text, read?, mood?}], written by `node dev/film/film.mjs lines <chapter>`. Several takes of each line are
made; the ones too long, too short or hardly voiced are thrown away at once. Then an Estonian speech recogniser writes the
rest down and the take is kept whose words are nearest to the line (then the liveliest). Resumable: a line with takes is
skipped; delete takes/<id>-*.wav to have it said again, or set "take" in the chapter to choose one by ear. Everything goes to <folder>, nothing into the game."""
import difflib, json, os, re, sys, time
os.environ.setdefault("TQDM_DISABLE", "1")
REPO = "/home/karl/tts-compare/chatterbox/repo"
sys.path.insert(0, "/home/karl/tts-compare"); sys.path.insert(0, REPO)
import numpy as np, soundfile as sf, torch, librosa
torch.set_num_threads(4)

HEARER = "TalTechNLP/whisper-large-v3-turbo-et-verbatim"
# who: the reference voice, how many semitones it is moved afterwards (another person of the same voice), its pitch in Hz.
VOICES = {"rasmus": ("kalev_nr", 2, (75, 190)), "tauri": ("albert_nr", -1, (56, 200)), "liis": ("mari_nr", 0, (140, 300)),
          "helve": ("vesta_nr", -1.5, (130, 300)), "linda": ("vesta_nr", 2, (130, 330)), "maasik": ("mari_nr", -2, (130, 300)),
          "aivo": ("albert_nr", 1.5, (65, 190)), "raivo": ("kalev_nr", -2.5, (65, 190)), "paasik": ("kalev_nr", 1.5, (75, 200)), "ulo": ("albert_nr", -2.5, (60, 170))}
MOODS = {None: (.5, .4), "low": (.35, .5), "loud": (.75, .35)}
TAKES = 5


def words(s):
    return re.sub(r"[^a-zõäöüšž0-9 ]", "", s.lower().replace("-", " ")).split()


NUMBERS = {"0": "null", "1": "üks", "2": "kaks", "3": "kolm", "4": "neli", "5": "viis", "6": "kuus", "7": "seitse", "8": "kaheksa", "9": "üheksa"}


def near(a, b):
    b = re.sub(r"\d", lambda m: " " + NUMBERS[m.group()] + " ", b)
    return difflib.SequenceMatcher(None, "".join(words(a)), "".join(words(b))).ratio()


def trim(x, sr):
    on = np.flatnonzero(librosa.feature.rms(y=x, frame_length=1024, hop_length=256)[0] > .012 * max(1e-3, np.max(np.abs(x))) + .002)
    return x if not len(on) else x[max(0, on[0] * 256 - int(.14 * sr)):min(len(x), on[-1] * 256 + int(.16 * sr))]


def speak(rows, out, limit):
    end = time.time() + limit; os.makedirs(f"{out}/takes", exist_ok=True)
    todo = [r for r in rows if not os.path.exists(f"{out}/takes/{r['id']}.json")]
    if not todo: return print("nothing left")
    from chatterbox_et import EstonianTTS
    tts = EstonianTTS.from_local(REPO, device="cuda")
    for i, r in enumerate(todo):
        if time.time() > end: return print(f"{len(todo) - i} left")
        sample, move, (low, high) = VOICES[r["who"]]
        text = r.get("read") or r["text"]; ex, cfg = MOODS[r.get("mood")]
        most = 1.3 + .125 * len(text) + .6 * sum(c in ".,!?" for c in text); got = []
        for k in range(TAKES + 5):
            if len(got) >= TAKES: break
            try: wav, sr = tts.synth(text, audio_prompt_path=f"{REPO}/samples/{sample}.wav", seed=1000 * r.get("seed", 1) + 37 * k + i, exaggeration=ex + (k % 3 - 1) * .1, cfg_weight=cfg)
            except Exception as e: print("failed", r["id"], repr(e)[:160], flush=True); continue
            x = trim(np.asarray(wav, dtype=np.float32).squeeze(), sr); secs = len(x) / sr
            if secs > most or secs < .032 * len(text): continue
            f0, on, _ = librosa.pyin(x, fmin=55, fmax=400, sr=sr)
            hz = float(np.nanmedian(f0)) if np.any(on) else 0
            if np.mean(on) < .12 or not low < hz < high: continue
            sf.write(f"{out}/takes/{r['id']}-{len(got)}.wav", x, sr, subtype="PCM_24")
            got.append(dict(secs=round(secs, 2), hz=round(hz), lively=round(float(np.nanstd(12 * np.log2(f0 / hz))), 2)))
        json.dump(got, open(f"{out}/takes/{r['id']}.json", "w"))
        print(r["id"], len(got), got, flush=True)
    print("nothing left")


def hear(rows, out):
    from transformers import pipeline
    ear = pipeline("automatic-speech-recognition", model=os.environ.get("FILM_HEARER", HEARER), device="cuda", dtype=torch.float16)
    for r in rows:
        meta = f"{out}/takes/{r['id']}.json"
        if not os.path.exists(meta): continue
        got = json.load(open(meta)); text = r.get("read") or r["text"]
        if not got: print("NOTHING", r["id"], text, flush=True); continue
        for k, q in enumerate(got):
            if "heard" in q: continue
            x, sr = sf.read(f"{out}/takes/{r['id']}-{k}.wav", dtype="float32")
            q["heard"] = ear({"raw": librosa.resample(x, orig_sr=sr, target_sr=16000), "sampling_rate": 16000}, generate_kwargs={"language": "et"})["text"].strip()
            q["near"] = round(near(text, q["heard"]), 3)
        json.dump(got, open(meta, "w"), ensure_ascii=False)
        k = r["take"] if "take" in r else max(range(len(got)), key=lambda k: (round(got[k]["near"], 2), min(got[k]["lively"], 4)))
        keep(r, out, k); print(r["id"], k, got[k]["near"], got[k]["secs"], got[k]["heard"], "|", text, flush=True)


def keep(r, out, k):
    x, sr = sf.read(f"{out}/takes/{r['id']}-{k}.wav", dtype="float32"); move = VOICES[r["who"]][1]
    if move: x = librosa.effects.pitch_shift(x, sr=sr, n_steps=move)
    x = x * min(10 ** (-20 / 20) / (np.sqrt(np.mean(x ** 2)) + 1e-9), .9 / np.max(np.abs(x)))
    sf.write(f"{out}/{r['id']}.wav", x, sr, subtype="PCM_24")


rows = json.load(open(sys.argv[1], encoding="utf-8"))
if sys.argv[3:] == ["hear"]: hear(rows, sys.argv[2])
else: speak(rows, sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else 120)
