#!/usr/bin/env python3
"""Procedural SFX & ambient bed generator for 3D educational prototypes (48 kHz stereo WAV)."""
import argparse
import array
import json
import math
import random
import wave
from pathlib import Path

SR = 48000


def clamp16(x: float) -> int:
    v = int(max(-1.0, min(1.0, x)) * 32767.0)
    return v


def add_whoosh(buf_l, buf_r, start_s: float, dur_s: float, amp: float = 0.16, seed: int = 1):
    rng = random.Random(seed)
    i0 = int(start_s * SR)
    n = int(dur_s * SR)
    lp = 0.0
    for k in range(n):
        idx = i0 + k
        if idx >= len(buf_l):
            break
        u = k / max(1, n)
        env = math.sin(u * math.pi) ** 1.4
        alpha = 0.015 + 0.08 * env
        lp = lp + alpha * (rng.uniform(-1.0, 1.0) - lp)
        val = lp * env * amp
        buf_l[idx] += val * (0.92 + 0.08 * (1 - u))
        buf_r[idx] += val * (0.92 + 0.08 * u)


def add_rumble_dig(buf_l, buf_r, start_s: float, dur_s: float, amp: float = 0.22, seed: int = 2):
    rng = random.Random(seed)
    i0 = int(start_s * SR)
    n = int(dur_s * SR)
    lp1 = 0.0
    lp2 = 0.0
    for k in range(n):
        idx = i0 + k
        if idx >= len(buf_l):
            break
        u = k / max(1, n)
        env = math.sin(min(1.0, u / 0.15) * math.pi / 2) * math.sin(min(1.0, (1 - u) / 0.25) * math.pi / 2)
        noise = rng.uniform(-1.0, 1.0)
        lp1 += 0.018 * (noise - lp1)
        lp2 += 0.008 * (lp1 - lp2)
        sub = math.sin(2 * math.pi * (46 + 14 * math.sin(u * 9.0)) * (k / SR)) * 0.22
        val = (lp2 * 2.2 + sub) * env * amp
        buf_l[idx] += val
        buf_r[idx] += val * 0.98


def add_concrete_thud(buf_l, buf_r, start_s: float, amp: float = 0.42):
    i0 = int(start_s * SR)
    dur_s = 0.45
    n = int(dur_s * SR)
    rng = random.Random(7)
    lp = 0.0
    for k in range(n):
        idx = i0 + k
        if idx >= len(buf_l):
            break
        t = k / SR
        freq = 105.0 * math.exp(-t * 9.5) + 38.0
        body = math.sin(2 * math.pi * freq * t) * math.exp(-t * 10.5)
        lp += 0.08 * (rng.uniform(-1, 1) - lp)
        grit = lp * math.exp(-t * 22.0) * 0.45
        val = (body + grit) * amp
        buf_l[idx] += val
        buf_r[idx] += val


def add_pipe_click(buf_l, buf_r, start_s: float, pitch: float = 420.0, amp: float = 0.26):
    i0 = int(start_s * SR)
    n = int(0.18 * SR)
    for k in range(n):
        idx = i0 + k
        if idx >= len(buf_l):
            break
        t = k / SR
        tone1 = math.sin(2 * math.pi * pitch * t) * math.exp(-t * 32.0)
        tone2 = math.sin(2 * math.pi * pitch * 1.9 * t) * math.exp(-t * 50.0) * 0.45
        val = (tone1 + tone2) * amp
        buf_l[idx] += val
        buf_r[idx] += val


def add_chime(buf_l, buf_r, start_s: float, freq: float = 660.0, amp: float = 0.14):
    i0 = int(start_s * SR)
    n = int(0.55 * SR)
    for k in range(n):
        idx = i0 + k
        if idx >= len(buf_l):
            break
        t = k / SR
        val = (
            math.sin(2 * math.pi * freq * t) * 0.65
            + math.sin(2 * math.pi * freq * 1.5 * t) * 0.25
        ) * math.exp(-t * 5.2) * amp
        buf_l[idx] += val * 0.95
        buf_r[idx] += val


def add_water_trickle(buf_l, buf_r, start_s: float, dur_s: float, amp: float = 0.12, seed: int = 11):
    rng = random.Random(seed)
    i0 = int(start_s * SR)
    n = int(dur_s * SR)
    bp = 0.0
    for k in range(n):
        idx = i0 + k
        if idx >= len(buf_l):
            break
        u = k / max(1, n)
        env = min(1.0, u / 0.12) * min(1.0, (1 - u) / 0.15)
        mod = 0.55 + 0.45 * math.sin(2 * math.pi * 6.5 * (k / SR) + math.sin(k * 0.0013))
        raw = rng.uniform(-1, 1)
        bp = 0.72 * bp + 0.28 * raw
        val = (raw - bp * 0.85) * mod * env * amp
        buf_l[idx] += val * 0.85
        buf_r[idx] += val


def add_soft_ambient_bed(buf_l, buf_r, dur_s: float, amp: float = 0.035):
    """Very light outdoor breeze + gentle warm chord pad so video feels polished."""
    rng = random.Random(99)
    n = len(buf_l)
    lp = 0.0
    freqs = [196.0, 246.94, 293.66]  # Soft G major pad
    for k in range(n):
        t = k / SR
        fade = min(1.0, t / 0.8) * min(1.0, (dur_s - t) / 0.9)
        lp += 0.004 * (rng.uniform(-1, 1) - lp)
        pad = sum(math.sin(2 * math.pi * f * t) for f in freqs) / len(freqs)
        breeze = lp * 0.8
        buf_l[k] += (pad * 0.55 + breeze * 0.45) * amp * max(0.0, fade)
        buf_r[k] += (pad * 0.50 + breeze * 0.50) * amp * max(0.0, fade)


def add_turbine_hum(buf_l, buf_r, start_s: float, dur_s: float, amp: float = 0.09):
    i0 = int(start_s * SR)
    n = int(dur_s * SR)
    for k in range(n):
        idx = i0 + k
        if idx >= len(buf_l):
            break
        u = k / max(1, n)
        env = min(1.0, u / 0.12) * min(1.0, (1 - u) / 0.12)
        f = 82.0 + 48.0 * min(1.0, u / 0.35)
        t = k / SR
        val = (math.sin(2 * math.pi * f * t) * 0.55 + math.sin(2 * math.pi * f * 2 * t) * 0.28) * env * amp
        buf_l[idx] += val
        buf_r[idx] += val * 0.96


def add_electric_pulse(buf_l, buf_r, start_s: float, amp: float = 0.14):
    i0 = int(start_s * SR)
    n = int(0.42 * SR)
    for k in range(n):
        idx = i0 + k
        if idx >= len(buf_l):
            break
        t = k / SR
        env = math.exp(-t * 6.5)
        val = (math.sin(2 * math.pi * 520 * t) + 0.5 * math.sin(2 * math.pi * 1040 * t)) * env * amp
        buf_l[idx] += val
        buf_r[idx] += val


def build_audio_track(spec_path: Path, out_wav: Path):
    spec = json.loads(spec_path.read_text(encoding="utf-8"))
    dur = float(spec["video"]["duration"])
    total_samples = int(dur * SR)
    buf_l = [0.0] * total_samples
    buf_r = [0.0] * total_samples

    audio_cfg = spec.get("audio", {})
    if audio_cfg.get("ambientBed", True):
        add_soft_ambient_bed(buf_l, buf_r, dur, amp=0.04)

    for idx, sfx in enumerate(audio_cfg.get("sfx", [])):
        kind = sfx.get("type")
        t = float(sfx.get("t", 0.0))
        d = float(sfx.get("duration", 1.0))
        amp = float(sfx.get("gain", 0.22))
        if kind == "whoosh":
            add_whoosh(buf_l, buf_r, t, d, amp, seed=idx + 10)
        elif kind == "excavate":
            add_rumble_dig(buf_l, buf_r, t, d, amp, seed=idx + 20)
        elif kind == "thud":
            add_concrete_thud(buf_l, buf_r, t, amp)
        elif kind == "pipe_click":
            add_pipe_click(buf_l, buf_r, t, float(sfx.get("pitch", 420.0)), amp)
        elif kind == "chime":
            add_chime(buf_l, buf_r, t, float(sfx.get("pitch", 660.0)), amp)
        elif kind == "water":
            add_water_trickle(buf_l, buf_r, t, d, amp, seed=idx + 40)
        elif kind == "turbine":
            add_turbine_hum(buf_l, buf_r, t, d, amp)
        elif kind == "electric":
            add_electric_pulse(buf_l, buf_r, t, amp)

    out_wav.parent.mkdir(parents=True, exist_ok=True)
    pcm = array.array("h")
    for l, r in zip(buf_l, buf_r):
        pcm.append(clamp16(l))
        pcm.append(clamp16(r))

    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())

    print(f"[sfx] Wrote {out_wav} ({dur:.2f}s, {SR} Hz stereo)")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--scene", required=True)
    parser.add_argument("--out", required=True)
    args = parser.parse_args()
    build_audio_track(Path(args.scene), Path(args.out))


if __name__ == "__main__":
    main()
