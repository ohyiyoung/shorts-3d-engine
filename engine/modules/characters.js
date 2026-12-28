import * as THREE from 'three';

export function buildWorkerCharacter(opts = {}) {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: '#d7a47c', roughness: 0.78 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: opts.shirtColor || '#5e96c7', roughness: 0.85 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: opts.pantsColor || '#8c8070', roughness: 0.92 });
  const hatMat = new THREE.MeshStandardMaterial({ color: opts.hatColor || '#e2b144', roughness: 0.65 });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#42352a', roughness: 0.9 });

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.16), pantsMat);
  leftLeg.position.set(-0.11, 0.32, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.16), pantsMat);
  rightLeg.position.set(0.11, 0.32, 0);
  rightLeg.castShadow = true;

  const leftBoot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.24), bootMat);
  leftBoot.position.set(-0.11, 0.05, 0.04);
  const rightBoot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.24), bootMat);
  rightBoot.position.set(0.11, 0.05, 0.04);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.58, 0.22), shirtMat);
  torso.position.set(0, 0.88, 0);
  torso.castShadow = true;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), skinMat);
  head.position.set(0, 1.36, 0);
  head.castShadow = true;

  // Hard hat / wide-brim hat
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 14), hatMat);
  brim.position.set(0, 1.48, 0);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), hatMat);
  crown.position.set(0, 1.48, 0);

  // Arms
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.12), skinMat);
  leftArm.position.set(-0.29, 0.9, 0.04);
  leftArm.rotation.x = -0.35;
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.12), skinMat);
  rightArm.position.set(0.29, 0.92, 0.1);
  rightArm.rotation.x = -0.75;

  // Optional shovel
  if (opts.hasShovel !== false) {
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 1.15, 6),
      new THREE.MeshStandardMaterial({ color: '#6b4b32', roughness: 0.9 })
    );
    handle.position.set(0.32, 0.72, 0.28);
    handle.rotation.x = 0.38;
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.22, 0.03),
      new THREE.MeshStandardMaterial({ color: '#8f989e', metalness: 0.5, roughness: 0.45 })
    );
    blade.position.set(0.32, 0.22, 0.48);
    blade.rotation.x = 0.38;
    g.add(handle, blade);
  }

  g.add(leftLeg, rightLeg, leftBoot, rightBoot, torso, head, brim, crown, leftArm, rightArm);
  g.scale.setScalar(opts.scale ?? 1.0);
  return g;
}

export function buildCharacters(scene, charsSpec, registry) {
  const group = new THREE.Group();
  group.name = 'characters';
  for (const def of charsSpec || []) {
    const c = buildWorkerCharacter(def.props || {});
    c.name = def.id || 'worker';
    if (def.position) c.position.set(def.position[0], def.position[1], def.position[2]);
    if (def.rotation) c.rotation.set(def.rotation[0], def.rotation[1], def.rotation[2]);
    if (def.visible === false) c.visible = false;
    group.add(c);
    if (def.id) registry[def.id] = c;
  }
  scene.add(group);
  return group;
}
