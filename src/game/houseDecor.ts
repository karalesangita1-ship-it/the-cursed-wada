import * as THREE from 'three';
import { MaterialLibrary } from './materials';
import { BoxCollider } from './props';

export interface BuiltHouseDecor {
  group: THREE.Group;
  colliders: BoxCollider[];
  candleFlames: THREE.Mesh[];
  disposableGeos: THREE.BufferGeometry[];
  disposableMats: THREE.Material[];
  disposableTexs: THREE.Texture[];
}

function makeMandalaTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#3b2416';
  ctx.fillRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;
  // Concentric antique brass rings
  ctx.strokeStyle = '#c89b49';
  ctx.lineWidth = 4;
  [112, 96, 74, 48, 22].forEach((r) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Outer lotus petals
  ctx.fillStyle = '#a67630';
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, -74);
    ctx.quadraticCurveTo(14, -88, 0, -108);
    ctx.quadraticCurveTo(-14, -88, 0, -74);
    ctx.fill();
    ctx.restore();
  }

  // Inner star petals
  ctx.fillStyle = '#7f2419';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.quadraticCurveTo(16, -48, 0, -70);
    ctx.quadraticCurveTo(-16, -48, 0, -24);
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = '#d4af37';
  ctx.beginPath();
  ctx.arc(cx, cy, 12, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeWallClockTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#dfd1b3';
  ctx.fillRect(0, 0, size, size);

  // Subtle aging vignette
  const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 128);
  grad.addColorStop(0, 'rgba(255,250,235,0)');
  grad.addColorStop(1, 'rgba(92,68,42,0.55)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#2b1e14';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 114, 0, Math.PI * 2);
  ctx.stroke();

  // Hour ticks & Roman-style strokes
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const inner = i % 3 === 0 ? 84 : 94;
    ctx.lineWidth = i % 3 === 0 ? 7 : 3.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * 106, cy + Math.sin(a) * 106);
    ctx.stroke();
  }

  // Hands frozen at 3:13
  ctx.strokeStyle = '#18110c';
  ctx.lineCap = 'round';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(0.15) * 56, cy + Math.sin(0.15) * 56);
  ctx.stroke();

  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(-0.2) * 84, cy + Math.sin(-0.2) * 84);
  ctx.stroke();

  ctx.fillStyle = '#8f6828';
  ctx.beginPath();
  ctx.arc(cx, cy, 8, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeGlobeTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4e6362';
  ctx.fillRect(0, 0, w, h);

  // Graticule grid
  ctx.strokeStyle = 'rgba(218,195,148,0.28)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= w; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 20) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Stylized sepia landmasses
  ctx.fillStyle = '#b49464';
  const blobs = [
    [42, 34, 24, 16],
    [58, 72, 16, 26],
    [136, 36, 28, 18],
    [146, 68, 18, 24],
    [192, 40, 32, 20],
    [214, 84, 16, 12],
  ];
  blobs.forEach(([bx, by, rx, ry]) => {
    ctx.beginPath();
    ctx.ellipse(bx, by, rx, ry, 0.25, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildHouseDecor(
  scene: THREE.Scene,
  mats: MaterialLibrary,
  maxAnisotropy: number
): BuiltHouseDecor {
  const group = new THREE.Group();
  const colliders: BoxCollider[] = [];
  const candleFlames: THREE.Mesh[] = [];
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];
  const disposableTexs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposableTexs.push(t);
    return t;
  };

  // Curated PBR accents with distinct roughness/metalness contrast vs teak & brass
  const brassDoubleSideMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: mats.tarnishedBrass.color,
      map: mats.tarnishedBrass.map,
      roughness: 0.28,
      metalness: 0.88,
      side: THREE.DoubleSide,
    })
  );
  const cageWireMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6b4f35, wireframe: true, roughness: 0.7, metalness: 0.7 })
  );
  const darkVinylMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x161618, roughness: 0.25, metalness: 0.3 })
  );
  const terracottaMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8f462d, roughness: 0.9, metalness: 0.02 })
  );
  const darkClayMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c3424, roughness: 0.88, metalness: 0.03 })
  );
  const ceramicMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd4ccbc, roughness: 0.26, metalness: 0.04 })
  );
  const ceramicBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b5869, roughness: 0.28, metalness: 0.06 })
  );
  const copperMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9c5533, roughness: 0.34, metalness: 0.84 })
  );
  const caneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x99794c, roughness: 0.92, metalness: 0.0 })
  );
  const burlapMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7b674c, roughness: 0.96, metalness: 0.0 })
  );
  const velvetGoldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7c5a21, roughness: 0.88, metalness: 0.06 })
  );
  const driedLeafMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x525736, roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide })
  );
  const marigoldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc26a19, roughness: 0.85, metalness: 0.02 })
  );
  const mangoLeafMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2f4324, roughness: 0.82, metalness: 0.02, side: THREE.DoubleSide })
  );
  const waxMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9cbb0, roughness: 0.58, metalness: 0.0 })
  );
  const flameMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: new THREE.Color(0xf97316),
      emissiveIntensity: 2.0,
      roughness: 0.3,
    })
  );
  const darkWaterMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x182628, roughness: 0.14, metalness: 0.35 })
  );
  const leatherMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4b2619, roughness: 0.62, metalness: 0.05 })
  );
  const clothSheetMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9b9487, roughness: 0.95, metalness: 0.0 })
  );

  const mandalaTex = trackTex(makeMandalaTexture());
  mandalaTex.anisotropy = Math.min(8, maxAnisotropy);
  const mandalaMat = trackMat(
    new THREE.MeshStandardMaterial({ map: mandalaTex, roughness: 0.42, metalness: 0.55 })
  );

  const clockTex = trackTex(makeWallClockTexture());
  clockTex.anisotropy = Math.min(8, maxAnisotropy);
  const clockFaceMat = trackMat(
    new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.55, metalness: 0.05 })
  );

  const globeTex = trackTex(makeGlobeTexture());
  globeTex.anisotropy = Math.min(8, maxAnisotropy);
  const globeMat = trackMat(
    new THREE.MeshStandardMaterial({ map: globeTex, roughness: 0.48, metalness: 0.08 })
  );

  // Shared Lathe geometries (bottom-center pivoted at Y=0)
  const samaiGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.18, 0.0),
        new THREE.Vector2(0.16, 0.045),
        new THREE.Vector2(0.09, 0.11),
        new THREE.Vector2(0.045, 0.24),
        new THREE.Vector2(0.075, 0.32),
        new THREE.Vector2(0.036, 0.42),
        new THREE.Vector2(0.055, 0.62),
        new THREE.Vector2(0.032, 0.78),
        new THREE.Vector2(0.09, 0.86),
        new THREE.Vector2(0.16, 0.93),
        new THREE.Vector2(0.17, 0.96),
        new THREE.Vector2(0.135, 0.94),
        new THREE.Vector2(0.04, 0.91),
        new THREE.Vector2(0.03, 1.04),
        new THREE.Vector2(0.055, 1.09),
        new THREE.Vector2(0.0, 1.18),
      ],
      16
    )
  );

  const tallVaseGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.13, 0.0),
        new THREE.Vector2(0.22, 0.18),
        new THREE.Vector2(0.25, 0.38),
        new THREE.Vector2(0.18, 0.56),
        new THREE.Vector2(0.095, 0.7),
        new THREE.Vector2(0.12, 0.82),
        new THREE.Vector2(0.135, 0.84),
        new THREE.Vector2(0.105, 0.84),
      ],
      16
    )
  );

  const urliGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.18, 0.0),
        new THREE.Vector2(0.32, 0.1),
        new THREE.Vector2(0.36, 0.2),
        new THREE.Vector2(0.41, 0.24),
        new THREE.Vector2(0.37, 0.245),
        new THREE.Vector2(0.29, 0.14),
        new THREE.Vector2(0.0, 0.08),
      ],
      18
    )
  );

  const matkaGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.12, 0.0),
        new THREE.Vector2(0.24, 0.14),
        new THREE.Vector2(0.26, 0.26),
        new THREE.Vector2(0.19, 0.39),
        new THREE.Vector2(0.105, 0.45),
        new THREE.Vector2(0.14, 0.51),
        new THREE.Vector2(0.115, 0.51),
      ],
      14
    )
  );

  const kalashGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.09, 0.0),
        new THREE.Vector2(0.17, 0.12),
        new THREE.Vector2(0.16, 0.22),
        new THREE.Vector2(0.08, 0.3),
        new THREE.Vector2(0.115, 0.36),
        new THREE.Vector2(0.09, 0.36),
      ],
      14
    )
  );

  const smallTeapotGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.055, 0.0),
        new THREE.Vector2(0.082, 0.06),
        new THREE.Vector2(0.072, 0.12),
        new THREE.Vector2(0.04, 0.145),
        new THREE.Vector2(0.05, 0.16),
        new THREE.Vector2(0.0, 0.17),
      ],
      12
    )
  );

  const flameGeo = trackGeo(new THREE.ConeGeometry(0.013, 0.046, 6));
  const petalGeo = trackGeo(new THREE.DodecahedronGeometry(0.028, 0));
  const bookColors = [0x6b211a, 0x1e334a, 0x364d24, 0x6e471a, 0x452c52, 0x5c3a21];
  const bookMats = bookColors.map((col) =>
    trackMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.8, metalness: 0.02 }))
  );

  const addBoxCollider = (id: string, x: number, y: number, z: number, rx: number, h: number, rz: number) => {
    colliders.push({
      id,
      minX: x - rx,
      maxX: x + rx,
      minY: y,
      maxY: y + h,
      minZ: z - rz,
      maxZ: z + rz,
      active: true,
    });
  };

  // --- Helper Builders ---
  const addSamaiLamp = (x: number, y: number, z: number, lit = true, scale = 1, col = true) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);

    const body = new THREE.Mesh(samaiGeo, mats.tarnishedBrass);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // 5 small wick spouts around the oil tray
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      if (lit && i % 2 === 0) {
        const flame = new THREE.Mesh(flameGeo, flameMat);
        flame.position.set(Math.cos(a) * 0.145, 0.99, Math.sin(a) * 0.145);
        g.add(flame);
        candleFlames.push(flame);
      }
    }
    group.add(g);
    if (col) addBoxCollider(`dec_samai_${x.toFixed(1)}_${z.toFixed(1)}_${y}`, x, y, z, 0.22 * scale, 1.18 * scale, 0.22 * scale);
  };

  const addFloorVase = (
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    withReeds = true,
    scale = 1,
    col = true
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);

    const vase = new THREE.Mesh(tallVaseGeo, mat);
    vase.castShadow = true;
    vase.receiveShadow = true;
    g.add(vase);

    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.125, 0.014, 6, 14)), mats.tarnishedBrass);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.82;
    g.add(rim);

    if (withReeds) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        const lean = 0.14 + (i % 3) * 0.07;
        const h = 0.55 + (i % 2) * 0.2;
        const stalk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.006, 0.009, h, 5)), caneMat);
        stalk.position.set(Math.cos(a) * 0.04, 0.78 + h * 0.42, Math.sin(a) * 0.04);
        stalk.rotation.z = Math.cos(a) * lean;
        stalk.rotation.x = Math.sin(a) * lean;
        g.add(stalk);

        const frond = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.036, 0.2, 5)), driedLeafMat);
        frond.position.set(
          Math.cos(a) * (0.04 + lean * h * 0.72),
          0.78 + h * 0.86,
          Math.sin(a) * (0.04 + lean * h * 0.72)
        );
        frond.rotation.z = Math.cos(a) * lean * 1.1;
        frond.rotation.x = Math.sin(a) * lean * 1.1;
        g.add(frond);
      }
    }
    group.add(g);
    if (col) addBoxCollider(`dec_vase_${x.toFixed(1)}_${z.toFixed(1)}_${y}`, x, y, z, 0.28 * scale, 1.0 * scale, 0.28 * scale);
  };

  const addUrliBowl = (x: number, y: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    // Carved teak low pedestal
    const ped = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.28, 12)), mats.teakDark);
    ped.position.y = 0.14;
    ped.castShadow = true;
    const pedTrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.25, 0.018, 6, 14)), mats.tarnishedBrass);
    pedTrim.rotation.x = Math.PI / 2;
    pedTrim.position.y = 0.27;

    const bowl = new THREE.Mesh(urliGeo, copperMat);
    bowl.position.y = 0.27;
    bowl.castShadow = true;

    const water = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.32, 16)), darkWaterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.455;

    g.add(ped, pedTrim, bowl, water);
    // Floating marigold blossoms
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      const r = 0.11 + (i % 2) * 0.1;
      const p = new THREE.Mesh(petalGeo, i % 3 === 0 ? waxMat : marigoldMat);
      p.scale.set(1.2, 0.55, 1.2);
      p.position.set(Math.cos(a) * r, 0.465, Math.sin(a) * r);
      g.add(p);
    }
    group.add(g);
    addBoxCollider(`dec_urli_${x.toFixed(1)}_${z.toFixed(1)}`, x, y, z, 0.42, 0.58, 0.42);
  };

  const addDoorToran = (x: number, y: number, z: number, rotY: number, width = 2.1) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    const cordCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-width / 2, 0.05, 0),
      new THREE.Vector3(-width / 4, -0.09, 0),
      new THREE.Vector3(0, -0.14, 0),
      new THREE.Vector3(width / 4, -0.09, 0),
      new THREE.Vector3(width / 2, 0.05, 0),
    ]);
    const cord = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(cordCurve, 18, 0.012, 6, false)), caneMat);
    g.add(cord);

    const count = 9;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const pt = cordCurve.getPoint(t);
      const flower = new THREE.Mesh(petalGeo, i % 2 === 0 ? marigoldMat : mangoLeafMat);
      flower.position.set(pt.x, pt.y - 0.04, 0.015);
      if (i % 2 === 1) flower.scale.set(1.2, 2.2, 0.35);
      else flower.scale.set(1.4, 1.1, 1.4);
      g.add(flower);
    }
    group.add(g);
  };

  const addWallSconce = (x: number, y: number, z: number, rotY: number, lit = true) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    const plate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.28, 0.03)), mats.teakDark);
    const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.03, 0.2)), mats.tarnishedBrass);
    arm.position.set(0, -0.02, 0.11);
    const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.032, 0.04, 10)), mats.tarnishedBrass);
    cup.position.set(0, 0.01, 0.2);
    const candle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.022, 0.13, 8)), waxMat);
    candle.position.set(0, 0.095, 0.2);
    g.add(plate, arm, cup, candle);

    if (lit) {
      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.set(0, 0.185, 0.2);
      g.add(flame);
      candleFlames.push(flame);
    }
    group.add(g);
  };

  const addCoatStand = (x: number, y: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.08, 12)), mats.teakDark);
    base.position.y = 0.04;
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.034, 0.048, 1.72, 10)), mats.teakWood);
    pole.position.y = 0.9;
    pole.castShadow = true;

    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.17, 0.014, 6, 14)), mats.tarnishedBrass);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.56;

    // 4 coat hooks near top
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const hook = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.024, 0.024, 0.15)), mats.tarnishedBrass);
      hook.position.set(Math.cos(a) * 0.08, 1.62, Math.sin(a) * 0.08);
      hook.rotation.y = -a + Math.PI / 2;
      hook.rotation.x = -0.35;
      g.add(hook);
    }

    // Wooden walking cane leaning inside brass ring
    const cane = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.01, 0.88, 7)), mats.teakDark);
    cane.position.set(0.12, 0.44, 0.04);
    cane.rotation.z = -0.14;
    const caneHandle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.04, 0.011, 6, 10, Math.PI)), mats.tarnishedBrass);
    caneHandle.position.set(0.21, 0.88, 0.04);

    // Rolled antique umbrella
    const umb = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.015, 0.82, 8)), mats.crimsonFabric);
    umb.position.set(-0.11, 0.41, -0.05);
    umb.rotation.z = 0.15;

    g.add(base, pole, ring, cane, caneHandle, umb);
    group.add(g);
    addBoxCollider(`dec_coatstand_${x.toFixed(1)}_${z.toFixed(1)}`, x, y, z, 0.3, 1.75, 0.3);
  };

  const addConsoleTableWithDecor = (x: number, y: number, z: number, rotY: number, mode: 'gramophone' | 'foyer') => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    const w = mode === 'gramophone' ? 0.92 : 1.05;
    const d = 0.48;
    const h = 0.78;
    const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.06, d)), mats.teakWood);
    top.position.y = h;
    top.castShadow = true;
    top.receiveShadow = true;
    const apron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.1, 0.1, d - 0.08)), mats.teakDark);
    apron.position.y = h - 0.07;
    g.add(top, apron);

    // 4 tapered legs
    [
      [-w / 2 + 0.08, -d / 2 + 0.07],
      [w / 2 - 0.08, -d / 2 + 0.07],
      [-w / 2 + 0.08, d / 2 - 0.07],
      [w / 2 - 0.08, d / 2 - 0.07],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.022, h - 0.02, 7)), mats.teakDark);
      leg.position.set(lx, (h - 0.02) / 2, lz);
      g.add(leg);
    });

    if (mode === 'gramophone') {
      const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.16, 0.42)), mats.teakDark);
      plinth.position.set(0, h + 0.11, 0);
      const disc = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.015, 18)),
        darkVinylMat
      );
      disc.position.set(0, h + 0.2, 0);
      const hornCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.08, h + 0.22, -0.14),
        new THREE.Vector3(-0.1, h + 0.38, -0.14),
        new THREE.Vector3(-0.04, h + 0.48, -0.02),
      ]);
      const neck = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(hornCurve, 12, 0.024, 8, false)), mats.tarnishedBrass);
      const bell = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.18, 0.28, 16, 1, true)), brassDoubleSideMat);
      bell.rotation.x = Math.PI * 0.42;
      bell.position.set(-0.01, h + 0.52, 0.08);
      g.add(plinth, disc, neck, bell);
    } else {
      // Ceramic vase & lit diya on foyer console
      const vase = new THREE.Mesh(kalashGeo, ceramicBlueMat);
      vase.scale.setScalar(0.68);
      vase.position.set(-0.22, h + 0.03, 0);
      const dish = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.05, 0.03, 10)), mats.tarnishedBrass);
      dish.position.set(0.22, h + 0.045, 0.02);
      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.set(0.22, h + 0.082, 0.02);
      g.add(vase, dish, flame);
      candleFlames.push(flame);
    }

    group.add(g);
    const cos = Math.abs(Math.cos(rotY));
    const rx = cos > 0.5 ? w / 2 + 0.04 : d / 2 + 0.04;
    const rz = cos > 0.5 ? d / 2 + 0.04 : w / 2 + 0.04;
    addBoxCollider(`dec_console_${mode}_${x.toFixed(1)}_${z.toFixed(1)}`, x, y, z, rx, h + 0.45, rz);
  };

  const addTeaSet = (x: number, y: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    const tray = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.21, 0.19, 0.018, 16)), mats.tarnishedBrass);
    tray.position.y = 0.009;
    const pot = new THREE.Mesh(smallTeapotGeo, ceramicMat);
    pot.position.set(-0.04, 0.018, -0.02);
    const cup1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.022, 0.048, 10)), ceramicMat);
    cup1.position.set(0.09, 0.042, 0.04);
    const cup2 = cup1.clone();
    cup2.position.set(0.07, 0.042, -0.06);
    g.add(tray, pot, cup1, cup2);
    group.add(g);
  };

  const addBookStack = (x: number, y: number, z: number, count = 4, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    let curY = 0;
    for (let i = 0; i < count; i++) {
      const bw = 0.23 - i * 0.015;
      const bd = 0.3 - i * 0.015;
      const bh = 0.038 + (i % 2) * 0.012;
      const b = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bw, bh, bd)), bookMats[(i + count) % bookMats.length]);
      b.position.y = curY + bh / 2;
      b.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.12;
      g.add(b);
      curY += bh;
    }
    group.add(g);
  };

  const addFilledBookcase = (x: number, y: number, z: number, rotY: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const w = 1.65;
    const h = 2.3;
    const d = 0.44;
    const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, 0.05)), mats.teakDark);
    back.position.set(0, h / 2, -d / 2 + 0.025);
    const sideL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, h, d)), mats.teakDark);
    sideL.position.set(-w / 2 + 0.03, h / 2, 0);
    const sideR = sideL.clone();
    sideR.position.x = w / 2 - 0.03;
    const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.08, 0.08, d + 0.06)), mats.teakWood);
    top.position.y = h;
    g.add(back, sideL, sideR, top);

    for (let row = 0; row < 4; row++) {
      const sy = 0.18 + row * 0.52;
      const shelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.08, 0.04, d - 0.04)), mats.teakWood);
      shelf.position.y = sy;
      g.add(shelf);
      for (let bi = 0; bi < 8; bi++) {
        if ((row + bi) % 5 === 0) continue; // natural gaps
        const bh = 0.24 + ((row * 3 + bi) % 3) * 0.05;
        const book = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.11, bh, 0.24)),
          bookMats[(row * 2 + bi) % bookMats.length]
        );
        book.position.set(-0.62 + bi * 0.17, sy + 0.02 + bh / 2, 0.02);
        if (bi === 6 && row === 1) book.rotation.z = 0.22;
        g.add(book);
      }
    }
    group.add(g);
    const cos = Math.abs(Math.cos(rotY));
    addBoxCollider(
      `dec_bookcase_${x.toFixed(1)}_${z.toFixed(1)}`,
      x,
      y,
      z,
      cos > 0.5 ? w / 2 + 0.05 : d / 2 + 0.05,
      h,
      cos > 0.5 ? d / 2 + 0.05 : w / 2 + 0.05
    );
  };

  const addWallMedallion = (x: number, y: number, z: number, rotY: number, radius = 0.48, kind: 'mandala' | 'clock') => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(radius, 0.032, 8, 24)), kind === 'clock' ? mats.teakDark : mats.tarnishedBrass);
    const face = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(radius - 0.01, 24)),
      kind === 'clock' ? clockFaceMat : mandalaMat
    );
    face.position.z = 0.012;
    g.add(rim, face);
    group.add(g);
  };

  const addBarrel = (x: number, y: number, z: number, scale = 1) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    const wood = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.26, 0.86, 12)), mats.teakWood);
    wood.position.y = 0.43;
    wood.castShadow = true;
    const hoop1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.282, 0.015, 6, 14)), mats.rustedIron);
    hoop1.rotation.x = Math.PI / 2;
    hoop1.position.y = 0.2;
    const hoop2 = hoop1.clone();
    hoop2.position.y = 0.66;
    g.add(wood, hoop1, hoop2);
    group.add(g);
    addBoxCollider(`dec_barrel_${x.toFixed(1)}_${z.toFixed(1)}_${y}`, x, y, z, 0.31 * scale, 0.88 * scale, 0.31 * scale);
  };

  const addMatkaStack = (x: number, y: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const stand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.32, 8, 1, true)), mats.rustedIron);
    stand.position.y = 0.16;
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.018, 6, 12)), mats.rustedIron);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.32;
    const potBot = new THREE.Mesh(matkaGeo, copperMat);
    potBot.position.y = 0.26;
    potBot.castShadow = true;
    const potTop = new THREE.Mesh(kalashGeo, terracottaMat);
    potTop.position.y = 0.72;
    g.add(stand, ring, potBot, potTop);
    group.add(g);
    addBoxCollider(`dec_matka_${x.toFixed(1)}_${z.toFixed(1)}`, x, y, z, 0.32, 1.08, 0.32);
  };

  const addGlobe = (x: number, y: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.28, 0.08, 12)), mats.teakDark);
    base.position.y = 0.04;
    const ped = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.056, 0.78, 10)), mats.teakWood);
    ped.position.y = 0.43;
    const cradle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.28, 0.016, 8, 20, Math.PI * 1.15)), mats.tarnishedBrass);
    cradle.position.y = 1.05;
    cradle.rotation.z = -Math.PI * 0.55;
    const sphere = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 18, 14)), globeMat);
    sphere.position.y = 1.05;
    sphere.rotation.z = 0.4;
    sphere.castShadow = true;
    g.add(base, ped, cradle, sphere);
    group.add(g);
    addBoxCollider(`dec_globe_${x.toFixed(1)}_${z.toFixed(1)}`, x, y, z, 0.32, 1.32, 0.32);
  };

  const addHangingLamp = (x: number, ceilY: number, z: number, dropLen = 0.85, lit = false) => {
    const g = new THREE.Group();
    g.position.set(x, ceilY, z);
    const chain = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, dropLen, 6)), mats.rustedIron);
    chain.position.y = -dropLen / 2;
    const hood = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22, 0.14, 10)), mats.tarnishedBrass);
    hood.position.y = -dropLen;
    const bowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.08, 0.14, 10)), mats.tarnishedBrass);
    bowl.position.y = -dropLen - 0.12;
    g.add(chain, hood, bowl);
    if (lit) {
      const f = new THREE.Mesh(flameGeo, flameMat);
      f.position.y = -dropLen - 0.09;
      g.add(f);
      candleFlames.push(f);
    }
    group.add(g);
  };

  const addCandlestick = (x: number, y: number, z: number, lit = true, scale = 1) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.085, 0.03, 10)), mats.tarnishedBrass);
    base.position.y = 0.015;
    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.028, 0.2, 8)), mats.tarnishedBrass);
    stem.position.y = 0.12;
    const candle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.022, 0.14, 8)), waxMat);
    candle.position.y = 0.28;
    g.add(base, stem, candle);
    if (lit) {
      const f = new THREE.Mesh(flameGeo, flameMat);
      f.position.y = 0.37;
      g.add(f);
      candleFlames.push(f);
    }
    group.add(g);
  };

  const addTrunk = (x: number, y: number, z: number, rotY: number, w = 1.05, d = 0.56, h = 0.48) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), leatherMat);
    body.position.y = h / 2;
    body.castShadow = true;
    const strapL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, h + 0.03, d + 0.03)), mats.tarnishedBrass);
    strapL.position.set(-w * 0.32, h / 2, 0);
    const strapR = strapL.clone();
    strapR.position.x = w * 0.32;
    const clasp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.1, 0.05)), mats.tarnishedBrass);
    clasp.position.set(0, h * 0.65, d / 2 + 0.02);
    g.add(body, strapL, strapR, clasp);
    group.add(g);
    const cos = Math.abs(Math.cos(rotY));
    addBoxCollider(
      `dec_trunk_${x.toFixed(1)}_${z.toFixed(1)}_${y}`,
      x,
      y,
      z,
      cos > 0.5 ? w / 2 + 0.04 : d / 2 + 0.04,
      h + 0.05,
      cos > 0.5 ? d / 2 + 0.04 : w / 2 + 0.04
    );
  };

  const addWovenBasket = (x: number, y: number, z: number, withCloth = false) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.21, 0.42, 12)), caneMat);
    body.position.y = 0.21;
    body.castShadow = true;
    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.28, 0.022, 6, 14)), caneMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.42;
    g.add(body, rim);
    if (withCloth) {
      const shawl = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 10, 8)), mats.crimsonFabric);
      shawl.scale.set(1.05, 0.65, 0.9);
      shawl.position.set(0.03, 0.44, 0.02);
      g.add(shawl);
    }
    group.add(g);
    addBoxCollider(`dec_basket_${x.toFixed(1)}_${z.toFixed(1)}_${y}`, x, y, z, 0.3, 0.46, 0.3);
  };

  const addPottedPlant = (x: number, y: number, z: number, scale = 1) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.16, 0.34, 12)), terracottaMat);
    pot.position.y = 0.17;
    pot.castShadow = true;
    const soil = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.22, 12)), darkClayMat);
    soil.rotation.x = -Math.PI / 2;
    soil.position.y = 0.33;
    g.add(pot, soil);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const leaf = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.075, 0.56, 4)), mangoLeafMat);
      leaf.scale.set(1.0, 1.0, 0.25);
      leaf.position.set(Math.cos(a) * 0.14, 0.52, Math.sin(a) * 0.14);
      leaf.rotation.z = -Math.cos(a) * 0.55;
      leaf.rotation.x = Math.sin(a) * 0.55;
      g.add(leaf);
    }
    group.add(g);
    addBoxCollider(`dec_plant_${x.toFixed(1)}_${z.toFixed(1)}_${y}`, x, y, z, 0.26 * scale, 0.85 * scale, 0.26 * scale);
  };

  const addSack = (x: number, y: number, z: number, scale = 1) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    const body = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 10, 8)), burlapMat);
    body.scale.set(0.95, 1.25, 0.88);
    body.position.y = 0.28;
    const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.15, 0.14, 8)), burlapMat);
    neck.position.y = 0.62;
    const tie = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.11, 0.015, 5, 10)), caneMat);
    tie.rotation.x = Math.PI / 2;
    tie.position.y = 0.57;
    g.add(body, neck, tie);
    group.add(g);
  };

  // ==================== 1. MAIN FOYER & CENTRAL CORRIDOR ====================
  addSamaiLamp(-2.05, 0, 11.15, true, 1.0);
  addSamaiLamp(2.05, 0, 11.15, true, 1.0);
  addDoorToran(0, 2.68, 11.82, 0, 2.25);
  addDoorToran(0, 3.25, 2.0, 0, 4.4);
  addCoatStand(-2.22, 0, 8.85);
  addConsoleTableWithDecor(-2.28, 0, 4.4, Math.PI / 2, 'foyer');
  addUrliBowl(2.0, 0, 4.9);
  addFloorVase(2.15, 0, 1.05, ceramicBlueMat, true, 0.92);
  addFloorVase(-2.15, 0, -4.1, terracottaMat, true, 0.85);
  addWallSconce(-2.62, 2.15, 7.6, Math.PI / 2, true);
  addWallSconce(2.62, 2.15, 7.6, -Math.PI / 2, true);
  addWallSconce(-2.62, 2.15, 0.3, Math.PI / 2, false);
  addWallSconce(2.62, 2.15, 0.3, -Math.PI / 2, true);

  // ==================== 2. DARBAR LIVING ROOM ====================
  addSamaiLamp(-10.8, 0, 2.75, true, 0.95);
  addFloorVase(-11.2, 0, 11.25, terracottaMat, true, 1.05);
  addConsoleTableWithDecor(-9.4, 0, 2.65, 0, 'gramophone');
  addTeaSet(-7.18, 0.6, 7.42, 0.3);
  addCandlestick(-6.32, 0.6, 7.46, true, 0.9);
  // Bolster cushions (takia) resting on the crimson sofa
  [-6.25, 8.15].forEach((val, idx) => {
    const bolster = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.68, 12)), velvetGoldMat);
    bolster.rotation.x = Math.PI / 2;
    bolster.position.set(-9.65, 0.68, idx === 0 ? 6.18 : 8.22);
    group.add(bolster);
  });
  addWallMedallion(-2.98, 2.02, 8.95, -Math.PI / 2, 0.46, 'mandala');
  addWallClockOrMedallion();
  function addWallClockOrMedallion() {
    addWallMedallion(-5.0, 2.05, 2.18, 0, 0.36, 'clock');
  }
  addHangingLamp(-10.85, 3.6, 10.85, 0.9, true);
  addBookStack(-4.35, 0, 5.2, 4, 0.4);
  addPottedPlant(-4.35, 0, 2.85, 0.95);

  // ==================== 3. DINING & KITCHEN ====================
  addMatkaStack(10.85, 0, 11.1);
  addWallMedallion(6.2, 2.15, 2.18, 0, 0.34, 'clock');
  addHangingLamp(6.6, 3.6, 6.6, 1.05, true);
  // Dining table centerpiece (keeps thalis, bottle, and fuse spawn clear)
  addCandlestick(6.6, 0.82, 6.26, true, 1.05);
  const fruitBowl = new THREE.Group();
  fruitBowl.position.set(5.85, 0.82, 6.24);
  const fb = new THREE.Mesh(urliGeo, ceramicMat);
  fb.scale.setScalar(0.45);
  fruitBowl.add(fb);
  for (let i = 0; i < 4; i++) {
    const fruit = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.042, 8, 8)),
      i % 2 === 0 ? marigoldMat : mangoLeafMat
    );
    fruit.position.set((i % 2 - 0.5) * 0.08, 0.09, (Math.floor(i / 2) - 0.5) * 0.07);
    fruitBowl.add(fruit);
  }
  group.add(fruitBowl);
  const lota = new THREE.Mesh(kalashGeo, mats.tarnishedBrass);
  lota.scale.setScalar(0.45);
  lota.position.set(7.35, 0.82, 7.0);
  group.add(lota);
  // Counter spice box & brass mortar (clear of chicken & fuse)
  const spiceBox = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 12)), mats.tarnishedBrass);
  spiceBox.position.set(11.08, 0.955, 4.35);
  group.add(spiceBox);
  addWovenBasket(4.2, 0, 11.15, false);
  addSack(5.0, 0, 11.18, 0.95);
  addSack(4.62, 0, 10.65, 0.78);
  // Hanging copper utensil rack on South kitchen wall
  const rackBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 1.8, 8)), mats.rustedIron);
  rackBar.rotation.z = Math.PI / 2;
  rackBar.position.set(7.8, 1.82, 11.8);
  group.add(rackBar);
  for (let i = 0; i < 4; i++) {
    const pan = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.09, 0.03, 12)), copperMat);
    pan.rotation.x = Math.PI / 2;
    pan.position.set(7.2 + i * 0.4, 1.56, 11.8);
    const hdl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.025, 0.22, 0.02)), mats.rustedIron);
    hdl.position.set(7.2 + i * 0.4, 1.72, 11.8);
    group.add(pan, hdl);
  }

  // ==================== 4. KOTHAR STORAGE ROOM ====================
  addBarrel(4.1, 0, -4.15, 0.95);
  addBarrel(4.95, 0, -4.1, 0.86);
  addTrunk(9.1, 0, 1.25, Math.PI, 1.15, 0.56, 0.52);
  const rolledCarpet = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 1.95, 10)), mats.crimsonFabric);
  rolledCarpet.position.set(11.15, 0.97, -4.25);
  rolledCarpet.rotation.z = 0.22;
  group.add(rolledCarpet);
  const martban = new THREE.Mesh(matkaGeo, darkClayMat);
  martban.scale.setScalar(1.15);
  martban.position.set(10.8, 0, 1.05);
  group.add(martban);
  addBookStack(8.2, 0.78, -4.1, 3, -0.35);

  // ==================== 5. STUDY, SAFE ALCOVE & SECRET GALLERY ====================
  addGlobe(4.2, 0, -10.95);
  addFilledBookcase(5.35, 0, -11.55, 0);
  addCandlestick(6.85, 0.8, -10.98, true, 1.0);
  addBookStack(6.88, 0.8, -10.56, 3, 0.25);
  const inkwell = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.038, 0.055, 8)), mats.tarnishedBrass);
  inkwell.position.set(7.12, 0.828, -10.62);
  group.add(inkwell);
  addSamaiLamp(3.85, 0, -5.65, true, 0.9);
  addFloorVase(15.5, 0, -10.95, copperMat, true, 0.85);
  addSamaiLamp(15.5, 0, -5.9, true, 0.85);

  // ==================== 6. GROUND & UPPER BATHROOMS ====================
  [0, 4.0].forEach((by) => {
    const bathMat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.82, 0.025, 1.35)), mats.teakWood);
    bathMat.position.set(-10.1, by + 0.0125, -3.5);
    group.add(bathMat);
    addPottedPlant(-9.6, by, 1.15, 0.78);
    const tambya = new THREE.Mesh(kalashGeo, mats.tarnishedBrass);
    tambya.scale.setScalar(0.38);
    tambya.position.set(-11.15, by + 0.85, 0.52);
    group.add(tambya);
    const soapDish = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.025, 0.08)), ceramicMat);
    soapDish.position.set(-11.18, by + 0.86, -0.08);
    group.add(soapDish);
  });

  // ==================== 7. FIRST FLOOR GALLERY & BALCONY ====================
  addFloorVase(-2.05, 4.0, 11.4, ceramicBlueMat, true, 0.85);
  addFloorVase(2.05, 4.0, 11.4, ceramicBlueMat, true, 0.85);
  addWallSconce(-2.62, 5.95, 2.5, Math.PI / 2, true);
  addWallSconce(2.62, 5.95, 2.5, -Math.PI / 2, true);
  addWallSconce(-2.62, 5.95, -4.0, Math.PI / 2, false);
  addPottedPlant(-3.75, 4.0, 14.05, 0.95);
  addPottedPlant(3.75, 4.0, 14.05, 0.95);
  addDoorToran(0, 6.58, 11.82, 0, 2.15);

  // ==================== 8. MASTER BEDROOM ====================
  addFloorVase(-11.25, 4.0, 11.3, terracottaMat, true, 0.96);
  addTrunk(-5.15, 4.0, 11.22, Math.PI, 1.2, 0.52, 0.48);
  addWallMedallion(-9.4, 5.95, 2.18, 0, 0.48, 'mandala');
  addWallSconce(-8.15, 5.7, 11.8, Math.PI, true);
  addWallSconce(-6.25, 5.7, 11.8, Math.PI, true);
  const pouf = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.28, 0.34, 12)), velvetGoldMat);
  pouf.position.set(-8.8, 4.17, 5.45);
  group.add(pouf);
  // Dresser top accents (flush on mDresser top Y = 5.06)
  const jewelryBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.1, 0.16)), mats.tarnishedBrass);
  jewelryBox.position.set(-6.24, 5.11, 2.68);
  group.add(jewelryBox);
  const perfumeVial = new THREE.Mesh(kalashGeo, ceramicMat);
  perfumeVial.scale.setScalar(0.32);
  perfumeVial.position.set(-5.36, 5.06, 2.64);
  group.add(perfumeVial);

  // ==================== 9. GUEST BEDROOM ====================
  addWovenBasket(4.1, 4.0, 11.12, true);
  addFloorVase(11.2, 4.0, 11.2, copperMat, true, 0.9);
  addWallMedallion(9.5, 5.78, 2.18, 0, 0.44, 'mandala');
  addSamaiLamp(4.15, 4.0, 2.85, true, 0.85);
  addCandlestick(5.18, 4.78, 10.74, true, 0.88);
  addBookStack(5.22, 4.78, 11.08, 3, -0.2);

  // ==================== 10. ATTIC ====================
  addTrunk(6.8, 7.8, 4.45, Math.PI, 1.15, 0.56, 0.5);
  addBarrel(8.05, 7.8, 4.5, 0.82);
  // Sheet-draped abandoned armchair mound
  const mound = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.58, 1)), clothSheetMat);
  mound.scale.set(1.0, 1.2, 0.9);
  mound.position.set(-4.85, 8.38, 4.25);
  group.add(mound);
  addBoxCollider('dec_attic_mound', -4.85, 7.8, 4.25, 0.6, 1.35, 0.55);
  // Hanging dusty brass birdcage from attic rafters
  const cageGrp = new THREE.Group();
  cageGrp.position.set(0.2, 10.65, -2.5);
  const cRod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.01, 0.01, 0.85, 5)), mats.rustedIron);
  cRod.position.y = -0.425;
  const cBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 10)), mats.tarnishedBrass);
  cBase.position.y = -1.25;
  const cDome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.19, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2)), cageWireMat);
  cDome.position.y = -1.0;
  cageGrp.add(cRod, cBase, cDome);
  group.add(cageGrp);
  addFloorVase(-0.7, 7.8, -4.55, darkClayMat, false, 0.82);

  // ==================== 11. BASEMENT CELLAR & SECRET PASSAGE ====================
  addBarrel(-1.5, -3.8, -11.05, 0.96);
  addBarrel(-0.62, -3.8, -11.12, 0.88);
  addBarrel(1.9, -3.8, -11.05, 0.92);
  // Dripping wax candles encircling the Ancestral Yantra Altar
  [
    [6.95, -3.8, 5.15],
    [9.05, -3.8, 5.15],
    [6.95, -3.8, 6.45],
    [9.05, -3.8, 6.45],
  ].forEach(([cx, cy, cz]) => {
    addCandlestick(cx, cy, cz, true, 1.35);
  });
  addSamaiLamp(8.0, -3.8, 4.45, true, 0.95);
  addCandlestick(-5.9, -3.08, -1.42, true, 0.85);

  scene.add(group);

  return {
    group,
    colliders,
    candleFlames,
    disposableGeos,
    disposableMats,
    disposableTexs,
  };
}
