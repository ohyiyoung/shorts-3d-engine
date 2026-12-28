#!/usr/bin/env python3
"""Validate MP4 technical specs (ffprobe) and generate visual contact sheet for manual inspection."""
import argparse
import json
import subprocess
import sys
from pathlib import Path
import av
from PIL import Image, ImageDraw, ImageFont, ImageStat


def ffprobe_json(mp4: Path) -> dict:
    cmd = [
        "ffprobe", "-v", "error",
        "-show_format", "-show_streams",
        "-of", "json",
        str(mp4),
    ]
    out = subprocess.check_output(cmd, text=True)
    return json.loads(out)


def check_frame_health(mp4: Path, contact_sheet_path: Path, sample_count: int = 8):
    with av.open(str(mp4)) as container:
        vstream = container.streams.video[0]
        total_frames = vstream.frames or 0
        fps = float(vstream.average_rate)
        step = max(1, total_frames // sample_count) if total_frames else 30
        sampled = []
        dark_frames = []
        all_count = 0

        for frame in container.decode(video=0):
            all_count += 1
            if (all_count - 1) % step == 0 and len(sampled) < sample_count:
                img = frame.to_image().convert("RGB")
                stat = ImageStat.Stat(img)
                mean_lum = sum(stat.mean) / 3.0
                if mean_lum < 8.0:
                    dark_frames.append((all_count - 1, mean_lum))
                sampled.append(((all_count - 1) / fps, img))

        # Check final frame too
        if sampled and total_frames > 0:
            pass

    if not sampled:
        return {"ok": False, "reason": "No decoded frames", "frames_decoded": all_count}

    # Build 4x2 contact sheet grid (scaled nicely for clear inspection)
    cols = 4
    rows = (len(sampled) + cols - 1) // cols
    tw, th = 270, 480
    sheet = Image.new("RGB", (cols * tw, rows * th), (18, 22, 28))
    draw = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/montserrat/Montserrat-Bold.ttf", 22)
    except Exception:
        font = ImageFont.load_default()

    for idx, (ts, img) in enumerate(sampled):
        r = idx // cols
        c = idx % cols
        thumb = img.resize((tw, th), Image.Resampling.LANCZOS)
        sheet.paste(thumb, (c * tw, r * th))
        label = f"{ts:.1f}s"
        draw.rectangle([c * tw + 8, r * th + 8, c * tw + 84, r * th + 38], fill=(0, 0, 0))
        draw.text((c * tw + 16, r * th + 12), label, fill=(255, 255, 255), font=font)

    contact_sheet_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(str(contact_sheet_path))
    return {
        "ok": len(dark_frames) == 0,
        "frames_decoded": all_count,
        "dark_frames": dark_frames,
        "contact_sheet": str(contact_sheet_path),
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--video", required=True)
    parser.add_argument("--sheet", required=True)
    parser.add_argument("--expected-duration", type=float, default=10.0)
    args = parser.parse_args()

    mp4 = Path(args.video)
    if not mp4.exists():
        print(f"[validate] ERROR: File not found: {mp4}")
        sys.exit(1)

    info = ffprobe_json(mp4)
    vstream = next((s for s in info["streams"] if s["codec_type"] == "video"), None)
    astream = next((s for s in info["streams"] if s["codec_type"] == "audio"), None)
    dur = float(info["format"].get("duration", 0.0))

    checks = {
        "has_video": vstream is not None,
        "resolution_1080x1920": bool(vstream and int(vstream["width"]) == 1080 and int(vstream["height"]) == 1920),
        "codec_h264": bool(vstream and vstream["codec_name"] == "h264"),
        "pix_fmt_yuv420p": bool(vstream and vstream.get("pix_fmt") == "yuv420p"),
        "fps_30": bool(vstream and vstream.get("r_frame_rate") in ("30/1", "30000/1000")),
        "has_audio": astream is not None,
        "audio_aac": bool(astream and astream["codec_name"] == "aac"),
        "audio_48khz": bool(astream and int(astream.get("sample_rate", 0)) == 48000),
        "duration_match": abs(dur - args.expected_duration) <= 0.35,
    }

    health = check_frame_health(mp4, Path(args.sheet), sample_count=8)
    checks["no_blank_frames"] = health["ok"]

    report = {
        "file": str(mp4),
        "size_mb": round(mp4.stat().st_size / (1024 * 1024), 2),
        "duration_s": round(dur, 3),
        "video": {
            "codec": vstream.get("codec_name") if vstream else None,
            "width": vstream.get("width") if vstream else None,
            "height": vstream.get("height") if vstream else None,
            "fps": vstream.get("r_frame_rate") if vstream else None,
            "pix_fmt": vstream.get("pix_fmt") if vstream else None,
        },
        "audio": {
            "codec": astream.get("codec_name") if astream else None,
            "sample_rate": astream.get("sample_rate") if astream else None,
            "channels": astream.get("channels") if astream else None,
        },
        "frames_decoded": health["frames_decoded"],
        "contact_sheet": health.get("contact_sheet"),
        "checks": checks,
        "all_passed": all(checks.values()),
    }
    print(json.dumps(report, indent=2))
    if not report["all_passed"]:
        sys.exit(2)


if __name__ == "__main__":
    main()
