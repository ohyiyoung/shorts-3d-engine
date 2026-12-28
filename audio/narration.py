#!/usr/bin/env python3
"""Indonesian voice-over generator via edge-tts with exact segment timing & auto-synced subtitles."""
import argparse
import asyncio
import json
import subprocess
from pathlib import Path


def probe_duration(media_path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1",
            str(media_path),
        ],
        text=True,
    ).strip()
    return float(out) if out else 0.0


async def synthesize_segment(text: str, out_mp3: Path, voice: str, rate: str, retries: int = 4):
    import edge_tts  # type: ignore

    out_mp3.parent.mkdir(parents=True, exist_ok=True)
    last_err = None
    for attempt in range(1, retries + 1):
        try:
            comm = edge_tts.Communicate(text=text, voice=voice, rate=rate)
            await comm.save(str(out_mp3))
            if out_mp3.exists() and out_mp3.stat().st_size > 1000:
                return
        except Exception as exc:
            last_err = exc
            wait_s = 1.5 * attempt
            print(f"[narration] Retry {attempt}/{retries} for {out_mp3.name} after error: {type(exc).__name__} (waiting {wait_s:.1f}s)")
            await asyncio.sleep(wait_s)
    raise RuntimeError(f"Failed to synthesize {out_mp3.name} after {retries} attempts: {last_err}")


def split_subtitle_lines(text: str, max_chars: int = 24) -> str:
    """Wrap Indonesian cue text neatly into max 2 balanced lines for 9:16 mobile reading."""
    words = text.strip().split()
    if len(text) <= max_chars or len(words) <= 2:
        return text.strip()
    mid = len(text) // 2
    best_idx = 1
    best_diff = 999
    cur = 0
    for i, w in enumerate(words[:-1], start=1):
        cur += len(w) + (1 if i > 1 else 0)
        diff = abs(cur - mid)
        if diff < best_diff:
            best_diff = diff
            best_idx = i
    return " ".join(words[:best_idx]) + "\n" + " ".join(words[best_idx:])


def build_narration(spec_path: Path, out_wav: Path, out_subs_json: Path, work_dir: Path) -> bool:
    import time
    spec = json.loads(spec_path.read_text(encoding="utf-8"))
    total_dur = float(spec["video"]["duration"])
    nar = spec.get("audio", {}).get("narration") or {}
    default_voice = nar.get("voice", "id-ID-ArdiNeural")
    default_rate = nar.get("rate", "+5%")

    segments = nar.get("segments", [])
    if not segments and nar.get("text"):
        segments = [{"id": "seg_00", "start": 0.2, "text": nar["text"]}]

    if not segments:
        print("[narration] No narration segments configured; skipping TTS.")
        return False

    work_dir.mkdir(parents=True, exist_ok=True)
    seg_files = []
    synced_cues = []

    for i, seg in enumerate(segments):
        seg_id = seg.get("id", f"seg_{i:02d}")
        start_s = float(seg.get("start", 0.0))
        text = str(seg["text"]).strip()
        voice = seg.get("voice", default_voice)
        rate = seg.get("rate", default_rate)
        mp3_path = work_dir / f"{seg_id}.mp3"

        if mp3_path.exists() and mp3_path.stat().st_size > 1000:
            cached = True
        else:
            cached = False
            if i > 0:
                time.sleep(0.9)
            asyncio.run(synthesize_segment(text, mp3_path, voice, rate))

        dur_s = probe_duration(mp3_path)
        end_s = min(total_dur, start_s + dur_s)
        tag = " (cached)" if cached else ""
        print(f"[narration] {seg_id}: {start_s:.2f}s -> {end_s:.2f}s ({dur_s:.2f}s){tag} | {text[:52]}")

        # Warn if segment overlaps next segment start
        if i + 1 < len(segments):
            next_start = float(segments[i + 1].get("start", total_dur))
            if end_s > next_start + 0.08:
                print(f"[narration] WARNING: {seg_id} ends at {end_s:.2f}s after next segment starts at {next_start:.2f}s")

        seg_files.append((mp3_path, start_s))
        display_text = seg.get("subtitle") or split_subtitle_lines(text)
        synced_cues.append({
            "start": round(start_s, 3),
            "end": round(max(start_s + 0.4, end_s + 0.12), 3),
            "text": display_text,
        })

    # Combine all delayed segments cleanly into one 48 kHz stereo WAV matching video duration
    cmd = ["ffmpeg", "-y"]
    for mp3_path, _ in seg_files:
        cmd.extend(["-i", str(mp3_path)])

    filter_parts = []
    mix_inputs = []
    for i, (_, start_s) in enumerate(seg_files):
        delay_ms = max(0, int(round(start_s * 1000)))
        filter_parts.append(
            f"[{i}:a]aformat=sample_rates=48000:channel_layouts=stereo,"
            f"adelay={delay_ms}|{delay_ms}[a{i}]"
        )
        mix_inputs.append(f"[a{i}]")

    n = len(seg_files)
    filter_parts.append(
        f"{''.join(mix_inputs)}amix=inputs={n}:duration=longest:dropout_transition=0:normalize=0,"
        f"apad,atrim=0:{total_dur:.3f}[out]"
    )
    cmd.extend([
        "-filter_complex", ";".join(filter_parts),
        "-map", "[out]",
        "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le",
        str(out_wav),
    ])
    out_wav.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    out_subs_json.parent.mkdir(parents=True, exist_ok=True)
    out_subs_json.write_text(json.dumps(synced_cues, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[narration] Master VO written: {out_wav} | Synced cues: {out_subs_json}")
    return True


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--scene", required=True)
    parser.add_argument("--out-wav", required=True)
    parser.add_argument("--out-subs", required=True)
    parser.add_argument("--work-dir", required=True)
    args = parser.parse_args()
    build_narration(
        Path(args.scene),
        Path(args.out_wav),
        Path(args.out_subs),
        Path(args.work_dir),
    )


if __name__ == "__main__":
    main()
