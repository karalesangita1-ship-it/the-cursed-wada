import * as THREE from 'three';

export interface TextureBundle {
  plasterColor: THREE.CanvasTexture;
  plasterBump: THREE.CanvasTexture;
  teakColor: THREE.CanvasTexture;
  teakBump: THREE.CanvasTexture;
  tileFloorColor: THREE.CanvasTexture;
  tileFloorBump: THREE.CanvasTexture;
  stoneColor: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  bathTileColor: THREE.CanvasTexture;
  rustMetalColor: THREE.CanvasTexture;
  brassColor: THREE.CanvasTexture;
  fabricColor: THREE.CanvasTexture;
  portraitColor: THREE.CanvasTexture;
  yantraColor: THREE.CanvasTexture;
  terrainColor: THREE.CanvasTexture;
  terrainBump: THREE.CanvasTexture;
  cobbleColor: THREE.CanvasTexture;
  barkColor: THREE.CanvasTexture;
  foliageColor: THREE.CanvasTexture;
  corrugatedColor: THREE.CanvasTexture;
  widowFaceColor: THREE.CanvasTexture;
  widowClothColor: THREE.CanvasTexture;
  cobwebColor: THREE.CanvasTexture;
  stainColor: THREE.CanvasTexture;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTex(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX: number,
  repeatY: number,
  anisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

// Deterministic pseudo-random for crisp repeatable textures
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createProceduralTextures(anisotropy: number): TextureBundle {
  const rng = mulberry32(13013);

  // 1. Weathered Indian Lime Plaster Wall (aged ochre-grey with damp patches & cracks)
  const [pc, pctx] = makeCanvas(512, 512);
  const [pbc, pbctx] = makeCanvas(512, 512);
  pctx.fillStyle = '#5c554c';
  pctx.fillRect(0, 0, 512, 512);
  pbctx.fillStyle = '#808080';
  pbctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 420; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const r = 10 + rng() * 48;
    const dark = rng() > 0.5;
    pctx.fillStyle = dark ? 'rgba(34, 30, 26, 0.08)' : 'rgba(130, 120, 105, 0.06)';
    pctx.beginPath();
    pctx.arc(x, y, r, 0, Math.PI * 2);
    pctx.fill();

    pbctx.fillStyle = dark ? 'rgba(60,60,60,0.12)' : 'rgba(195,195,195,0.10)';
    pbctx.beginPath();
    pbctx.arc(x, y, r * 0.8, 0, Math.PI * 2);
    pbctx.fill();
  }
  // Damp lower stains & hairline cracks
  const dampGrad = pctx.createLinearGradient(0, 320, 0, 512);
  dampGrad.addColorStop(0, 'rgba(22, 24, 18, 0)');
  dampGrad.addColorStop(1, 'rgba(18, 22, 16, 0.52)');
  pctx.fillStyle = dampGrad;
  pctx.fillRect(0, 320, 512, 192);

  pctx.strokeStyle = 'rgba(25, 22, 20, 0.45)';
  pbctx.strokeStyle = 'rgba(20, 20, 20, 0.65)';
  for (let c = 0; c < 14; c++) {
    let cx = rng() * 512;
    let cy = rng() * 512;
    pctx.lineWidth = 1 + rng() * 1.4;
    pbctx.lineWidth = pctx.lineWidth;
    pctx.beginPath();
    pbctx.beginPath();
    pctx.moveTo(cx, cy);
    pbctx.moveTo(cx, cy);
    for (let s = 0; s < 6; s++) {
      cx += (rng() - 0.5) * 42;
      cy += (rng() - 0.2) * 38;
      pctx.lineTo(cx, cy);
      pbctx.lineTo(cx, cy);
    }
    pctx.stroke();
    pbctx.stroke();
  }

  // 2. Dark Aged Sagwan (Teak) Wood Planks
  const [tc, tctx] = makeCanvas(512, 512);
  const [tbc, tbctx] = makeCanvas(512, 512);
  tctx.fillStyle = '#332014';
  tctx.fillRect(0, 0, 512, 512);
  tbctx.fillStyle = '#888888';
  tbctx.fillRect(0, 0, 512, 512);

  const plankCount = 8;
  const plankH = 512 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const py = p * plankH;
    const tone = Math.floor((rng() - 0.5) * 16);
    tctx.fillStyle = `rgb(${50 + tone}, ${31 + Math.floor(tone * 0.6)}, ${19 + Math.floor(tone * 0.4)})`;
    tctx.fillRect(0, py + 1, 512, plankH - 2);

    // Wood grain fibers
    for (let g = 0; g < 36; g++) {
      const gy = py + 2 + rng() * (plankH - 4);
      tctx.strokeStyle = rng() > 0.5 ? 'rgba(18, 10, 6, 0.32)' : 'rgba(92, 60, 38, 0.18)';
      tctx.lineWidth = 0.8 + rng() * 1.5;
      tctx.beginPath();
      tctx.moveTo(0, gy);
      tctx.bezierCurveTo(170, gy + (rng() - 0.5) * 6, 340, gy + (rng() - 0.5) * 6, 512, gy);
      tctx.stroke();

      tbctx.strokeStyle = 'rgba(55, 55, 55, 0.35)';
      tbctx.lineWidth = 1;
      tbctx.beginPath();
      tbctx.moveTo(0, gy);
      tbctx.lineTo(512, gy);
      tbctx.stroke();
    }
    // Plank seam
    tctx.fillStyle = '#120a05';
    tctx.fillRect(0, py, 512, 2);
    tbctx.fillStyle = '#181818';
    tbctx.fillRect(0, py, 512, 3);
  }

  // 3. Traditional Checkered Heritage Floor Tiles (Terracotta & Slate)
  const [fc, fctx] = makeCanvas(512, 512);
  const [fbc, fbctx] = makeCanvas(512, 512);
  const grid = 4;
  const cell = 512 / grid;
  for (let gx = 0; gx < grid; gx++) {
    for (let gy = 0; gy < grid; gy++) {
      const isDark = (gx + gy) % 2 === 0;
      const baseR = isDark ? 42 : 76;
      const baseG = isDark ? 40 : 52;
      const baseB = isDark ? 39 : 42;
      const jit = Math.floor((rng() - 0.5) * 10);
      fctx.fillStyle = `rgb(${baseR + jit}, ${baseG + jit}, ${baseB + jit})`;
      fctx.fillRect(gx * cell, gy * cell, cell, cell);
      fbctx.fillStyle = '#9a9a9a';
      fbctx.fillRect(gx * cell + 3, gy * cell + 3, cell - 6, cell - 6);
      // Grout
      fctx.strokeStyle = '#1c1917';
      fctx.lineWidth = 5;
      fctx.strokeRect(gx * cell, gy * cell, cell, cell);
      fbctx.strokeStyle = '#202020';
      fbctx.lineWidth = 6;
      fbctx.strokeRect(gx * cell, gy * cell, cell, cell);
    }
  }
  // Dust & grime speckles
  for (let i = 0; i < 650; i++) {
    fctx.fillStyle = `rgba(15, 13, 12, ${0.08 + rng() * 0.16})`;
    fctx.fillRect(rng() * 512, rng() * 512, 2 + rng() * 6, 2 + rng() * 6);
  }

  // 4. Damp Basement Stone Masonry
  const [sc, sctx] = makeCanvas(512, 512);
  const [sbc, sbctx] = makeCanvas(512, 512);
  sctx.fillStyle = '#222423';
  sctx.fillRect(0, 0, 512, 512);
  sbctx.fillStyle = '#252525';
  sbctx.fillRect(0, 0, 512, 512);
  const rows = 8;
  const cols = 4;
  const bh = 512 / rows;
  const bw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * bw + offset;
      const by = r * bh;
      const v = 38 + Math.floor(rng() * 24);
      sctx.fillStyle = `rgb(${v}, ${v + 2}, ${v - 1})`;
      sctx.fillRect(bx + 3, by + 3, bw - 6, bh - 6);
      sbctx.fillStyle = `rgb(${120 + Math.floor(rng() * 60)},120,120)`;
      sbctx.fillRect(bx + 4, by + 4, bw - 8, bh - 8);
      if (rng() > 0.65) {
        sctx.fillStyle = 'rgba(22, 42, 24, 0.25)'; // moss/dampness
        sctx.fillRect(bx + 3, by + 3, bw - 6, bh * 0.45);
      }
    }
  }

  // 5. Bathroom Cracked Porcelain Tile
  const [bc, bctx] = makeCanvas(256, 256);
  bctx.fillStyle = '#4e5552';
  bctx.fillRect(0, 0, 256, 256);
  for (let gx = 0; gx < 8; gx++) {
    for (let gy = 0; gy < 8; gy++) {
      const shade = 74 + Math.floor(rng() * 18);
      bctx.fillStyle = `rgb(${shade}, ${shade + 6}, ${shade + 4})`;
      bctx.fillRect(gx * 32 + 1, gy * 32 + 1, 30, 30);
    }
  }
  bctx.fillStyle = 'rgba(24, 28, 20, 0.28)';
  for (let i = 0; i < 60; i++) {
    bctx.beginPath();
    bctx.arc(rng() * 256, rng() * 256, 3 + rng() * 12, 0, Math.PI * 2);
    bctx.fill();
  }

  // 6. Rusted Cast Iron
  const [rc, rctx] = makeCanvas(256, 256);
  rctx.fillStyle = '#2c2928';
  rctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 320; i++) {
    rctx.fillStyle = rng() > 0.4 ? 'rgba(110, 52, 26, 0.28)' : 'rgba(22, 22, 24, 0.35)';
    rctx.beginPath();
    rctx.arc(rng() * 256, rng() * 256, 2 + rng() * 14, 0, Math.PI * 2);
    rctx.fill();
  }

  // 7. Tarnished Brass
  const [brc, brctx] = makeCanvas(256, 256);
  brctx.fillStyle = '#8b6e35';
  brctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) {
    brctx.fillStyle = rng() > 0.5 ? 'rgba(42, 34, 16, 0.22)' : 'rgba(214, 180, 96, 0.16)';
    brctx.fillRect(0, rng() * 256, 256, 1 + rng() * 3);
  }

  // 8. Woven Cloth / Upholstery
  const [fabc, fabctx] = makeCanvas(256, 256);
  fabctx.fillStyle = '#3b1e1c';
  fabctx.fillRect(0, 0, 256, 256);
  fabctx.strokeStyle = 'rgba(18, 8, 8, 0.3)';
  fabctx.lineWidth = 1;
  for (let i = 0; i < 256; i += 4) {
    fabctx.beginPath();
    fabctx.moveTo(i, 0);
    fabctx.lineTo(i, 256);
    fabctx.stroke();
    fabctx.beginPath();
    fabctx.moveTo(0, i);
    fabctx.lineTo(256, i);
    fabctx.stroke();
  }

  // 9. Haunted Ancestral Portrait Painting
  const [ptc, ptctx] = makeCanvas(256, 320);
  ptctx.fillStyle = '#1b1614';
  ptctx.fillRect(0, 0, 256, 320);
  const bgG = ptctx.createRadialGradient(128, 125, 20, 128, 140, 150);
  bgG.addColorStop(0, '#44362a');
  bgG.addColorStop(1, '#120e0c');
  ptctx.fillStyle = bgG;
  ptctx.fillRect(16, 16, 224, 288);
  // Silhouette of elder Wada patriarch with glowing dark eyes
  ptctx.fillStyle = '#0e0b0a';
  ptctx.beginPath();
  ptctx.ellipse(128, 255, 76, 75, 0, Math.PI, 0);
  ptctx.fill();
  ptctx.fillStyle = '#5c4b3d';
  ptctx.beginPath();
  ptctx.ellipse(128, 120, 34, 46, 0, 0, Math.PI * 2);
  ptctx.fill();
  // Turban / headgear
  ptctx.fillStyle = '#2d1c16';
  ptctx.beginPath();
  ptctx.ellipse(128, 84, 44, 24, -0.05, 0, Math.PI * 2);
  ptctx.fill();
  // Hollow shadowed eyes
  ptctx.fillStyle = '#070505';
  ptctx.beginPath();
  ptctx.arc(115, 118, 6, 0, Math.PI * 2);
  ptctx.arc(141, 118, 6, 0, Math.PI * 2);
  ptctx.fill();
  ptctx.fillStyle = '#d97706';
  ptctx.beginPath();
  ptctx.arc(115, 118, 1.8, 0, Math.PI * 2);
  ptctx.arc(141, 118, 1.8, 0, Math.PI * 2);
  ptctx.fill();

  // 10. Ritual Yantra Wall Carving
  const [yc, yctx] = makeCanvas(256, 256);
  yctx.fillStyle = '#1b1817';
  yctx.fillRect(0, 0, 256, 256);
  yctx.strokeStyle = '#9a3412';
  yctx.lineWidth = 4;
  yctx.strokeRect(20, 20, 216, 216);
  yctx.beginPath();
  yctx.arc(128, 128, 86, 0, Math.PI * 2);
  yctx.stroke();
  yctx.beginPath();
  yctx.moveTo(128, 46);
  yctx.lineTo(202, 174);
  yctx.lineTo(54, 174);
  yctx.closePath();
  yctx.stroke();
  yctx.beginPath();
  yctx.moveTo(128, 210);
  yctx.lineTo(202, 82);
  yctx.lineTo(54, 82);
  yctx.closePath();
  yctx.stroke();

  // 11. Outdoor Wet Earth & Mossy Grass Terrain
  const [terc, terctx] = makeCanvas(512, 512);
  const [terbc, terbctx] = makeCanvas(512, 512);
  terctx.fillStyle = '#1b2016';
  terctx.fillRect(0, 0, 512, 512);
  terbctx.fillStyle = '#7c7c7c';
  terbctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const r = 3 + rng() * 20;
    const pick = rng();
    terctx.fillStyle =
      pick < 0.45
        ? 'rgba(26, 36, 20, 0.28)'
        : pick < 0.8
        ? 'rgba(42, 34, 24, 0.22)'
        : 'rgba(14, 18, 13, 0.32)';
    terctx.beginPath();
    terctx.arc(x, y, r, 0, Math.PI * 2);
    terctx.fill();
    terbctx.fillStyle = pick > 0.5 ? 'rgba(175,175,175,0.16)' : 'rgba(55,55,55,0.16)';
    terbctx.beginPath();
    terbctx.arc(x, y, r * 0.7, 0, Math.PI * 2);
    terbctx.fill();
  }
  // Grass blades & damp mud streaks
  for (let i = 0; i < 900; i++) {
    const gx = rng() * 512;
    const gy = rng() * 512;
    terctx.strokeStyle = rng() > 0.4 ? 'rgba(34, 52, 24, 0.42)' : 'rgba(54, 42, 28, 0.35)';
    terctx.lineWidth = 1 + rng() * 1.4;
    terctx.beginPath();
    terctx.moveTo(gx, gy);
    terctx.lineTo(gx + (rng() - 0.5) * 6, gy - 4 - rng() * 8);
    terctx.stroke();
  }

  // 12. Courtyard Weathered Cobblestone
  const [cobc, cobctx] = makeCanvas(512, 512);
  cobctx.fillStyle = '#181a17';
  cobctx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 10; row++) {
    const offset = (row % 2) * 26;
    for (let col = -1; col < 10; col++) {
      const x = col * 52 + offset + 3;
      const y = row * 51 + 3;
      const shade = 44 + Math.floor(rng() * 24);
      cobctx.fillStyle = `rgb(${shade + 2}, ${shade + 3}, ${shade - 1})`;
      cobctx.fillRect(x, y, 45, 44);
      if (rng() > 0.6) {
        cobctx.fillStyle = 'rgba(26, 48, 24, 0.32)';
        cobctx.fillRect(x, y, 45, 16);
      }
    }
  }

  // 13. Dark Wet Tree Bark
  const [bkc, bkctx] = makeCanvas(256, 256);
  bkctx.fillStyle = '#241c16';
  bkctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 140; i++) {
    const bx = rng() * 256;
    bkctx.strokeStyle = rng() > 0.5 ? 'rgba(14, 10, 8, 0.65)' : 'rgba(56, 45, 36, 0.38)';
    bkctx.lineWidth = 1.5 + rng() * 4;
    bkctx.beginPath();
    bkctx.moveTo(bx, 0);
    bkctx.bezierCurveTo(bx + (rng() - 0.5) * 14, 85, bx + (rng() - 0.5) * 14, 170, bx, 256);
    bkctx.stroke();
  }

  // 14. Night Forest Foliage
  const [folc, folctx] = makeCanvas(256, 256);
  folctx.fillStyle = '#101d12';
  folctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    folctx.fillStyle = rng() > 0.4 ? 'rgba(20, 42, 22, 0.42)' : 'rgba(8, 16, 10, 0.5)';
    folctx.beginPath();
    folctx.ellipse(rng() * 256, rng() * 256, 5 + rng() * 14, 3 + rng() * 8, rng() * Math.PI, 0, Math.PI * 2);
    folctx.fill();
  }

  // 15. Rusted Corrugated Iron (Shed & Garage Roof)
  const [corc, corctx] = makeCanvas(256, 256);
  corctx.fillStyle = '#2f3234';
  corctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    const grad = corctx.createLinearGradient(x, 0, x + 16, 0);
    grad.addColorStop(0, '#1e2022');
    grad.addColorStop(0.5, '#474c4f');
    grad.addColorStop(1, '#1e2022');
    corctx.fillStyle = grad;
    corctx.fillRect(x, 0, 16, 256);
  }
  for (let i = 0; i < 220; i++) {
    corctx.fillStyle = 'rgba(104, 46, 22, 0.25)';
    corctx.beginPath();
    corctx.arc(rng() * 256, rng() * 256, 2 + rng() * 14, 0, Math.PI * 2);
    corctx.fill();
  }

  // 16. The Widow Pale Damaged Face Texture
  const [wfc, wfctx] = makeCanvas(256, 256);
  wfctx.fillStyle = '#b9b4ab';
  wfctx.fillRect(0, 0, 256, 256);
  const wGrad = wfctx.createRadialGradient(128, 128, 25, 128, 128, 130);
  wGrad.addColorStop(0, 'rgba(220, 215, 205, 0.45)');
  wGrad.addColorStop(1, 'rgba(32, 28, 28, 0.72)');
  wfctx.fillStyle = wGrad;
  wfctx.fillRect(0, 0, 256, 256);
  // Gaunt cheek hollows & fractured veins
  wfctx.strokeStyle = 'rgba(38, 26, 28, 0.55)';
  for (let i = 0; i < 22; i++) {
    let vx = 40 + rng() * 176;
    let vy = 40 + rng() * 176;
    wfctx.lineWidth = 0.8 + rng() * 1.4;
    wfctx.beginPath();
    wfctx.moveTo(vx, vy);
    for (let s = 0; s < 5; s++) {
      vx += (rng() - 0.5) * 28;
      vy += (rng() - 0.5) * 28;
      wfctx.lineTo(vx, vy);
    }
    wfctx.stroke();
  }
  // Hollow black eye sockets & dark rictus mouth crease
  wfctx.fillStyle = '#090708';
  wfctx.beginPath();
  wfctx.ellipse(98, 114, 22, 16, -0.1, 0, Math.PI * 2);
  wfctx.ellipse(158, 114, 22, 16, 0.1, 0, Math.PI * 2);
  wfctx.fill();
  wfctx.fillStyle = '#140b0d';
  wfctx.beginPath();
  wfctx.ellipse(128, 178, 22, 30, 0, 0, Math.PI * 2);
  wfctx.fill();

  // 17. The Widow Tattered Dark Sari/Cloth Texture
  const [wcc, wcctx] = makeCanvas(256, 256);
  wcctx.fillStyle = '#161417';
  wcctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 340; i++) {
    wcctx.strokeStyle = rng() > 0.5 ? 'rgba(42, 38, 44, 0.35)' : 'rgba(6, 5, 8, 0.45)';
    wcctx.lineWidth = 1 + rng() * 2;
    const y = rng() * 256;
    wcctx.beginPath();
    wcctx.moveTo(0, y);
    wcctx.lineTo(256, y + (rng() - 0.5) * 14);
    wcctx.stroke();
  }
  // Damp ash & grime smudges
  for (let i = 0; i < 80; i++) {
    wcctx.fillStyle = 'rgba(48, 44, 40, 0.16)';
    wcctx.beginPath();
    wcctx.arc(rng() * 256, rng() * 256, 4 + rng() * 18, 0, Math.PI * 2);
    wcctx.fill();
  }

  // 18. Dusty Radial Cobweb Texture (transparent alpha)
  const [webc, webctx] = makeCanvas(256, 256);
  webctx.clearRect(0, 0, 256, 256);
  webctx.strokeStyle = 'rgba(218, 214, 206, 0.72)';
  webctx.lineWidth = 1.25;
  const cx = 18;
  const cy = 18;
  const spokes = 8;
  for (let i = 0; i <= spokes; i++) {
    const a = (i / spokes) * (Math.PI * 0.5);
    webctx.beginPath();
    webctx.moveTo(cx, cy);
    webctx.lineTo(cx + Math.cos(a) * 230, cy + Math.sin(a) * 230);
    webctx.stroke();
  }
  for (let ring = 26; ring <= 212; ring += 24) {
    webctx.beginPath();
    for (let i = 0; i <= spokes; i++) {
      const a = (i / spokes) * (Math.PI * 0.5);
      const r = ring + (rng() - 0.5) * 4;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) webctx.moveTo(x, y);
      else webctx.quadraticCurveTo(cx + Math.cos(a - 0.09) * (r * 0.92), cy + Math.sin(a - 0.09) * (r * 0.92), x, y);
    }
    webctx.stroke();
  }

  // 19. Damp Plaster & Mold Stain Texture (transparent alpha)
  const [stnc, stnctx] = makeCanvas(256, 256);
  stnctx.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 42; i++) {
    const rx = 50 + rng() * 156;
    const ry = 40 + rng() * 176;
    const rad = 16 + rng() * 44;
    const gr = stnctx.createRadialGradient(rx, ry, 2, rx, ry, rad);
    gr.addColorStop(0, rng() > 0.35 ? 'rgba(28, 22, 16, 0.52)' : 'rgba(24, 34, 22, 0.44)');
    gr.addColorStop(1, 'rgba(28, 22, 16, 0)');
    stnctx.fillStyle = gr;
    stnctx.beginPath();
    stnctx.arc(rx, ry, rad, 0, Math.PI * 2);
    stnctx.fill();
  }

  return {
    plasterColor: finalizeTex(pc, true, 2, 1, anisotropy),
    plasterBump: finalizeTex(pbc, false, 2, 1, anisotropy),
    teakColor: finalizeTex(tc, true, 2, 2, anisotropy),
    teakBump: finalizeTex(tbc, false, 2, 2, anisotropy),
    tileFloorColor: finalizeTex(fc, true, 4, 4, anisotropy),
    tileFloorBump: finalizeTex(fbc, false, 4, 4, anisotropy),
    stoneColor: finalizeTex(sc, true, 3, 2, anisotropy),
    stoneBump: finalizeTex(sbc, false, 3, 2, anisotropy),
    bathTileColor: finalizeTex(bc, true, 3, 2, anisotropy),
    rustMetalColor: finalizeTex(rc, true, 1, 1, anisotropy),
    brassColor: finalizeTex(brc, true, 1, 1, anisotropy),
    fabricColor: finalizeTex(fabc, true, 2, 2, anisotropy),
    portraitColor: finalizeTex(ptc, true, 1, 1, anisotropy),
    yantraColor: finalizeTex(yc, true, 1, 1, anisotropy),
    terrainColor: finalizeTex(terc, true, 22, 22, anisotropy),
    terrainBump: finalizeTex(terbc, false, 22, 22, anisotropy),
    cobbleColor: finalizeTex(cobc, true, 8, 8, anisotropy),
    barkColor: finalizeTex(bkc, true, 1, 3, anisotropy),
    foliageColor: finalizeTex(folc, true, 2, 2, anisotropy),
    corrugatedColor: finalizeTex(corc, true, 2, 2, anisotropy),
    widowFaceColor: finalizeTex(wfc, true, 1, 1, anisotropy),
    widowClothColor: finalizeTex(wcc, true, 2, 2, anisotropy),
    cobwebColor: finalizeTex(webc, true, 1, 1, anisotropy),
    stainColor: finalizeTex(stnc, true, 1, 1, anisotropy),
  };
}
