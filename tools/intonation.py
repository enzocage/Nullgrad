"""Offline pitch and formant alignment for three memory inserts.
Usage: python3 tools/intonation.py <master-folder> with praat-parselmouth 0.4.7.
No voice library, credentials or synthesis required.
"""
import json
from pathlib import Path
import subprocess
import sys
import numpy as np
import parselmouth as pm
from parselmouth.praat import call

folder = Path(sys.argv[1])
target = Path("target/post")
target.mkdir(parents=True, exist_ok=True)
data = subprocess.check_output([
    "node", "--input-type=module", "-e",
    "import {reels,cuts} from './tools/reels.mjs'; console.log(JSON.stringify({reels,cuts}))",
])
session = json.loads(data)
for name in ["marac"]:
    take = call(pm.Sound(str(folder / (name+".wav"))), "Convert to mono")
    for key, start, end, _ in session["reels"][name]:
        if key not in ["61", "62", "67"]:
            continue
        limits = [start-.082, *session["cuts"][key], end+.061]
        parts = []
        for begin, stop in zip(limits[::2], limits[1::2]):
            a = take.values[0, round(begin*48000):round(stop*48000)].copy()
            a[:600] *= np.linspace(0, 1, 600)
            a[-900:] *= np.linspace(1, 0, 900)
            parts.append(a)
        line = pm.Sound(np.concatenate(parts), sampling_frequency=48000)
        pitch = {"61": 190, "62": 197, "67": 193}.get(key, 195)
        edit = call(line, "Change gender", 74, 350, 1.151, pitch, 1.05, 1)
        call(edit, "Save as WAV file", str(target / f"tuned-{key}.wav"))
