import * as THREE from 'three';
import {
  createConcreteTexture,
  createRoofTileTexture,
  createPlasterTexture,
  createSignTexture,
  createBadgeTexture,
  createClayLayerTexture,
} from '../core/textures.js';

function makeHouseWC(opts = {}) {
  const g = new THREE.Group();
  const plasterMat = new THREE.MeshStandardMaterial({
    map: createPlasterTexture(),
    roughness: 0.92,
  });
  const plinthMat = new THREE.MeshStandardMaterial({
    map: createConcreteTexture(1, 1),
    roughness: 0.9,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: createRoofTileTexture(3, 2),
    roughness: 0.78,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#6b4428', roughness: 0.85 });
  const ceramicMat = new THREE.MeshStandardMaterial({ color: '#f2f5f7', roughness: 0.25, metalness: 0.05 });
  const tileMat = new THREE.MeshStandardMaterial({ color: '#cfe0ea', roughness: 0.55 });

  // Foundation plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.26, 2.5), plinthMat);
  plinth.position.y = 0.13;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  // Walls (slight cutaway feel on right side or solid small house)
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.25, 2.25), plasterMat);
  body.position.y = 0.26 + 1.125;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Interior tile band & door facing front (+Z)
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.72, 0.12), woodMat);
  doorFrame.position.set(-0.2, 0.26 + 0.86, 1.13);
  g.add(doorFrame);

  const doorPanel = new THREE.Mesh(
    new THREE.BoxGeometry(0.78, 1.56, 0.08),
    new THREE.MeshStandardMaterial({ color: '#865734', roughness: 0.82 })
  );
  doorPanel.position.set(-0.2, 0.26 + 0.84, 1.17);
  g.add(doorPanel);

  const handle = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 8, 8),
    new THREE.MeshStandardMaterial({ color: '#d4b36a', metalness: 0.65, roughness: 0.35 })
  );
  handle.position.set(0.08, 0.26 + 0.82, 1.24);
  g.add(handle);

  // Small blue bathroom vent window on right side facing pit (+X) so viewers connect WC -> pipe!
  const tilePatch = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.9, 1.1), tileMat);
  tilePatch.position.set(1.18, 0.26 + 0.48, 0.1);
  g.add(tilePatch);

  const toiletBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.36, 10), ceramicMat);
  toiletBase.position.set(1.22, 0.26 + 0.18, 0.0);
  g.add(toiletBase);

  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.72), woodMat);
  winFrame.position.set(1.19, 0.26 + 1.65, 0.0);
  g.add(winFrame);

  const winGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.32, 0.60),
    new THREE.MeshStandardMaterial({ color: '#7db3da', roughness: 0.2, metalness: 0.15 })
  );
  winGlass.position.set(1.21, 0.26 + 1.65, 0.0);
  g.add(winGlass);

  // Gabled terracotta roof
  const ridgeY = 0.26 + 2.25 + 0.72;
  const slopeLen = 1.95;
  const roofW = 3.15;
  const roofLeft = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.14, roofW), roofMat);
  roofLeft.position.set(-0.72, ridgeY - 0.32, 0);
  roofLeft.rotation.z = 0.56;
  roofLeft.castShadow = true;
  roofLeft.receiveShadow = true;
  g.add(roofLeft);

  const roofRight = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.14, roofW), roofMat);
  roofRight.position.set(0.72, ridgeY - 0.32, 0);
  roofRight.rotation.z = -0.56;
  roofRight.castShadow = true;
  roofRight.receiveShadow = true;
  g.add(roofRight);

  // Gable end triangles
  const triShape = new THREE.Shape();
  triShape.moveTo(-1.18, 0);
  triShape.lineTo(1.18, 0);
  triShape.lineTo(0, 0.78);
  triShape.closePath();
  const triGeo = new THREE.ExtrudeGeometry(triShape, { depth: 2.24, bevelEnabled: false });
  const gable = new THREE.Mesh(triGeo, plasterMat);
  gable.position.set(0, 0.26 + 2.24, -1.12);
  gable.castShadow = true;
  g.add(gable);

  // Ridge cap tile
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, roofW + 0.06, 8),
    new THREE.MeshStandardMaterial({ color: '#9c4828', roughness: 0.75 })
  );
  cap.rotation.x = Math.PI / 2;
  cap.position.set(0, ridgeY + 0.14, 0);
  g.add(cap);

  // Vertical riser stub exiting beneath plinth toward underground inlet pipe
  const stubMat = new THREE.MeshStandardMaterial({ color: '#cbd2d6', roughness: 0.45 });
  const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.9, 12), stubMat);
  stub.position.set(0.85, -0.35, 0.3);
  g.add(stub);

  g.scale.setScalar(opts.scale ?? 1.0);
  return g;
}

function makeSepticTank(opts = {}, registry = {}) {
  const g = new THREE.Group();
  const w = opts.width ?? 3.15;
  const h = opts.height ?? 1.98;
  const d = opts.depth ?? 1.72;
  const t = opts.wallThickness ?? 0.22;

  const concreteTex = createConcreteTexture(2, 1);
  const concreteMat = new THREE.MeshStandardMaterial({
    map: concreteTex,
    roughness: 0.88,
    metalness: 0.02,
  });
  const concreteDarkMat = new THREE.MeshStandardMaterial({
    color: '#80878d',
    map: concreteTex,
    roughness: 0.92,
  });

  // Floor slab
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w, t, d), concreteDarkMat);
  floor.position.set(0, -h / 2 + t / 2, 0);
  floor.receiveShadow = true;
  floor.castShadow = true;
  g.add(floor);

  // Back wall
  const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, t), concreteDarkMat);
  back.position.set(0, 0, -d / 2 + t / 2);
  back.receiveShadow = true;
  g.add(back);

  // Left wall (with hole suggestion via dark pipe collar added later)
  const left = new THREE.Mesh(new THREE.BoxGeometry(t, h, d), concreteMat);
  left.position.set(-w / 2 + t / 2, 0, 0);
  left.castShadow = true;
  left.receiveShadow = true;
  g.add(left);

  // Right wall
  const right = new THREE.Mesh(new THREE.BoxGeometry(t, h, d), concreteMat);
  right.position.set(w / 2 - t / 2, 0, 0);
  right.castShadow = true;
  right.receiveShadow = true;
  g.add(right);

  // Top rim / cutaway slab (open front + top lip so interior stays super legible!)
  const topBack = new THREE.Mesh(new THREE.BoxGeometry(w, t, 0.52), concreteMat);
  topBack.position.set(0, h / 2 - t / 2, -d / 2 + 0.26);
  topBack.castShadow = true;
  topBack.receiveShadow = true;
  g.add(topBack);

  const frontTopBeam = new THREE.Mesh(new THREE.BoxGeometry(w, t * 0.72, t * 0.9), concreteMat);
  frontTopBeam.position.set(0, h / 2 - t * 0.36, d / 2 - t * 0.45);
  g.add(frontTopBeam);

  // Small blue technical label badge on back wall inside chamber (like reference image)
  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.25),
    new THREE.MeshBasicMaterial({ map: createBadgeTexture('KEDAP AIR', '#1e5aa8', '#ffffff') })
  );
  badge.position.set(-0.35, h / 2 - 0.36, -d / 2 + t + 0.015);
  g.add(badge);

  // Internal Baffle Wall (sekat pemisah 2 ruang dengan celah aliran di tengah)
  const baffle = new THREE.Group();
  baffle.name = 'septic_baffle';
  const baffleX = 0.28; // ruang 1 lebih besar dari ruang 2 sesuai standar SNI septic tank
  const baffleT = 0.16;
  const upperH = 0.88;
  const lowerH = 0.56;
  const upperPart = new THREE.Mesh(new THREE.BoxGeometry(baffleT, upperH, d - t - 0.08), concreteMat);
  upperPart.position.set(baffleX, h / 2 - t - upperH / 2 + 0.06, 0.04);
  upperPart.castShadow = true;
  upperPart.receiveShadow = true;
  const lowerPart = new THREE.Mesh(new THREE.BoxGeometry(baffleT, lowerH, d - t - 0.08), concreteMat);
  lowerPart.position.set(baffleX, -h / 2 + t + lowerH / 2 - 0.02, 0.04);
  lowerPart.castShadow = true;
  lowerPart.receiveShadow = true;
  baffle.add(upperPart, lowerPart);
  g.add(baffle);
  if (opts.baffleId) registry[opts.baffleId] = baffle;

  // Wastewater & sludge layers inside Chamber 1 & Chamber 2 (animated rise!)
  const chamber1W = (baffleX - baffleT / 2) - (-w / 2 + t);
  const chamber1X = (-w / 2 + t) + chamber1W / 2;
  const chamber2W = (w / 2 - t) - (baffleX + baffleT / 2);
  const chamber2X = (baffleX + baffleT / 2) + chamber2W / 2;
  const liqD = d - t - 0.12;

  const waterLeft = new THREE.Group();
  const sludgeMat = new THREE.MeshStandardMaterial({ color: '#4d3822', roughness: 0.92, transparent: true, opacity: 0.96 });
  const murkyMat = new THREE.MeshStandardMaterial({ color: '#9c8a6c', roughness: 0.35, transparent: true, opacity: 0.78 });
  const sludge1 = new THREE.Mesh(new THREE.BoxGeometry(chamber1W - 0.02, 0.28, liqD), sludgeMat);
  sludge1.position.set(chamber1X, 0.14, 0.06);
  const liquid1 = new THREE.Mesh(new THREE.BoxGeometry(chamber1W - 0.02, 0.88, liqD), murkyMat);
  liquid1.position.set(chamber1X, 0.28 + 0.44, 0.06);
  waterLeft.add(sludge1, liquid1);
  // Bottom-anchored at tank floor
  waterLeft.position.set(0, -h / 2 + t, 0);
  waterLeft.scale.set(1, 0.001, 1);
  g.add(waterLeft);
  if (opts.waterLeftId) registry[opts.waterLeftId] = waterLeft;

  const waterRight = new THREE.Group();
  const effMat = new THREE.MeshStandardMaterial({ color: '#a9bcc1', roughness: 0.25, transparent: true, opacity: 0.72 });
  const sludge2 = new THREE.Mesh(new THREE.BoxGeometry(chamber2W - 0.02, 0.14, liqD), sludgeMat);
  sludge2.position.set(chamber2X, 0.07, 0.06);
  const liquid2 = new THREE.Mesh(new THREE.BoxGeometry(chamber2W - 0.02, 0.88, liqD), effMat);
  liquid2.position.set(chamber2X, 0.14 + 0.44, 0.06);
  waterRight.add(sludge2, liquid2);
  waterRight.position.set(0, -h / 2 + t, 0);
  waterRight.scale.set(1, 0.001, 1);
  g.add(waterRight);
  if (opts.waterRightId) registry[opts.waterRightId] = waterRight;

  // Rubber flange collars at inlet & outlet walls
  const collarMat = new THREE.MeshStandardMaterial({ color: '#3b4248', roughness: 0.65 });
  const inCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.28, 16), collarMat);
  inCollar.rotation.z = Math.PI / 2;
  inCollar.position.set(-w / 2 + t / 2, 0.62, 0.0);
  const outCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.28, 16), collarMat);
  outCollar.rotation.z = Math.PI / 2;
  outCollar.position.set(w / 2 - t / 2, 0.50, 0.0);
  g.add(inCollar, outCollar);

  return g;
}

function makePipeSegment(opts = {}) {
  const g = new THREE.Group();
  const len = opts.length ?? 2.0;
  const r = opts.radius ?? 0.11;
  const mat = new THREE.MeshStandardMaterial({
    color: opts.color || '#d5dce0',
    roughness: 0.38,
    metalness: 0.08,
  });
  const collarMat = new THREE.MeshStandardMaterial({
    color: '#4e5860',
    roughness: 0.55,
    metalness: 0.15,
  });

  // Anchor at left end (-len/2 shifted so x=0 is start when anchor='start')
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 18), mat);
  pipe.rotation.z = Math.PI / 2;
  pipe.castShadow = true;
  pipe.receiveShadow = true;

  if (opts.anchor === 'left') {
    pipe.position.x = len / 2;
  } else if (opts.anchor === 'right') {
    pipe.position.x = -len / 2;
  }
  g.add(pipe);

  // Subtle socket rings for engineering realism
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.24, r * 1.24, 0.12, 18), collarMat);
  ring.rotation.z = Math.PI / 2;
  ring.position.x = opts.anchor === 'left' ? len - 0.08 : opts.anchor === 'right' ? -len + 0.08 : 0;
  g.add(ring);

  return g;
}

function makePipeTee(opts = {}) {
  const g = new THREE.Group();
  const r = opts.radius ?? 0.11;
  const drop = opts.drop ?? 0.52;
  const mat = new THREE.MeshStandardMaterial({
    color: opts.color || '#d5dce0',
    roughness: 0.38,
    metalness: 0.08,
  });
  const ringMat = new THREE.MeshStandardMaterial({ color: '#4e5860', roughness: 0.55 });

  // Vertical drop tube
  const vert = new THREE.Mesh(new THREE.CylinderGeometry(r, r, drop, 16), mat);
  vert.position.set(0, -drop / 2 + 0.06, 0);
  vert.castShadow = true;
  g.add(vert);

  // Elbow sphere hub
  const hub = new THREE.Mesh(new THREE.SphereGeometry(r * 1.2, 14, 14), mat);
  g.add(hub);

  // Collar bands
  const topRing = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.25, r * 1.25, 0.08, 16), ringMat);
  topRing.position.set(0, -0.02, 0);
  const botRing = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.22, r * 1.22, 0.08, 16), ringMat);
  botRing.position.set(0, -drop + 0.1, 0);
  g.add(topRing, botRing);

  // Side connector stub
  const dir = opts.direction === 'left' ? -1 : 1;
  const stub = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.24, 16), mat);
  stub.rotation.z = Math.PI / 2;
  stub.position.set(dir * 0.12, 0, 0);
  g.add(stub);

  return g;
}

function makeSignpost(opts = {}) {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: '#6b4c32', roughness: 0.92 });
  [-0.7, 0.7].forEach((x) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.55, 0.1), postMat);
    post.position.set(x, 0.775, 0);
    post.castShadow = true;
    g.add(post);
  });
  const tex = createSignTexture(opts.title || 'SEPTIC TANK', opts.subtitle || '2 RUANG • KEDAP');
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 0.92, 0.08),
    [postMat, postMat, postMat, postMat, new THREE.MeshBasicMaterial({ map: tex }), postMat]
  );
  board.position.set(0, 1.28, 0.04);
  board.castShadow = true;
  g.add(board);
  return g;
}

function makeWell(opts = {}) {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: createConcreteTexture(2, 1), color: '#8f9496', roughness: 0.95 });
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.58, 0.72, 14, 1, true), stoneMat);
  rim.position.y = 0.36;
  rim.castShadow = true;
  rim.material.side = THREE.DoubleSide;
  g.add(rim);

  const water = new THREE.Mesh(
    new THREE.CircleGeometry(0.5, 14),
    new THREE.MeshStandardMaterial({ color: '#4c99d4', roughness: 0.15, metalness: 0.15 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.52;
  g.add(water);

  const woodMat = new THREE.MeshStandardMaterial({ color: '#6b4d34', roughness: 0.9 });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.85, 0.1), woodMat);
  beam.position.set(-0.55, 0.92, 0);
  beam.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.08), woodMat);
  arm.position.set(-0.12, 1.8, 0);
  g.add(beam, arm);

  const pulley = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.03, 8, 16),
    new THREE.MeshStandardMaterial({ color: '#4d5258', metalness: 0.6, roughness: 0.4 })
  );
  pulley.position.set(0.28, 1.62, 0);
  g.add(pulley);
  return g;
}

function makeSoilMound(opts = {}) {
  const mat = new THREE.MeshStandardMaterial({ map: createClayLayerTexture(false, 2, 2), roughness: 1.0, flatShading: true });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(opts.radius ?? 0.9, 10, 8), mat);
  mesh.scale.set(1.45, 0.45, 0.95);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

const BUILDERS = {
  house_wc: makeHouseWC,
  septic_tank: makeSepticTank,
  pipe_segment: makePipeSegment,
  pipe_tee: makePipeTee,
  signpost: makeSignpost,
  well: makeWell,
  soil_mound: makeSoilMound,
};

export function buildObjects(scene, objectsSpec, registry) {
  const group = new THREE.Group();
  group.name = 'objects';

  for (const def of objectsSpec) {
    const builder = BUILDERS[def.type];
    if (!builder) {
      console.warn(`[objects3d] Unknown object type: ${def.type}`);
      continue;
    }
    const obj = builder(def.props || {}, registry);
    obj.name = def.id || def.type;
    if (def.position) obj.position.set(def.position[0], def.position[1], def.position[2]);
    if (def.rotation) obj.rotation.set(def.rotation[0], def.rotation[1], def.rotation[2]);
    if (def.scale) {
      if (Array.isArray(def.scale)) obj.scale.set(def.scale[0], def.scale[1], def.scale[2]);
      else obj.scale.setScalar(def.scale);
    }
    if (def.visible === false) obj.visible = false;

    group.add(obj);
    if (def.id) registry[def.id] = obj;
  }

  scene.add(group);
  return group;
}
