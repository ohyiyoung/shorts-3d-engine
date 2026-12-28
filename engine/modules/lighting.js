import * as THREE from 'three';

export function setupLighting(scene, cfg) {
  const group = new THREE.Group();
  group.name = 'lighting_rig';

  const hemi = new THREE.HemisphereLight('#d4ecff', '#5a6e3e', cfg.hemiIntensity ?? 0.78);
  hemi.position.set(0, 25, 0);
  group.add(hemi);

  const ambient = new THREE.AmbientLight('#ffffff', cfg.ambientIntensity ?? 0.55);
  group.add(ambient);

  const sun = new THREE.DirectionalLight('#fff6e5', cfg.sunIntensity ?? 2.35);
  const sp = cfg.sunPosition || [9, 16, 12];
  sun.position.set(sp[0], sp[1], sp[2]);
  sun.castShadow = true;

  const mapSize = cfg.shadowMapSize || 2048;
  sun.shadow.mapSize.set(mapSize, mapSize);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 48;
  const d = 14;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.025;
  group.add(sun);

  // Subtle cool fill light from opposite front-left so underground cutaway walls remain readable
  const fill = new THREE.DirectionalLight('#b7dcff', 0.65);
  fill.position.set(-8, 4, 14);
  group.add(fill);

  // Warm rim light from below-front slightly to reveal septic tank chamber interior clearly
  const pitFill = new THREE.PointLight('#fff1d6', 2.6, 10, 1.4);
  pitFill.position.set(0, -0.7, 3.6);
  group.add(pitFill);

  scene.fog = new THREE.Fog(cfg.fogColor || '#bcdcf7', cfg.fogNear ?? 28, cfg.fogFar ?? 85);
  scene.add(group);
  return { group, sun, hemi, ambient, fill, pitFill };
}
