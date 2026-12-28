#!/usr/bin/env python3
"""Encode rendered frames + audio WAV + optional ASS subtitles into YouTube Shorts MP4."""
import argparse
import json
import subprocess
from pathlib import Path


def encode_mp4(scene_path: Path, frames_dir: Path, out_mp4: Path,
               audio_wav: Path | None = None, ass_file: Path | None = None,
               fmt: str = "jpg", crf: int = 19, preset: str = "medium"):
    spec = json.loads(scene_path.read_text(encoding="utf-8"))
    video = spec["video"]
    width = int(video.get("width", 1080))
    height = int(video.get("height", 1920))
    fps = int(video.get("fps", 30))
    duration = float(video.get("duration", 10.0))

    pattern = str(frames_dir / f"frame_%05d.{fmt}")
    out_mp4.parent.mkdir(parents=True, exist_ok=True)

    cmd = [
        "ffmpeg", "-y",
        "-framerate", str(fps),
        "-i", pattern,
    ]

    if audio_wav and audio_wav.exists():
        cmd.extend(["-i", str(audio_wav)])
    else:
        cmd.extend(["-f", "lavfi", "-i", f"anullsrc=channel_layout=stereo:sample_rate=48000"])

    vf_parts = [f"scale={width}:{height}:flags=lanczos", "setsar=1"]
    if ass_file and ass_file.exists():
        # Escape path for ffmpeg ass filter
        esc_ass = str(ass_file.resolve()).replace("\\", "\\\\").replace(":", "\\:").replace("'", "\\'")
        vf_parts.append(f"ass='{esc_ass}'")
    cmd.extend(["-vf", ",".join(vf_parts)])

    cmd.extend([
        "-t", f"{duration:.3f}",
        "-c:v", "libx264",
        "-preset", preset,
        "-crf", str(crf),
        "-profile:v", "high",
        "-level", "4.1",
        "-pix_fmt", "yuv420p",
        "-r", str(fps),
        "-c:a", "aac",
        "-ar", "48000",
        "-ac", "2",
        "-b:a", "192k",
        "-shortest",
        "-movflags", "+faststart",
        str(out_mp4),
    ])

    print("[encode] Running:", " ".join(cmd))
    subprocess.run(cmd, check=True)
    size_mb = out_mp4.stat().st_size / (1024 * 1024)
    print(f"[encode] Done: {out_mp4} ({size_mb:.2f} MB)")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--scene", required=True)
    parser.add_argument("--frames", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--audio", default="")
    parser.add_argument("--ass", default="")
    parser.add_argument("--format", choices=["jpg", "png"], default="jpg")
    parser.add_argument("--crf", type=int, default=19)
    parser.add_argument("--preset", default="medium")
    args = parser.parse_args()

    encode_mp4(
        Path(args.scene),
        Path(args.frames),
        Path(args.out),
        Path(args.audio) if args.audio else None,
        Path(args.ass) if args.ass else None,
        fmt=args.format,
        crf=args.crf,
        preset=args.preset,
    )


if __name__ == "__main__":
    main()
