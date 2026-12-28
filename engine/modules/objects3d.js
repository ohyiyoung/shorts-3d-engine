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

function makeDamWall(opts = {}) {
  const g = new THREE.Group();
  const concreteTex = createConcreteTexture(2, 2);
  const concreteMat = new THREE.MeshStandardMaterial({ map: concreteTex, roughness: 0.85 });
  const concreteInnerMat = new THREE.MeshStandardMaterial({ color: '#7e868e', map: concreteTex, roughness: 0.9 });
  const crestMat = new THREE.MeshStandardMaterial({ color: '#61676d', roughness: 0.92 });

  // Classic gravity dam trapezoid cross-section (thick bottom, narrow crest!)
  const shape = new THREE.Shape();
  shape.moveTo(-1.15, 0);     // upstream toe (left)
  shape.lineTo(1.55, 0);      // downstream toe (right)
  shape.lineTo(1.22, 0.72);   // powerhouse shelf notch
  shape.lineTo(0.15, 3.85);   // downstream crest
  shape.lineTo(-0.92, 3.85);  // upstream crest
  shape.lineTo(-1.15, 0);

  // Back solid section of dam wall (depth 2.9m, behind the cutaway plane so penstock/turbine sit cleanly recessed!)
  const backGeo = new THREE.ExtrudeGeometry(shape, { depth: 2.9, bevelEnabled: false });
  const backWall = new THREE.Mesh(backGeo, concreteMat);
  backWall.position.set(0, -1.35, -2.55);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  g.add(backWall);

  // Front cutaway wall frame rim (shows thick concrete slice)
  const frontLipGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.25, bevelEnabled: false });
  const frontWall = new THREE.Mesh(frontLipGeo, concreteInnerMat);
  frontWall.position.set(0, -1.35, 0.35);
  frontWall.receiveShadow = true;
  g.add(frontWall);

  // Roadway crest deck on top of dam
  const crest = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 4.4), crestMat);
  crest.position.set(-0.38, 2.57, -0.35);
  crest.castShadow = true;
  crest.receiveShadow = true;
  g.add(crest);

  // Guardrails on crest
  const railMat = new THREE.MeshStandardMaterial({ color: '#d9dde2', roughness: 0.55 });
  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 4.3), railMat);
  railL.position.set(-0.92, 2.74, -0.35);
  const railR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 4.3), railMat);
  railR.position.set(0.14, 2.74, -0.35);
  g.add(railL, railR);

  // Technical label badge mounted on downstream dam face
  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(1.35, 0.44),
    new THREE.MeshBasicMaterial({ map: createBadgeTexture('BENDUNGAN', '#1b4e8a', '#ffffff') })
  );
  badge.position.set(-0.2, 1.55, 0.62);
  g.add(badge);

  // Dark turbine chamber alcove recessed cleanly behind cutaway
  const alcove = new THREE.Mesh(
    new THREE.BoxGeometry(1.35, 1.38, 0.9),
    new THREE.MeshStandardMaterial({ color: '#3b424a', roughness: 0.95 })
  );
  alcove.position.set(0.92, -0.64, 0.32);
  g.add(alcove);

  // Small powerhouse concrete roof slab framing generator room cleanly above cap
  const phRoof = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.16, 1.38), concreteMat);
  phRoof.position.set(0.95, 1.04, 0.72);
  phRoof.castShadow = true;
  g.add(phRoof);

  return g;
}

function makeWaterBlock(opts = {}) {
  const g = new THREE.Group();
  const w = opts.width ?? 8.5;
  const h = opts.height ?? 3.3;
  const d = opts.depth ?? 4.1;
  const color = opts.color || '#2f9ae0';
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: '#0c4a75',
    emissiveIntensity: 0.22,
    roughness: 0.18,
    metalness: 0.08,
    transparent: true,
    opacity: opts.opacity ?? 0.80,
  });
  // Bottom-anchored at y=0 so `fill` scale.y rises smoothly from floor!
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  body.position.set(0, h / 2, 0);
  g.add(body);

  // Crisp bright surface foam lip
  const foam = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.08, d + 0.02),
    new THREE.MeshBasicMaterial({ color: '#d7f1ff', transparent: true, opacity: 0.75 })
  );
  foam.position.set(0, h - 0.04, 0);
  g.add(foam);
  return g;
}

function makeSpillwayGate(opts = {}) {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: '#4c5966', metalness: 0.55, roughness: 0.35 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#f2b705', roughness: 0.45 });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.95, 1.55), steelMat);
  plate.castShadow = true;
  g.add(plate);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 1.58), stripeMat);
  bar.position.y = 0.25;
  g.add(bar);
  return g;
}

function makeSpillwayWater() {
  const g = new THREE.Group();
  const pts = [
    new THREE.Vector3(-0.78, 2.28, -0.45),
    new THREE.Vector3(0.05, 2.22, -0.45),
    new THREE.Vector3(0.65, 1.25, -0.45),
    new THREE.Vector3(1.25, 0.05, -0.45),
    new THREE.Vector3(1.95, -0.42, -0.45),
  ];
  const curve = new THREE.CatmullRomCurve3(pts);
  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 24, 0.26, 8, false),
    new THREE.MeshStandardMaterial({
      color: '#bfeaff',
      emissive: '#3fa9e6',
      emissiveIntensity: 0.35,
      roughness: 0.18,
      transparent: true,
      opacity: 0.85,
    })
  );
  tube.scale.set(1, 1, 1.6);
  g.add(tube);
  return g;
}

function makePenstockPipe() {
  const g = new THREE.Group();
  const pts = [
    new THREE.Vector3(-1.12, 0.82, 0.85),
    new THREE.Vector3(-0.45, 0.56, 0.85),
    new THREE.Vector3(0.35, -0.35, 0.85),
    new THREE.Vector3(0.78, -0.78, 0.85),
  ];
  const curve = new THREE.CatmullRomCurve3(pts);
  const outerMat = new THREE.MeshStandardMaterial({
    color: '#3f5366',
    metalness: 0.55,
    roughness: 0.35,
    transparent: true,
    opacity: 0.62, // Cutaway semi-transparent casing so rushing water droplets inside are crystal clear!
  });
  const pipe = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.22, 14, false), outerMat);
  g.add(pipe);

  // Dark steel flange rings along penstock
  const ringMat = new THREE.MeshStandardMaterial({ color: '#24313d', metalness: 0.65, roughness: 0.35 });
  [0.12, 0.5, 0.84].forEach((u) => {
    const p = curve.getPointAt(u);
    const t = curve.getTangentAt(u);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 16), ringMat);
    ring.position.copy(p);
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), t);
    g.add(ring);
  });
  return g;
}

function makeTurbineWheel() {
  const g = new THREE.Group();
  const hubMat = new THREE.MeshStandardMaterial({ color: '#e6b83c', metalness: 0.72, roughness: 0.28 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: '#6ec6f5', metalness: 0.55, roughness: 0.3 });

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.28, 14), hubMat);
  hub.rotation.x = Math.PI / 2;
  g.add(hub);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.045, 8, 22), hubMat);
  g.add(rim);

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.30, 0.22), bladeMat);
    blade.position.set(Math.cos(ang) * 0.24, Math.sin(ang) * 0.24, 0);
    blade.rotation.z = ang + 0.45;
    g.add(blade);
  }
  return g;
}

function makeGeneratorUnit() {
  const g = new THREE.Group();
  const shaftMat = new THREE.MeshStandardMaterial({ color: '#cfd6dc', metalness: 0.75, roughness: 0.25 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.05, 12), shaftMat);
  shaft.position.set(0, -0.52, 0);
  g.add(shaft);

  const housingMat = new THREE.MeshStandardMaterial({
    color: '#2563a6',
    emissive: '#f59e0b',
    emissiveIntensity: 0.0,
    metalness: 0.45,
    roughness: 0.35,
  });
  const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.58, 16), housingMat);
  housing.position.set(0, 0.25, 0);
  housing.castShadow = true;
  housing.userData.isGlowTarget = true;
  g.add(housing);

  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.34, 0.14, 16),
    new THREE.MeshStandardMaterial({ color: '#f5c242', metalness: 0.65, roughness: 0.3 })
  );
  cap.position.set(0, 0.60, 0);
  g.add(cap);

  return g;
}

function makePylon() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: '#5b6670', metalness: 0.55, roughness: 0.45 });
  const legOffsets = [
    [-0.36, -0.36],
    [0.36, -0.36],
    [-0.36, 0.36],
    [0.36, 0.36],
  ];
  legOffsets.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 2.75, 6), mat);
    leg.position.set(lx * 0.55, 1.37, lz * 0.55);
    leg.rotation.z = lx > 0 ? 0.12 : -0.12;
    leg.rotation.x = lz > 0 ? -0.12 : 0.12;
    leg.castShadow = true;
    g.add(leg);
  });

  const arm1 = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.08, 0.08), mat);
  arm1.position.set(0, 2.15, 0);
  const arm2 = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.07, 0.07), mat);
  arm2.position.set(0, 2.55, 0);
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.38, 4), mat);
  top.position.set(0, 2.86, 0);
  g.add(arm1, arm2, top);
  return g;
}

function makePowerLines(opts = {}) {
  const g = new THREE.Group();
  const wireMat = new THREE.MeshBasicMaterial({ color: '#2b3238' });
  const spans = opts.spans || [
    [[-1.95, 0.72, 0.85], [0.0, 2.15, -0.55]],
    [[0.0, 2.15, -0.55], [1.75, 1.55, -0.95]],
  ];
  spans.forEach(([a, b]) => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const mid = va.clone().lerp(vb, 0.5);
    mid.y -= 0.28;
    const curve = new THREE.QuadraticBezierCurve3(va, mid, vb);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.028, 6, false), wireMat);
    g.add(tube);
  });
  return g;
}

function makeVillageHouse() {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ map: createPlasterTexture(), roughness: 0.92 });
  const roofMat = new THREE.MeshStandardMaterial({ map: createRoofTileTexture(2, 2), roughness: 0.78 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.35, 1.5), wallMat);
  body.position.y = 0.675;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.42, 0.92, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 1.81;
  roof.castShadow = true;
  g.add(roof);

  // Windows that light up warm yellow when electricity arrives!
  const winMat = new THREE.MeshStandardMaterial({
    color: '#6e8ea8',
    emissive: '#ffcf40',
    emissiveIntensity: 0.0,
    roughness: 0.2,
  });
  const winL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.06), winMat);
  winL.position.set(-0.36, 0.82, 0.76);
  winL.userData.isGlowTarget = true;
  const winR = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.06), winMat);
  winR.position.set(0.36, 0.82, 0.76);
  winR.userData.isGlowTarget = true;

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.62, 0.06),
    new THREE.MeshStandardMaterial({ color: '#6b4326', roughness: 0.85 })
  );
  door.position.set(0, 0.31, 0.76);
  g.add(winL, winR, door);
  return g;
}

function makePressureArrows() {
  const g = new THREE.Group();
  // Larger arrows near bottom, smaller near top illustrating hydrostatic pressure P = ρgh!
  const configs = [
    { y: 1.55, len: 0.48, color: '#ffdd66' },
    { y: 0.55, len: 0.85, color: '#ffaa33' },
    { y: -0.45, len: 1.25, color: '#ff5238' },
  ];
  configs.forEach((c) => {
    const mat = new THREE.MeshBasicMaterial({ color: c.color, transparent: true, opacity: 0.92 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, c.len, 8), mat);
    shaft.rotation.z = -Math.PI / 2;
    shaft.position.set(-c.len / 2 - 0.16, c.y, 0);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.32, 10), mat);
    head.rotation.z = -Math.PI / 2;
    head.position.set(-0.08, c.y, 0);
    g.add(shaft, head);
  });
  return g;
}

const BUILDERS = {
  house_wc: makeHouseWC,
  septic_tank: makeSepticTank,
  pipe_segment: makePipeSegment,
  pipe_tee: makePipeTee,
  signpost: makeSignpost,
  well: makeWell,
  soil_mound: makeSoilMound,
  dam_wall: makeDamWall,
  water_block: makeWaterBlock,
  spillway_gate: makeSpillwayGate,
  spillway_water: makeSpillwayWater,
  penstock_pipe: makePenstockPipe,
  turbine_wheel: makeTurbineWheel,
  generator_unit: makeGeneratorUnit,
  pylon: makePylon,
  power_lines: makePowerLines,
  village_house: makeVillageHouse,
  pressure_arrows: makePressureArrows,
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
