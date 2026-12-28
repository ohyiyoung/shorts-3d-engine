#!/usr/bin/env python3
"""Parallel deterministic Playwright + Chrome SwiftShader frame renderer with checkpoint/resume."""
import argparse
import base64
import functools
import http.server
import json
import os
import socketserver
import threading
import time
from concurrent.futures import ProcessPoolExecutor, as_completed
from pathlib import Path
from playwright.sync_api import sync_playwright

CHROME_ARGS = [
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
    "--disable-gpu-sandbox",
]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_static_server(root_dir: Path):
    handler = functools.partial(QuietHandler, directory=str(root_dir))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, port


def render_chunk(worker_id: int, url: str, spec_json: str, frames: list[int], fps: int,
                 out_dir: str, fmt: str, quality: float, width: int, height: int):
    t0 = time.time()
    out_path = Path(out_dir)
    ext = "png" if fmt == "png" else "jpg"
    spec = json.loads(spec_json)
    rendered = 0
    skipped = 0

    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path="/usr/bin/google-chrome",
            headless=True,
            args=CHROME_ARGS,
        )
        page = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=1)
        console_errors = []
        page.on("pageerror", lambda err: console_errors.append(str(err)))
        page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)

        page.goto(url, wait_until="domcontentloaded")
        page.wait_for_function("() => typeof window.loadSceneSpec === 'function'", timeout=30000)
        page.evaluate("(s) => window.loadSceneSpec(s)", spec)

        # Warm up WebGL shaders once so frame 0 renders identically across workers
        page.evaluate("() => window.renderAtTime(0)")

        for idx in frames:
            frame_file = out_path / f"frame_{idx:05d}.{ext}"
            if frame_file.exists() and frame_file.stat().st_size > 1000:
                skipped += 1
                continue
            t = idx / fps
            if fmt == "png":
                data_url = page.evaluate(f"() => window.renderAndCapturePNG({t:.6f})")
            else:
                data_url = page.evaluate(f"() => window.renderAndCaptureJPEG({t:.6f}, {quality})")
            b64 = data_url.split(",", 1)[1]
            frame_file.write_bytes(base64.b64decode(b64))
            rendered += 1

        browser.close()

    elapsed = time.time() - t0
    return {
        "worker": worker_id,
        "rendered": rendered,
        "skipped": skipped,
        "elapsed": elapsed,
        "errors": console_errors,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--scene", required=True, help="Path to JSON scene spec")
    parser.add_argument("--out-dir", required=True, help="Directory to store rendered frames")
    parser.add_argument("--workers", type=int, default=3, help="Number of parallel Chrome workers")
    parser.add_argument("--format", choices=["jpg", "png"], default="jpg")
    parser.add_argument("--quality", type=float, default=0.94)
    parser.add_argument("--clean", action="store_true", help="Remove existing frames first")
    parser.add_argument("--only-frames", default="", help="Optional comma-separated frame indices for quick check")
    args = parser.parse_args()

    project_root = Path(__file__).resolve().parent.parent
    scene_path = Path(args.scene).resolve()
    out_dir = Path(args.out_dir).resolve()

    if args.clean and out_dir.exists():
        for f in out_dir.glob("frame_*.*"):
            f.unlink()
    out_dir.mkdir(parents=True, exist_ok=True)

    spec_text = scene_path.read_text(encoding="utf-8")
    spec = json.loads(spec_text)
    width = int(spec["video"].get("width", 1080))
    height = int(spec["video"].get("height", 1920))
    fps = int(spec["video"].get("fps", 30))
    duration = float(spec["video"].get("duration", 10.0))
    total_frames = round(duration * fps)

    if args.only_frames:
        all_frames = [int(x.strip()) for x in args.only_frames.split(",") if x.strip()]
    else:
        all_frames = list(range(total_frames))

    httpd, port = start_static_server(project_root)
    url = f"http://127.0.0.1:{port}/engine/index.html"
    workers = max(1, min(args.workers, len(all_frames), os.cpu_count() or 2))

    # Split frames evenly in contiguous chunks for better WebGL cache locality
    chunks = [[] for _ in range(workers)]
    for i, fidx in enumerate(all_frames):
        chunks[i % workers].append(fidx)

    print(f"[render] Scene={scene_path.name} | {width}x{height} @ {fps}fps | {len(all_frames)} frames | workers={workers} | fmt={args.format}")
    t_start = time.time()
    errors = []
    total_rendered = 0
    total_skipped = 0

    try:
        with ProcessPoolExecutor(max_workers=workers) as ex:
            futs = [
                ex.submit(
                    render_chunk,
                    wid,
                    url,
                    spec_text,
                    sorted(chunk),
                    fps,
                    str(out_dir),
                    args.format,
                    args.quality,
                    width,
                    height,
                )
                for wid, chunk in enumerate(chunks)
                if chunk
            ]
            for fut in as_completed(futs):
                res = fut.result()
                total_rendered += res["rendered"]
                total_skipped += res["skipped"]
                errors.extend(res["errors"])
                print(
                    f"[render] Worker {res['worker']} done: rendered={res['rendered']}, skipped={res['skipped']}, time={res['elapsed']:.1f}s"
                )
    finally:
        httpd.shutdown()

    elapsed = time.time() - t_start
    eff_fps = total_rendered / max(0.001, elapsed)
    print(f"[render] Complete in {elapsed:.1f}s (rendered={total_rendered}, skipped={total_skipped}, eff_fps={eff_fps:.2f})")
    if errors:
        print(f"[render] WARNING browser console errors ({len(errors)}):")
        for e in errors[:5]:
            print("  -", e)


if __name__ == "__main__":
    main()
