#!/usr/bin/env python3
"""Narration TTS hook (ready for Stage 6 Indonesian voice-over via edge-tts or external provider)."""
import argparse
import asyncio
import json
from pathlib import Path


async def synthesize_edge_tts(text: str, out_mp3: Path, voice: str = "id-ID-ArdiNeural", rate: str = "+4%"):
    try:
        import edge_tts  # type: ignore
    except ImportError as exc:
        raise RuntimeError(
            "edge-tts belum terpasang. Jalankan `pip install edge-tts` saat mengaktifkan Tahap 6."
        ) from exc

    comm = edge_tts.Communicate(text=text, voice=voice, rate=rate)
    out_mp3.parent.mkdir(parents=True, exist_ok=True)
    await comm.save(str(out_mp3))
    print(f"[narration] Saved {out_mp3} using voice={voice}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--scene", required=True)
    parser.add_argument("--out", required=True)
    args = parser.parse_args()

    spec = json.loads(Path(args.scene).read_text(encoding="utf-8"))
    nar = spec.get("audio", {}).get("narration")
    if not nar or not nar.get("text"):
        print("[narration] No narration text configured in scene JSON; skipping.")
        return

    asyncio.run(
        synthesize_edge_tts(
            text=nar["text"],
            out_mp3=Path(args.out),
            voice=nar.get("voice", "id-ID-ArdiNeural"),
            rate=nar.get("rate", "+4%"),
        )
    )


if __name__ == "__main__":
    main()
