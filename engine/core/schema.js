export function normalizeSpec(raw) {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Scene specification JSON must be an object.');
  }

  const video = {
    width: 1080,
    height: 1920,
    fps: 30,
    duration: 10,
    background: '#73b3ea',
    ...(raw.video || {}),
  };

  if (video.width !== 1080 || video.height !== 1920) {
    console.warn(`[schema] Non-standard Shorts resolution: ${video.width}x${video.height}`);
  }

  return {
    id: raw.id || 'untitled_short',
    title: raw.title || '3D Educational Short',
    video,
    lighting: {
      preset: 'daylight',
      sunPosition: [9, 16, 12],
      sunIntensity: 2.35,
      ambientIntensity: 0.72,
      hemiIntensity: 0.78,
      shadowMapSize: 2048,
      fogColor: '#bcdcf7',
      fogNear: 28,
      fogFar: 85,
      ...(raw.lighting || {}),
    },
    environment: {
      type: 'outdoor_cutaway',
      groundWidth: 80,
      groundDepth: 75,
      soilWidth: 28,
      soilDepth: 9,
      soilHeight: 5.5,
      pit: {
        width: 4.1,
        height: 2.75,
        depth: 2.3,
        frontZ: 2.2,
      },
      roadZ: -7.5,
      trees: [],
      clouds: [],
      showWell: false,
      ...(raw.environment || {}),
    },
    objects: Array.isArray(raw.objects) ? raw.objects : [],
    characters: Array.isArray(raw.characters) ? raw.characters : [],
    camera: {
      fov: 46,
      near: 0.1,
      far: 200,
      initialPosition: [1.0, 2.2, 13.0],
      initialTarget: [-0.3, -0.5, 0.0],
      keyframes: [],
      ...(raw.camera || {}),
    },
    animations: Array.isArray(raw.animations) ? raw.animations : [],
    vfx: Array.isArray(raw.vfx) ? raw.vfx : [],
    subtitles: Array.isArray(raw.subtitles) ? raw.subtitles : [],
    audio: raw.audio || { sfx: [], narration: null, bgm: null },
  };
}
