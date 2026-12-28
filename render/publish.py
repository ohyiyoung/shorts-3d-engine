#!/usr/bin/env python3
"""Upload rendered MP4 to dedicated orphan `renders` branch on GitHub for permanent direct iPhone download.

Note: `uploads.github.com` returns 401 under scoped remote GitHub proxy tokens, while `git push`
to `github.com` works reliably and gives a permanent direct download link via raw.githubusercontent.com
(supports files up to GitHub's 100 MB per-file limit, keeping `main` free of binary bloat).
"""
import argparse
import shutil
import subprocess
import tempfile
from pathlib import Path


def get_owner_repo(cwd: Path) -> str:
    url = subprocess.check_output(["git", "remote", "get-url", "origin"], cwd=str(cwd), text=True).strip()
    url = url.removesuffix(".git")
    if "github.com/" in url:
        return url.split("github.com/", 1)[1]
    if "github.com:" in url:
        return url.split("github.com:", 1)[1]
    raise RuntimeError(f"Cannot parse GitHub owner/repo from remote origin: {url}")


def publish_to_renders_branch(mp4: Path, sheet: Path | None, cwd: Path):
    size_mb = mp4.stat().st_size / (1024 * 1024)
    if size_mb > 95.0:
        raise RuntimeError(
            f"{mp4.name} is {size_mb:.1f} MB (exceeds safe 95 MB GitHub single-file limit). "
            "Increase CRF slightly or connect Google Drive."
        )

    owner_repo = get_owner_repo(cwd)
    with tempfile.TemporaryDirectory(prefix="shorts_renders_") as tmp:
        wt = Path(tmp) / "repo"
        # Try cloning existing renders branch first to preserve previous videos
        res = subprocess.run(
            ["git", "clone", "--depth", "1", "--branch", "renders",
             f"https://github.com/{owner_repo}.git", str(wt)],
            capture_output=True, text=True,
        )
        if res.returncode != 0:
            wt.mkdir(parents=True, exist_ok=True)
            subprocess.run(["git", "-C", str(wt), "init", "-b", "renders"], check=True)
            subprocess.run(
                ["git", "-C", str(wt), "remote", "add", "origin", f"https://github.com/{owner_repo}.git"],
                check=True,
            )

        subprocess.run(["git", "-C", str(wt), "config", "user.name", "ohyiyoung"], check=True)
        subprocess.run(
            ["git", "-C", str(wt), "config", "user.email", "361930164+ohyiyoung@users.noreply.github.com"],
            check=True,
        )

        dest_mp4 = wt / mp4.name
        shutil.copy2(mp4, dest_mp4)
        if sheet and sheet.exists():
            shutil.copy2(sheet, wt / f"{mp4.stem}_sheet{sheet.suffix}")

        # Rebuild README index of all MP4 files on renders branch
        mp4s = sorted(p.name for p in wt.glob("*.mp4"))
        lines = [
            "# Rendered Videos",
            "",
            "Direct permanent download links (kept out of `main` source history):",
            "",
        ]
        for name in mp4s:
            raw = f"https://raw.githubusercontent.com/{owner_repo}/renders/{name}"
            lines.append(f"- [{name}]({raw})")
        (wt / "README.md").write_text("\n".join(lines) + "\n", encoding="utf-8")

        subprocess.run(["git", "-C", str(wt), "add", "-A"], check=True)
        status = subprocess.check_output(["git", "-C", str(wt), "status", "--porcelain"], text=True).strip()
        if status:
            subprocess.run(
                ["git", "-C", str(wt), "commit", "-m", f"render: publish {mp4.name} ({size_mb:.1f} MB)"],
                check=True,
            )
            subprocess.run(["git", "-C", str(wt), "push", "-u", "origin", "renders"], check=True)

    url = f"https://raw.githubusercontent.com/{owner_repo}/renders/{mp4.name}"
    print(f"[publish] Permanent download URL: {url}")
    return url


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--video", required=True)
    parser.add_argument("--sheet", default="")
    parser.add_argument("--tag", default="", help="Optional label (kept for CLI compatibility)")
    parser.add_argument("--title", default="")
    args = parser.parse_args()

    mp4 = Path(args.video).resolve()
    if not mp4.exists():
        raise FileNotFoundError(mp4)
    sheet = Path(args.sheet).resolve() if args.sheet else None
    publish_to_renders_branch(mp4, sheet, Path(__file__).resolve().parent.parent)


if __name__ == "__main__":
    main()
