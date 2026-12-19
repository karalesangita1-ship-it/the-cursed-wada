import * as THREE from 'three';
import { MaterialLibrary } from './materials';

export interface EnemyAnimOptions {
  stunned?: boolean;
  stunProgress?: number; // 0 = just stunned, 1 = about to recover
  motionless?: boolean;
  doorPeek?: boolean;
  catchLunge?: boolean;
  humanMorph?: number; // 0 = ghostly Widow, 1 = living human Kaveri
  sittingCry?: boolean;
  lookYaw?: number;
  lookPitch?: number;
}

export interface DecoyShadowRig {
  root: THREE.Group;
  update: (dt: number, opacity: number) => void;
}

export interface FlashbackFamilyRig {
  root: THREE.Group;
  keyLight: THREE.PointLight;
  fillLight: THREE.PointLight;
  update: (dt: number, t: number) => void;
  dispose: () => void;
}

export interface EnemyMeshRig {
  root: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  auraLight: THREE.PointLight;
  updateAnimation: (
    dt: number,
    speed: number,
    chasing: boolean,
    searching: boolean,
    options?: EnemyAnimOptions
  ) => void;
}

export function createEnemyMesh(mats?: MaterialLibrary): EnemyMeshRig {
  const root = new THREE.Group();

  const clothMat = mats?.widowCloth
    ? mats.widowCloth.clone()
    : new THREE.MeshStandardMaterial({
        color: 0x161417,
        roughness: 0.93,
        metalness: 0.03,
        side: THREE.DoubleSide,
      });

  const skinMat = mats?.widowSkin
    ? mats.widowSkin.clone()
    : new THREE.MeshStandardMaterial({
        color: 0xb5afa6,
        roughness: 0.78,
        metalness: 0.04,
        emissive: new THREE.Color(0x141418),
        emissiveIntensity: 0.25,
      });

  const limbSkinMat = new THREE.MeshStandardMaterial({
    color: 0x8f8a82,
    roughness: 0.82,
    metalness: 0.05,
  });

  const ghostClothBase = clothMat.color.clone();
  const humanClothTarget = new THREE.Color(0x742d38);
  const ghostSkinBase = skinMat.color.clone();
  const humanSkinTarget = new THREE.Color(0xc99272);
  const ghostSkinEmissiveBase = skinMat.emissive.clone();
  const humanSkinEmissiveTarget = new THREE.Color(0x1e100a);
  const ghostLimbBase = limbSkinMat.color.clone();
  const humanLimbTarget = new THREE.Color(0xba8264);
  const ghostEyeColor = new THREE.Color(0xffffff);
  const humanEyeColor = new THREE.Color(0x1c1310);
  const ghostEyeEmissive = new THREE.Color(0xeef6ff);
  const humanEyeEmissive = new THREE.Color(0x2a1810);
  const ghostAuraColor = new THREE.Color(0x9fb8d4);
  const humanAuraColor = new THREE.Color(0xfbbf24);

  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x09080a,
    roughness: 0.9,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });

  const glowingWhiteEyeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xeef6ff),
    emissiveIntensity: 4.2,
    roughness: 0.05,
  });

  const darkCavityMat = new THREE.MeshStandardMaterial({
    color: 0x070506,
    roughness: 0.95,
  });

  // Unnaturally long legs (hip pivots at Y = 1.08m)
  const legL = new THREE.Group();
  legL.position.set(-0.14, 1.08, 0);
  const thighL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.038, 0.56, 7), clothMat);
  thighL.position.y = -0.28;
  const shinL = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.022, 0.52, 7), limbSkinMat);
  shinL.position.y = -0.8;
  const footL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.18), limbSkinMat);
  footL.position.set(0, -1.06, 0.05);
  legL.add(thighL, shinL, footL);

  const legR = new THREE.Group();
  legR.position.set(0.14, 1.08, 0);
  legR.add(thighL.clone(), shinL.clone(), footL.clone());

  // Tattered long dark sari lower skirt attached to lower waist
  const lowerSari = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.34, 1.02, 11, 1, true), clothMat);
  lowerSari.position.y = 0.56;
  root.add(lowerSari);

  // Gaunt elongated Torso (~2.25m total figure height)
  const torso = new THREE.Group();
  torso.position.set(0, 1.08, 0);

  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.44, 8), clothMat);
  waist.position.y = 0.22;
  const ribcage = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.13, 0.44, 9), clothMat);
  ribcage.position.y = 0.6;
  ribcage.scale.set(1.05, 1.0, 0.72);
  torso.add(waist, ribcage);

  // Draped torn widow's pallu shawl over left shoulder & tattered back shreds
  const pallu = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.62, 9, 1, true), clothMat);
  pallu.position.set(-0.02, 0.56, -0.02);
  pallu.rotation.z = 0.16;
  torso.add(pallu);

  const shredAngles = [-0.8, -0.4, 0, 0.45, 0.85, 2.5, 3.1, -2.5];
  shredAngles.forEach((ang, idx) => {
    const shred = new THREE.Mesh(
      new THREE.PlaneGeometry(0.11, 0.42 + (idx % 3) * 0.14),
      clothMat
    );
    shred.position.set(Math.sin(ang) * 0.21, 0.15, Math.cos(ang) * 0.17);
    shred.rotation.y = ang;
    shred.rotation.x = 0.12;
    torso.add(shred);
  });

  // Unnaturally long crooked neck
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.83, 0.02);
  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.058, 0.26, 8), limbSkinMat);
  neckMesh.position.y = 0.12;
  neckMesh.rotation.x = 0.16;
  neckPivot.add(neckMesh);
  torso.add(neckPivot);

  // Head: Pale cracked face, sunken jaw, glowing white eyes, long tangled black hair
  const head = new THREE.Group();
  head.position.set(0, 0.24, 0.04);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 14), skinMat);
  cranium.scale.set(0.84, 1.24, 0.96);
  // Textured pale face mask plane slightly proud on front for crisp sunken sockets & rictus crease
  const facePlate = new THREE.Mesh(new THREE.SphereGeometry(0.136, 14, 12, -Math.PI * 0.42, Math.PI * 0.84, 0.35, Math.PI * 0.68), skinMat);
  facePlate.scale.set(0.85, 1.22, 0.98);
  facePlate.rotation.y = -Math.PI / 2;

  // Hollow eye sockets + piercing glowing white eyes
  const socketL = new THREE.Mesh(new THREE.SphereGeometry(0.029, 8, 8), darkCavityMat);
  socketL.scale.set(1.15, 0.85, 0.6);
  socketL.position.set(-0.046, 0.022, 0.112);
  const socketR = socketL.clone();
  socketR.position.x = 0.046;

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), glowingWhiteEyeMat);
  eyeL.position.set(-0.046, 0.024, 0.126);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.046;

  // Disturbing hinged jaw / hollow shriek mouth
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.06), darkCavityMat);
  jaw.position.set(0, -0.072, 0.098);
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), skinMat);
  chin.scale.set(0.95, 0.72, 0.8);
  chin.position.set(0, -0.112, 0.085);

  // Tangled black hair dome + long ragged strands cascading over face & shoulders
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.148, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  hairCap.scale.set(0.9, 1.18, 1.02);
  hairCap.position.set(0, 0.02, -0.01);
  head.add(cranium, facePlate, socketL, socketR, eyeL, eyeR, jaw, chin, hairCap);

  const hairStrands: THREE.Mesh[] = [];
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    // Leave central face gap so glowing white eyes shine through!
    if (Math.abs(Math.sin(angle)) < 0.25 && Math.cos(angle) > 0.7) continue;
    const len = Math.cos(angle) > 0.2 ? 0.34 + (i % 3) * 0.08 : 0.62 + (i % 4) * 0.12;
    const strand = new THREE.Mesh(new THREE.BoxGeometry(0.036, len, 0.018), hairMat);
    strand.position.set(Math.sin(angle) * 0.115, 0.06 - len * 0.45, Math.cos(angle) * 0.115);
    strand.rotation.y = angle;
    strand.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.08;
    head.add(strand);
    hairStrands.push(strand);
  }

  neckPivot.add(head);

  // Helper to create skeletal elongated arm + hand with 5 long crooked fingers
  const buildWidowArm = (side: -1 | 1): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.23, 0.78, 0);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.026, 0.48, 7), clothMat);
    upper.position.y = -0.24;

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.017, 0.48, 7), limbSkinMat);
    forearm.position.set(0, -0.68, 0.08);
    forearm.rotation.x = -0.34;

    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.08, 0.025), limbSkinMat);
    palm.position.set(0, -0.92, 0.17);
    palm.rotation.x = -0.25;

    arm.add(upper, forearm, palm);

    // 5 long crooked fingers
    for (let f = 0; f < 5; f++) {
      const finger = new THREE.Group();
      const spread = (f - 2) * 0.012;
      finger.position.set(spread, -0.96, 0.18 + (f === 2 ? 0.01 : 0));
      const prox = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.0045, 0.11, 5), limbSkinMat);
      prox.position.y = -0.055;
      prox.rotation.x = -0.28 - (f % 2) * 0.15;
      const dist = new THREE.Mesh(new THREE.ConeGeometry(0.0045, 0.09, 5), limbSkinMat);
      dist.position.set(0, -0.135, 0.035);
      dist.rotation.x = Math.PI * 0.78;
      finger.add(prox, dist);
      finger.rotation.z = (f - 2) * -0.11 * side;
      arm.add(finger);
    }
    return arm;
  };

  const armL = buildWidowArm(-1);
  const armR = buildWidowArm(1);
  torso.add(armL, armR);

  root.add(legL, legR, torso);

  // Cold spectral aura around The Widow
  const auraLight = new THREE.PointLight(0x9fb8d4, 0.72, 6.2, 2.0);
  auraLight.position.set(0, 1.9, 0.35);
  root.add(auraLight);

  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
    }
  });

  let animTime = 0;
  let twitchTimer = 1.6;
  let twitchAngle = 0;
  let twitchTilt = 0;

  const updateAnimation = (
    dt: number,
    speed: number,
    chasing: boolean,
    searching: boolean,
    options?: EnemyAnimOptions
  ) => {
    const stunned = !!options?.stunned;
    const motionless = !!options?.motionless;
    const doorPeek = !!options?.doorPeek;
    const catchLunge = !!options?.catchLunge;
    const morph = THREE.MathUtils.clamp(options?.humanMorph ?? 0, 0, 1);
    const sittingCry = !!options?.sittingCry;

    // Apply ghost -> human material & silhouette morph (or cleanly reset at 0)
    clothMat.color.copy(ghostClothBase).lerp(humanClothTarget, morph);
    skinMat.color.copy(ghostSkinBase).lerp(humanSkinTarget, morph);
    skinMat.emissive.copy(ghostSkinEmissiveBase).lerp(humanSkinEmissiveTarget, morph);
    skinMat.emissiveIntensity = THREE.MathUtils.lerp(0.25, 0.04, morph);
    limbSkinMat.color.copy(ghostLimbBase).lerp(humanLimbTarget, morph);
    glowingWhiteEyeMat.color.copy(ghostEyeColor).lerp(humanEyeColor, morph);
    glowingWhiteEyeMat.emissive.copy(ghostEyeEmissive).lerp(humanEyeEmissive, morph);
    glowingWhiteEyeMat.emissiveIntensity = THREE.MathUtils.lerp(4.2, 0.02, morph);
    neckMesh.rotation.x = THREE.MathUtils.lerp(0.16, 0.02, morph);

    if (sittingCry) {
      animTime += dt * 2.2;
      legL.position.y = 0.26;
      legR.position.y = 0.26;
      torso.position.y = 0.26;
      lowerSari.position.y = 0.17;
      lowerSari.scale.set(1.26, 0.42, 1.32);

      legL.rotation.x = -1.32;
      legR.rotation.x = -1.26;
      legL.rotation.z = -0.14;
      legR.rotation.z = 0.14;

      const sobBreath = Math.sin(animTime * 1.45);
      const tremble = Math.sin(animTime * 6.5) * 0.014;
      torso.rotation.x = 0.24 + sobBreath * 0.042;
      torso.rotation.z = tremble;
      armL.rotation.x = -1.14 + sobBreath * 0.03;
      armR.rotation.x = -1.14 + sobBreath * 0.03;
      armL.rotation.z = 0.24;
      armR.rotation.z = -0.24;
      head.rotation.x = (options?.lookPitch ?? 0.28) + sobBreath * 0.045;
      head.rotation.y = options?.lookYaw ?? 0;
      head.rotation.z = tremble * 0.8;
      jaw.scale.y = 0.14;

      auraLight.color.copy(ghostAuraColor).lerp(humanAuraColor, morph);
      auraLight.intensity = 0.62;
      auraLight.position.set(0, 1.15, 0.45);
      for (let i = 0; i < hairStrands.length; i++) {
        hairStrands[i].rotation.x = 0.06 + Math.sin(animTime * 0.8 + i) * 0.015;
      }
      return;
    }

    // Restore upright standing joint offsets whenever not sitting
    legL.position.y = 1.08;
    legR.position.y = 1.08;
    legL.rotation.z = 0;
    legR.rotation.z = 0;
    torso.position.y = 1.08;
    lowerSari.position.y = 0.56;
    lowerSari.scale.set(1, 1, 1);
    auraLight.position.set(0, 1.9, 0.35);

    animTime += dt * (stunned ? 18.0 : speed > 0.2 ? speed * 2.45 : 1.7);

    // Periodic unsettling neck snap timer (suppressed as humanity returns)
    twitchTimer -= dt;
    if (twitchTimer <= 0) {
      twitchTimer = chasing ? 0.55 + Math.random() * 0.7 : 1.8 + Math.random() * 2.8;
      const twitchScale = 1 - morph;
      twitchAngle = (Math.random() - 0.5) * 0.75 * twitchScale;
      twitchTilt =
        (Math.random() > 0.5 ? 1 : -1) * (0.22 + Math.random() * 0.28) * twitchScale;
    } else {
      twitchAngle *= Math.max(0, 1 - dt * 5.5);
      twitchTilt *= Math.max(0, 1 - dt * 4.5);
    }

    if (stunned) {
      const p = options?.stunProgress ?? 0;
      const shakeAmp = Math.max(0.06, (1 - p) * 0.28);
      legL.rotation.x = Math.sin(animTime * 0.9) * 0.14;
      legR.rotation.x = -Math.sin(animTime * 0.9) * 0.14;
      torso.rotation.x = THREE.MathUtils.lerp(0.42, 0.08, p) + Math.sin(animTime * 1.3) * shakeAmp;
      torso.rotation.z = Math.cos(animTime * 1.7) * shakeAmp;
      armL.rotation.x = -0.7 + Math.sin(animTime * 1.9) * 0.45;
      armR.rotation.x = -0.7 - Math.sin(animTime * 1.9) * 0.45;
      armL.rotation.z = -0.38;
      armR.rotation.z = 0.38;
      head.rotation.x = -0.35 + Math.sin(animTime * 2.1) * shakeAmp;
      head.rotation.z = Math.cos(animTime * 2.4) * 0.38;
      jaw.scale.y = 1.65;
      auraLight.color.setHex(0x38bdf8);
      auraLight.intensity = 1.8 + Math.sin(animTime * 3) * 0.9;
      return;
    }

    auraLight.color.copy(chasing ? new THREE.Color(0xdbeafe) : ghostAuraColor).lerp(humanAuraColor, morph);
    const walkAmp = speed > 0.2 ? (chasing ? 0.62 : 0.38) : 0.02;
    legL.rotation.x = motionless ? 0 : Math.sin(animTime) * walkAmp;
    legR.rotation.x = motionless ? 0 : -Math.sin(animTime) * walkAmp;

    if (catchLunge) {
      torso.rotation.x = 0.32;
      torso.rotation.z = 0;
      armL.rotation.x = -1.45;
      armR.rotation.x = -1.45;
      armL.rotation.z = -0.18;
      armR.rotation.z = 0.18;
      head.rotation.x = -0.12;
      head.rotation.y = 0;
      head.rotation.z = 0.18;
      jaw.scale.y = 2.0;
      auraLight.intensity = 2.1;
    } else if (chasing) {
      torso.rotation.x = 0.28 + Math.sin(animTime * 2) * 0.05;
      torso.rotation.z = Math.sin(animTime) * 0.07;
      armL.rotation.x = -1.15 + Math.sin(animTime * 1.4) * 0.38;
      armR.rotation.x = -1.15 - Math.sin(animTime * 1.4) * 0.38;
      armL.rotation.z = -0.15;
      armR.rotation.z = 0.15;
      head.rotation.x = -0.18;
      head.rotation.y = twitchAngle * 0.65;
      head.rotation.z = twitchTilt + Math.sin(animTime * 2.1) * 0.16;
      jaw.scale.y = 1.75;
      auraLight.intensity = 1.55;
    } else if (motionless) {
      // Standing eerie silhouette in dark corridors, or calm reflective stance when humanMorph > 0
      torso.rotation.x = THREE.MathUtils.lerp(0.05, 0.02, morph);
      torso.rotation.z = Math.sin(animTime * 0.4) * 0.015 * (1 - morph * 0.7);
      armL.rotation.x = -0.08 + Math.sin(animTime * 0.5) * 0.03 * (1 - morph * 0.5);
      armR.rotation.x = -0.08 - Math.sin(animTime * 0.5) * 0.03 * (1 - morph * 0.5);
      armL.rotation.z = -0.04;
      armR.rotation.z = 0.04;
      head.rotation.x = options?.lookPitch ?? THREE.MathUtils.lerp(0.08, -0.04, morph);
      head.rotation.y = (options?.lookYaw ?? 0) + twitchAngle * (1 - morph);
      head.rotation.z = twitchTilt * 1.35 * (1 - morph);
      jaw.scale.y = THREE.MathUtils.lerp(1.05, 0.16, morph);
      auraLight.intensity = THREE.MathUtils.lerp(0.85, 0.58, morph);
    } else if (doorPeek || searching) {
      torso.rotation.x = doorPeek ? 0.22 : 0.19;
      torso.rotation.z = doorPeek ? 0.14 : 0;
      armL.rotation.x = -0.48 + Math.sin(animTime * 0.8) * 0.15;
      armR.rotation.x = doorPeek ? -0.82 : -0.52 - Math.sin(animTime * 0.8) * 0.15;
      armL.rotation.z = -0.06;
      armR.rotation.z = 0.06;
      head.rotation.x = 0.05;
      head.rotation.y = Math.sin(animTime * 0.85) * 0.58 + twitchAngle * 0.4;
      head.rotation.z = 0.16 + twitchTilt * 0.5;
      jaw.scale.y = 1.2;
      auraLight.intensity = 1.0;
    } else {
      // Slow unnatural twitching walk (softens into gentle natural stride as morph rises)
      const gFactor = 1 - morph;
      torso.rotation.x = THREE.MathUtils.lerp(0.03, 0.11 + Math.abs(Math.sin(animTime)) * 0.06, gFactor);
      torso.rotation.z = Math.sin(animTime * 0.5) * 0.06 * gFactor;
      armL.rotation.x = -0.14 - Math.sin(animTime) * walkAmp * 0.42;
      armR.rotation.x = -0.14 + Math.sin(animTime) * walkAmp * 0.42;
      armL.rotation.z = -0.05;
      armR.rotation.z = 0.05;
      head.rotation.x = options?.lookPitch ?? 0.04 * gFactor;
      head.rotation.y =
        options?.lookYaw !== undefined
          ? options.lookYaw
          : Math.sin(animTime * 0.35) * 0.2 * gFactor + twitchAngle;
      head.rotation.z = (0.09 + twitchTilt + Math.sin(animTime * 0.5) * 0.08) * gFactor;
      jaw.scale.y = THREE.MathUtils.lerp(1.0, 0.16, morph);
      auraLight.intensity = THREE.MathUtils.lerp(0.72, 0.58, morph);
    }

    // Subtle tangled hair sway
    for (let i = 0; i < hairStrands.length; i++) {
      hairStrands[i].rotation.x =
        0.04 + Math.sin(animTime * 0.9 + i * 0.7) * (chasing ? 0.18 : 0.06) * (1 - morph * 0.7);
    }
  };

  return { root, torso, head, armL, armR, legL, legR, auraLight, updateAnimation };
}

export function createDecoyShadowMesh(): DecoyShadowRig {
  const root = new THREE.Group();
  root.visible = false;

  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x05070c,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const eyeMat = new THREE.MeshBasicMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.85,
  });

  const cloak = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.34, 1.75, 9), shadowMat);
  cloak.position.y = 0.88;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), shadowMat);
  head.scale.set(0.85, 1.2, 0.9);
  head.position.set(0, 1.92, 0);

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), eyeMat);
  eyeL.position.set(-0.045, 1.94, 0.115);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.045;

  root.add(cloak, head, eyeL, eyeR);

  let phase = 0;
  const update = (dt: number, opacity: number) => {
    phase += dt * 3.1;
    shadowMat.opacity = Math.max(0, Math.min(0.78, opacity * 0.78));
    eyeMat.opacity = Math.max(0, Math.min(0.95, opacity * 0.95));
    head.rotation.z = Math.sin(phase) * 0.14;
    cloak.scale.x = 1 + Math.sin(phase * 1.3) * 0.04;
  };

  return { root, update };
}

export function createFlashbackFamilyGroup(): FlashbackFamilyRig {
  const root = new THREE.Group();
  root.visible = false;

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const trackG = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackM = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const skinWarm = trackM(new THREE.MeshStandardMaterial({ color: 0xcd9474, roughness: 0.65 }));
  const hairDark = trackM(new THREE.MeshStandardMaterial({ color: 0x171210, roughness: 0.85 }));
  const ribbonWhite = trackM(new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.6 }));
  const motherSariMat = trackM(new THREE.MeshStandardMaterial({ color: 0xe6c79c, roughness: 0.72 }));
  const motherBorderMat = trackM(new THREE.MeshStandardMaterial({ color: 0x8b2e3b, roughness: 0.68 }));
  const fatherKurtaMat = trackM(new THREE.MeshStandardMaterial({ color: 0xe8dfd0, roughness: 0.76 }));
  const fatherShawlMat = trackM(new THREE.MeshStandardMaterial({ color: 0x6b4b32, roughness: 0.82 }));
  const uniformBlouseMat = trackM(new THREE.MeshStandardMaterial({ color: 0xf3eee6, roughness: 0.7 }));
  const uniformSkirtMat = trackM(new THREE.MeshStandardMaterial({ color: 0x24344d, roughness: 0.78 }));
  const slateMat = trackM(new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.8 }));
  const flowerGoldMat = trackM(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: new THREE.Color(0x92400e),
      emissiveIntensity: 0.35,
      roughness: 0.6,
    })
  );

  // Mother figure
  const mother = new THREE.Group();
  mother.position.set(-0.78, 0, -0.15);
  mother.rotation.y = 0.55;
  const mSkirt = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.18, 0.34, 0.96, 12)), motherSariMat);
  mSkirt.position.y = 0.48;
  const mTorso = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.15, 0.16, 0.52, 10)), motherBorderMat);
  mTorso.position.y = 1.16;
  const mPallu = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.28, 0.46, 0.16)), motherSariMat);
  mPallu.position.set(-0.04, 1.18, 0.04);
  mPallu.rotation.z = 0.25;
  const mHead = new THREE.Mesh(trackG(new THREE.SphereGeometry(0.125, 12, 12)), skinWarm);
  mHead.position.y = 1.56;
  const mBun = new THREE.Mesh(trackG(new THREE.SphereGeometry(0.08, 10, 10)), hairDark);
  mBun.position.set(0, 1.58, -0.1);
  const mArmL = new THREE.Group();
  mArmL.position.set(-0.2, 1.32, 0.02);
  const mArmLMesh = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.04, 0.032, 0.46, 8)), skinWarm);
  mArmLMesh.position.y = -0.22;
  mArmL.add(mArmLMesh);
  const mArmR = new THREE.Group();
  mArmR.position.set(0.2, 1.32, 0.02);
  const mArmRMesh = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.04, 0.032, 0.46, 8)), skinWarm);
  mArmRMesh.position.y = -0.22;
  const marigold = new THREE.Mesh(trackG(new THREE.SphereGeometry(0.075, 8, 8)), flowerGoldMat);
  marigold.position.set(0, -0.45, 0.05);
  mArmR.add(mArmRMesh, marigold);
  mother.add(mSkirt, mTorso, mPallu, mHead, mBun, mArmL, mArmR);

  // Father figure
  const father = new THREE.Group();
  father.position.set(0.76, 0, -0.28);
  father.rotation.y = -0.48;
  const fLegs = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.14, 0.16, 0.85, 10)), fatherKurtaMat);
  fLegs.position.y = 0.425;
  const fTorso = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.19, 0.16, 0.68, 10)), fatherKurtaMat);
  fTorso.position.y = 1.15;
  const fShawl = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.38, 0.44, 0.2)), fatherShawlMat);
  fShawl.position.set(0.03, 1.24, 0);
  const fHead = new THREE.Mesh(trackG(new THREE.SphereGeometry(0.135, 12, 12)), skinWarm);
  fHead.position.y = 1.66;
  const fHair = new THREE.Mesh(trackG(new THREE.SphereGeometry(0.138, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)), hairDark);
  fHair.position.y = 1.68;
  const fArmL = new THREE.Group();
  fArmL.position.set(-0.24, 1.38, 0);
  const fArmLMesh = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.045, 0.035, 0.52, 8)), fatherKurtaMat);
  fArmLMesh.position.y = -0.24;
  fArmL.add(fArmLMesh);
  const fArmR = fArmL.clone();
  fArmR.position.x = 0.24;
  father.add(fLegs, fTorso, fShawl, fHead, fHair, fArmL, fArmR);

  // Young Kaveri in school uniform with braids and slate
  const child = new THREE.Group();
  child.position.set(0.02, 0, 0.25);
  const cLegL = new THREE.Group();
  cLegL.position.set(-0.08, 0.46, 0);
  const cLegLMesh = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.038, 0.03, 0.44, 8)), skinWarm);
  cLegLMesh.position.y = -0.22;
  cLegL.add(cLegLMesh);
  const cLegR = cLegL.clone();
  cLegR.position.x = 0.08;
  const cSkirt = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.12, 0.23, 0.36, 12)), uniformSkirtMat);
  cSkirt.position.y = 0.58;
  const cBlouse = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.11, 0.12, 0.32, 10)), uniformBlouseMat);
  cBlouse.position.y = 0.88;
  const cHead = new THREE.Mesh(trackG(new THREE.SphereGeometry(0.11, 12, 12)), skinWarm);
  cHead.position.y = 1.18;
  const cHairCap = new THREE.Mesh(trackG(new THREE.SphereGeometry(0.115, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58)), hairDark);
  cHairCap.position.y = 1.2;
  const braidL = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.022, 0.016, 0.24, 6)), hairDark);
  braidL.position.set(-0.1, 1.04, -0.02);
  braidL.rotation.z = 0.18;
  const braidR = braidL.clone();
  braidR.position.x = 0.1;
  braidR.rotation.z = -0.18;
  const bowL = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.055, 0.025, 0.025)), ribbonWhite);
  bowL.position.set(-0.12, 0.94, -0.02);
  const bowR = bowL.clone();
  bowR.position.x = 0.12;

  const cArmL = new THREE.Group();
  cArmL.position.set(-0.14, 0.98, 0);
  const cArmLMesh = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.028, 0.022, 0.32, 7)), skinWarm);
  cArmLMesh.position.y = -0.16;
  cArmL.add(cArmLMesh);

  const cArmR = new THREE.Group();
  cArmR.position.set(0.14, 0.98, 0);
  const cArmRMesh = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.028, 0.022, 0.32, 7)), skinWarm);
  cArmRMesh.position.y = -0.16;
  const slate = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.18, 0.22, 0.02)), slateMat);
  slate.position.set(0.04, -0.28, 0.08);
  cArmR.add(cArmRMesh, slate);

  child.add(cLegL, cLegR, cSkirt, cBlouse, cHead, cHairCap, braidL, braidR, bowL, bowR, cArmL, cArmR);

  const keyLight = new THREE.PointLight(0xffcb77, 3.4, 11.5, 1.5);
  keyLight.position.set(0, 2.7, 1.4);
  const fillLight = new THREE.PointLight(0xfef3c7, 1.8, 9.5, 1.6);
  fillLight.position.set(-1.6, 1.8, -1.2);

  root.add(mother, father, child, keyLight, fillLight);

  const update = (_dt: number, t: number) => {
    child.rotation.y = Math.sin(t * 1.15) * 0.65 + t * 0.55;
    child.position.y = Math.abs(Math.sin(t * 4.4)) * 0.08;
    cLegL.rotation.x = Math.sin(t * 4.4) * 0.36;
    cLegR.rotation.x = -Math.sin(t * 4.4) * 0.36;
    cArmL.rotation.z = -0.45 - Math.sin(t * 3.8) * 0.22;
    cArmR.rotation.x = -0.55 + Math.cos(t * 3.2) * 0.14;

    mother.position.y = Math.sin(t * 2.1) * 0.02;
    mArmR.rotation.x = -0.78 + Math.sin(t * 2.6) * 0.14;
    mArmL.rotation.x = -0.42 + Math.cos(t * 2.4) * 0.12;
    mHead.rotation.z = Math.sin(t * 1.6) * 0.06;

    fHead.rotation.x = Math.sin(t * 1.8) * 0.06;
    fArmL.rotation.x = -0.28 + Math.sin(t * 2.2) * 0.08;
    fArmR.rotation.x = -0.28 - Math.sin(t * 2.2) * 0.08;
  };

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
  };

  return { root, keyLight, fillLight, update, dispose };
}
