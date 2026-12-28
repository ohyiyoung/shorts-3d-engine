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

## Cara Pakai Cepat (One-Command Pipeline)

```bash
# Produksi otomatis penuh: build -> TTS Bahasa Indonesia -> SFX -> mix/ducking -> subtitle ASS -> render 3D -> encode MP4 -> validasi
python3 produce.py --scene scenes/septic_tank_full_60s.json --workers 4 --publish-tag v1.0.0-septic
```

## Tahap Manual / Debug

```bash
# 1. Build bundle Three.js + GSAP
npm run build

# 2. Generate voice-over Bahasa Indonesia (edge-tts) + auto-synced subtitle JSON
python3 audio/narration.py --scene scenes/septic_tank_full_60s.json --out-wav output/full/vo.wav --out-subs output/full/synced_cues.json --work-dir output/full/tts

# 3. Generate SFX (48 kHz stereo), mix dgn sidechain ducking, dan subtitle ASS safe-zone
python3 audio/sfx.py --scene scenes/septic_tank_full_60s.json --out output/full/sfx.wav
python3 audio/mix.py --scene scenes/septic_tank_full_60s.json --vo output/full/vo.wav --sfx output/full/sfx.wav --out output/full/master.wav
python3 audio/subtitle.py --scene scenes/septic_tank_full_60s.json --cues-json output/full/synced_cues.json --out output/full/subs.ass

# 4. Render frame paralel (checkpoint/resume-safe)
python3 render/render.py --scene scenes/septic_tank_full_60s.json --out-dir output/full/frames --workers 4 --format jpg

# 5. Encode YouTube Shorts MP4 (1080x1920, 30 FPS, H.264 + AAC 48 kHz + faststart)
python3 render/encode.py --scene scenes/septic_tank_full_60s.json --frames output/full/frames --audio output/full/master.wav --ass output/full/subs.ass --out output/full/septic_tank_full_60s.mp4

# 6. Validasi metadata & contact sheet visual
python3 render/validate.py --video output/full/septic_tank_full_60s.mp4 --sheet output/full/contact_sheet.png --expected-duration 60.0

# 7. Upload ke GitHub Releases untuk link download permanen iPhone
python3 render/publish.py --video output/full/septic_tank_full_60s.mp4 --tag v1.0.0-septic
```

## Menambah Video Baru Tanpa Mengubah Kode Engine

Duplikat file JSON di `scenes/`, ubah:
- `environment` & `objects` (menggunakan library reusable: `house_wc`, `septic_tank`, `pipe_segment`, `pipe_tee`, `signpost`, `well`, `soil_mound`)
- `characters` (opsional worker konstruksi)
- `camera.keyframes` (path & easing 9:16)
- `animations` (`reveal`, `cutaway_open`, `move`, `rotate`, `scale`, `fade`, `fill`, `outline_pulse`)
- `vfx` (`dust_burst`, `highlight_ring`, `flow_stream`)
- `subtitles` & `audio`
