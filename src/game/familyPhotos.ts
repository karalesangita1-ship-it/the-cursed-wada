import * as THREE from 'three';
import { MaterialLibrary } from './materials';

export type PhotoThemeId =
  | 'school_uniform'
  | 'parents_family_group'
  | 'child_with_mother'
  | 'family_at_home'
  | 'school_friends_class'
  | 'wedding_portrait'
  | 'hidden_face_mystery';

export type CrackPattern = 'diagonal' | 'corner' | 'fracture';

export interface FramedPhotoEntity {
  id: string;
  theme: PhotoThemeId;
  title: string;
  subtitle: string;
  storyText: string;
  dataUrl: string;
  interactMesh: THREE.Mesh;
}

export interface BuiltFamilyPhotos {
  framedPhotos: FramedPhotoEntity[];
  gallerySconceLight: THREE.PointLight;
  disposableGeos: THREE.BufferGeometry[];
  disposableMats: THREE.Material[];
  disposableTexs: THREE.Texture[];
}

function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

interface PhotoThemeSpec {
  tone: 'sepia' | 'bw';
  title: string;
  subtitle: string;
  storyText: string;
  yearTag: string;
}

const PHOTO_THEME_SPECS: Record<PhotoThemeId, PhotoThemeSpec> = {
  school_uniform: {
    tone: 'sepia',
    title: 'Kaveri in School Uniform (1953)',
    subtitle: 'Faded Sepia Print · Cracked Teak Frame',
    yearTag: '1953',
    storyText:
      'Eight-year-old Kaveri stands straight on the Wada veranda steps in a pleated navy pinafore, crisp white collar, and twin oiled braids tied with cotton ribbons. She clutches her wooden writing slate tightly before her first walk to the village school.',
  },
  parents_family_group: {
    tone: 'sepia',
    title: 'Deshmukh Parents & Family Portrait (1957)',
    subtitle: 'Sepia Silver Print · Dusty Carved Frame',
    yearTag: '1957',
    storyText:
      'A formal studio gathering inside Wada No. 13. Patriarch Narhar Deshmukh stands rigidly beside Kaveri’s mother seated on the velvet armchair, flanked by aunts and elders beneath the teak archway. Notice how Kaveri is positioned slightly apart toward the dark corridor.',
  },
  child_with_mother: {
    tone: 'bw',
    title: 'Kaveri & Her Mother (1955)',
    subtitle: 'Faded Black & White Print · Folded Glass Frame',
    yearTag: '1955',
    storyText:
      'One of the few candid photographs from Kaveri’s happy childhood: her mother kneels in morning courtyard light, resting a gentle palm on Kaveri’s shoulder while holding fresh marigold garlands. Ink along the lower margin reads: "Before the fever took Maa."',
  },
  family_at_home: {
    tone: 'sepia',
    title: 'Evening Together at Home (1958)',
    subtitle: 'Aged Sepia Snapshot · Dust-Stained Frame',
    yearTag: '1958',
    storyText:
      'Captured inside the Darbar Living Room beside the low brass tea table and hanging kerosene lantern. The family sits together on woven carpets during monsoon dusk—only months before debt and Deshmukh’s secret arrangements changed House No. 13 forever.',
  },
  school_friends_class: {
    tone: 'bw',
    title: 'Class IV School Friends Group Photo (1954)',
    subtitle: 'Monochrome Silver Gelatin · Chipped Corner Glass',
    yearTag: '1954',
    storyText:
      'Two rows of girls in matching white blouses and dark skirts sit on wooden school benches behind a chalk board marked "VIDYALAYA CLASS IV · 1954". Kaveri stands quiet on the far right edge—long before the village school itself was abandoned.',
  },
  wedding_portrait: {
    tone: 'sepia',
    title: 'The Wada Wedding Portrait (Nov 1961)',
    subtitle: 'Water-Damaged Sepia · Fractured Glass',
    yearTag: '1961',
    storyText:
      'Kaveri stands draped in an embroidered wedding saree, jasmine gajra, and heavy floral varmala beside the stern, much older groom under marigold pillars. Her downcast eyes betray quiet dread—shortly after this wedding, doors inside House No. 13 began locking from the outside.',
  },
  hidden_face_mystery: {
    tone: 'bw',
    title: 'The Erased Face — House No. 13 (1964)',
    subtitle: 'Damaged Monochrome · Violently Scratched Emulsion',
    yearTag: '1964',
    storyText:
      'Taken in the shadow of the staircase just days before the household vanished. A tall figure stands directly behind Kaveri, but their face has been violently gouged, blackened with ink, and burned away—leaving only two faint pale pinpricks staring straight at the lens.',
  },
};

function drawPerson(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  scale: number,
  opts: {
    tone: 'sepia' | 'bw';
    female?: boolean;
    child?: boolean;
    uniform?: boolean;
    bridal?: boolean;
    sareeBorder?: boolean;
    turban?: boolean;
    mustache?: boolean;
    braids?: boolean;
    hiddenFace?: boolean;
    shade?: number;
  }
) {
  const s = scale;
  const lum = (v: number) => Math.max(12, Math.min(242, Math.round(v * (opts.shade ?? 1))));
  const col = (b: number) =>
    opts.tone === 'sepia'
      ? `rgb(${lum(b + 18)}, ${lum(b + 4)}, ${lum(Math.max(10, b - 18))})`
      : `rgb(${lum(b)}, ${lum(b)}, ${lum(b - 2)})`;

  ctx.save();
  ctx.translate(cx, topY);

  // Shoulders / torso
  const torsoW = opts.child ? 46 * s : opts.female ? 58 * s : 68 * s;
  const torsoH = opts.child ? 92 * s : 122 * s;
  ctx.fillStyle = opts.uniform ? col(72) : opts.bridal ? col(118) : col(46);
  ctx.beginPath();
  ctx.moveTo(-torsoW * 0.5, torsoH);
  ctx.lineTo(-torsoW * 0.44, 34 * s);
  ctx.quadraticCurveTo(0, 22 * s, torsoW * 0.44, 34 * s);
  ctx.lineTo(torsoW * 0.5, torsoH);
  ctx.closePath();
  ctx.fill();

  // White school shirt collar or Saree pallu diagonal fold or coat lapels
  if (opts.uniform) {
    ctx.fillStyle = col(212);
    ctx.beginPath();
    ctx.moveTo(-14 * s, 28 * s);
    ctx.lineTo(14 * s, 28 * s);
    ctx.lineTo(10 * s, 46 * s);
    ctx.lineTo(0, 38 * s);
    ctx.lineTo(-10 * s, 46 * s);
    ctx.closePath();
    ctx.fill();
  } else if (opts.sareeBorder || opts.bridal) {
    ctx.strokeStyle = opts.bridal ? col(225) : col(185);
    ctx.lineWidth = 4.5 * s;
    ctx.beginPath();
    ctx.moveTo(-torsoW * 0.36, 32 * s);
    ctx.quadraticCurveTo(4 * s, 68 * s, torsoW * 0.42, 105 * s);
    ctx.stroke();
    if (opts.bridal) {
      // Heavy floral varmala garland
      ctx.strokeStyle = col(205);
      ctx.lineWidth = 7 * s;
      ctx.beginPath();
      ctx.arc(0, 42 * s, 19 * s, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
  } else if (!opts.female && !opts.child) {
    // Bandhgala buttons
    ctx.fillStyle = col(185);
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(0, (44 + i * 14) * s, 1.8 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Neck
  ctx.fillStyle = col(162);
  ctx.fillRect(-6 * s, 20 * s, 12 * s, 12 * s);

  // Hair back
  ctx.fillStyle = col(24);
  if (opts.female || opts.child) {
    ctx.beginPath();
    ctx.ellipse(0, 7 * s, 18 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    if (opts.braids) {
      ctx.fillRect(-17 * s, 10 * s, 5 * s, 32 * s);
      ctx.fillRect(12 * s, 10 * s, 5 * s, 32 * s);
      // White ribbon bows on braids
      ctx.fillStyle = col(218);
      ctx.fillRect(-18.5 * s, 38 * s, 8 * s, 3 * s);
      ctx.fillRect(10.5 * s, 38 * s, 8 * s, 3 * s);
    }
  }

  // Head
  const headR = opts.child ? 13.5 * s : 14.5 * s;
  if (opts.hiddenFace) {
    // Violently scratched-out / blackened void face with eerie pinprick eyes
    ctx.fillStyle = '#090707';
    ctx.beginPath();
    ctx.ellipse(0, 8 * s, headR * 1.15, headR * 1.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(235, 224, 204, 0.72)';
    ctx.lineWidth = 1.6 * s;
    for (let k = -4; k <= 4; k++) {
      ctx.beginPath();
      ctx.moveTo(-14 * s, (8 + k * 3.1) * s);
      ctx.lineTo(14 * s, (6 - k * 2.5) * s);
      ctx.stroke();
    }
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(-4.5 * s, 6.5 * s, 1.8 * s, 0, Math.PI * 2);
    ctx.arc(4.5 * s, 6.5 * s, 1.8 * s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = col(176);
    ctx.beginPath();
    ctx.ellipse(0, 8 * s, headR, headR * 1.18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hair top parting / saree veil / turban
    if (opts.turban) {
      ctx.fillStyle = col(206);
      ctx.beginPath();
      ctx.ellipse(0, -3 * s, 18 * s, 10 * s, -0.08, 0, Math.PI * 2);
      ctx.fill();
    } else if (opts.bridal) {
      ctx.strokeStyle = col(218);
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.arc(0, 9 * s, 17 * s, Math.PI * 0.92, Math.PI * 2.08);
      ctx.stroke();
    } else {
      ctx.fillStyle = col(26);
      ctx.beginPath();
      ctx.arc(0, 4 * s, headR * 1.04, Math.PI * 1.02, Math.PI * 1.98);
      ctx.fill();
    }

    // Soft vintage facial features (eyes, brows, nose shadow, lips, optional bindi/mustache)
    ctx.fillStyle = col(40);
    ctx.beginPath();
    ctx.ellipse(-5 * s, 7.5 * s, 2.0 * s, 1.3 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(5 * s, 7.5 * s, 2.0 * s, 1.3 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    if (opts.female) {
      ctx.fillStyle = col(46);
      ctx.beginPath();
      ctx.arc(0, 3 * s, 1.6 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    if (opts.mustache) {
      ctx.fillStyle = col(32);
      ctx.beginPath();
      ctx.ellipse(0, 14 * s, 6.2 * s, 1.8 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = col(74);
    ctx.lineWidth = 1.4 * s;
    ctx.beginPath();
    ctx.moveTo(-4 * s, 17 * s);
    ctx.quadraticCurveTo(0, opts.child ? 18.8 * s : 17.6 * s, 4 * s, 17 * s);
    ctx.stroke();
  }

  ctx.restore();
}

function applyVintagePhotoAging(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  tone: 'sepia' | 'bw',
  seed: number,
  yearTag: string
) {
  const rng = createRng(seed);

  // Film grain speckles
  for (let i = 0; i < 1800; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const a = 0.04 + rng() * 0.12;
    ctx.fillStyle = rng() > 0.5 ? `rgba(255,248,232,${a})` : `rgba(18,14,10,${a})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  // Crease lines & vertical emulsion scratches
  ctx.strokeStyle = tone === 'sepia' ? 'rgba(232, 212, 180, 0.22)' : 'rgba(220, 222, 225, 0.22)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    const x1 = rng() * w;
    const y1 = rng() * h;
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 + (rng() - 0.5) * 180, y1 + (rng() - 0.5) * 180);
    ctx.stroke();
  }

  // Water/mold foxing patches near corners
  for (let i = 0; i < 14; i++) {
    const cx = rng() < 0.5 ? rng() * 75 : w - rng() * 75;
    const cy = rng() < 0.5 ? rng() * 85 : h - rng() * 85;
    const r = 18 + rng() * 48;
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
    g.addColorStop(0, tone === 'sepia' ? 'rgba(62, 42, 22, 0.34)' : 'rgba(24, 24, 22, 0.34)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Oval darkroom vignette
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.22, w * 0.5, h * 0.5, w * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, tone === 'sepia' ? 'rgba(26, 16, 8, 0.78)' : 'rgba(10, 10, 12, 0.8)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // Subtle cream photo margin & stamped year
  ctx.strokeStyle = tone === 'sepia' ? 'rgba(218, 198, 168, 0.52)' : 'rgba(205, 205, 202, 0.48)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, w - 6, h - 6);

  ctx.fillStyle = tone === 'sepia' ? 'rgba(224, 202, 168, 0.65)' : 'rgba(212, 212, 212, 0.62)';
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillText(yearTag, w - 58, h - 18);
}

function generatePhotoCanvas(theme: PhotoThemeId): { canvas: HTMLCanvasElement; dataUrl: string } {
  const spec = PHOTO_THEME_SPECS[theme];
  const w = 384;
  const h = 480;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Base aged photographic paper backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  if (spec.tone === 'sepia') {
    bg.addColorStop(0, '#5a4532');
    bg.addColorStop(0.55, '#463322');
    bg.addColorStop(1, '#261a11');
  } else {
    bg.addColorStop(0, '#525458');
    bg.addColorStop(0.55, '#3b3c3f');
    bg.addColorStop(1, '#1d1e20');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Background architectural arches / drapes common in old Wada portraits
  ctx.fillStyle = spec.tone === 'sepia' ? 'rgba(28, 19, 12, 0.42)' : 'rgba(18, 18, 20, 0.45)';
  ctx.fillRect(0, 0, 44, h);
  ctx.fillRect(w - 44, 0, 44, h);
  ctx.beginPath();
  ctx.arc(w / 2, 122, 148, Math.PI, 0);
  ctx.lineWidth = 18;
  ctx.strokeStyle = spec.tone === 'sepia' ? 'rgba(38, 26, 16, 0.5)' : 'rgba(24, 24, 26, 0.5)';
  ctx.stroke();

  if (theme === 'school_uniform') {
    // Veranda steps & doorway behind young Kaveri
    ctx.fillStyle = 'rgba(210, 188, 158, 0.16)';
    ctx.fillRect(46, 360, w - 92, 120);
    ctx.fillRect(46, 392, w - 92, 14);
    drawPerson(ctx, w * 0.5, 138, 1.85, {
      tone: 'sepia',
      female: true,
      child: true,
      uniform: true,
      braids: true,
    });
    // School slate in right arm
    ctx.fillStyle = '#1c1917';
    ctx.strokeStyle = '#b79c78';
    ctx.lineWidth = 4;
    ctx.fillRect(w * 0.5 + 32, 262, 46, 62);
    ctx.strokeRect(w * 0.5 + 32, 262, 46, 62);
  } else if (theme === 'parents_family_group') {
    // Seated chair for Mother
    ctx.fillStyle = 'rgba(42, 28, 18, 0.85)';
    ctx.fillRect(72, 278, 96, 135);
    // Father standing center-right, Mother seated left, Grandfather right, young Kaveri front-center
    drawPerson(ctx, 212, 108, 1.48, { tone: 'sepia', mustache: true, shade: 0.96 });
    drawPerson(ctx, 288, 126, 1.38, { tone: 'sepia', female: true, sareeBorder: true, shade: 0.86 });
    drawPerson(ctx, 118, 178, 1.42, { tone: 'sepia', female: true, sareeBorder: true, shade: 1.05 });
    drawPerson(ctx, 174, 224, 1.25, {
      tone: 'sepia',
      female: true,
      child: true,
      braids: true,
      sareeBorder: true,
      shade: 1.08,
    });
  } else if (theme === 'child_with_mother') {
    // Courtyard potted tulsi silhouette on side
    ctx.fillStyle = 'rgba(30, 30, 30, 0.55)';
    ctx.fillRect(58, 345, 42, 65);
    // Mother kneeling warmly beside Kaveri holding marigolds
    drawPerson(ctx, 146, 152, 1.65, { tone: 'bw', female: true, sareeBorder: true, shade: 1.06 });
    drawPerson(ctx, 232, 198, 1.46, {
      tone: 'bw',
      female: true,
      child: true,
      braids: true,
      uniform: false,
      sareeBorder: true,
      shade: 1.12,
    });
    // Marigold garland held between them
    ctx.strokeStyle = 'rgba(225, 225, 225, 0.78)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(192, 272, 28, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else if (theme === 'family_at_home') {
    // Hanging brass kerosene lantern glow at top
    const glow = ctx.createRadialGradient(w * 0.5, 92, 4, w * 0.5, 92, 95);
    glow.addColorStop(0, 'rgba(248, 222, 174, 0.58)');
    glow.addColorStop(1, 'rgba(248, 222, 174, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(60, 10, 260, 190);
    // Sofa & woven rug
    ctx.fillStyle = 'rgba(36, 24, 15, 0.78)';
    ctx.fillRect(54, 290, 276, 120);
    drawPerson(ctx, 114, 162, 1.28, { tone: 'sepia', mustache: true, shade: 0.94 });
    drawPerson(ctx, 192, 174, 1.24, { tone: 'sepia', female: true, sareeBorder: true, shade: 1.04 });
    drawPerson(ctx, 268, 192, 1.16, {
      tone: 'sepia',
      female: true,
      child: true,
      braids: true,
      shade: 1.08,
    });
    // Low tea table & brass cups
    ctx.fillStyle = '#22150d';
    ctx.fillRect(128, 354, 128, 52);
    ctx.fillStyle = '#cbb088';
    ctx.fillRect(168, 344, 14, 10);
    ctx.fillRect(202, 344, 14, 10);
  } else if (theme === 'school_friends_class') {
    // School blackboard banner at top
    ctx.fillStyle = '#1b1d20';
    ctx.fillRect(54, 58, w - 108, 66);
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 2;
    ctx.strokeRect(58, 62, w - 116, 58);
    ctx.fillStyle = 'rgba(229, 231, 235, 0.85)';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('VIDYALAYA CLASS IV', 98, 90);
    ctx.font = '14px monospace';
    ctx.fillText('WINTER TERM · 1954', 112, 110);

    // Back row of school friends (4)
    [98, 158, 220, 282].forEach((px, idx) => {
      drawPerson(ctx, px, 142, 0.98, {
        tone: 'bw',
        female: true,
        child: true,
        uniform: true,
        braids: idx % 2 === 0,
        shade: 0.88 + idx * 0.05,
      });
    });
    // Front seated row on bench (4) with Kaveri on far right
    ctx.fillStyle = '#242528';
    ctx.fillRect(54, 342, w - 108, 42);
    [90, 154, 218, 284].forEach((px, idx) => {
      drawPerson(ctx, px, 234, 1.04, {
        tone: 'bw',
        female: true,
        child: true,
        uniform: true,
        braids: true,
        shade: idx === 3 ? 1.12 : 0.95,
      });
    });
  } else if (theme === 'wedding_portrait') {
    // Marigold pillar drape
    ctx.strokeStyle = 'rgba(222, 198, 156, 0.38)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(46, 72);
    ctx.quadraticCurveTo(w * 0.5, 134, w - 46, 72);
    ctx.stroke();
    // Stern older Deshmukh groom (left) & Bride Kaveri (right)
    drawPerson(ctx, 134, 112, 1.56, {
      tone: 'sepia',
      turban: true,
      mustache: true,
      bridal: true,
      shade: 0.92,
    });
    drawPerson(ctx, 250, 138, 1.48, {
      tone: 'sepia',
      female: true,
      bridal: true,
      shade: 1.08,
    });
  } else if (theme === 'hidden_face_mystery') {
    // Tall figure looming directly behind Kaveri with violently scratched-out face
    drawPerson(ctx, 192, 74, 1.62, {
      tone: 'bw',
      hiddenFace: true,
      shade: 0.72,
    });
    drawPerson(ctx, 108, 168, 1.32, {
      tone: 'bw',
      female: true,
      sareeBorder: true,
      shade: 0.95,
    });
    drawPerson(ctx, 274, 166, 1.32, {
      tone: 'bw',
      mustache: true,
      shade: 0.92,
    });
    drawPerson(ctx, 194, 214, 1.28, {
      tone: 'bw',
      female: true,
      child: true,
      braids: true,
      shade: 1.12,
    });
    // Red/black ink scratch-marks across the emulsion around the hidden face
    ctx.strokeStyle = 'rgba(12, 8, 8, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(160, 118);
    ctx.lineTo(226, 76);
    ctx.moveTo(162, 74);
    ctx.lineTo(224, 120);
    ctx.stroke();
  }

  applyVintagePhotoAging(ctx, w, h, spec.tone, 701 + theme.length * 131, spec.yearTag);

  return {
    canvas,
    dataUrl: canvas.toDataURL('image/png'),
  };
}

function generateCrackedGlassTexture(pattern: CrackPattern): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  // Subtle dusty frosted patina around edges
  const edgeGrad = ctx.createRadialGradient(128, 128, 52, 128, 128, 175);
  edgeGrad.addColorStop(0, 'rgba(215, 220, 222, 0.06)');
  edgeGrad.addColorStop(1, 'rgba(195, 190, 178, 0.36)');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, 0, 256, 256);

  // Crisp bright hairline crack fractures + dark fracture edges
  const drawCrack = (pts: [number, number][]) => {
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();

    ctx.strokeStyle = 'rgba(15, 15, 15, 0.55)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x + 1.4, y + 1.2) : ctx.lineTo(x + 1.4, y + 1.2)));
    ctx.stroke();
  };

  if (pattern === 'diagonal') {
    drawCrack([
      [18, 24],
      [78, 86],
      [124, 136],
      [194, 212],
      [238, 244],
    ]);
    drawCrack([
      [124, 136],
      [162, 114],
      [214, 102],
    ]);
    drawCrack([
      [78, 86],
      [52, 138],
      [34, 192],
    ]);
  } else if (pattern === 'corner') {
    drawCrack([
      [246, 12],
      [198, 48],
      [152, 92],
      [94, 134],
    ]);
    drawCrack([
      [246, 12],
      [212, 86],
      [198, 152],
    ]);
    drawCrack([
      [246, 12],
      [164, 26],
      [114, 42],
    ]);
  } else {
    drawCrack([
      [132, 98],
      [42, 34],
    ]);
    drawCrack([
      [132, 98],
      [226, 48],
    ]);
    drawCrack([
      [132, 98],
      [214, 208],
    ]);
    drawCrack([
      [132, 98],
      [54, 224],
    ]);
    drawCrack([
      [132, 98],
      [128, 242],
    ]);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildAllFramedPhotos(
  scene: THREE.Scene,
  mats: MaterialLibrary,
  interactables: THREE.Object3D[],
  maxAnisotropy: number
): BuiltFamilyPhotos {
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];
  const disposableTexs: THREE.Texture[] = [];
  const framedPhotos: FramedPhotoEntity[] = [];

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

  // Shared dusty teak frame molding + matte border + brass plaque materials
  const dustyWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b281c,
      roughness: 0.88,
      metalness: 0.04,
      map: mats.teakDark.map,
    })
  );
  const innerMatBoardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc2b299,
      roughness: 0.92,
      metalness: 0.0,
    })
  );

  // Cache 7 photograph CanvasTextures + dataUrls
  const photoAssets = new Map<PhotoThemeId, { mat: THREE.MeshStandardMaterial; dataUrl: string }>();
  (Object.keys(PHOTO_THEME_SPECS) as PhotoThemeId[]).forEach((theme) => {
    const { canvas, dataUrl } = generatePhotoCanvas(theme);
    const tex = trackTex(new THREE.CanvasTexture(canvas));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, maxAnisotropy);
    tex.needsUpdate = true;
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.56,
        metalness: 0.02,
      })
    );
    photoAssets.set(theme, { mat, dataUrl });
  });

  // Cache 3 cracked glass overlay materials
  const glassMats = new Map<CrackPattern, THREE.MeshStandardMaterial>();
  (['diagonal', 'corner', 'fracture'] as CrackPattern[]).forEach((pattern) => {
    const gTex = trackTex(generateCrackedGlassTexture(pattern));
    const gMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: gTex,
        color: 0xe2e8f0,
        roughness: 0.14,
        metalness: 0.18,
        transparent: true,
        opacity: 0.44,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    glassMats.set(pattern, gMat);
  });

  const placeFramedPhoto = (cfg: {
    id: string;
    theme: PhotoThemeId;
    x: number;
    y: number;
    z: number;
    rotY: number;
    w: number;
    h: number;
    crack: CrackPattern;
    tiltZ?: number;
    plaque?: boolean;
  }) => {
    const spec = PHOTO_THEME_SPECS[cfg.theme];
    const asset = photoAssets.get(cfg.theme)!;
    const glassMat = glassMats.get(cfg.crack)!;

    const grp = new THREE.Group();
    grp.position.set(cfg.x, cfg.y, cfg.z);
    grp.rotation.y = cfg.rotY;
    grp.rotation.z = cfg.tiltZ ?? 0;

    const border = Math.max(0.036, Math.min(0.068, cfg.w * 0.075));
    const depth = 0.042;
    const outerW = cfg.w + border * 2;
    const outerH = cfg.h + border * 2;

    // 1. Dusty wooden backing board
    const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(outerW, outerH, 0.014)), dustyWoodMat);
    back.position.z = 0.007;
    back.castShadow = true;

    // 2. 4 mitered dusty wooden molding rails
    const railTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(outerW, border, depth)), dustyWoodMat);
    railTop.position.set(0, cfg.h * 0.5 + border * 0.5, depth * 0.5);
    const railBot = railTop.clone();
    railBot.position.y = -(cfg.h * 0.5 + border * 0.5);

    const railLeft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(border, cfg.h, depth)), dustyWoodMat);
    railLeft.position.set(-(cfg.w * 0.5 + border * 0.5), 0, depth * 0.5);
    const railRight = railLeft.clone();
    railRight.position.x = cfg.w * 0.5 + border * 0.5;

    // 3. Aged matte border
    const matBoard = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(cfg.w, cfg.h)),
      innerMatBoardMat
    );
    matBoard.position.z = 0.017;

    // 4. Recessed vintage photograph canvas print
    const photoW = cfg.w * 0.84;
    const photoH = cfg.h * 0.84;
    const photoMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(photoW, photoH)),
      asset.mat
    );
    photoMesh.position.z = 0.022;

    // 5. Overlying cracked dusty glass pane
    const glassMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(cfg.w * 0.96, cfg.h * 0.96)),
      glassMat
    );
    glassMesh.position.z = 0.032;

    grp.add(back, railTop, railBot, railLeft, railRight, matBoard, photoMesh, glassMesh);

    if (cfg.plaque) {
      const plaqueMesh = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(Math.min(0.32, cfg.w * 0.45), 0.045, 0.014)),
        mats.tarnishedBrass
      );
      plaqueMesh.position.set(0, -(cfg.h * 0.5 + border + 0.052), 0.014);
      grp.add(plaqueMesh);
    }

    // 6. Invisible raycast hit mesh
    const hit = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(outerW + 0.14, outerH + 0.14, 0.24)),
      trackMat(new THREE.MeshBasicMaterial({ visible: false }))
    );
    hit.position.z = 0.06;
    hit.userData = { interactKind: 'framed_photo', photoId: cfg.id };
    grp.add(hit);
    interactables.push(hit);

    scene.add(grp);
    framedPhotos.push({
      id: cfg.id,
      theme: cfg.theme,
      title: spec.title,
      subtitle: spec.subtitle,
      storyText: spec.storyText,
      dataUrl: asset.dataUrl,
      interactMesh: hit,
    });
  };

  // ======================== DARBAR LIVING ROOM (GROUND FLOOR) ========================
  placeFramedPhoto({
    id: 'photo_living_parents',
    theme: 'parents_family_group',
    x: -11.82,
    y: 1.85,
    z: 7.2,
    rotY: Math.PI / 2,
    w: 0.95,
    h: 1.22,
    crack: 'diagonal',
    plaque: true,
  });
  placeFramedPhoto({
    id: 'photo_living_home',
    theme: 'family_at_home',
    x: -7.2,
    y: 1.72,
    z: 2.18,
    rotY: 0,
    w: 0.62,
    h: 0.78,
    crack: 'corner',
  });
  placeFramedPhoto({
    id: 'photo_living_mother',
    theme: 'child_with_mother',
    x: -2.98,
    y: 1.64,
    z: 3.8,
    rotY: -Math.PI / 2,
    w: 0.36,
    h: 0.46,
    crack: 'corner',
    tiltZ: 0.04,
  });

  // ======================== GRAND STAIRCASE WALLS & UPPER LANDING ========================
  placeFramedPhoto({
    id: 'photo_stair_uniform',
    theme: 'school_uniform',
    x: -2.62,
    y: 2.15,
    z: -5.6,
    rotY: Math.PI / 2,
    w: 0.42,
    h: 0.54,
    crack: 'diagonal',
    tiltZ: -0.05,
  });
  placeFramedPhoto({
    id: 'photo_stair_friends',
    theme: 'school_friends_class',
    x: 2.62,
    y: 2.58,
    z: -6.0,
    rotY: -Math.PI / 2,
    w: 0.54,
    h: 0.68,
    crack: 'corner',
    tiltZ: 0.05,
  });
  placeFramedPhoto({
    id: 'photo_stair_mother',
    theme: 'child_with_mother',
    x: -2.62,
    y: 5.45,
    z: -10.2,
    rotY: Math.PI / 2,
    w: 0.46,
    h: 0.58,
    crack: 'diagonal',
  });
  placeFramedPhoto({
    id: 'photo_stair_landing',
    theme: 'parents_family_group',
    x: 0,
    y: 5.9,
    z: -11.82,
    rotY: 0,
    w: 0.94,
    h: 1.22,
    crack: 'fracture',
    plaque: true,
  });
  placeFramedPhoto({
    id: 'photo_upper_gallery_home',
    theme: 'family_at_home',
    x: 2.62,
    y: 5.72,
    z: -6.5,
    rotY: -Math.PI / 2,
    w: 0.56,
    h: 0.72,
    crack: 'corner',
  });

  // ======================== MASTER BEDROOM (FIRST FLOOR) ========================
  placeFramedPhoto({
    id: 'photo_master_uniform',
    theme: 'school_uniform',
    x: -11.82,
    y: 5.55,
    z: 5.55,
    rotY: Math.PI / 2,
    w: 0.36,
    h: 0.46,
    crack: 'corner',
  });
  placeFramedPhoto({
    id: 'photo_master_mother',
    theme: 'child_with_mother',
    x: -11.82,
    y: 5.52,
    z: 6.45,
    rotY: Math.PI / 2,
    w: 0.4,
    h: 0.5,
    crack: 'corner',
  });
  placeFramedPhoto({
    id: 'photo_master_parents',
    theme: 'parents_family_group',
    x: -11.82,
    y: 5.6,
    z: 7.45,
    rotY: Math.PI / 2,
    w: 0.54,
    h: 0.68,
    crack: 'diagonal',
    plaque: true,
  });
  placeFramedPhoto({
    id: 'photo_master_wedding',
    theme: 'wedding_portrait',
    x: -7.2,
    y: 5.65,
    z: 11.82,
    rotY: Math.PI,
    w: 0.66,
    h: 0.84,
    crack: 'fracture',
    tiltZ: -0.06,
    plaque: true,
  });
  placeFramedPhoto({
    id: 'photo_master_mystery',
    theme: 'hidden_face_mystery',
    x: -2.98,
    y: 5.62,
    z: 9.8,
    rotY: -Math.PI / 2,
    w: 0.44,
    h: 0.56,
    crack: 'fracture',
    tiltZ: 0.04,
  });

  // ======================== GUEST BEDROOM (FIRST FLOOR) ========================
  placeFramedPhoto({
    id: 'photo_guest_uniform',
    theme: 'school_uniform',
    x: 7.2,
    y: 5.65,
    z: 2.18,
    rotY: 0,
    w: 0.42,
    h: 0.54,
    crack: 'diagonal',
  });
  placeFramedPhoto({
    id: 'photo_guest_friends',
    theme: 'school_friends_class',
    x: 11.82,
    y: 5.58,
    z: 6.4,
    rotY: -Math.PI / 2,
    w: 0.56,
    h: 0.72,
    crack: 'corner',
  });
  placeFramedPhoto({
    id: 'photo_guest_home',
    theme: 'family_at_home',
    x: 2.98,
    y: 5.55,
    z: 9.8,
    rotY: Math.PI / 2,
    w: 0.4,
    h: 0.5,
    crack: 'diagonal',
    tiltZ: -0.04,
  });

  // ======================== SECRET FAMILY GALLERY (HIDDEN STUDY ARCHIVE VAULT) ========================
  // Illuminated by a dim flickering brass sconce behind the tilted crimson book doorway
  const gallerySconceLight = new THREE.PointLight(0xf59e0b, 1.35, 9.5, 2.0);
  gallerySconceLight.position.set(14.1, 2.9, -8.5);
  scene.add(gallerySconceLight);

  placeFramedPhoto({
    id: 'photo_gallery_uniform',
    theme: 'school_uniform',
    x: 13.1,
    y: 1.85,
    z: -11.61,
    rotY: 0,
    w: 0.62,
    h: 0.78,
    crack: 'corner',
    plaque: true,
  });
  placeFramedPhoto({
    id: 'photo_gallery_friends',
    theme: 'school_friends_class',
    x: 14.9,
    y: 1.85,
    z: -11.61,
    rotY: 0,
    w: 0.62,
    h: 0.78,
    crack: 'diagonal',
    plaque: true,
  });
  placeFramedPhoto({
    id: 'photo_gallery_mother',
    theme: 'child_with_mother',
    x: 16.01,
    y: 1.85,
    z: -10.25,
    rotY: -Math.PI / 2,
    w: 0.62,
    h: 0.78,
    crack: 'corner',
    plaque: true,
  });
  placeFramedPhoto({
    id: 'photo_gallery_parents',
    theme: 'parents_family_group',
    x: 16.01,
    y: 1.92,
    z: -8.4,
    rotY: -Math.PI / 2,
    w: 0.86,
    h: 1.08,
    crack: 'diagonal',
    plaque: true,
  });
  placeFramedPhoto({
    id: 'photo_gallery_home',
    theme: 'family_at_home',
    x: 16.01,
    y: 1.85,
    z: -6.55,
    rotY: -Math.PI / 2,
    w: 0.62,
    h: 0.78,
    crack: 'diagonal',
    plaque: true,
  });
  placeFramedPhoto({
    id: 'photo_gallery_wedding',
    theme: 'wedding_portrait',
    x: 14.9,
    y: 1.85,
    z: -5.39,
    rotY: Math.PI,
    w: 0.64,
    h: 0.82,
    crack: 'fracture',
    plaque: true,
  });
  placeFramedPhoto({
    id: 'photo_gallery_mystery',
    theme: 'hidden_face_mystery',
    x: 13.1,
    y: 1.88,
    z: -5.39,
    rotY: Math.PI,
    w: 0.74,
    h: 0.94,
    crack: 'fracture',
    tiltZ: -0.03,
    plaque: true,
  });

  return {
    framedPhotos,
    gallerySconceLight,
    disposableGeos,
    disposableMats,
    disposableTexs,
  };
}
