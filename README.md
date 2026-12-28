# 3D Educational Animation Engine — YouTube Shorts (9:16)

Reusable **JSON-driven** 3D educational animation engine built for **cloud-only rendering** (no local GPU/laptop required).

## Arsitektur

- **Three.js** (`0.188.0`) — Lingkungan 3D low-poly, procedural Canvas textures, underground cutaway, shadow map, objek modular.
- **GSAP** (`3.15.1`) — Timeline deterministik (`paused: true` + `seek(t)`) untuk pergerakan objek, cutaway, dan kamera.
- **Playwright (Python) + Google Chrome SwiftShader** — Rendering paralel multi-worker (`1080 × 1920`, WebGL 2.0) dengan checkpoint/resume.
- **FFmpeg** — Encoding MP4 (`H.264`, `yuv420p`, `30 FPS`, `AAC 48 kHz`, `+faststart`) + burn-in subtitle ASS YouTube Shorts safe zone.
- **GitHub Releases** — Penyimpanan & link download permanen ramah iPhone.

## Struktur Folder

```
shorts-3d-engine/
├── engine/
│   ├── index.html          # Canvas portrait 1080x1920
│   ├── main.js             # Bootstrap & API renderAtTime(t)
│   ├── core/               # sceneManager, schema validator, procedural textures
│   └── modules/            # environment, objects3d, characters, lighting, camera, animations, vfx
├── audio/                  # sfx.py (48kHz procedural), subtitle.py (ASS safe-zone), narration.py (TTS hook)
├── render/                 # render.py (parallel + checkpoint), encode.py, validate.py, publish.py
└── scenes/                 # Scene JSON (tidak perlu ubah kode engine untuk video baru!)
```

## Cara Pakai

```bash
# 1. Build bundle Three.js + GSAP
npm run build

# 2. Generate audio track (48 kHz stereo) & subtitle ASS safe-zone
python3 audio/sfx.py --scene scenes/prototype_septic_10s.json --out output/proto/audio.wav
python3 audio/subtitle.py --scene scenes/prototype_septic_10s.json --out output/proto/subs.ass

# 3. Render frame paralel (resume-safe)
python3 render/render.py --scene scenes/prototype_septic_10s.json --out-dir output/proto/frames --workers 3 --format jpg

# 4. Encode YouTube Shorts MP4 (1080x1920, 30 FPS, H.264 + AAC 48 kHz)
python3 render/encode.py --scene scenes/prototype_septic_10s.json --frames output/proto/frames --audio output/proto/audio.wav --ass output/proto/subs.ass --out output/proto/prototype_septic_10s.mp4

# 5. Validasi metadata & contact sheet visual
python3 render/validate.py --video output/proto/prototype_septic_10s.mp4 --sheet output/proto/contact_sheet.png --expected-duration 10.0

# 6. Upload ke GitHub Releases untuk link download permanen iPhone
python3 render/publish.py --video output/proto/prototype_septic_10s.mp4 --tag v0.1.0-prototype
```

## Menambah Video Baru Tanpa Mengubah Kode Engine

Duplikat file JSON di `scenes/`, ubah:
- `environment` & `objects` (menggunakan library reusable: `house_wc`, `septic_tank`, `pipe_segment`, `pipe_tee`, `signpost`, `well`, `soil_mound`)
- `characters` (opsional worker konstruksi)
- `camera.keyframes` (path & easing 9:16)
- `animations` (`reveal`, `cutaway_open`, `move`, `rotate`, `scale`, `fade`, `fill`, `outline_pulse`)
- `vfx` (`dust_burst`, `highlight_ring`, `flow_stream`)
- `subtitles` & `audio`
