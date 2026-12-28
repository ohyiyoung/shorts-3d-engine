import * as THREE from 'three';

export function createCameraRig(spec, aspect = 9 / 16) {
  const cfg = spec.camera;
  const camera = new THREE.PerspectiveCamera(
    cfg.fov ?? 46,
    aspect,
    cfg.near ?? 0.1,
    cfg.far ?? 200
  );

  const pos = cfg.initialPosition || [1.0, 2.2, 13.0];
  const tgt = cfg.initialTarget || [-0.3, -0.5, 0.0];
  camera.position.set(pos[0], pos[1], pos[2]);

  const target = new THREE.Vector3(tgt[0], tgt[1], tgt[2]);
  camera.lookAt(target);

  return {
    camera,
    target,
    apply() {
      camera.lookAt(target);
      camera.updateMatrixWorld();
    },
    attachKeyframes(timeline) {
      const kfs = cfg.keyframes || [];
      if (!kfs.length) return;
      // Sort by time so keyframes always chain cleanly
      const sorted = [...kfs].sort((a, b) => a.t - b.t);
      for (let i = 1; i < sorted.length; i++) {
        const prev = sorted[i - 1];
        const curr = sorted[i];
        const dur = Math.max(0.001, curr.t - prev.t);
        const ease = curr.ease || 'power2.inOut';
        if (curr.position) {
          timeline.to(
            camera.position,
            {
              x: curr.position[0],
              y: curr.position[1],
              z: curr.position[2],
              duration: dur,
              ease,
            },
            prev.t
          );
        }
        if (curr.target) {
          timeline.to(
            target,
            {
              x: curr.target[0],
              y: curr.target[1],
              z: curr.target[2],
              duration: dur,
              ease,
            },
            prev.t
          );
        }
        if (typeof curr.fov === 'number') {
          timeline.to(
            camera,
            {
              fov: curr.fov,
              duration: dur,
              ease,
              onUpdate: () => camera.updateProjectionMatrix(),
            },
            prev.t
          );
        }
      }
    },
  };
}
