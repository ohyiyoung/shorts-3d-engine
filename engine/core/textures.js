import * as THREE from 'three';

// Deterministic PRNG so every render frame across parallel workers matches 100%
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w = 512, h = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function setupRepeat(tex, repeatX = 1, repeatY = 1, srgb = true) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createGrassTexture(repeatX = 12, repeatY = 12) {
  const canvas = makeCanvas(512, 512);
  const ctx = canvas.getContext('2d');
  const rng = mulberry32(101);

  const stripes = 8;
  const sh = canvas.height / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#78aa49' : '#68993e';
    ctx.fillRect(0, i * sh, canvas.width, sh + 1);
  }

  // Subtle organic blades & speckles
  for (let i = 0; i < 6000; i++) {
    const x = rng() * canvas.width;
    const y = rng() * canvas.height;
    const bright = rng() > 0.5;
    ctx.fillStyle = bright ? 'rgba(165, 210, 95, 0.22)' : 'rgba(55, 86, 30, 0.18)';
    ctx.fillRect(x, y, 2 + rng() * 3, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  return setupRepeat(tex, repeatX, repeatY, true);
}

export function createSoilProfileTexture(repeatX = 2, repeatY = 1) {
  const canvas = makeCanvas(512, 512);
  const ctx = canvas.getContext('2d');
  const rng = mulberry32(202);

  // Smooth natural stratification matching underground cutaway reference
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0.0, '#628b3b');
  grad.addColorStop(0.05, '#59422a');
  grad.addColorStop(0.08, '#8a4c2d');
  grad.addColorStop(0.36, '#7a3f23');
  grad.addColorStop(0.45, '#573322');
  grad.addColorStop(0.75, '#42281c');
  grad.addColorStop(1.0, '#2d1b13');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Horizontal sedimentary bands
  for (let i = 0; i < 24; i++) {
    const y = 35 + rng() * (canvas.height - 45);
    const h = 4 + rng() * 14;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(165, 95, 55, 0.12)' : 'rgba(28, 16, 11, 0.16)';
    ctx.fillRect(0, y, canvas.width, h);
  }

  // Pebbles, grains & soil texture
  for (let i = 0; i < 12000; i++) {
    const x = rng() * canvas.width;
    const y = 26 + rng() * (canvas.height - 26);
    const r = 1 + rng() * 2.5;
    const pick = rng();
    if (pick < 0.45) ctx.fillStyle = 'rgba(35, 18, 10, 0.28)';
    else if (pick < 0.85) ctx.fillStyle = 'rgba(160, 102, 66, 0.20)';
    else ctx.fillStyle = 'rgba(205, 175, 145, 0.18)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bigger occasional pebbles
  for (let i = 0; i < 180; i++) {
    const x = rng() * canvas.width;
    const y = 40 + rng() * (canvas.height - 50);
    const rw = 3 + rng() * 5;
    const rh = 2 + rng() * 3.5;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(130, 110, 95, 0.35)' : 'rgba(62, 42, 30, 0.40)';
    ctx.beginPath();
    ctx.ellipse(x, y, rw, rh, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  return setupRepeat(tex, repeatX, repeatY, true);
}

export function createSubsoilOnlyTexture(repeatX = 4, repeatY = 1) {
  const canvas = makeCanvas(512, 512);
  const ctx = canvas.getContext('2d');
  const rng = mulberry32(252);

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0.0, '#4f3020');
  grad.addColorStop(0.42, '#3d2419');
  grad.addColorStop(1.0, '#26160f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 20; i++) {
    const y = rng() * canvas.height;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(110, 68, 42, 0.12)' : 'rgba(18, 10, 7, 0.18)';
    ctx.fillRect(0, y, canvas.width, 5 + rng() * 14);
  }
  for (let i = 0; i < 11000; i++) {
    const x = rng() * canvas.width;
    const y = rng() * canvas.height;
    const r = 1 + rng() * 2.5;
    ctx.fillStyle = rng() > 0.55 ? 'rgba(128, 86, 58, 0.18)' : 'rgba(20, 11, 7, 0.28)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 140; i++) {
    const x = rng() * canvas.width;
    const y = rng() * canvas.height;
    ctx.fillStyle = 'rgba(105, 86, 74, 0.28)';
    ctx.beginPath();
    ctx.ellipse(x, y, 3 + rng() * 5, 2 + rng() * 3.5, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  return setupRepeat(tex, repeatX, repeatY, true);
}

export function createClayLayerTexture(dark = false, repeatX = 2, repeatY = 1) {
  const canvas = makeCanvas(512, 512);
  const ctx = canvas.getContext('2d');
  const rng = mulberry32(dark ? 304 : 303);
  ctx.fillStyle = dark ? '#452b1e' : '#85492b';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 10000; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const sz = 1 + rng() * 3;
    ctx.fillStyle = rng() > 0.5
      ? (dark ? 'rgba(95, 62, 44, 0.22)' : 'rgba(175, 108, 70, 0.20)')
      : 'rgba(20, 12, 8, 0.25)';
    ctx.fillRect(x, y, sz, sz);
  }
  const tex = new THREE.CanvasTexture(canvas);
  return setupRepeat(tex, repeatX, repeatY, true);
}

export function createConcreteTexture(repeatX = 1, repeatY = 1) {
  const canvas = makeCanvas(512, 512);
  const ctx = canvas.getContext('2d');
  const rng = mulberry32(404);
  ctx.fillStyle = '#aeb3b7';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle formwork shading
  for (let i = 0; i < 32; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(50,55,60,0.045)';
    ctx.fillRect(0, rng() * 512, 512, 10 + rng() * 30);
  }
  for (let i = 0; i < 10000; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(235,238,240,0.18)' : 'rgba(70,74,78,0.16)';
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  return setupRepeat(tex, repeatX, repeatY, true);
}

export function createRoofTileTexture(repeatX = 3, repeatY = 2) {
  const canvas = makeCanvas(512, 512);
  const ctx = canvas.getContext('2d');
  const rng = mulberry32(505);
  ctx.fillStyle = '#b45a36';
  ctx.fillRect(0, 0, 512, 512);

  const cols = 12;
  const rows = 10;
  const cw = 512 / cols;
  const rh = 512 / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const shade = (rng() - 0.5) * 28;
      const cr = Math.min(255, Math.max(0, 182 + shade));
      const cg = Math.min(255, Math.max(0, 90 + shade * 0.6));
      const cb = Math.min(255, Math.max(0, 54 + shade * 0.4));
      ctx.fillStyle = `rgb(${cr|0},${cg|0},${cb|0})`;
      ctx.fillRect(c * cw + 1, r * rh + 1, cw - 2, rh - 2);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(c * cw, (r + 1) * rh - 5, cw, 5);
      ctx.fillStyle = 'rgba(255,210,180,0.12)';
      ctx.fillRect(c * cw + 4, r * rh + 2, cw * 0.35, rh - 7);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  return setupRepeat(tex, repeatX, repeatY, true);
}

export function createPlasterTexture() {
  const canvas = makeCanvas(512, 512);
  const ctx = canvas.getContext('2d');
  const rng = mulberry32(606);
  ctx.fillStyle = '#dcd2c0';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 6500; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,250,240,0.18)' : 'rgba(135,120,100,0.14)';
    ctx.fillRect(x, y, 2 + rng() * 3, 2 + rng() * 2);
  }
  // Subtle lower dampness gradient near ground
  const g = ctx.createLinearGradient(0, 320, 0, 512);
  g.addColorStop(0, 'rgba(95,82,66,0)');
  g.addColorStop(1, 'rgba(85,72,58,0.22)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 320, 512, 192);

  const tex = new THREE.CanvasTexture(canvas);
  return setupRepeat(tex, 1, 1, true);
}

export function createDirtRoadTexture(repeatX = 12, repeatY = 1) {
  const canvas = makeCanvas(512, 256);
  const ctx = canvas.getContext('2d');
  const rng = mulberry32(707);
  ctx.fillStyle = '#b9a788';
  ctx.fillRect(0, 0, 512, 256);

  for (let i = 0; i < 6000; i++) {
    const x = rng() * 512;
    const y = rng() * 256;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(225,212,188,0.22)' : 'rgba(120,102,78,0.22)';
    ctx.fillRect(x, y, 2 + rng() * 4, 2);
  }
  // Soft grass fade along edges
  const topG = ctx.createLinearGradient(0, 0, 0, 36);
  topG.addColorStop(0, 'rgba(110,152,65,0.85)');
  topG.addColorStop(1, 'rgba(110,152,65,0)');
  ctx.fillStyle = topG;
  ctx.fillRect(0, 0, 512, 36);

  const botG = ctx.createLinearGradient(0, 220, 0, 256);
  botG.addColorStop(0, 'rgba(110,152,65,0)');
  botG.addColorStop(1, 'rgba(110,152,65,0.85)');
  ctx.fillStyle = botG;
  ctx.fillRect(0, 220, 512, 36);

  const tex = new THREE.CanvasTexture(canvas);
  return setupRepeat(tex, repeatX, repeatY, true);
}

export function createSignTexture(title, subtitle = '', bgColor = '#eef4fa', textColor = '#1c3b64') {
  const canvas = makeCanvas(512, 256);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#335c8a';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 492, 236);

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 58px Montserrat, Liberation Sans, DejaVu Sans, sans-serif';
  ctx.fillText(title, 256, subtitle ? 105 : 128);
  if (subtitle) {
    ctx.font = '600 32px Montserrat, Liberation Sans, DejaVu Sans, sans-serif';
    ctx.fillStyle = '#3b6491';
    ctx.fillText(subtitle, 256, 174);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createBadgeTexture(label, bg = '#1e5aa8', fg = '#ffffff') {
  const canvas = makeCanvas(256, 96);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 244, 84);
  ctx.fillStyle = fg;
  ctx.font = '800 34px Montserrat, Liberation Sans, DejaVu Sans, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 50);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
