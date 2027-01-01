"""B1517: voice voice/lines.json with Chatterbox Estonian (Mamsu/chatterbox-tts-et-lobiseja) into public/voice/<id>.ogg.

Resumable: an id whose .ogg exists is skipped, lines.json is read again before every clip (a new extraction is picked
up on the fly), each clip is written to a temp file and renamed. Run one worker per shard with the chatterbox venv:
  python tools/voice-gen.py --shard 0 --shards 2 --threads 3
Mono Ogg/Opus at 28 kbps, loudness normalised. The voice is picked per speaker type, else by the id, from the repo's
reference clips.
"""
import argparse, json, os, subprocess, sys, tempfile, time, zlib
os.environ.setdefault("TQDM_DISABLE", "1")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = "/home/karl/tts-compare/chatterbox/repo"
SAMPLES = os.path.join(REPO, "samples")
FEMALE = ["mari_nr"]  # the other samples in the repo are Git LFS pointers
MALE = ["albert_nr"]
# Speaker types (file name before ':') with a known voice.
MEN = {"thief", "shady", "gang", "treeman", "kaarealune", "seaboss", "balta", "busker", "motorcade", "mayors", "smuggle", "secret"}
WOMEN = {"care", "shop", "canvass"}


SEED = int(os.environ.get("VOICE_SEED", "0"))  # B2308: another take of a clip that came out badly

# B2313: the ages of the pavement companies (public/chats-company.js voices): whose sample, and what is done to it afterwards: (pitch,
# formants, tempo) as factors, 1 being the sample's own. Pitch and formants (the size of the head) go apart, so that a child is not a
# grown-up played fast. Only our own licensed samples; nobody's own voice is imitated.
AGES = {"cg": ("mari_nr", 1.32, 1.17, 1.0), "cb": ("vesta_nr", 1.45, 1.2, 1.02),
        "tm": ("albert_nr", 1.45, 1.09, 1.08), "tm2": ("kalev_nr", 1.25, 1.12, 1.05), "tw": ("mari_nr", 1.1, 1.06, 1.1), "tw2": ("vesta_nr", 1.22, 1.08, 1.06),
        "ow": ("vesta_nr", 0.88, 0.96, 0.88), "om": ("kalev_nr", 1.12, 0.94, 0.86), "om2": ("albert_nr", 1.0, 0.92, 0.88),
        # B2365: two grown-ups more, for the casino's VIP floor: a big slow man and a low warm woman.
        "m3": ("kalev_nr", 0.92, 0.88, 0.95), "w3": ("vesta_nr", 0.92, 0.94, 0.95),
        # B2352: the people of a waste firm's story (waste-story-people.js), one voice each, the later parts' people too.
        "kenno": ("albert_nr", 1.45, 1.07, 1.1), "vana": ("kalev_nr", 0.9, 0.93, 0.9), "kolk": ("kalev_nr", 1.15, 0.97, 1.05),
        "harri": ("kalev_nr", 1.0, 0.9, 0.92), "leida": ("mari_nr", 0.8, 0.9, 0.94), "virve": ("vesta_nr", 0.98, 0.97, 1.04),
        "saask": ("vesta_nr", 1.12, 1.03, 0.94), "mari": ("mari_nr", 1.1, 1.0, 1.08), "tiiu": ("vesta_nr", 1.0, 0.9, 0.9),
        "villem": ("albert_nr", 0.85, 0.82, 0.88), "toivo": ("kalev_nr", 1.4, 1.08, 1.08), "arvo": ("kalev_nr", 1.0, 1.0, 1.0),
        "asta": ("mari_nr", 0.9, 0.98, 0.92), "kaja": ("vesta_nr", 1.25, 1.08, 1.08)}
STORY = {"kenno", "vana", "kolk", "harri", "leida", "virve", "saask", "mari", "tiiu", "villem", "toivo", "arvo", "asta", "kaja"}

# B2365: as loud as the others for all their hard consonants: full gain and a limiter, where the rest are turned down till the highest peak fits.
LEVELLED = {"m3", "w3"} | STORY


def levelled(w, code=None):
    import numpy as np
    gain = 10 ** (-18 / 20) / (float(np.sqrt(np.mean(w ** 2))) + 1e-9)
    if code in LEVELLED:
        return w * gain
    return np.clip(w * min(gain, 0.9 / (float(np.max(np.abs(w))) + 1e-9)), -1, 1)


def tight(w, sr, most=0.4, edge=0.06):
    """B2352: a line that others wait for: no silence at its ends, no pause within it longer than `most` seconds."""
    import numpy as np
    n = int(sr * 0.01)
    k = len(w) // n
    loud = np.sqrt(np.mean(w[:k * n].reshape(k, n) ** 2, axis=1)) > 10 ** (-44 / 20)
    at = np.flatnonzero(loud)
    if not len(at):
        return w
    out, e, m = [], int(edge / 0.01), int(most / 0.01)
    start = max(0, at[0] - e)
    for a, b in zip(at, at[1:]):
        if b - a > m:
            out.append(w[start * n:(a + m // 2) * n])
            start = b - m // 2
    out.append(w[start * n:min(k, at[-1] + 2 * e) * n])
    return np.concatenate(out)


def aged(code, rate=24000):
    """The ffmpeg filters for a voice of AGES, before the sound is made 24 kHz Opus; an old one trembles a little."""
    if code not in AGES:
        return []
    _, pitch, size, tempo = AGES[code]
    f = ("alimiter=limit=0.85:level=false:attack=2:release=60," if code in LEVELLED else "") + f"asetrate={round(rate * size)},aresample={rate},rubberband=pitch={pitch / size:.4f}:tempo={tempo / size:.4f}:formant=preserved:pitchq=quality"
    return ["-af", f + (",vibrato=f=5.2:d=0.06" if code[0] == "o" or code in ("harri", "tiiu") else "")]


def voice_for(row):
    # A line that names its voice (the pavement talks, chats-talk.js) gets it.
    # m2 / w2: the second man or woman of a same-sex pavement pair, another voice.
    named = {"m": MALE[0], "w": FEMALE[0], "m2": "kalev_nr", "w2": "vesta_nr"}
    if row.get("voice") in named:
        return os.path.join(SAMPLES, named[row["voice"]] + ".wav")
    if row.get("voice") in AGES:
        return os.path.join(SAMPLES, AGES[row["voice"]][0] + ".wav")
    kind = row.get("speaker", "").split(":")[0]
    h = zlib.crc32(row["id"].encode())
    pool = MALE if kind in MEN else FEMALE if kind in WOMEN else (FEMALE + MALE)
    return os.path.join(SAMPLES, pool[h % len(pool)] + ".wav")


def shard_of(i, n):
    return zlib.crc32(i.encode()) % n


def todo(args, out):
    with open(os.path.join(ROOT, "voice", "lines.json"), encoding="utf-8") as f:
        rows = json.load(f)
    for r in rows:
        if shard_of(r["id"], args.shards) != args.shard:
            continue
        if os.path.exists(os.path.join(out, r["id"] + ".ogg")) or r["id"] in failed:
            continue
        return r, sum(1 for x in rows if shard_of(x["id"], args.shards) == args.shard and not os.path.exists(os.path.join(out, x["id"] + ".ogg")))
    return None, 0


failed = set()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--shard", type=int, default=0)
    ap.add_argument("--shards", type=int, default=1)
    ap.add_argument("--threads", type=int, default=3)
    ap.add_argument("--idle", type=int, default=12, help="5-minute waits for new lines before exiting")
    ap.add_argument("--device", default="cpu", help="cuda: about ten times faster")
    ap.add_argument("--seconds", type=int, default=0, help="stop after this long, 0: go on to the end")
    args = ap.parse_args()
    out = os.path.join(ROOT, "public", "voice")
    os.makedirs(out, exist_ok=True)

    sys.path.insert(0, "/home/karl/tts-compare")
    sys.path.insert(0, REPO)
    import numpy as np
    import soundfile as sf
    import torch
    torch.set_num_threads(args.threads)
    from chatterbox_et import EstonianTTS
    t = time.time()
    tts = EstonianTTS.from_local(REPO, device=args.device)
    print(f"[{args.shard}] model loaded in {time.time() - t:.0f}s", flush=True)

    idle, end = 0, time.time() + args.seconds if args.seconds else float("inf")
    while time.time() < end:
        row, left = todo(args, out)
        if row is None:
            if idle >= args.idle:
                print(f"[{args.shard}] nothing left, exiting", flush=True)
                return
            idle += 1
            time.sleep(300)
            continue
        idle = 0
        t = time.time()
        try:
            # Now and then the model babbles on after a short line: far too long for its text, so it is said again (three
            # times at most, the shortest is kept).
            w = None
            for k in range(3):
                wav, sr = tts.synth(row["text"], audio_prompt_path=voice_for(row), seed=7000 * k + SEED)  # synth sets its own seed: the same one gives the same clip
                x = np.asarray(wav, dtype=np.float32).squeeze()
                if w is None or len(x) < len(w):
                    w = x
                if len(w) / sr <= 1.5 + 0.13 * len(row["text"]) + 0.6 * sum(c in ".,!?…:" for c in row["text"]):
                    break
            w = levelled(w, row.get("voice"))
            if row.get("tight"):
                w = tight(w, sr)
            with tempfile.TemporaryDirectory() as tmp:
                src = os.path.join(tmp, "a.wav")
                sf.write(src, w, sr, subtype="FLOAT" if row.get("voice") in LEVELLED else "PCM_16")
                part = os.path.join(out, "." + row["id"] + ".ogg.part")
                subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, *aged(row.get("voice"), sr), "-ac", "1", "-ar", "24000", "-c:a", "libopus",
                                "-b:a", "28k", "-application", "voip", "-f", "ogg", part], check=True)
                os.replace(part, os.path.join(out, row["id"] + ".ogg"))
            print(json.dumps(dict(shard=args.shard, id=row["id"], s=round(time.time() - t, 1), dur=round(len(w) / sr, 1),
                                  left=left - 1, text=row["text"][:60]), ensure_ascii=False), flush=True)
        except Exception as e:  # one bad line must not stop the batch
            failed.add(row["id"])
            import traceback
            print(f"[{args.shard}] FAILED {row['id']}: {e!r}\n" + traceback.format_exc(limit=3), flush=True)


if __name__ == "__main__":
    main()
