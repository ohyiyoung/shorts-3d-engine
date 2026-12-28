import { normalizeSpec } from './core/schema.js';
import { createSceneManager } from './core/sceneManager.js';
import { setupLighting } from './modules/lighting.js';
import { buildEnvironment } from './modules/environment.js';
import { buildObjects } from './modules/objects3d.js';
import { buildCharacters } from './modules/characters.js';
import { createCameraRig } from './modules/camera.js';
import { createVFXSystem } from './modules/vfx.js';
import { buildAnimations } from './modules/animations.js';

const canvas = document.getElementById('render-canvas');
let activeEngine = null;

function initFromSpec(rawSpec) {
  const spec = normalizeSpec(rawSpec);
  const { width, height } = spec.video;
  canvas.width = width;
  canvas.height = height;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  const { renderer, scene } = createSceneManager(canvas, spec.video);
  const registry = {};

  setupLighting(scene, spec.lighting);
  buildEnvironment(scene, spec.environment, registry);
  buildObjects(scene, spec.objects, registry);
  buildCharacters(scene, spec.characters, registry);

  const cameraRig = createCameraRig(spec, width / height);
  const vfx = createVFXSystem(scene, spec.vfx);
  const { timeline, updateAmbient } = buildAnimations(spec, registry, cameraRig, vfx);

  // Warm up seek to 0 so all initial states apply deterministically
  timeline.seek(0, false);
  updateAmbient(0);
  cameraRig.apply();
  renderer.render(scene, cameraRig.camera);

  const engine = {
    spec,
    renderer,
    scene,
    registry,
    cameraRig,
    timeline,
    renderAtTime(t) {
      const clamped = Math.max(0, Math.min(spec.video.duration, t));
      timeline.seek(clamped, false);
      updateAmbient(clamped);
      cameraRig.apply();
      renderer.render(scene, cameraRig.camera);
    },
    captureFrameJPEG(quality = 0.94) {
      return canvas.toDataURL('image/jpeg', quality);
    },
    captureFramePNG() {
      return canvas.toDataURL('image/png');
    },
    getMeta() {
      return {
        id: spec.id,
        title: spec.title,
        width,
        height,
        fps: spec.video.fps,
        duration: spec.video.duration,
        totalFrames: Math.round(spec.video.duration * spec.video.fps),
        objects: Object.keys(registry),
      };
    },
  };

  activeEngine = engine;
  window.__ENGINE_READY__ = true;
  window.__ENGINE_META__ = engine.getMeta();
  return engine;
}

// Public deterministic API consumed by Playwright cloud renderer
window.loadSceneSpec = function (spec) {
  return initFromSpec(spec).getMeta();
};

window.renderAtTime = function (t) {
  if (!activeEngine) throw new Error('Scene not loaded yet.');
  activeEngine.renderAtTime(t);
  return true;
};

window.renderAndCaptureJPEG = function (t, quality = 0.94) {
  if (!activeEngine) throw new Error('Scene not loaded yet.');
  activeEngine.renderAtTime(t);
  return activeEngine.captureFrameJPEG(quality);
};

window.renderAndCapturePNG = function (t) {
  if (!activeEngine) throw new Error('Scene not loaded yet.');
  activeEngine.renderAtTime(t);
  return activeEngine.captureFramePNG();
};

// Optional URL query auto-load for interactive browser preview: ?scene=/scenes/prototype_septic_10s.json
(async () => {
  const params = new URLSearchParams(window.location.search);
  const sceneUrl = params.get('scene');
  if (sceneUrl) {
    const res = await fetch(sceneUrl);
    const spec = await res.json();
    const eng = initFromSpec(spec);

    if (params.get('autoplay') === '1') {
      const startMs = performance.now();
      const tick = () => {
        const elapsed = ((performance.now() - startMs) / 1000) % spec.video.duration;
        eng.renderAtTime(elapsed);
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }
})();
