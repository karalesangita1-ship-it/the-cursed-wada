import * as THREE from 'three';
import { MaterialLibrary } from './materials';
import { EvidenceItemDef, ItemId } from './types';

export interface BoxCollider {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  active: boolean;
}

export interface DoorEntity {
  id: string;
  name: string;
  pivot: THREE.Group;
  collider: BoxCollider;
  openAngle: number;
  closedAngle: number;
  currentAngle: number;
  isOpen: boolean;
  lockedBy: ItemId | null;
  isBarricaded?: boolean;
  lockMesh?: THREE.Object3D;
  interactMesh: THREE.Mesh;
}

export interface DrawerEntity {
  id: string;
  name: string;
  mesh: THREE.Group;
  closedPos: THREE.Vector3;
  slideVec: THREE.Vector3;
  isOpen: boolean;
  progress: number;
  lockedBy?: ItemId | null;
  interactMesh: THREE.Mesh;
}

export interface HideSpotEntity {
  id: string;
  name: string;
  kind: 'bed' | 'wardrobe' | 'furniture';
  hidePos: THREE.Vector3;
  exitPos: THREE.Vector3;
  lookYaw: number;
  doorLeft?: THREE.Group;
  doorRight?: THREE.Group;
  interactMesh: THREE.Mesh;
}

export interface MovablePropEntity {
  id: string;
  name: string;
  group: THREE.Group;
  collider: BoxCollider;
  pushDir: THREE.Vector3;
  moveStep: number;
  maxMoves: number;
  movesDone: number;
  interactMesh: THREE.Mesh;
}

export interface WorldItemEntity {
  uid: string;
  itemId: ItemId;
  mesh: THREE.Group;
  interactMesh: THREE.Mesh;
  collected: boolean;
}

export interface ClueNoteEntity {
  id: string;
  title: string;
  body: string;
  mesh: THREE.Group;
  interactMesh: THREE.Mesh;
}

export interface EvidenceWorldEntity {
  id: string;
  def: EvidenceItemDef;
  mesh: THREE.Group;
  interactMesh: THREE.Mesh;
  collected: boolean;
}

export interface HauntedMirrorEntity {
  id: string;
  name: string;
  frameGroup: THREE.Group;
  mirrorMesh: THREE.Mesh;
  crackMesh: THREE.Mesh;
  apparitionGroup: THREE.Group;
  worldPos: THREE.Vector3;
  normal: THREE.Vector3;
  floorY: number;
  scaredOnce: boolean;
  apparitionTimer: number;
  interactMesh: THREE.Mesh;
}

export interface TelephoneEntity {
  id: string;
  name: string;
  group: THREE.Group;
  ringIndicator: THREE.Mesh;
  worldPos: THREE.Vector3;
  interactMesh: THREE.Mesh;
}

export interface SecretBookshelfEntity {
  pivot: THREE.Group;
  collider: BoxCollider;
  leverBook: THREE.Mesh;
  leverHit: THREE.Mesh;
  shelfHit: THREE.Mesh;
  isOpen: boolean;
  openProgress: number;
}

export interface SpecialInteractable {
  id: string;
  kind:
    | 'fusebox'
    | 'safe'
    | 'main_gate'
    | 'tunnel_grate'
    | 'secret_lever'
    | 'music_box'
    | 'ritual_altar'
    | 'well_pulley'
    | 'well_escape'
    | 'outer_exit_gate'
    | 'underground_escape_door'
    | 'telephone'
    | 'bookshelf_lever'
    | 'mirror'
    | 'generator'
    | 'drain_valve'
    | 'drain_pump'
    | 'cctv_terminal'
    | 'car_escape'
    | 'boat_escape'
    | 'gate_mechanism'
    | 'balcony_jump';
  name: string;
  mesh: THREE.Group;
  interactMesh: THREE.Mesh;
  pos: THREE.Vector3;
}

export interface WellAlligatorRig {
  root: THREE.Group;
  headGroup: THREE.Group;
  lowerJaw: THREE.Group;
  tailGroup: THREE.Group;
  chickenBaitMesh: THREE.Group;
}

export interface WindowEntity {
  id: string;
  name: string;
  shutterL: THREE.Group;
  shutterR: THREE.Group;
  shutterLeafL: THREE.Mesh;
  shutterLeafR: THREE.Mesh;
  glassMesh: THREE.Mesh;
  grillGroup: THREE.Group;
  isShutterOpen: boolean;
  shutterProgress: number;
  glassBroken: boolean;
  isGrillOpen: boolean;
  grillProgress: number;
  canClimb: boolean;
  canJumpOut: boolean;
  collider: BoxCollider;
  sideA: THREE.Vector3;
  sideB: THREE.Vector3;
  worldPos: THREE.Vector3;
  floorY: number;
  rotY: number;
  interactMesh: THREE.Mesh;
}

export interface WallSwitchEntity {
  id: string;
  name: string;
  roomId: string;
  leverMesh: THREE.Mesh;
  isOn: boolean;
  interactMesh: THREE.Mesh;
}

export interface BreakableBottleEntity {
  id: string;
  name: string;
  mesh: THREE.Group;
  vel: THREE.Vector3;
  thrown: boolean;
  broken: boolean;
  floorY: number;
  interactMesh: THREE.Mesh;
}

export function createStunGunMesh(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.42, metalness: 0.35 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3, metalness: 0.4 });
  const copperMat = mats.tarnishedBrass;
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 2.2,
  });

  // Main barrel housing
  const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.068, 0.22), bodyMat);
  barrel.position.set(0, 0.08, -0.02);
  // Blue insulator stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.018, 0.16), accentMat);
  stripe.position.set(0, 0.09, -0.02);
  // Angled pistol grip
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.12, 0.054), bodyMat);
  grip.position.set(0, 0.02, 0.055);
  grip.rotation.x = 0.24;
  // Twin copper stun prongs
  const prongL = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.004, 0.065, 8), copperMat);
  prongL.rotation.x = Math.PI / 2;
  prongL.position.set(-0.016, 0.085, -0.155);
  const prongR = prongL.clone();
  prongR.position.x = 0.016;
  // Status LED on back top
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 8), ledMat);
  led.position.set(0, 0.116, 0.065);

  g.add(barrel, stripe, grip, prongL, prongR, led);
  return g;
}

export function createItemMesh(itemId: ItemId, mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();

  const isKey =
    itemId === 'storage_key' ||
    itemId === 'basement_key' ||
    itemId === 'main_gate_key' ||
    itemId === 'courtyard_key' ||
    itemId === 'temple_key' ||
    itemId === 'well_secret_key' ||
    itemId === 'garage_key' ||
    itemId === 'motorcycle_key' ||
    itemId === 'hospital_key' ||
    itemId === 'car_key' ||
    itemId === 'boat_key';

  if (isKey) {
    const keyColors: Partial<Record<ItemId, number>> = {
      storage_key: 0xb45309,
      courtyard_key: 0xcbd5e1,
      temple_key: 0xf59e0b,
      well_secret_key: 0x38bdf8,
      garage_key: 0xea580c,
      motorcycle_key: 0xfacc15,
      hospital_key: 0xf43f5e,
      car_key: 0xeab308,
      boat_key: 0x2dd4bf,
    };
    const keyMat =
      itemId === 'main_gate_key'
        ? mats.tarnishedBrass
        : itemId === 'basement_key'
        ? mats.rustedIron
        : new THREE.MeshStandardMaterial({
            color: keyColors[itemId] ?? 0xd97706,
            roughness: 0.38,
            metalness: 0.82,
          });

    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 8, 16), keyMat);
    bow.rotation.x = Math.PI / 2;
    bow.position.set(-0.08, 0.02, 0);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.16, 8), keyMat);
    shaft.rotation.z = Math.PI / 2;
    shaft.position.set(0.03, 0.02, 0);
    const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.012, 0.035), keyMat);
    tooth1.position.set(0.09, 0.02, 0.02);
    const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.012, 0.025), keyMat);
    tooth2.position.set(0.065, 0.02, 0.016);
    g.add(bow, shaft, tooth1, tooth2);
  } else if (itemId === 'well_handle' || itemId === 'gate_crank') {
    const matShaft = itemId === 'gate_crank' ? mats.tarnishedBrass : mats.rustedIron;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.24, 8), matShaft);
    shaft.rotation.z = Math.PI / 2;
    shaft.position.y = 0.04;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.14, 0.026), matShaft);
    arm.position.set(0.11, 0.1, 0);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.11, 8), mats.teakWood);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(0.17, 0.16, 0);
    g.add(shaft, arm, grip);
  } else if (itemId === 'gate_gear') {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.032, 12), mats.rustedIron);
    rim.position.y = 0.03;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.05, 8), mats.tarnishedBrass);
    hub.position.y = 0.035;
    g.add(rim, hub);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, 0.045), mats.rustedIron);
      tooth.position.set(Math.cos(a) * 0.12, 0.03, Math.sin(a) * 0.12);
      tooth.rotation.y = -a;
      g.add(tooth);
    }
  } else if (itemId === 'gate_chain') {
    const linkMat = mats.rustedIron;
    for (let i = 0; i < 5; i++) {
      const link = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.011, 6, 12), linkMat);
      link.position.set((i - 2) * 0.048, 0.026 + (i % 2) * 0.012, 0);
      link.rotation.x = i % 2 === 0 ? Math.PI / 2 : Math.PI / 3;
      g.add(link);
    }
  } else if (itemId === 'gate_bolt_pin') {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 8), mats.tarnishedBrass);
    rod.rotation.z = Math.PI / 2;
    rod.position.y = 0.032;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.035, 8), mats.rustedIron);
    collar.rotation.z = Math.PI / 2;
    collar.position.set(-0.09, 0.032, 0);
    g.add(rod, collar);
  } else if (itemId === 'generator_part') {
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.18, 12), mats.tarnishedBrass);
    coil.rotation.z = Math.PI / 2;
    coil.position.y = 0.1;
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.14), mats.rustedIron);
    core.position.y = 0.07;
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.015, 6, 16), mats.teakDark);
    belt.rotation.x = Math.PI / 2;
    belt.position.set(0, 0.02, 0.08);
    g.add(coil, core, belt);
  } else if (itemId === 'valve_wheel') {
    const valveMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.48, metalness: 0.65 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.02, 8, 16), valveMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.04;
    const sp1 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.018, 0.025), valveMat);
    sp1.position.y = 0.04;
    const sp2 = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.018, 0.26), valveMat);
    sp2.position.y = 0.04;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.05, 8), mats.rustedIron);
    hub.position.y = 0.04;
    g.add(ring, sp1, sp2, hub);
  } else if (itemId === 'car_battery') {
    const caseMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.6, metalness: 0.25 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.4 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.16), caseMat);
    box.position.y = 0.09;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.025, 0.17), capMat);
    lid.position.y = 0.18;
    const post1 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.03, 8), mats.tarnishedBrass);
    post1.position.set(-0.07, 0.2, 0.04);
    const post2 = post1.clone();
    post2.position.x = 0.07;
    g.add(box, lid, post1, post2);
  } else if (itemId === 'petrol_can') {
    const redMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.55, metalness: 0.45 });
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.14), redMat);
    tank.position.y = 0.15;
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.04), redMat);
    handle.position.set(-0.02, 0.315, 0);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.08, 8), mats.tarnishedBrass);
    spout.position.set(0.085, 0.32, 0);
    spout.rotation.z = -0.35;
    g.add(tank, handle, spout);
  } else if (itemId === 'repair_kit') {
    const boxMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.48, metalness: 0.5 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.18), boxMat);
    box.position.y = 0.07;
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.02), mats.tarnishedBrass);
    latch.position.set(0, 0.09, 0.095);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.01, 6, 12, Math.PI), mats.rustedIron);
    handle.position.set(0, 0.14, 0);
    g.add(box, latch, handle);
  } else if (itemId === 'stun_gun') {
    const sg = createStunGunMesh(mats);
    sg.rotation.y = Math.PI / 2;
    g.add(sg);
  } else if (itemId === 'stun_battery') {
    const cellMat = new THREE.MeshStandardMaterial({
      color: 0x0369a1,
      roughness: 0.35,
      metalness: 0.45,
      emissive: new THREE.Color(0x0284c7),
      emissiveIntensity: 0.35,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.12, 0.048), cellMat);
    body.position.y = 0.06;
    const termL = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.018, 8), mats.tarnishedBrass);
    termL.position.set(-0.015, 0.128, 0);
    const termR = termL.clone();
    termR.position.x = 0.015;
    g.add(body, termL, termR);
  } else if (itemId === 'fuse_1' || itemId === 'fuse_2' || itemId === 'fuse_3') {
    const capMat = mats.tarnishedBrass;
    const bodyMat = new THREE.MeshStandardMaterial({
      color: itemId === 'fuse_1' ? 0x991b1b : itemId === 'fuse_2' ? 0x075985 : 0xb45309,
      roughness: 0.35,
      metalness: 0.1,
    });
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.14, 12), bodyMat);
    cyl.rotation.z = Math.PI / 2;
    cyl.position.y = 0.035;
    const capL = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.028, 12), capMat);
    capL.rotation.z = Math.PI / 2;
    capL.position.set(-0.065, 0.035, 0);
    const capR = capL.clone();
    capR.position.x = 0.065;
    g.add(cyl, capL, capR);
  } else if (itemId === 'crowbar') {
    const barMat = mats.rustedIron;
    const tipMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.55, metalness: 0.5 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.52, 8), barMat);
    shaft.rotation.z = Math.PI / 2;
    shaft.position.y = 0.025;
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 6, 12, Math.PI * 0.85), tipMat);
    hook.position.set(0.26, 0.025, 0.03);
    hook.rotation.x = Math.PI / 2;
    const chisel = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.014, 0.035), tipMat);
    chisel.position.set(-0.27, 0.025, 0);
    g.add(shaft, hook, chisel);
  } else if (itemId === 'bolt_cutters') {
    const handleMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.65, metalness: 0.1 });
    const jawMat = mats.rustedIron;
    const h1 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.36, 8), handleMat);
    h1.rotation.z = Math.PI / 2;
    h1.rotation.y = 0.18;
    h1.position.set(-0.08, 0.025, 0.045);
    const h2 = h1.clone();
    h2.rotation.y = -0.18;
    h2.position.z = -0.045;
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.028, 0.09), jawMat);
    jaw.position.set(0.15, 0.025, 0);
    g.add(h1, h2, jaw);
  } else if (itemId === 'ritual_talisman') {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.018, 6), mats.tarnishedBrass);
    plate.position.y = 0.012;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.008, 6, 18), mats.yantraMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.024;
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.026, 0),
      new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0x92400e, emissiveIntensity: 0.8, roughness: 0.2, metalness: 0.9 })
    );
    core.position.y = 0.032;
    g.add(plate, ring, core);
  } else if (itemId === 'chicken_piece') {
    const meatMat = new THREE.MeshStandardMaterial({
      color: 0xb93838,
      roughness: 0.42,
      metalness: 0.06,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xd99b82,
      roughness: 0.55,
      metalness: 0.04,
    });
    const boneMat = new THREE.MeshStandardMaterial({
      color: 0xf1ece1,
      roughness: 0.48,
      metalness: 0.02,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), meatMat);
    bulb.scale.set(1.35, 0.72, 0.85);
    bulb.position.set(0.04, 0.052, 0);
    const wrap = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), skinMat);
    wrap.scale.set(1.15, 0.65, 0.78);
    wrap.position.set(0.025, 0.06, 0.01);
    const taper = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.052, 0.11, 10), meatMat);
    taper.rotation.z = Math.PI / 2;
    taper.position.set(-0.04, 0.048, 0);
    const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.016, 0.11, 8), boneMat);
    bone.rotation.z = Math.PI / 2;
    bone.position.set(-0.125, 0.046, 0);
    const knuck1 = new THREE.Mesh(new THREE.SphereGeometry(0.019, 8, 8), boneMat);
    knuck1.position.set(-0.18, 0.048, 0.012);
    const knuck2 = knuck1.clone();
    knuck2.position.z = -0.012;
    g.add(bulb, wrap, taper, bone, knuck1, knuck2);
  } else {
    // Battery
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.034, 0.12, 12),
      new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.4, metalness: 0.3 })
    );
    body.position.y = 0.06;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.022, 12), mats.tarnishedBrass);
    top.position.y = 0.125;
    const nub = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.014, 10), mats.tarnishedBrass);
    nub.position.y = 0.14;
    g.add(body, top, nub);
  }

  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
    }
  });
  return g;
}

export function buildWellAlligator(
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): WellAlligatorRig {
  const root = new THREE.Group();

  const hideMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x263d26,
      roughness: 0.52,
      metalness: 0.08,
    })
  );
  const scaleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x182818,
      roughness: 0.44,
      metalness: 0.14,
    })
  );
  const bellyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c694a,
      roughness: 0.68,
    })
  );
  const eyeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: new THREE.Color(0xd97706),
      emissiveIntensity: 1.4,
      roughness: 0.2,
    })
  );
  const toothMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf3f0e6,
      roughness: 0.35,
    })
  );

  // Armored body & curved belly
  const torso = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.18, 0.68)), hideMat);
  torso.position.set(0, 0.02, -0.05);
  const belly = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.07, 0.64)), bellyMat);
  belly.position.set(0, -0.06, -0.05);
  root.add(torso, belly);

  // Dorsal osteoderm scute ridge plates
  const scuteGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.055, 0.09));
  for (let i = 0; i < 5; i++) {
    const scL = new THREE.Mesh(scuteGeo, scaleMat);
    scL.position.set(-0.08, 0.125, 0.18 - i * 0.13);
    const scR = new THREE.Mesh(scuteGeo, scaleMat);
    scR.position.set(0.08, 0.125, 0.18 - i * 0.13);
    root.add(scL, scR);
  }

  // Splayed reptilian legs (4)
  const limbGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.07, 0.11));
  [
    [-0.24, -0.03, 0.16, 0.25],
    [0.24, -0.03, 0.16, -0.25],
    [-0.24, -0.03, -0.24, 0.3],
    [0.24, -0.03, -0.24, -0.3],
  ].forEach(([lx, ly, lz, ry]) => {
    const leg = new THREE.Mesh(limbGeo, hideMat);
    leg.position.set(lx, ly, lz);
    leg.rotation.y = ry;
    root.add(leg);
  });

  // Articulated segmented tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.02, -0.39);
  const tail1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.13, 0.32)), hideMat);
  tail1.position.set(0, 0, -0.14);
  const tail2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.09, 0.34)), scaleMat);
  tail2.position.set(0.06, 0, -0.4);
  tail2.rotation.y = 0.28;
  tailGroup.add(tail1, tail2);
  root.add(tailGroup);

  // Head + Upper Snout + Amber Eyes + Teeth
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.06, 0.29);
  headGroup.rotation.x = -0.26; // Slightly angled up toward the well rim!

  const cranium = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.13, 0.22)), hideMat);
  cranium.position.set(0, 0.02, 0.08);
  const upperSnout = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.085, 0.36)), hideMat);
  upperSnout.position.set(0, 0.005, 0.32);
  const snoutTip = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.11, 0.08, 8)), hideMat);
  snoutTip.position.set(0, 0.005, 0.5);

  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.032, 8, 8));
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.11, 0.095, 0.11);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.11, 0.095, 0.11);
  headGroup.add(cranium, upperSnout, snoutTip, eyeL, eyeR);

  // Upper jagged teeth
  const toothGeo = trackGeo(new THREE.ConeGeometry(0.012, 0.038, 5));
  for (let i = 0; i < 4; i++) {
    const tz = 0.22 + i * 0.075;
    const tL = new THREE.Mesh(toothGeo, toothMat);
    tL.rotation.x = Math.PI;
    tL.position.set(-0.095, -0.045, tz);
    const tR = new THREE.Mesh(toothGeo, toothMat);
    tR.rotation.x = Math.PI;
    tR.position.set(0.095, -0.045, tz);
    headGroup.add(tL, tR);
  }

  // Articulated Lower Jaw + Teeth + Hidden Chicken Bait inside jaws
  const lowerJaw = new THREE.Group();
  lowerJaw.position.set(0, -0.035, 0.06);
  const jawBone = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.21, 0.055, 0.46)), bellyMat);
  jawBone.position.set(0, -0.015, 0.23);
  lowerJaw.add(jawBone);
  for (let i = 0; i < 4; i++) {
    const tz = 0.16 + i * 0.075;
    const bL = new THREE.Mesh(toothGeo, toothMat);
    bL.position.set(-0.088, 0.02, tz);
    const bR = new THREE.Mesh(toothGeo, toothMat);
    bR.position.set(0.088, 0.02, tz);
    lowerJaw.add(bL, bR);
  }

  // Chicken bait mesh inside jaws (shown during feeding animation)
  const chickenBaitMesh = new THREE.Group();
  chickenBaitMesh.position.set(0, 0.02, 0.34);
  const baitMeatMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb93838, roughness: 0.45 }));
  const baitBoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.48 }));
  const baitMeat = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 8, 8)), baitMeatMat);
  baitMeat.scale.set(1.2, 0.8, 0.9);
  const baitBone = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 6)), baitBoneMat);
  baitBone.rotation.z = Math.PI / 2;
  baitBone.position.x = -0.08;
  chickenBaitMesh.add(baitMeat, baitBone);
  chickenBaitMesh.visible = false;
  lowerJaw.add(chickenBaitMesh);

  headGroup.add(lowerJaw);
  root.add(headGroup);

  return {
    root,
    headGroup,
    lowerJaw,
    tailGroup,
    chickenBaitMesh,
  };
}

export function buildHingedDoor(
  id: string,
  name: string,
  x: number,
  y: number,
  z: number,
  axis: 'x' | 'z',
  openDir: 1 | -1,
  lockedBy: ItemId | null,
  mats: MaterialLibrary,
  isBarricaded = false
): { root: THREE.Group; door: DoorEntity } {
  const root = new THREE.Group();
  root.position.set(x, y, z);

  // Frame posts
  const frameDepth = 0.34;
  const doorWidth = 1.54;
  const doorHeight = 2.55;

  const pivot = new THREE.Group();
  // Hinge offset to one side of 1.6m gap
  if (axis === 'z') {
    pivot.position.set(0, 0, -0.77);
  } else {
    pivot.position.set(-0.77, 0, 0);
  }
  root.add(pivot);

  const leaf = new THREE.Mesh(
    new THREE.BoxGeometry(axis === 'z' ? 0.09 : doorWidth, doorHeight, axis === 'z' ? doorWidth : 0.09),
    mats.teakDark
  );
  leaf.position.set(
    axis === 'z' ? 0 : doorWidth / 2,
    doorHeight / 2,
    axis === 'z' ? doorWidth / 2 : 0
  );
  leaf.castShadow = true;
  leaf.receiveShadow = true;
  pivot.add(leaf);

  // Carved panel inset + brass handle
  const panel = new THREE.Mesh(
    new THREE.BoxGeometry(axis === 'z' ? 0.12 : 1.05, 1.85, axis === 'z' ? 1.05 : 0.12),
    mats.teakWood
  );
  panel.position.copy(leaf.position);
  pivot.add(panel);

  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), mats.tarnishedBrass);
  knob.position.set(
    axis === 'z' ? 0.08 : doorWidth - 0.2,
    1.12,
    axis === 'z' ? doorWidth - 0.2 : 0.08
  );
  const knobBack = knob.clone();
  if (axis === 'z') knobBack.position.x = -0.08;
  else knobBack.position.z = -0.08;
  pivot.add(knob, knobBack);

  let lockMesh: THREE.Object3D | undefined;
  if (lockedBy) {
    if (isBarricaded) {
      const plankGrp = new THREE.Group();
      for (let i = 0; i < 2; i++) {
        const plank = new THREE.Mesh(
          new THREE.BoxGeometry(axis === 'z' ? 0.14 : 1.5, 0.16, axis === 'z' ? 1.5 : 0.14),
          mats.teakWood
        );
        plank.position.set(axis === 'z' ? 0 : doorWidth / 2, 1.1 + i * 0.55, axis === 'z' ? doorWidth / 2 : 0);
        plank.rotation.x = i === 0 ? 0.14 : -0.16;
        plankGrp.add(plank);
      }
      pivot.add(plankGrp);
      lockMesh = plankGrp;
    } else {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.14), mats.tarnishedBrass);
      pad.position.set(axis === 'z' ? 0.09 : doorWidth - 0.25, 0.96, axis === 'z' ? doorWidth - 0.25 : 0.09);
      pivot.add(pad);
      lockMesh = pad;
    }
  }

  // Invisible hit proxy slightly thicker for effortless raycast targeting on mobile
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(axis === 'z' ? frameDepth : doorWidth, doorHeight, axis === 'z' ? doorWidth : frameDepth),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.copy(leaf.position);
  pivot.add(hitProxy);

  const collider: BoxCollider = {
    id: `col_${id}`,
    minX: axis === 'z' ? x - 0.14 : x - 0.8,
    maxX: axis === 'z' ? x + 0.14 : x + 0.8,
    minY: y,
    maxY: y + doorHeight,
    minZ: axis === 'z' ? z - 0.8 : z - 0.14,
    maxZ: axis === 'z' ? z + 0.8 : z + 0.14,
    active: true,
  };

  return {
    root,
    door: {
      id,
      name,
      pivot,
      collider,
      openAngle: openDir * (Math.PI * 0.48),
      closedAngle: 0,
      currentAngle: 0,
      isOpen: false,
      lockedBy,
      isBarricaded,
      lockMesh,
      interactMesh: hitProxy,
    },
  };
}

export function buildFourPosterBed(
  id: string,
  name: string,
  x: number,
  y: number,
  z: number,
  rotY: number,
  mats: MaterialLibrary
): { group: THREE.Group; collider: BoxCollider; hideSpot: HideSpotEntity } {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  // Frame (elevated 0.62m so player can realistically crawl underneath!)
  const bedW = 2.0;
  const bedL = 2.4;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(bedW, 0.16, bedL), mats.teakDark);
  frame.position.y = 0.64;
  frame.castShadow = true;
  frame.receiveShadow = true;
  group.add(frame);

  // 4 Tall Carved Posts
  const postGeo = new THREE.CylinderGeometry(0.06, 0.07, 2.2, 10);
  const corners = [
    [-bedW / 2 + 0.08, -bedL / 2 + 0.08],
    [bedW / 2 - 0.08, -bedL / 2 + 0.08],
    [-bedW / 2 + 0.08, bedL / 2 - 0.08],
    [bedW / 2 - 0.08, bedL / 2 - 0.08],
  ];
  corners.forEach(([cx, cz]) => {
    const post = new THREE.Mesh(postGeo, mats.teakWood);
    post.position.set(cx, 1.1, cz);
    post.castShadow = true;
    group.add(post);
  });

  // Headboard
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(bedW - 0.1, 0.9, 0.08), mats.teakDark);
  headboard.position.set(0, 1.12, -bedL / 2 + 0.08);
  group.add(headboard);

  // Mattress & Crimson Blanket
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(bedW - 0.14, 0.22, bedL - 0.16), mats.mattressCloth);
  mattress.position.y = 0.82;
  group.add(mattress);

  const blanket = new THREE.Mesh(new THREE.BoxGeometry(bedW - 0.08, 0.08, bedL * 0.62), mats.crimsonFabric);
  blanket.position.set(0, 0.94, bedL * 0.16);
  group.add(blanket);

  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.42), mats.mattressCloth);
  pillow.position.set(0, 0.98, -bedL / 2 + 0.42);
  group.add(pillow);

  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(bedW + 0.3, 1.3, bedL + 0.3),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = 0.65;
  group.add(hit);

  // World-space collider & hide/exit vectors
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  const rx = Math.abs(bedW * cos) + Math.abs(bedL * sin);
  const rz = Math.abs(bedW * sin) + Math.abs(bedL * cos);

  const sideLocal = new THREE.Vector3(bedW / 2 + 0.72, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
  const exitPos = new THREE.Vector3(x + sideLocal.x, y, z + sideLocal.z);

  return {
    group,
    collider: {
      id: `col_${id}`,
      minX: x - rx / 2,
      maxX: x + rx / 2,
      minY: y,
      maxY: y + 2.2,
      minZ: z - rz / 2,
      maxZ: z + rz / 2,
      active: true,
    },
    hideSpot: {
      id,
      name,
      kind: 'bed',
      hidePos: new THREE.Vector3(x, y + 0.35, z),
      exitPos,
      lookYaw: rotY + Math.PI / 2,
      interactMesh: hit,
    },
  };
}

export function buildWardrobe(
  id: string,
  name: string,
  x: number,
  y: number,
  z: number,
  rotY: number,
  mats: MaterialLibrary
): { group: THREE.Group; collider: BoxCollider; hideSpot: HideSpotEntity } {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  const w = 1.45;
  const h = 2.4;
  const d = 0.92;

  const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), mats.teakDark);
  back.position.set(0, h / 2, -d / 2 + 0.04);
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.08, h, d), mats.teakDark);
  sideL.position.set(-w / 2 + 0.04, h / 2, 0);
  const sideR = sideL.clone();
  sideR.position.x = w / 2 - 0.04;
  const top = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.1, d + 0.08), mats.teakWood);
  top.position.set(0, h + 0.03, 0);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), mats.teakWood);
  floor.position.set(0, 0.04, 0);

  // Slatted front doors
  const doorL = new THREE.Group();
  doorL.position.set(-w / 2 + 0.06, 0.08, d / 2 - 0.03);
  const leafL = new THREE.Mesh(new THREE.BoxGeometry(w / 2 - 0.08, h - 0.16, 0.06), mats.teakWood);
  leafL.position.set((w / 2 - 0.08) / 2, (h - 0.16) / 2, 0);
  doorL.add(leafL);

  const doorR = new THREE.Group();
  doorR.position.set(w / 2 - 0.06, 0.08, d / 2 - 0.03);
  const leafR = new THREE.Mesh(new THREE.BoxGeometry(w / 2 - 0.08, h - 0.16, 0.06), mats.teakWood);
  leafR.position.set(-(w / 2 - 0.08) / 2, (h - 0.16) / 2, 0);
  doorR.add(leafR);

  group.add(back, sideL, sideR, top, floor, doorL, doorR);
  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  const hit = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, h, d + 0.2), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = h / 2;
  group.add(hit);

  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  const rx = Math.abs(w * cos) + Math.abs(d * sin);
  const rz = Math.abs(w * sin) + Math.abs(d * cos);

  const frontVec = new THREE.Vector3(0, 0, d / 2 + 0.72).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
  const exitPos = new THREE.Vector3(x + frontVec.x, y, z + frontVec.z);

  return {
    group,
    collider: {
      id: `col_${id}`,
      minX: x - rx / 2,
      maxX: x + rx / 2,
      minY: y,
      maxY: y + h,
      minZ: z - rz / 2,
      maxZ: z + rz / 2,
      active: true,
    },
    hideSpot: {
      id,
      name,
      kind: 'wardrobe',
      hidePos: new THREE.Vector3(x, y, z),
      exitPos,
      lookYaw: rotY,
      doorLeft: doorL,
      doorRight: doorR,
      interactMesh: hit,
    },
  };
}

export function buildCupboardWithDrawer(
  drawerId: string,
  drawerName: string,
  x: number,
  y: number,
  z: number,
  rotY: number,
  mats: MaterialLibrary
): {
  group: THREE.Group;
  drawer: DrawerEntity;
  collider: BoxCollider;
  itemAnchor: THREE.Vector3;
} {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.0, 0.72), mats.teakDark);
  body.position.y = 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const top = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.08, 0.78), mats.teakWood);
  top.position.y = 1.02;
  group.add(top);

  // Sliding top drawer
  const drawerGrp = new THREE.Group();
  const closedPos = new THREE.Vector3(0, 0.76, 0.04);
  drawerGrp.position.copy(closedPos);

  const tray = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.2, 0.64), mats.teakWood);
  const front = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.24, 0.06), mats.teakDark);
  front.position.z = 0.34;
  const pull = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 8), mats.tarnishedBrass);
  pull.rotation.z = Math.PI / 2;
  pull.position.z = 0.39;
  drawerGrp.add(tray, front, pull);
  group.add(drawerGrp);

  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.34, 0.75), new THREE.MeshBasicMaterial({ visible: false }));
  drawerGrp.add(hit);

  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  const rx = Math.abs(1.35 * cos) + Math.abs(0.76 * sin);
  const rz = Math.abs(1.35 * sin) + Math.abs(0.76 * cos);

  // Local item spot inside drawer
  const itemAnchor = new THREE.Vector3(0, 0.04, 0.12);

  return {
    group,
    drawer: {
      id: drawerId,
      name: drawerName,
      mesh: drawerGrp,
      closedPos,
      slideVec: new THREE.Vector3(0, 0, 0.48),
      isOpen: false,
      progress: 0,
      interactMesh: hit,
    },
    collider: {
      id: `col_${drawerId}`,
      minX: x - rx / 2,
      maxX: x + rx / 2,
      minY: y,
      maxY: y + 1.06,
      minZ: z - rz / 2,
      maxZ: z + rz / 2,
      active: true,
    },
    itemAnchor,
  };
}

export function buildGrandfatherClock(x: number, y: number, z: number, rotY: number, mats: MaterialLibrary): { group: THREE.Group; pendulum: THREE.Group; collider: BoxCollider } {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.55, 0.48), mats.teakDark);
  base.position.y = 0.275;
  const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.35, 0.38), mats.teakWood);
  trunk.position.y = 1.22;
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.44), mats.teakDark);
  hood.position.y = 2.15;
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 16), mats.tarnishedBrass);
  dial.rotation.x = Math.PI / 2;
  dial.position.set(0, 2.15, 0.22);

  const pendulum = new THREE.Group();
  pendulum.position.set(0, 1.75, 0.2);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.72, 6), mats.tarnishedBrass);
  rod.position.y = -0.36;
  const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 12), mats.tarnishedBrass);
  bob.rotation.x = Math.PI / 2;
  bob.position.y = -0.72;
  pendulum.add(rod, bob);

  group.add(base, trunk, hood, dial, pendulum);
  return {
    group,
    pendulum,
    collider: {
      id: 'col_clock',
      minX: x - 0.42,
      maxX: x + 0.42,
      minY: y,
      maxY: y + 2.5,
      minZ: z - 0.42,
      maxZ: z + 0.42,
      active: true,
    },
  };
}

export function buildPushableCrate(
  id: string,
  name: string,
  x: number,
  y: number,
  z: number,
  pushDir: THREE.Vector3,
  mats: MaterialLibrary
): MovablePropEntity {
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const box = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 1.05), mats.teakWood);
  box.position.y = 0.525;
  box.castShadow = true;
  box.receiveShadow = true;
  const brace1 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 1.1), mats.teakDark);
  brace1.position.y = 0.12;
  const brace2 = brace1.clone();
  brace2.position.y = 0.93;
  group.add(box, brace1, brace2);

  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.15, 1.18), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.55;
  group.add(hit);

  return {
    id,
    name,
    group,
    collider: {
      id: `col_${id}`,
      minX: x - 0.55,
      maxX: x + 0.55,
      minY: y,
      maxY: y + 1.1,
      minZ: z - 0.55,
      maxZ: z + 0.55,
      active: true,
    },
    pushDir,
    moveStep: 1.25,
    maxMoves: 1,
    movesDone: 0,
    interactMesh: hit,
  };
}

export function buildClueNote(id: string, title: string, body: string, x: number, y: number, z: number, rotY: number): ClueNoteEntity {
  const mesh = new THREE.Group();
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotY;

  const paper = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.012, 0.42),
    new THREE.MeshStandardMaterial({ color: 0xd6c7a9, roughness: 0.88 })
  );
  paper.position.y = 0.008;
  const ink = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.014, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x3f2318, roughness: 0.9 })
  );
  ink.position.y = 0.009;
  mesh.add(paper, ink);

  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.2, 0.52), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.08;
  mesh.add(hit);

  return { id, title, body, mesh, interactMesh: hit };
}

export function buildFuseBox(x: number, y: number, z: number, rotY: number, mats: MaterialLibrary): SpecialInteractable {
  const mesh = new THREE.Group();
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotY;

  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.15, 0.28), mats.rustedIron);
  cabinet.position.y = 1.45;
  const doorRim = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.02, 0.04), mats.teakDark);
  doorRim.position.set(0, 1.45, 0.14);

  const warnLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.6 })
  );
  warnLight.name = 'fusebox_indicator';
  warnLight.position.set(0.26, 1.85, 0.18);

  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.35, 0.55), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(0, 1.45, 0.2);
  mesh.add(cabinet, doorRim, warnLight, hit);

  return {
    id: 'main_fusebox',
    kind: 'fusebox',
    name: 'Main Electrical Panel',
    mesh,
    interactMesh: hit,
    pos: new THREE.Vector3(x, y, z),
  };
}

export function buildHidingScreen(
  id: string,
  name: string,
  x: number,
  y: number,
  z: number,
  rotY: number,
  mats: MaterialLibrary
): { group: THREE.Group; collider: BoxCollider; hideSpot: HideSpotEntity } {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  const w = 1.55;
  const h = 2.05;
  const panelT = 0.08;

  // Center & angled wing screens forming a carved wooden privacy alcove
  const centerPanel = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, h, panelT), mats.teakDark);
  centerPanel.position.set(0, h / 2, 0.26);

  const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.46, h, panelT), mats.teakWood);
  wingL.position.set(-w * 0.41, h / 2, 0.12);
  wingL.rotation.y = 0.62;

  const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.46, h, panelT), mats.teakWood);
  wingR.position.set(w * 0.41, h / 2, 0.12);
  wingR.rotation.y = -0.62;

  const trim = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, h - 0.3, 0.1), mats.crimsonFabric);
  trim.position.set(0, h / 2, 0.26);

  group.add(centerPanel, wingL, wingR, trim);
  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  const hit = new THREE.Mesh(new THREE.BoxGeometry(w + 0.15, h, 0.85), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(0, h / 2, 0.12);
  group.add(hit);

  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  const rx = Math.abs(w * cos) + Math.abs(0.35 * sin);
  const rz = Math.abs(w * sin) + Math.abs(0.35 * cos);

  const behindVec = new THREE.Vector3(0, 0, -0.45).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
  const frontVec = new THREE.Vector3(0, 0, 1.05).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);

  return {
    group,
    collider: {
      id: `col_${id}`,
      minX: x - rx / 2,
      maxX: x + rx / 2,
      minY: y,
      maxY: y + h,
      minZ: z - rz / 2,
      maxZ: z + rz / 2,
      active: true,
    },
    hideSpot: {
      id,
      name,
      kind: 'furniture',
      hidePos: new THREE.Vector3(x + behindVec.x, y, z + behindVec.z),
      exitPos: new THREE.Vector3(x + frontVec.x, y, z + frontVec.z),
      lookYaw: rotY,
      interactMesh: hit,
    },
  };
}

export function buildLowClearanceBeam(
  id: string,
  x: number,
  floorY: number,
  z: number,
  w: number,
  d: number,
  isMetal: boolean,
  mats: MaterialLibrary
): { group: THREE.Group; collider: BoxCollider } {
  const group = new THREE.Group();
  const clearHeight = 1.16;
  const beamThick = 0.56;
  const mat = isMetal ? mats.rustedIron : mats.teakDark;

  const beam = new THREE.Mesh(new THREE.BoxGeometry(w, beamThick, d), mat);
  beam.position.set(x, floorY + clearHeight + beamThick / 2, z);
  beam.castShadow = true;
  beam.receiveShadow = true;
  group.add(beam);

  return {
    group,
    collider: {
      id,
      minX: x - w / 2,
      maxX: x + w / 2,
      minY: floorY + clearHeight,
      maxY: floorY + clearHeight + beamThick + 0.5,
      minZ: z - d / 2,
      maxZ: z + d / 2,
      active: true,
    },
  };
}

export function buildBrassSafe(x: number, y: number, z: number, rotY: number, mats: MaterialLibrary): SpecialInteractable {
  const mesh = new THREE.Group();
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotY;

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.96, 0.72), mats.rustedIron);
  box.position.y = 0.48;
  box.castShadow = true;
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 16), mats.tarnishedBrass);
  dial.rotation.x = Math.PI / 2;
  dial.position.set(0, 0.55, 0.38);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 8, 14), mats.tarnishedBrass);
  handle.position.set(0.24, 0.46, 0.38);
  mesh.add(box, dial, handle);

  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.1, 0.9), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.5;
  mesh.add(hit);

  return {
    id: 'brass_safe',
    kind: 'safe',
    name: '3-Dial Brass Safe',
    mesh,
    interactMesh: hit,
    pos: new THREE.Vector3(x, y, z),
  };
}

export function buildMainExitGate(x: number, y: number, z: number, mats: MaterialLibrary): SpecialInteractable {
  const mesh = new THREE.Group();
  mesh.position.set(x, y, z);

  const doorL = new THREE.Mesh(new THREE.BoxGeometry(1.16, 2.7, 0.18), mats.teakDark);
  doorL.position.set(-0.6, 1.35, 0);
  const doorR = doorL.clone();
  doorR.position.x = 0.6;

  // Heavy chains & 3 locks
  const chain = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.24), mats.rustedIron);
  chain.position.set(0, 1.25, -0.05);
  const padlock = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.18), mats.tarnishedBrass);
  padlock.name = 'gate_padlock';
  padlock.position.set(-0.35, 1.22, -0.16);
  const talismanPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 6), mats.yantraMat);
  talismanPlate.name = 'gate_talisman';
  talismanPlate.rotation.x = Math.PI / 2;
  talismanPlate.position.set(0.35, 1.22, -0.14);
  const magLock = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.14, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 1.5 })
  );
  magLock.name = 'gate_maglock';
  magLock.position.set(0, 2.35, -0.12);

  const hit = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.75, 0.6), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(0, 1.35, -0.15);

  mesh.add(doorL, doorR, chain, padlock, talismanPlate, magLock, hit);

  return {
    id: 'main_gate',
    kind: 'main_gate',
    name: 'Main Haveli Exit Gate',
    mesh,
    interactMesh: hit,
    pos: new THREE.Vector3(x, y, z),
  };
}

export function buildTunnelGrate(x: number, y: number, z: number, mats: MaterialLibrary): SpecialInteractable {
  const mesh = new THREE.Group();
  mesh.position.set(x, y, z);

  for (let i = -3; i <= 3; i++) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.65, 8), mats.rustedIron);
    bar.position.set(i * 0.23, 1.35, 0);
    mesh.add(bar);
  }
  const cross = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.08), mats.rustedIron);
  cross.position.set(0, 1.2, 0);
  const chain = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.14), mats.tarnishedBrass);
  chain.position.set(0, 1.2, -0.05);

  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.65, 2.6, 0.45), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(0, 1.3, -0.1);
  mesh.add(cross, chain, hit);

  return {
    id: 'tunnel_grate',
    kind: 'tunnel_grate',
    name: 'Underground Sewer Grate',
    mesh,
    interactMesh: hit,
    pos: new THREE.Vector3(x, y, z),
  };
}

export function buildShutteredWindow(
  id: string,
  name: string,
  x: number,
  y: number,
  z: number,
  rotY: number,
  mats: MaterialLibrary,
  opts: { canClimb?: boolean; canJumpOut?: boolean; jumpDropY?: number } = {}
): { group: THREE.Group; windowEntity: WindowEntity } {
  const canClimb = opts.canClimb ?? false;
  const canJumpOut = opts.canJumpOut ?? false;

  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  // Carved Teak Window Frame & Stone Sill
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.12, 0.34), mats.teakDark);
  frameTop.position.y = 2.24;
  const frameBot = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.12, 0.38), mats.teakDark);
  frameBot.position.y = 0.85;
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.4, 0.34), mats.teakDark);
  frameL.position.set(-0.72, 1.55, 0);
  const frameR = frameL.clone();
  frameR.position.x = 0.72;

  // Breakable Glass Pane (interior recess)
  const glassMesh = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 0.03), mats.windowGlass);
  glassMesh.position.set(0, 1.55, 0.05);

  // Forged Iron Grill (hinged latch on climbable/jumpable windows; welded bars on fixed windows)
  const grillGroup = new THREE.Group();
  grillGroup.position.set(-0.62, 1.55, -0.02);
  const barTop = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.035, 0.035), mats.rustedIron);
  barTop.position.set(0.62, 0.6, 0);
  const barBot = barTop.clone();
  barBot.position.y = -0.6;
  const barMid = barTop.clone();
  barMid.position.y = 0;
  grillGroup.add(barTop, barBot, barMid);

  const barCount = canClimb || canJumpOut ? 4 : 5;
  for (let i = 0; i < barCount; i++) {
    const vBar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.24, 6), mats.rustedIron);
    vBar.position.set(0.1 + (i * 1.04) / Math.max(1, barCount - 1), 0, 0);
    grillGroup.add(vBar);
  }
  if (canClimb || canJumpOut) {
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.06), mats.tarnishedBrass);
    latch.position.set(1.2, -0.05, 0.03);
    grillGroup.add(latch);
  }

  // Two Hinged Wooden Louvered Shutters on Exterior Facade (z = -0.14, swing outward)
  const shutterL = new THREE.Group();
  shutterL.position.set(-0.65, 1.55, -0.14);
  const leafL = new THREE.Mesh(new THREE.BoxGeometry(0.64, 1.32, 0.05), mats.teakWood);
  leafL.position.x = 0.32;
  shutterL.add(leafL);

  const shutterR = new THREE.Group();
  shutterR.position.set(0.65, 1.55, -0.14);
  const leafR = new THREE.Mesh(new THREE.BoxGeometry(0.64, 1.32, 0.05), mats.teakWood);
  leafR.position.x = -0.32;
  shutterR.add(leafR);

  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.55, 0.6), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(0, 1.55, 0);

  group.add(frameTop, frameBot, frameL, frameR, glassMesh, grillGroup, shutterL, shutterR, hit);

  // World-space collider across the carved wall gap (prevents walking straight through closed window)
  const absCos = Math.abs(Math.cos(rotY));
  const halfX = absCos > 0.5 ? 0.75 : 0.18;
  const halfZ = absCos > 0.5 ? 0.18 : 0.75;
  const collider: BoxCollider = {
    id: `col_${id}`,
    minX: x - halfX,
    maxX: x + halfX,
    minY: y + 0.85,
    maxY: y + 2.35,
    minZ: z - halfZ,
    maxZ: z + halfZ,
    active: true,
  };

  const forwardIn = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
  const sideA = new THREE.Vector3(x + forwardIn.x * 1.15, y, z + forwardIn.z * 1.15);
  const dropY = opts.jumpDropY !== undefined ? opts.jumpDropY : y;
  const sideB = new THREE.Vector3(
    x - forwardIn.x * (canJumpOut ? 1.55 : 1.15),
    dropY,
    z - forwardIn.z * (canJumpOut ? 1.55 : 1.15)
  );

  return {
    group,
    windowEntity: {
      id,
      name,
      shutterL,
      shutterR,
      shutterLeafL: leafL,
      shutterLeafR: leafR,
      glassMesh,
      grillGroup,
      isShutterOpen: false,
      shutterProgress: 0,
      glassBroken: false,
      isGrillOpen: false,
      grillProgress: 0,
      canClimb,
      canJumpOut,
      collider,
      sideA,
      sideB,
      worldPos: new THREE.Vector3(x, y + 1.5, z),
      floorY: y,
      rotY,
      interactMesh: hit,
    },
  };
}

export function buildWallSwitch(
  id: string,
  name: string,
  roomId: string,
  x: number,
  y: number,
  z: number,
  rotY: number,
  mats: MaterialLibrary
): { group: THREE.Group; wallSwitch: WallSwitchEntity } {
  const group = new THREE.Group();
  group.position.set(x, y + 1.32, z);
  group.rotation.y = rotY;

  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.04), mats.tarnishedBrass);
  const leverMesh = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 0.06), mats.teakDark);
  leverMesh.position.z = 0.03;
  leverMesh.rotation.x = -0.45; // Starts ON position

  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, 0.45), new THREE.MeshBasicMaterial({ visible: false }));
  group.add(plate, leverMesh, hit);

  return {
    group,
    wallSwitch: {
      id,
      name,
      roomId,
      leverMesh,
      isOn: true,
      interactMesh: hit,
    },
  };
}

export function buildBreakableBottle(
  id: string,
  name: string,
  x: number,
  y: number,
  z: number,
  floorY: number,
  mats: MaterialLibrary
): BreakableBottleEntity {
  const mesh = new THREE.Group();
  mesh.position.set(x, y, z);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b6e4c,
    roughness: 0.12,
    metalness: 0.05,
    transparent: true,
    opacity: 0.8,
  });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.22, 10), glassMat);
  body.position.y = 0.11;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.042, 0.11, 10), glassMat);
  neck.position.y = 0.26;
  const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.02, 0.03, 8), mats.teakWood);
  cork.position.y = 0.32;

  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.32), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.18;
  mesh.add(body, neck, cork, hit);

  return {
    id,
    name,
    mesh,
    vel: new THREE.Vector3(),
    thrown: false,
    broken: false,
    floorY,
    interactMesh: hit,
  };
}

export function buildEvidenceProp(
  def: EvidenceItemDef,
  x: number,
  y: number,
  z: number,
  rotY: number,
  mats: MaterialLibrary
): EvidenceWorldEntity {
  const mesh = new THREE.Group();
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotY;

  if (def.kind === 'diary') {
    const cover = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.045, 0.32),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.78 })
    );
    cover.position.y = 0.024;
    const pages = new THREE.Mesh(
      new THREE.BoxGeometry(0.21, 0.032, 0.29),
      new THREE.MeshStandardMaterial({ color: 0xe7dec8, roughness: 0.9 })
    );
    pages.position.set(0.01, 0.024, 0);
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.06), mats.tarnishedBrass);
    clasp.position.set(0.12, 0.025, 0);
    mesh.add(cover, pages, clasp);
  } else if (def.kind === 'photograph') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.018, 0.2), mats.teakDark);
    frame.position.y = 0.01;
    const photo = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.022, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xb8a994, roughness: 0.65 })
    );
    photo.position.y = 0.012;
    mesh.add(frame, photo);
  } else if (def.kind === 'newspaper') {
    const sheet = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.014, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xcbc2ae, roughness: 0.92 })
    );
    sheet.position.y = 0.008;
    const colBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.016, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.85 })
    );
    colBar.position.set(0, 0.01, -0.07);
    mesh.add(sheet, colBar);
  } else if (def.kind === 'audio_tape') {
    const shell = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.024, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45, metalness: 0.2 })
    );
    shell.position.y = 0.014;
    const label = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.026, 0.05),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 })
    );
    label.position.set(0, 0.015, -0.01);
    const reelL = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.028, 10), mats.tarnishedBrass);
    reelL.position.set(-0.036, 0.015, 0.012);
    const reelR = reelL.clone();
    reelR.position.x = 0.036;
    mesh.add(shell, label, reelL, reelR);
  } else {
    // medical_record clipboard
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.016, 0.34), mats.teakWood);
    board.position.y = 0.01;
    const sheet = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.02, 0.29),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85 })
    );
    sheet.position.y = 0.014;
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.025, 0.04), mats.rustedIron);
    clip.position.set(0, 0.022, -0.14);
    mesh.add(board, sheet, clip);
  }

  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.24, 0.45),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = 0.1;
  mesh.add(hit);

  return { id: def.id, def, mesh, interactMesh: hit, collected: false };
}

export function buildHauntedMirror(
  id: string,
  name: string,
  x: number,
  y: number,
  z: number,
  rotY: number,
  normal: THREE.Vector3,
  mats: MaterialLibrary
): HauntedMirrorEntity {
  const frameGroup = new THREE.Group();
  frameGroup.position.set(x, y, z);
  frameGroup.rotation.y = rotY;

  const frameBack = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.08, 0.05), mats.teakDark);
  frameGroup.add(frameBack);

  const mirrorMat = new THREE.MeshBasicMaterial({ color: 0xcbd5e1 });
  const mirrorMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.94), mirrorMat);
  mirrorMesh.position.z = 0.028;
  frameGroup.add(mirrorMesh);

  const crackMat = new THREE.MeshBasicMaterial({
    color: 0x991b1b,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const crackMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.88), crackMat);
  crackMesh.position.z = 0.032;
  frameGroup.add(crackMesh);

  // Spectral Widow Apparition standing behind reflection briefly during mirror haunt
  const apparitionGroup = new THREE.Group();
  apparitionGroup.visible = false;
  const appMat = new THREE.MeshBasicMaterial({ color: 0x111318, transparent: true, opacity: 0.82 });
  const appEyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const appBody = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 1.78, 9), appMat);
  appBody.position.y = 0.89;
  const appHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), appMat);
  appHead.position.y = 1.94;
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), appEyeMat);
  eyeL.position.set(-0.045, 1.95, 0.12);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.045;
  apparitionGroup.add(appBody, appHead, eyeL, eyeR);

  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.15, 0.45), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.z = 0.18;
  frameGroup.add(hit);

  // Return frameGroup so worldBuilder adds both frameGroup and apparitionGroup cleanly
  return {
    id,
    name,
    frameGroup,
    mirrorMesh,
    crackMesh,
    apparitionGroup,
    worldPos: new THREE.Vector3(x, y, z),
    normal: normal.clone().normalize(),
    floorY: y - 1.55,
    scaredOnce: false,
    apparitionTimer: 0,
    interactMesh: hit,
  };
}

export function buildVintageTelephone(
  id: string,
  name: string,
  x: number,
  y: number,
  z: number,
  rotY: number,
  mats: MaterialLibrary
): TelephoneEntity {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  // Small teak stand
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.84, 0.48), mats.teakDark);
  stand.position.y = 0.42;
  stand.castShadow = true;
  stand.receiveShadow = true;

  const phoneMat = new THREE.MeshStandardMaterial({ color: 0x161416, roughness: 0.42, metalness: 0.25 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.22), phoneMat);
  base.position.set(0, 0.9, 0);
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.02, 12), mats.tarnishedBrass);
  dial.rotation.x = Math.PI / 3;
  dial.position.set(0, 0.96, 0.07);
  const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.06), phoneMat);
  cradle.position.set(0, 0.99, -0.02);
  const handset = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.26, 8), phoneMat);
  handset.rotation.z = Math.PI / 2;
  handset.position.set(0, 1.03, -0.02);

  const ringIndicator = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.0 })
  );
  ringIndicator.position.set(0.09, 0.97, 0.08);

  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.25, 0.56), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.65;
  group.add(stand, base, dial, cradle, handset, ringIndicator, hit);

  return {
    id,
    name,
    group,
    ringIndicator,
    worldPos: new THREE.Vector3(x, y, z),
    interactMesh: hit,
  };
}

export function buildSecretBookshelf(
  x: number,
  y: number,
  z: number,
  mats: MaterialLibrary
): { group: THREE.Group; entity: SecretBookshelfEntity } {
  const group = new THREE.Group();

  // Hinged bookshelf pivoting from Z = z - 1.1
  const pivot = new THREE.Group();
  pivot.position.set(x, y, z - 1.1);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.36, 2.7, 2.2), mats.teakDark);
  frame.position.set(0, 1.35, 1.1);
  frame.castShadow = true;
  frame.receiveShadow = true;
  pivot.add(frame);

  // Book rows on the West face (inside the Study)
  const bookColors = [0x7c2d12, 0x1e3a5f, 0x365314, 0x713f12, 0x4c1d95];
  for (let row = 0; row < 4; row++) {
    const sy = 0.48 + row * 0.56;
    const shelfBoard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 2.05), mats.teakWood);
    shelfBoard.position.set(-0.04, sy - 0.14, 1.1);
    pivot.add(shelfBoard);

    for (let b = 0; b < 7; b++) {
      const bm = new THREE.MeshStandardMaterial({
        color: bookColors[(row * 3 + b) % bookColors.length],
        roughness: 0.78,
      });
      const book = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24 + ((b + row) % 2) * 0.05, 0.1), bm);
      book.position.set(-0.14, sy, 0.3 + b * 0.26);
      pivot.add(book);
    }
  }

  const shelfHit = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 2.7, 2.2),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  shelfHit.position.set(0, 1.35, 1.1);
  pivot.add(shelfHit);
  group.add(pivot);

  // Tilted Crimson Book Lever on adjacent East Study Wall just South of the bookcase
  const leverHolder = new THREE.Group();
  leverHolder.position.set(x - 0.18, y + 1.45, z + 1.55);
  const sconce = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 0.52), mats.teakWood);
  const leverBook = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.28, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.55, emissive: 0x450a0a, emissiveIntensity: 0.45 })
  );
  leverBook.position.set(-0.06, 0.03, 0);
  leverBook.rotation.z = 0.28; // Visibly tilted!
  const leverHit = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.55, 0.65),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  leverHolder.add(sconce, leverBook, leverHit);
  group.add(leverHolder);

  return {
    group,
    entity: {
      pivot,
      collider: {
        id: 'col_secret_bookshelf',
        minX: x - 0.22,
        maxX: x + 0.22,
        minY: y,
        maxY: y + 2.75,
        minZ: z - 1.15,
        maxZ: z + 1.15,
        active: true,
      },
      leverBook,
      leverHit,
      shelfHit,
      isOpen: false,
      openProgress: 0,
    },
  };
}

export function buildWadaPillar(
  x: number,
  y: number,
  z: number,
  height: number,
  mats: MaterialLibrary
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.42), mats.basementStone);
  base.position.y = 0.17;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.32), mats.teakDark);
  plinth.position.y = 0.41;
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.135, Math.max(0.8, height - 0.9), 8),
    mats.teakWood
  );
  shaft.position.y = 0.48 + Math.max(0.8, height - 0.9) / 2;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.16, 8), mats.teakDark);
  collar.position.y = height - 0.34;
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.24, 0.44), mats.teakDark);
  bracket.position.y = height - 0.12;

  g.add(base, plinth, shaft, collar, bracket);
  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}

export function buildArmchair(
  x: number,
  y: number,
  z: number,
  rotY: number,
  mats: MaterialLibrary
): { group: THREE.Group; collider: BoxCollider } {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.36, 0.78), mats.teakDark);
  base.position.y = 0.18;
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.66), mats.crimsonFabric);
  cushion.position.y = 0.42;
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.58, 0.14), mats.teakWood);
  back.position.set(0, 0.65, -0.32);
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28, 0.72), mats.teakWood);
  armL.position.set(-0.36, 0.46, 0);
  const armR = armL.clone();
  armR.position.x = 0.36;

  group.add(base, cushion, back, armL, armR);
  return {
    group,
    collider: {
      id: `col_chair_${Math.round(x * 10)}_${Math.round(z * 10)}`,
      minX: x - 0.44,
      maxX: x + 0.44,
      minY: y,
      maxY: y + 1.0,
      minZ: z - 0.44,
      maxZ: z + 0.44,
      active: true,
    },
  };
}

export function buildKitchenUtensilsGroup(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();

  // Brass handis & steel pots on counter
  const pot1 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.22, 12), mats.tarnishedBrass);
  pot1.position.set(11.1, 1.03, 5.2);
  const pot2 = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.18, 12), mats.rustedIron);
  pot2.position.set(11.2, 1.01, 6.2);
  const plateStack = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 14), mats.bathTile);
  plateStack.position.set(11.05, 0.96, 7.1);
  // Wall spice cabinet above counter
  const wallCab = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.85, 3.2), mats.teakDark);
  wallCab.position.set(11.6, 2.25, 5.8);
  // Plates on dining table
  [-0.55, 0.55].forEach((dx) => {
    const thali = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.025, 14), mats.tarnishedBrass);
    thali.position.set(6.6 + dx, 0.835, 6.6);
    g.add(thali);
  });
  // Dining chairs (4) around table
  [
    [5.8, 5.65, 0],
    [7.4, 5.65, 0],
    [5.8, 7.55, Math.PI],
    [7.4, 7.55, Math.PI],
  ].forEach(([cx, cz, ry]) => {
    const c = new THREE.Group();
    c.position.set(cx, 0, cz);
    c.rotation.y = ry;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.46), mats.teakWood);
    seat.position.y = 0.46;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.52, 0.06), mats.teakDark);
    back.position.set(0, 0.72, -0.2);
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.4), mats.teakDark);
    legs.position.y = 0.22;
    c.add(seat, back, legs);
    g.add(c);
  });

  g.add(pot1, pot2, plateStack, wallCab);
  return g;
}

export function buildBathroomFittingsGroup(
  baseY: number,
  mats: MaterialLibrary
): { group: THREE.Group; colliders: BoxCollider[] } {
  const group = new THREE.Group();
  const colliders: BoxCollider[] = [];

  // Commode & overhead cistern in NW corner of bathroom
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.42, 12), mats.bathTile);
  bowl.position.set(-10.8, baseY + 0.21, -1.5);
  const cistern = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.45, 0.42), mats.bathTile);
  cistern.position.set(-11.55, baseY + 0.78, -1.5);
  // Brass bucket & tap beside tub
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.34, 12), mats.tarnishedBrass);
  bucket.position.set(-9.9, baseY + 0.17, -3.9);
  const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 8), mats.rustedIron);
  tap.rotation.z = Math.PI / 2;
  tap.position.set(-11.65, baseY + 0.68, -3.5);
  // Half-height cracked porcelain wall dado
  const dadoBack = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.35, 6.6), mats.bathTile);
  dadoBack.position.set(-11.82, baseY + 0.68, -1.5);
  const towelRod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.65, 8), mats.rustedIron);
  towelRod.rotation.x = Math.PI / 2;
  towelRod.position.set(-11.78, baseY + 1.15, 1.15);

  group.add(bowl, cistern, bucket, tap, dadoBack, towelRod);
  colliders.push({
    id: `col_bath_wc_${baseY}`,
    minX: -11.7,
    maxX: -10.5,
    minY: baseY,
    maxY: baseY + 1.0,
    minZ: -1.85,
    maxZ: -1.15,
    active: true,
  });
  return { group, colliders };
}
