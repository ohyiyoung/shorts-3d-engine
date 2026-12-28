#!/usr/bin/env python3
"""Generate YouTube Shorts safe-zone ASS subtitles from JSON scene spec."""
import argparse
import json
from pathlib import Path


def fmt_time(sec: float) -> str:
    sec = max(0.0, sec)
    h = int(sec // 3600)
    m = int((sec % 3600) // 60)
    s = sec % 60
    return f"{h}:{m:02d}:{s:05.2f}"


def generate_ass(spec_path: Path, out_ass: Path, cues_json: Path | None = None) -> bool:
    if cues_json and cues_json.exists():
        subs = json.loads(cues_json.read_text(encoding="utf-8"))
    else:
        spec = json.loads(spec_path.read_text(encoding="utf-8"))
        subs = spec.get("subtitles", [])
    if not subs:
        return False

    # Safe zone for YouTube Shorts (1080x1920):
    # Bottom ~360-440px contains title/channel/buttons; keep subtitles cleanly at MarginV=420!
    header = """[Script Info]
Title: Shorts 3D Educational Subtitles
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: ShortsMain,Montserrat,62,&H00FFFFFF,&H0000D1FF,&H00121820,&H70000000,-1,0,0,0,100,100,0.5,0,1,5,3,2,90,140,420,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    lines = [header]
    for item in subs:
        start = fmt_time(float(item["start"]))
        end = fmt_time(float(item["end"]))
        text = str(item["text"]).replace("\n", "\\N")
        # Subtle clean pop-in fade (120ms in, 120ms out)
        lines.append(f"Dialogue: 0,{start},{end},ShortsMain,,0,0,0,,{{\\fad(120,120)}}{text}\n")

    out_ass.parent.mkdir(parents=True, exist_ok=True)
    out_ass.write_text("".join(lines), encoding="utf-8")
    print(f"[subtitle] Wrote {out_ass} ({len(subs)} cues)")
    return True


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--scene", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--cues-json", default="")
    args = parser.parse_args()
    generate_ass(
        Path(args.scene),
        Path(args.out),
        Path(args.cues_json) if args.cues_json else None,
    )


if __name__ == "__main__":
    main()
