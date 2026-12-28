#!/usr/bin/env python3
"""Upload rendered MP4 to GitHub Releases for permanent direct iPhone download."""
import argparse
import subprocess
from pathlib import Path


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--video", required=True)
    parser.add_argument("--tag", required=True)
    parser.add_argument("--title", default="")
    parser.add_argument("--notes", default="Automated YouTube Shorts 3D render (1080x1920, 30fps, H.264 + AAC 48kHz).")
    args = parser.parse_args()

    mp4 = Path(args.video)
    if not mp4.exists():
        raise FileNotFoundError(mp4)

    title = args.title or f"Render {args.tag}"
    cmd = [
        "gh", "release", "create", args.tag, str(mp4),
        "--title", title,
        "--notes", args.notes,
    ]
    print("[publish] Running:", " ".join(cmd))
    subprocess.run(cmd, check=True)
    url = subprocess.check_output(
        ["gh", "release", "view", args.tag, "--json", "assets", "--jq", ".assets[0].url"],
        text=True,
    ).strip()
    print(f"[publish] Permanent download URL: {url}")


if __name__ == "__main__":
    main()
