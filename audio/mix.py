#!/usr/bin/env python3
"""Mix voice-over + SFX/ambient bed (with automatic sidechain ducking) normalized for YouTube Shorts."""
import argparse
import json
import subprocess
from pathlib import Path


def mix_audio(scene_path: Path, vo_wav: Path | None, sfx_wav: Path | None, out_wav: Path,
              vo_gain: float = 1.0, sfx_gain: float = 0.72):
    spec = json.loads(scene_path.read_text(encoding="utf-8"))
    dur = float(spec["video"]["duration"])
    out_wav.parent.mkdir(parents=True, exist_ok=True)

    has_vo = bool(vo_wav and vo_wav.exists())
    has_sfx = bool(sfx_wav and sfx_wav.exists())

    if has_vo and has_sfx:
        # Sidechain ducking: SFX/ambient gently lowers when narrator speaks so voice stays crystal clear
        fc = (
            f"[0:a]aformat=sample_rates=48000:channel_layouts=stereo,volume={vo_gain}[vo];"
            f"[vo]asplit=2[vo_sc][vo_mix];"
            f"[1:a]aformat=sample_rates=48000:channel_layouts=stereo,volume={sfx_gain}[sfx];"
            f"[sfx][vo_sc]sidechaincompress=threshold=0.04:ratio=5:attack=40:release=320[sfx_duck];"
            f"[vo_mix][sfx_duck]amix=inputs=2:duration=first:normalize=0,"
            f"loudnorm=I=-14:TP=-1.5:LRA=11,"
            f"apad,atrim=0:{dur:.3f}[out]"
        )
        cmd = [
            "ffmpeg", "-y",
            "-i", str(vo_wav),
            "-i", str(sfx_wav),
            "-filter_complex", fc,
            "-map", "[out]",
            "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le",
            str(out_wav),
        ]
    elif has_vo:
        cmd = [
            "ffmpeg", "-y", "-i", str(vo_wav),
            "-af", f"loudnorm=I=-14:TP=-1.5:LRA=11,apad,atrim=0:{dur:.3f}",
            "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le",
            str(out_wav),
        ]
    elif has_sfx:
        cmd = [
            "ffmpeg", "-y", "-i", str(sfx_wav),
            "-af", f"loudnorm=I=-16:TP=-1.5:LRA=11,apad,atrim=0:{dur:.3f}",
            "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le",
            str(out_wav),
        ]
    else:
        cmd = [
            "ffmpeg", "-y",
            "-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=48000",
            "-t", f"{dur:.3f}", "-c:a", "pcm_s16le",
            str(out_wav),
        ]

    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(f"[mix] Master audio written: {out_wav} (vo={has_vo}, sfx={has_sfx})")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--scene", required=True)
    parser.add_argument("--vo", default="")
    parser.add_argument("--sfx", default="")
    parser.add_argument("--out", required=True)
    parser.add_argument("--vo-gain", type=float, default=1.0)
    parser.add_argument("--sfx-gain", type=float, default=0.72)
    args = parser.parse_args()
    mix_audio(
        Path(args.scene),
        Path(args.vo) if args.vo else None,
        Path(args.sfx) if args.sfx else None,
        Path(args.out),
        vo_gain=args.vo_gain,
        sfx_gain=args.sfx_gain,
    )


if __name__ == "__main__":
    main()
