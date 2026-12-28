import * as THREE from 'three';
import {
  createGrassTexture,
  createSoilProfileTexture,
  createSubsoilOnlyTexture,
  createClayLayerTexture,
  createDirtRoadTexture,
} from '../core/textures.js';

function makeSkyDome() {
  const geo = new THREE.SphereGeometry(110, 32, 24);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color('#3b86d6') },
      midColor: { value: new THREE.Color('#7ebbef') },
      horizonColor: { value: new THREE.Color('#dff0fc') },
      bottomColor: { value: new THREE.Color('#c7e1f7') },
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition).y;
        vec3 col;
        if (h >= 0.0) {
          float t1 = smoothstep(0.0, 0.25, h);
          float t2 = smoothstep(0.18, 0.85, h);
          col = mix(horizonColor, midColor, t1);
          col = mix(col, topColor, t2);
        } else {
          col = mix(horizonColor, bottomColor, smoothstep(0.0, -0.35, h));
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'sky_dome';
  return mesh;
}

function makeCloud(scale = 1.0) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.95,
    metalness: 0.0,
    emissive: '#e9f4ff',
    emissiveIntensity: 0.35,
  });
  const puffs = [
    [0, 0, 0, 1.4],
    [-1.25, -0.18, 0.1, 1.05],
    [1.3, -0.15, -0.05, 1.1],
    [-0.55, 0.45, -0.15, 0.95],
    [0.65, 0.4, 0.2, 0.9],
    [-2.05, -0.45, 0, 0.72],
    [2.1, -0.42, 0.1, 0.75],
  ];
  for (const [x, y, z, r] of puffs) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
    m.position.set(x, y, z);
    m.scale.set(1.25, 0.72, 0.85);
    g.add(m);
  }
  g.scale.setScalar(scale);
  return g;
}

export function makeLowPolyTree(scale = 1.0, seed = 1) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#614631', roughness: 0.95 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.19, 1.35, 7), trunkMat);
  trunk.position.y = 0.67;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const greens = ['#4e6931', '#5c7a3a', '#445d2a', '#698744'];
  const s = seed * 1.7;
  const blobs = [
    [0, 1.95, 0, 0.82],
    [-0.58, 1.62, 0.28, 0.56],
    [0.54, 1.58, -0.22, 0.58],
    [0.2, 1.75, 0.52, 0.50],
    [-0.25, 1.78, -0.46, 0.48],
    [0.12, 2.38, -0.05, 0.54],
  ];
  blobs.forEach(([x, y, z, r], idx) => {
    const mat = new THREE.MeshStandardMaterial({
      color: greens[(idx + Math.floor(seed)) % greens.length],
      roughness: 0.88,
      flatShading: true,
    });
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
    m.position.set(x + Math.sin(s + idx) * 0.08, y, z + Math.cos(s + idx) * 0.08);
    m.scale.set(1.08, 0.88, 1.05);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  });

  g.scale.setScalar(scale);
  return g;
}

function makeHill(radius = 6, height = 5, color = '#5e8842', seed = 1) {
  const geo = new THREE.ConeGeometry(radius, height, 7, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (y < height / 2 - 0.1) {
      const n = Math.sin(x * 0.7 + seed) * Math.cos(z * 0.6 + seed * 1.3) * 0.45;
      pos.setX(i, x + n);
      pos.setZ(i, z + n * 0.8);
    }
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.92,
    flatShading: true,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}

function buildValleyCutawayEnvironment(scene, cfg, registry) {
  const envGroup = new THREE.Group();
  envGroup.name = 'valley_environment';

  envGroup.add(makeSkyDome());

  // Clouds
  const cloudsGroup = new THREE.Group();
  cloudsGroup.name = 'clouds';
  const defaultClouds = [
    { pos: [-7.0, 10.5, -24], scale: 1.55 },
    { pos: [1.5, 11.8, -28], scale: 1.85 },
    { pos: [8.8, 9.8, -22], scale: 1.35 },
    { pos: [-2.2, 8.6, -31], scale: 1.6 },
  ];
  (cfg.clouds?.length ? cfg.clouds : defaultClouds).forEach((c, idx) => {
    const cloud = makeCloud(c.scale ?? 1.4);
    cloud.position.set(c.pos[0], c.pos[1], c.pos[2]);
    cloud.userData.baseX = c.pos[0];
    cloud.userData.speed = 0.13 + (idx % 3) * 0.04;
    cloudsGroup.add(cloud);
  });
  envGroup.add(cloudsGroup);
  registry.clouds = cloudsGroup;

  const frontZ = cfg.frontZ ?? 1.85;
  const rockTex = createSubsoilOnlyTexture(5, 1);
  const clayTex = createClayLayerTexture(false, 4, 1);
  const grassTex = createGrassTexture(8, 8);

  const rockMat = new THREE.MeshStandardMaterial({ map: rockTex, roughness: 0.98 });
  const clayMat = new THREE.MeshStandardMaterial({ map: clayTex, roughness: 0.97 });
  const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 });
  const bedrockMat = new THREE.MeshStandardMaterial({ color: '#5b5e63', roughness: 0.95, flatShading: true });

  // Deep front bedrock cutaway slab (y from -9.5 to -1.35) so bottom of 9:16 is crisp dark earth/rock
  const baseSlab = new THREE.Mesh(new THREE.BoxGeometry(46, 8.2, 18), rockMat);
  baseSlab.position.set(0, -1.35 - 4.1, frontZ - 9.0);
  baseSlab.receiveShadow = true;
  envGroup.add(baseSlab);

  // Subtle gray bedrock band immediately under dam foundation (y from -2.1 to -1.35)
  const bedrockBand = new THREE.Mesh(new THREE.BoxGeometry(36, 0.78, 12), bedrockMat);
  bedrockBand.position.set(0, -1.74, frontZ - 6.0);
  bedrockBand.receiveShadow = true;
  envGroup.add(bedrockBand);

  // Left valley earth bank behind reservoir (far left, sloping up)
  const leftBank = new THREE.Mesh(new THREE.BoxGeometry(10, 4.2, 16), clayMat);
  leftBank.position.set(-14.5, 0.75, frontZ - 8.0);
  leftBank.receiveShadow = true;
  envGroup.add(leftBank);
  const leftGrass = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.32, 16.2), grassMat);
  leftGrass.position.set(-14.5, 2.95, frontZ - 8.0);
  leftGrass.receiveShadow = true;
  envGroup.add(leftGrass);

  // Downstream right riverside embankment (supports transmission pylon & village house!)
  const rightBank = new THREE.Mesh(new THREE.BoxGeometry(16, 1.38, 14), clayMat);
  rightBank.position.set(10.0, -0.66, frontZ - 7.8);
  rightBank.receiveShadow = true;
  envGroup.add(rightBank);
  const rightGrass = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.28, 14.2), grassMat);
  rightGrass.position.set(10.0, 0.14, frontZ - 7.8);
  rightGrass.receiveShadow = true;
  envGroup.add(rightGrass);

  // Back valley green ground plane behind dam & hills
  const valleyFloor = new THREE.Mesh(new THREE.PlaneGeometry(80, 50), grassMat);
  valleyFloor.rotation.x = -Math.PI / 2;
  valleyFloor.position.set(0, 0.02, -26);
  valleyFloor.receiveShadow = true;
  envGroup.add(valleyFloor);

  // Rocky back valley slope right behind the reservoir
  const backSlope = new THREE.Mesh(new THREE.BoxGeometry(36, 4.6, 4.0), bedrockMat);
  backSlope.position.set(-2.5, 0.9, -6.2);
  backSlope.receiveShadow = true;
  envGroup.add(backSlope);

  // Layered low-poly mountain hills framing the vertical sky cleanly
  const hills = [
    [-8.5, 2.2, -13.0, 7.2, 7.4, '#4e7738', 1],
    [-2.5, 2.5, -16.5, 8.8, 9.2, '#5a8440', 2],
    [4.2, 2.1, -14.8, 7.8, 7.6, '#486f34', 3],
    [10.2, 1.8, -13.2, 6.8, 6.8, '#58823f', 4],
    [-12.5, 3.0, -9.5, 5.6, 6.2, '#628d45', 5],
  ];
  hills.forEach(([x, y, z, r, h, col, s]) => {
    const hill = makeHill(r, h, col, s);
    hill.position.set(x, y, z);
    envGroup.add(hill);
  });

  // Low-poly trees along right village bank & distant ridges
  const trees = [
    { pos: [5.6, 0.28, -2.5], scale: 0.9, seed: 2 },
    { pos: [6.8, 0.28, -4.1], scale: 1.05, seed: 4 },
    { pos: [2.1, 0.28, -4.2], scale: 0.85, seed: 6 },
    { pos: [-5.8, 2.8, -5.0], scale: 1.0, seed: 3 },
    { pos: [-7.2, 2.8, -6.4], scale: 1.15, seed: 5 },
    { pos: [4.2, 0.28, -5.2], scale: 0.95, seed: 7 },
  ];
  trees.forEach((t) => {
    const tree = makeLowPolyTree(t.scale, t.seed);
    tree.position.set(t.pos[0], t.pos[1], t.pos[2]);
    envGroup.add(tree);
  });

  // Optional subtle cutaway cover (hidden cleanly by default for open natural valley establish)
  const coverMat = new THREE.MeshStandardMaterial({
    map: createClayLayerTexture(false, 2, 1),
    roughness: 0.96,
    transparent: true,
    opacity: 0,
  });
  const valleyCover = new THREE.Mesh(new THREE.BoxGeometry(5.8, 4.3, 0.35), coverMat);
  valleyCover.name = 'valley_cover_front';
  valleyCover.position.set(0.15, 0.78, frontZ + 0.02);
  valleyCover.visible = false;
  envGroup.add(valleyCover);
  registry.valley_cover_front = valleyCover;

  scene.add(envGroup);
  return envGroup;
}

export function buildEnvironment(scene, cfg, registry) {
  if (cfg.type === 'valley_cutaway') {
    return buildValleyCutawayEnvironment(scene, cfg, registry);
  }
  const envGroup = new THREE.Group();
  envGroup.name = 'environment';

  // Sky dome
  envGroup.add(makeSkyDome());

  // Clouds
  const cloudsGroup = new THREE.Group();
  cloudsGroup.name = 'clouds';
  const defaultClouds = [
    { pos: [-7.5, 11.5, -24], scale: 1.55 },
    { pos: [1.5, 12.8, -28], scale: 1.9 },
    { pos: [10.0, 10.6, -22], scale: 1.4 },
    { pos: [-2.8, 9.2, -31], scale: 1.65 },
    { pos: [6.0, 8.8, -33], scale: 1.25 },
  ];
  const cloudDefs = cfg.clouds?.length ? cfg.clouds : defaultClouds;
  cloudDefs.forEach((c, idx) => {
    const cloud = makeCloud(c.scale ?? 1.4);
    cloud.position.set(c.pos[0], c.pos[1], c.pos[2]);
    cloud.userData.baseX = c.pos[0];
    cloud.userData.speed = 0.14 + (idx % 3) * 0.05;
    cloudsGroup.add(cloud);
  });
  envGroup.add(cloudsGroup);
  registry.clouds = cloudsGroup;

  // Dimensions of the cutaway soil cross-section
  const soilW = cfg.soilWidth ?? 30;
  const soilH = cfg.soilHeight ?? 5.6;
  const pitW = cfg.pit?.width ?? 4.1;
  const pitH = cfg.pit?.height ?? 2.75;
  const pitD = cfg.pit?.depth ?? 2.2;
  const frontZ = cfg.pit?.frontZ ?? 2.2;
  const backPitZ = frontZ - pitD;
  const halfPitW = pitW / 2;
  const grassThick = 0.24;

  // Textures
  const grassTex = createGrassTexture(10, 10);
  const grassSideTex = createGrassTexture(2, 1);
  const soilProfileTex = createSoilProfileTexture(2, 1);
  const soilWallTex = createSoilProfileTexture(4, 1);
  const clayDarkTex = createClayLayerTexture(true, 2, 1);
  const clayWarmTex = createClayLayerTexture(false, 2, 1);

  const grassTopMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    roughness: 0.92,
    metalness: 0.0,
  });
  const grassEdgeMat = new THREE.MeshStandardMaterial({
    color: '#5a8832',
    roughness: 0.95,
  });
  const soilFrontMat = new THREE.MeshStandardMaterial({
    map: soilWallTex,
    roughness: 0.98,
    metalness: 0.0,
  });
  const soilPitWallMat = new THREE.MeshStandardMaterial({
    map: soilProfileTex,
    roughness: 0.99,
    metalness: 0.0,
  });
  const soilFloorMat = new THREE.MeshStandardMaterial({
    map: clayDarkTex,
    roughness: 1.0,
  });
  const clayMat = new THREE.MeshStandardMaterial({
    map: clayWarmTex,
    roughness: 0.98,
  });

  // Back ground lawn behind the pit (no z-fighting: starts cleanly at backPitZ)
  const backLawnDepth = 65;
  const backLawn = new THREE.Mesh(
    new THREE.BoxGeometry(86, grassThick, backLawnDepth),
    [grassEdgeMat, grassEdgeMat, grassTopMat, clayMat, grassEdgeMat, grassEdgeMat]
  );
  backLawn.position.set(0, -grassThick / 2, backPitZ - backLawnDepth / 2);
  backLawn.receiveShadow = true;
  envGroup.add(backLawn);

  // Left & Right front lawn wings flanking the pit
  const sideW = (soilW - pitW) / 2;
  const leftLawn = new THREE.Mesh(
    new THREE.BoxGeometry(sideW, grassThick, pitD),
    [grassEdgeMat, grassEdgeMat, grassTopMat, clayMat, grassEdgeMat, grassEdgeMat]
  );
  leftLawn.position.set(-halfPitW - sideW / 2, -grassThick / 2, frontZ - pitD / 2);
  leftLawn.receiveShadow = true;
  envGroup.add(leftLawn);

  const rightLawn = new THREE.Mesh(
    new THREE.BoxGeometry(sideW, grassThick, pitD),
    [grassEdgeMat, grassEdgeMat, grassTopMat, clayMat, grassEdgeMat, grassEdgeMat]
  );
  rightLawn.position.set(halfPitW + sideW / 2, -grassThick / 2, frontZ - pitD / 2);
  rightLawn.receiveShadow = true;
  envGroup.add(rightLawn);

  // Outer wing grass extension so sides look endless
  const outerWingW = 28;
  [-1, 1].forEach((dir) => {
    const ext = new THREE.Mesh(
      new THREE.BoxGeometry(outerWingW, grassThick, pitD),
      grassTopMat
    );
    ext.position.set(dir * (soilW / 2 + outerWingW / 2), -grassThick / 2, frontZ - pitD / 2);
    ext.receiveShadow = true;
    envGroup.add(ext);
  });

  // Left & Right soil cutaway blocks flanking the pit (down to -soilH)
  const blockH = soilH - grassThick;
  const leftSoil = new THREE.Mesh(
    new THREE.BoxGeometry(sideW, blockH, pitD),
    [soilPitWallMat, soilFrontMat, clayMat, soilFloorMat, soilFrontMat, soilFrontMat]
  );
  leftSoil.position.set(-halfPitW - sideW / 2, -grassThick - blockH / 2, frontZ - pitD / 2);
  leftSoil.receiveShadow = true;
  envGroup.add(leftSoil);

  const rightSoil = new THREE.Mesh(
    new THREE.BoxGeometry(sideW, blockH, pitD),
    [soilFrontMat, soilPitWallMat, clayMat, soilFloorMat, soilFrontMat, soilFrontMat]
  );
  rightSoil.position.set(halfPitW + sideW / 2, -grassThick - blockH / 2, frontZ - pitD / 2);
  rightSoil.receiveShadow = true;
  envGroup.add(rightSoil);

  // Soil below the pit floor across entire cutaway width (NO green grass stripe!)
  const deepSoilTex = createSubsoilOnlyTexture(4, 1);
  const deepSoilMat = new THREE.MeshStandardMaterial({
    map: deepSoilTex,
    roughness: 0.99,
  });
  const lowerH = soilH - pitH;
  const lowerSoil = new THREE.Mesh(
    new THREE.BoxGeometry(soilW, lowerH, pitD + 2.5),
    [deepSoilMat, deepSoilMat, soilFloorMat, soilFloorMat, deepSoilMat, deepSoilMat]
  );
  lowerSoil.position.set(0, -pitH - lowerH / 2, frontZ - (pitD + 2.5) / 2);
  lowerSoil.receiveShadow = true;
  envGroup.add(lowerSoil);

  // Back wall of the pit (shows layered soil inside excavation!)
  const pitBackWall = new THREE.Mesh(
    new THREE.PlaneGeometry(pitW + 0.04, pitH - grassThick + 0.04),
    soilPitWallMat
  );
  pitBackWall.position.set(0, -grassThick - (pitH - grassThick) / 2, backPitZ + 0.01);
  pitBackWall.receiveShadow = true;
  envGroup.add(pitBackWall);

  // Pit grass back lip rim
  const backLip = new THREE.Mesh(
    new THREE.BoxGeometry(pitW + 0.04, grassThick, 0.14),
    [grassEdgeMat, grassEdgeMat, grassTopMat, clayMat, grassEdgeMat, grassEdgeMat]
  );
  backLip.position.set(0, -grassThick / 2, backPitZ - 0.04);
  envGroup.add(backLip);

  // Deep extended front earth face so vertical 9:16 bottom never shows sky/void
  const deepApron = new THREE.Mesh(
    new THREE.BoxGeometry(86, 10, 2),
    deepSoilMat
  );
  deepApron.position.set(0, -soilH - 5, frontZ - 1);
  envGroup.add(deepApron);

  // REMOVABLE CUTAWAY COVERS (animated open during excavation!)
  // 1) Front vertical soil plug covering the pit opening (UV-matched so intact earth looks seamless!)
  const coverThickness = 0.28;
  const coverProfileTex = createSoilProfileTexture(1, 1);
  const vSpan = (pitH - grassThick) / blockH;
  coverProfileTex.repeat.set((pitW - 0.02) / sideW * 2, vSpan);
  coverProfileTex.offset.set(0, 1 - vSpan);
  coverProfileTex.needsUpdate = true;
  const coverFrontMat = new THREE.MeshStandardMaterial({
    map: coverProfileTex,
    roughness: 0.98,
    transparent: true,
    opacity: 1,
  });
  const soilCoverFront = new THREE.Mesh(
    new THREE.BoxGeometry(pitW - 0.02, pitH - grassThick, coverThickness),
    coverFrontMat
  );
  soilCoverFront.name = 'soil_cover_front';
  soilCoverFront.position.set(0, -grassThick - (pitH - grassThick) / 2, frontZ - coverThickness / 2 + 0.01);
  soilCoverFront.castShadow = true;
  soilCoverFront.receiveShadow = true;
  envGroup.add(soilCoverFront);
  registry.soil_cover_front = soilCoverFront;

  // 2) Inner soil fill block inside the pit (drops down with excavation)
  const soilFillMat = new THREE.MeshStandardMaterial({
    map: clayWarmTex,
    roughness: 1.0,
    transparent: true,
    opacity: 1,
  });
  const soilFillBlock = new THREE.Mesh(
    new THREE.BoxGeometry(pitW - 0.06, pitH - grassThick - 0.02, pitD - coverThickness - 0.06),
    soilFillMat
  );
  soilFillBlock.name = 'soil_pit_fill';
  soilFillBlock.position.set(0, -grassThick - (pitH - grassThick) / 2, backPitZ + (pitD - coverThickness) / 2 + 0.02);
  soilFillBlock.receiveShadow = true;
  envGroup.add(soilFillBlock);
  registry.soil_pit_fill = soilFillBlock;

  // 3) Top grass lid covering the excavation opening
  const grassLidTopMat = new THREE.MeshStandardMaterial({
    map: grassSideTex,
    roughness: 0.92,
    transparent: true,
    opacity: 1,
  });
  const grassLidSideMat = new THREE.MeshStandardMaterial({
    color: '#5a8832',
    roughness: 0.95,
    transparent: true,
    opacity: 1,
  });
  const grassCoverTop = new THREE.Mesh(
    new THREE.BoxGeometry(pitW - 0.01, grassThick, pitD),
    [grassLidSideMat, grassLidSideMat, grassLidTopMat, coverFrontMat, grassLidSideMat, grassLidSideMat]
  );
  grassCoverTop.name = 'grass_cover_top';
  grassCoverTop.position.set(0, -grassThick / 2, frontZ - pitD / 2);
  grassCoverTop.receiveShadow = true;
  grassCoverTop.castShadow = true;
  envGroup.add(grassCoverTop);
  registry.grass_cover_top = grassCoverTop;

  // Subtle dashed/glowing excavation outline on ground surface (hidden at t=0)
  const outlineGroup = new THREE.Group();
  outlineGroup.name = 'excavation_outline';
  const outlineMat = new THREE.MeshBasicMaterial({
    color: '#ffd166',
    transparent: true,
    opacity: 0,
  });
  const barT = 0.07;
  const barY = 0.02;
  const frontBar = new THREE.Mesh(new THREE.BoxGeometry(pitW + 0.14, 0.03, barT), outlineMat);
  frontBar.position.set(0, barY, frontZ - 0.04);
  const backBar = new THREE.Mesh(new THREE.BoxGeometry(pitW + 0.14, 0.03, barT), outlineMat);
  backBar.position.set(0, barY, backPitZ + 0.04);
  const leftBar = new THREE.Mesh(new THREE.BoxGeometry(barT, 0.03, pitD), outlineMat);
  leftBar.position.set(-halfPitW - 0.03, barY, frontZ - pitD / 2);
  const rightBar = new THREE.Mesh(new THREE.BoxGeometry(barT, 0.03, pitD), outlineMat);
  rightBar.position.set(halfPitW + 0.03, barY, frontZ - pitD / 2);
  outlineGroup.add(frontBar, backBar, leftBar, rightBar);
  envGroup.add(outlineGroup);
  registry.excavation_outline = outlineGroup;

  // Dirt road running horizontally behind the building area
  const roadZ = cfg.roadZ ?? -7.8;
  const roadMat = new THREE.MeshStandardMaterial({
    map: createDirtRoadTexture(14, 1),
    roughness: 0.96,
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(86, 2.5), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.015, roadZ);
  road.receiveShadow = true;
  envGroup.add(road);

  // Low-poly fence along the back road edge for scale & visual continuity
  const fenceGroup = new THREE.Group();
  const fenceMat = new THREE.MeshStandardMaterial({ color: '#6b533b', roughness: 0.92 });
  const wireMat = new THREE.MeshStandardMaterial({ color: '#9aa4aa', roughness: 0.6, metalness: 0.3 });
  for (let x = -14; x <= 14; x += 2.8) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.0, 6), fenceMat);
    post.position.set(x, 0.5, roadZ + 1.55);
    post.castShadow = true;
    fenceGroup.add(post);
  }
  const rail1 = new THREE.Mesh(new THREE.BoxGeometry(28, 0.04, 0.04), wireMat);
  rail1.position.set(0, 0.8, roadZ + 1.55);
  const rail2 = new THREE.Mesh(new THREE.BoxGeometry(28, 0.04, 0.04), wireMat);
  rail2.position.set(0, 0.45, roadZ + 1.55);
  fenceGroup.add(rail1, rail2);
  envGroup.add(fenceGroup);

  // Trees scattered across the background field
  const defaultTrees = [
    { pos: [-7.5, 0, -11.5], scale: 1.25, seed: 1 },
    { pos: [-4.2, 0, -13.5], scale: 1.05, seed: 2 },
    { pos: [-0.8, 0, -12.0], scale: 1.15, seed: 3 },
    { pos: [2.8, 0, -13.0], scale: 1.32, seed: 4 },
    { pos: [6.4, 0, -11.2], scale: 1.1, seed: 5 },
    { pos: [9.8, 0, -14.2], scale: 1.28, seed: 6 },
    { pos: [-10.5, 0, -16.5], scale: 1.4, seed: 7 },
    { pos: [-2.6, 0, -18.5], scale: 1.3, seed: 8 },
    { pos: [5.0, 0, -19.5], scale: 1.45, seed: 9 },
  ];
  const treeDefs = cfg.trees?.length ? cfg.trees : defaultTrees;
  treeDefs.forEach((t) => {
    const tree = makeLowPolyTree(t.scale ?? 1.1, t.seed ?? 1);
    tree.position.set(t.pos[0], t.pos[1] ?? 0, t.pos[2]);
    envGroup.add(tree);
  });

  scene.add(envGroup);
  return envGroup;
}
