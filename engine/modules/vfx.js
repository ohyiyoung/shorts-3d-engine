import * as THREE from 'three';

function seeded(i) {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function createVFXSystem(scene, vfxSpecs = []) {
  const group = new THREE.Group();
  group.name = 'vfx';
  const updaters = [];

  for (const def of vfxSpecs) {
    if (def.type === 'dust_burst') {
      const count = def.count ?? 22;
      const start = def.t ?? 2.2;
      const duration = def.duration ?? 1.8;
      const origin = def.position || [0, -0.4, 2.0];
      const spread = def.spread || [3.8, 1.4, 0.9];
      const puffs = [];
      const mat = new THREE.MeshStandardMaterial({
        color: def.color || '#c7a480',
        roughness: 1.0,
        transparent: true,
        opacity: 0,
      });
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.14 + seeded(i + 1) * 0.24, 1),
          mat.clone()
        );
        const dir = new THREE.Vector3(
          (seeded(i * 3 + 1) - 0.5) * spread[0],
          seeded(i * 3 + 2) * spread[1] + 0.3,
          (seeded(i * 3 + 3) - 0.2) * spread[2]
        );
        const delay = seeded(i * 5 + 4) * 0.6;
        puffs.push({ mesh: m, dir, delay, life: 0.75 + seeded(i * 7) * 0.55 });
        group.add(m);
      }
      updaters.push((t) => {
        for (const p of puffs) {
          const local = (t - start - p.delay) / p.life;
          if (local <= 0 || local >= 1) {
            p.mesh.visible = false;
            continue;
          }
          p.mesh.visible = true;
          const easeOut = 1 - Math.pow(1 - local, 3);
          p.mesh.position.set(
            origin[0] + p.dir.x * easeOut,
            origin[1] + p.dir.y * easeOut,
            origin[2] + p.dir.z * easeOut
          );
          const s = 0.45 + easeOut * 1.05;
          p.mesh.scale.setScalar(s);
          p.mesh.material.opacity = Math.sin(local * Math.PI) * 0.36;
        }
      });
    } else if (def.type === 'highlight_ring') {
      const start = def.t ?? 5.5;
      const duration = def.duration ?? 0.9;
      const pos = def.position || [0, -1.5, 0.95];
      const mat = new THREE.MeshBasicMaterial({
        color: def.color || '#ffd166',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(def.innerRadius ?? 0.28, def.outerRadius ?? 0.42, 32),
        mat
      );
      ring.position.set(pos[0], pos[1], pos[2]);
      if (def.rotation) ring.rotation.set(def.rotation[0], def.rotation[1], def.rotation[2]);
      group.add(ring);

      updaters.push((t) => {
        const u = (t - start) / duration;
        if (u <= 0 || u >= 1) {
          ring.visible = false;
          return;
        }
        ring.visible = true;
        const ease = 1 - Math.pow(1 - u, 3);
        ring.scale.setScalar(0.65 + ease * 1.45);
        mat.opacity = Math.sin(u * Math.PI) * 0.92;
      });
    } else if (def.type === 'flow_stream') {
      const start = def.t ?? 7.4;
      const points = (def.points || []).map((p) => new THREE.Vector3(p[0], p[1], p[2]));
      if (points.length < 2) continue;
      const curve = new THREE.CatmullRomCurve3(points);
      const count = def.count ?? 14;
      const droplets = [];
      const mat = new THREE.MeshStandardMaterial({
        color: def.color || '#5ec3f2',
        emissive: def.emissive || '#2a85b8',
        emissiveIntensity: 0.55,
        roughness: 0.2,
        transparent: true,
        opacity: 0.9,
      });
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(def.radius ?? 0.055, 8, 8), mat);
        m.visible = false;
        group.add(m);
        droplets.push({ mesh: m, offset: i / count });
      }
      const speed = def.speed ?? 0.55;
      updaters.push((t) => {
        if (t < start) {
          for (const d of droplets) d.mesh.visible = false;
          return;
        }
        const elapsed = t - start;
        for (const d of droplets) {
          const u = (elapsed * speed + d.offset) % 1;
          const pt = curve.getPointAt(u);
          d.mesh.position.copy(pt);
          d.mesh.visible = true;
        }
      });
    }
  }

  scene.add(group);
  return {
    group,
    update(t) {
      for (const fn of updaters) fn(t);
    },
  };
}
