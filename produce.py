#!/usr/bin/env python3
"""End-to-end automated YouTube Shorts 3D production pipeline (Stages 5-7)."""
import argparse
import json
import subprocess
import sys
from pathlib import Path


def run(cmd: list[str], cwd: Path):
    print(f"\n>>> {' '.join(cmd)}")
    subprocess.run(cmd, cwd=str(cwd), check=True)


def main():
    parser = argparse.ArgumentParser(description="Produce a YouTube Shorts 3D MP4 from a scene JSON.")
    parser.add_argument("--scene", required=True, help="Path to scene JSON file")
    parser.add_argument("--workers", type=int, default=4, help="Parallel headless Chrome workers")
    parser.add_argument("--crf", type=int, default=19, help="H.264 CRF quality (lower=better)")
    parser.add_argument("--preset", default="medium", help="x264 preset")
    parser.add_argument("--clean", action="store_true", help="Re-render all frames from scratch")
    parser.add_argument("--skip-tts", action="store_true", help="Skip edge-tts voice-over synthesis")
    parser.add_argument("--publish-tag", default="", help="Optional GitHub Release tag to upload MP4")
    args = parser.parse_args()

    root = Path(__file__).resolve().parent
    scene_path = Path(args.scene).resolve()
    spec = json.loads(scene_path.read_text(encoding="utf-8"))
    scene_id = spec.get("id", scene_path.stem)
    duration = float(spec["video"]["duration"])

    out_root = root / "output" / scene_id
    frames_dir = out_root / "frames"
    tts_dir = out_root / "tts"
    vo_wav = out_root / "vo.wav"
    sfx_wav = out_root / "sfx.wav"
    master_wav = out_root / "master_audio.wav"
    cues_json = out_root / "synced_cues.json"
    ass_file = out_root / "subs.ass"
    mp4_file = out_root / f"{scene_id}.mp4"
    sheet_file = out_root / "contact_sheet.png"

    # 1. Build JS bundle
    run(["npm", "run", "build"], root)

    # 2. Generate Indonesian Voice-Over (edge-tts) if configured
    has_nar = bool(spec.get("audio", {}).get("narration"))
    if has_nar and not args.skip_tts:
        run([
            sys.executable, "audio/narration.py",
            "--scene", str(scene_path),
            "--out-wav", str(vo_wav),
            "--out-subs", str(cues_json),
            "--work-dir", str(tts_dir),
        ], root)

    # 3. Generate SFX / Ambient track (48 kHz stereo)
    run([
        sys.executable, "audio/sfx.py",
        "--scene", str(scene_path),
        "--out", str(sfx_wav),
    ], root)

    # 4. Mix VO + SFX with automatic ducking & -14 LUFS loudnorm
    mix_cmd = [
        sys.executable, "audio/mix.py",
        "--scene", str(scene_path),
        "--sfx", str(sfx_wav),
        "--out", str(master_wav),
    ]
    if vo_wav.exists() and not args.skip_tts:
        mix_cmd.extend(["--vo", str(vo_wav)])
    run(mix_cmd, root)

    # 5. Generate safe-zone ASS subtitles (auto-synced to TTS if available)
    sub_cmd = [
        sys.executable, "audio/subtitle.py",
        "--scene", str(scene_path),
        "--out", str(ass_file),
    ]
    if cues_json.exists() and not args.skip_tts:
        sub_cmd.extend(["--cues-json", str(cues_json)])
    run(sub_cmd, root)

    # 6. Parallel 3D frame render with checkpoint/resume
    ren_cmd = [
        sys.executable, "render/render.py",
        "--scene", str(scene_path),
        "--out-dir", str(frames_dir),
        "--workers", str(args.workers),
        "--format", "jpg",
        "--quality", "0.94",
    ]
    if args.clean:
        ren_cmd.append("--clean")
    run(ren_cmd, root)

    # 7. Encode final Shorts MP4 (1080x1920, 30 FPS, H.264 + AAC 48 kHz + ASS + faststart)
    run([
        sys.executable, "render/encode.py",
        "--scene", str(scene_path),
        "--frames", str(frames_dir),
        "--audio", str(master_wav),
        "--ass", str(ass_file),
        "--out", str(mp4_file),
        "--format", "jpg",
        "--crf", str(args.crf),
        "--preset", args.preset,
    ], root)

    # 8. Validate MP4 metadata & generate visual contact sheet
    run([
        sys.executable, "render/validate.py",
        "--video", str(mp4_file),
        "--sheet", str(sheet_file),
        "--expected-duration", f"{duration:.3f}",
    ], root)

    # 9. Optional publish to GitHub Releases
    if args.publish_tag:
        run([
            sys.executable, "render/publish.py",
            "--video", str(mp4_file),
            "--tag", args.publish_tag,
            "--title", spec.get("title", scene_id),
        ], root)

    print(f"\n[produce] SUCCESS! Video: {mp4_file} | Sheet: {sheet_file}")


if __name__ == "__main__":
    main()
