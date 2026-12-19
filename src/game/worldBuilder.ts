import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FLOOR_SLABS, STAIR_RAMPS, WALL_BOXES } from './mansionData';
import { createMaterialLibrary, MaterialLibrary } from './materials';
import {
  BoxCollider,
  BreakableBottleEntity,
  buildArmchair,
  buildBathroomFittingsGroup,
  buildBrassSafe,
  buildBreakableBottle,
  buildClueNote,
  buildCupboardWithDrawer,
  buildEvidenceProp,
  buildFourPosterBed,
  buildFuseBox,
  buildGrandfatherClock,
  buildHauntedMirror,
  buildHidingScreen,
  buildHingedDoor,
  buildKitchenUtensilsGroup,
  buildLowClearanceBeam,
  buildMainExitGate,
  buildPushableCrate,
  buildSecretBookshelf,
  buildShutteredWindow,
  buildTunnelGrate,
  buildVintageTelephone,
  buildWadaPillar,
  buildWallSwitch,
  buildWardrobe,
  ClueNoteEntity,
  createItemMesh,
  DoorEntity,
  DrawerEntity,
  EvidenceWorldEntity,
  HauntedMirrorEntity,
  HideSpotEntity,
  MovablePropEntity,
  SecretBookshelfEntity,
  SpecialInteractable,
  TelephoneEntity,
  WallSwitchEntity,
  WindowEntity,
  WorldItemEntity,
} from './props';
import { EVIDENCE_BY_ID } from './evidenceData';
import { buildAllFramedPhotos, FramedPhotoEntity } from './familyPhotos';
import { buildHouseDecor } from './houseDecor';
import { createProceduralTextures } from './textures';
import { buildOutdoorWorld, BuiltOutdoorWorld } from './outdoorWorld';
import {
  buildUndergroundAndSecurity,
  BuiltUndergroundAndSecurity,
} from './undergroundAndSecurity';
import {
  buildSubterraneanCanalAndBoat,
  BuiltCanalBoat,
  createEstateCar,
  EstateCarEntity,
} from './vehiclesExtra';
import { buildVillageWorld, BuiltVillageWorld } from './villageWorld';
import { GraphicsConfig, ItemId } from './types';

export interface MansionLightBulb {
  roomId: string;
  light: THREE.PointLight;
  bulbMesh: THREE.Mesh;
  baseIntensity: number;
  floor: 'ground' | 'first' | 'attic' | 'basement';
  flickerSeed: number;
}

export interface BuiltMansion {
  mats: MaterialLibrary;
  colliders: BoxCollider[];
  raycastWallMeshes: THREE.Object3D[];
  doors: DoorEntity[];
  drawers: DrawerEntity[];
  hideSpots: HideSpotEntity[];
  movableProps: MovablePropEntity[];
  windows: WindowEntity[];
  wallSwitches: WallSwitchEntity[];
  bottles: BreakableBottleEntity[];
  worldItems: WorldItemEntity[];
  clues: ClueNoteEntity[];
  evidenceItems: EvidenceWorldEntity[];
  framedPhotos: FramedPhotoEntity[];
  mirrors: HauntedMirrorEntity[];
  telephones: TelephoneEntity[];
  bookshelf: SecretBookshelfEntity;
  specials: SpecialInteractable[];
  bulbs: MansionLightBulb[];
  dustPoints: THREE.Points;
  pendulum: THREE.Group;
  rockingChair: THREE.Group;
  candleFlames: THREE.Mesh[];
  secretWallMesh: THREE.Mesh;
  secretWallCollider: BoxCollider;
  outdoor: BuiltOutdoorWorld;
  undergroundSec: BuiltUndergroundAndSecurity;
  village: BuiltVillageWorld;
  car: EstateCarEntity;
  canalBoat: BuiltCanalBoat;
  spawnWellSecretKey: () => void;
  interactables: THREE.Object3D[];
  dispose: () => void;
}

function seededPick(seed: number, salt: number, mod: number): number {
  let a = (seed + salt * 0x9e3779b9) | 0;
  a = Math.imul(a ^ (a >>> 16), 0x85ebca6b);
  a = Math.imul(a ^ (a >>> 13), 0xc2b2ae35);
  return ((a ^ (a >>> 16)) >>> 0) % mod;
}

export function buildMansionWorld(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  graphics: GraphicsConfig,
  isSoftwareGl: boolean,
  layoutSeed = 1301,
  targetSafeCode: [number, number, number] = [4, 1, 7]
): BuiltMansion {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.22;
  pmrem.dispose();

  scene.background = new THREE.Color(0x050608);
  scene.fog = new THREE.FogExp2(0x06070a, 0.048);

  const hemi = new THREE.HemisphereLight(0x2b3a4a, 0x161210, 0.24);
  scene.add(hemi);

  const moonLight = new THREE.DirectionalLight(0x6c88a8, 0.45);
  moonLight.position.set(-18, 22, 16);
  if (graphics.shadows && !isSoftwareGl) {
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.set(graphics.shadowMapSize, graphics.shadowMapSize);
    moonLight.shadow.camera.near = 2;
    moonLight.shadow.camera.far = 65;
    moonLight.shadow.camera.left = -18;
    moonLight.shadow.camera.right = 18;
    moonLight.shadow.camera.top = 18;
    moonLight.shadow.camera.bottom = -18;
    moonLight.shadow.bias = -0.0005;
  }
  scene.add(moonLight);

  const anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), graphics.anisotropyCap);
  const tex = createProceduralTextures(anisotropy);
  const mats = createMaterialLibrary(tex, isSoftwareGl);

  const colliders: BoxCollider[] = [];
  const raycastWallMeshes: THREE.Object3D[] = [];
  const doors: DoorEntity[] = [];
  const drawers: DrawerEntity[] = [];
  const hideSpots: HideSpotEntity[] = [];
  const movableProps: MovablePropEntity[] = [];
  const windows: WindowEntity[] = [];
  const wallSwitches: WallSwitchEntity[] = [];
  const bottles: BreakableBottleEntity[] = [];
  const worldItems: WorldItemEntity[] = [];
  const clues: ClueNoteEntity[] = [];
  const evidenceItems: EvidenceWorldEntity[] = [];
  const mirrors: HauntedMirrorEntity[] = [];
  const telephones: TelephoneEntity[] = [];
  const specials: SpecialInteractable[] = [];
  const bulbs: MansionLightBulb[] = [];
  const interactables: THREE.Object3D[] = [];
  const disposableGeos: THREE.BufferGeometry[] = [];

  const bucketGeos: Record<string, THREE.BufferGeometry[]> = {
    plaster: [],
    teak: [],
    stone: [],
    tile: [],
    wood: [],
    bath: [],
    iron: [],
  };

  let secretWallMesh!: THREE.Mesh;
  let secretWallCollider!: BoxCollider;

  for (const w of WALL_BOXES) {
    const sx = w.maxX - w.minX;
    const sy = w.maxY - w.minY;
    const sz = w.maxZ - w.minZ;
    const cx = (w.minX + w.maxX) / 2;
    const cy = (w.minY + w.maxY) / 2;
    const cz = (w.minZ + w.maxZ) / 2;

    if (w.dynamicId === 'secret_wall') {
      const geo = new THREE.BoxGeometry(sx, sy, sz);
      disposableGeos.push(geo);
      secretWallMesh = new THREE.Mesh(geo, mats.yantraMat);
      secretWallMesh.position.set(cx, cy, cz);
      secretWallMesh.receiveShadow = true;
      scene.add(secretWallMesh);
      raycastWallMeshes.push(secretWallMesh);
      secretWallCollider = {
        id: 'col_secret_wall',
        minX: w.minX,
        maxX: w.maxX,
        minY: w.minY,
        maxY: w.maxY,
        minZ: w.minZ,
        maxZ: w.maxZ,
        active: true,
      };
      colliders.push(secretWallCollider);
      continue;
    }

    const g = new THREE.BoxGeometry(sx, sy, sz);
    g.translate(cx, cy, cz);
    bucketGeos[w.material].push(g);
    colliders.push({
      id: `wall_${colliders.length}`,
      minX: w.minX,
      maxX: w.maxX,
      minY: w.minY,
      maxY: w.maxY,
      minZ: w.minZ,
      maxZ: w.maxZ,
      active: true,
    });
  }

  for (const s of FLOOR_SLABS) {
    const g = new THREE.BoxGeometry(s.maxX - s.minX, s.maxY - s.minY, s.maxZ - s.minZ);
    g.translate((s.minX + s.maxX) / 2, (s.minY + s.maxY) / 2, (s.minZ + s.maxZ) / 2);
    bucketGeos[s.material].push(g);
  }

  for (const st of STAIR_RAMPS) {
    const stepGeoBucket = bucketGeos[st.material];
    const span = st.endCoord - st.startCoord;
    const width = st.axis === 'z' ? st.maxX - st.minX : st.maxZ - st.minZ;
    const centerOrtho = st.axis === 'z' ? (st.minX + st.maxX) / 2 : (st.minZ + st.maxZ) / 2;
    const stepLen = Math.abs(span) / st.steps;
    const stepRise = (st.endY - st.startY) / st.steps;

    for (let i = 0; i < st.steps; i++) {
      const t = (i + 0.5) / st.steps;
      const coord = st.startCoord + span * t;
      const topY = st.startY + (i + 1) * stepRise;
      const h = Math.abs(stepRise) + 0.14;
      const g =
        st.axis === 'z'
          ? new THREE.BoxGeometry(width, h, stepLen + 0.04)
          : new THREE.BoxGeometry(stepLen + 0.04, h, width);
      if (st.axis === 'z') g.translate(centerOrtho, topY - h / 2, coord);
      else g.translate(coord, topY - h / 2, centerOrtho);
      stepGeoBucket.push(g);
    }
  }

  const railCoords = [
    [-1.36, 0, -4.5, -1.36, 4.0, -10.3],
    [1.36, 0, -4.5, 1.36, 4.0, -10.3],
  ];
  railCoords.forEach(([x1, y1, z1, x2, y2, z2]) => {
    const len = Math.hypot(x2 - x1, y2 - y1, z2 - z1);
    const rail = new THREE.BoxGeometry(0.1, 0.08, len);
    const mesh = new THREE.Mesh(rail, mats.teakWood);
    mesh.position.set((x1 + x2) / 2, (y1 + y2) / 2 + 0.92, (z1 + z2) / 2);
    mesh.lookAt(x2, y2 + 0.92, z2);
    scene.add(mesh);
    disposableGeos.push(rail);

    // Turned wooden balusters supporting each staircase handrail
    const balCount = 9;
    for (let i = 0; i <= balCount; i++) {
      const t = i / balCount;
      const bx = THREE.MathUtils.lerp(x1, x2, t);
      const by = THREE.MathUtils.lerp(y1, y2, t);
      const bz = THREE.MathUtils.lerp(z1, z2, t);
      const balGeo = new THREE.CylinderGeometry(0.032, 0.042, 0.92, 6);
      balGeo.translate(bx, by + 0.46, bz);
      bucketGeos.teak.push(balGeo);
    }
  });

  const matLookup: Record<string, THREE.Material> = {
    plaster: mats.plasterWall,
    teak: mats.teakWood,
    stone: mats.basementStone,
    tile: mats.tileFloor,
    wood: mats.woodFloor,
    bath: mats.bathTile,
    iron: mats.rustedIron,
  };

  Object.entries(bucketGeos).forEach(([key, geos]) => {
    if (geos.length === 0) return;
    const merged = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    if (!merged) return;
    disposableGeos.push(merged);
    const mesh = new THREE.Mesh(merged, matLookup[key]);
    mesh.castShadow = key === 'teak' || key === 'plaster';
    mesh.receiveShadow = true;
    scene.add(mesh);
    raycastWallMeshes.push(mesh);
  });

  // Doors
  const addDoor = (
    id: string,
    name: string,
    x: number,
    y: number,
    z: number,
    axis: 'x' | 'z',
    openDir: 1 | -1,
    lockedBy: ItemId | null,
    isBarricaded = false
  ) => {
    const { root, door } = buildHingedDoor(id, name, x, y, z, axis, openDir, lockedBy, mats, isBarricaded);
    scene.add(root);
    doors.push(door);
    colliders.push(door.collider);
    door.interactMesh.userData = { interactKind: 'door', doorId: id };
    interactables.push(door.interactMesh);
    raycastWallMeshes.push(door.interactMesh);
  };

  addDoor('door_living', 'Living Room Door', -2.8, 0, 6.5, 'z', -1, null);
  addDoor('door_kitchen', 'Kitchen Door', 2.8, 0, 6.5, 'z', 1, null);
  addDoor('door_ground_bath', 'Bathroom Door', -2.8, 0, -1.5, 'z', -1, null);
  addDoor('door_storage', 'Kothar Storage Door', 2.8, 0, -1.5, 'z', 1, 'storage_key');
  addDoor('door_basement', 'Basement Cellar Door', -2.8, 0, -8.0, 'z', -1, 'basement_key');
  addDoor('door_master', 'Master Bedroom Door', -2.8, 4.0, 6.5, 'z', -1, null);
  addDoor('door_guest', 'Guest Bedroom Door', 2.8, 4.0, 6.5, 'z', 1, null);
  addDoor('door_upper_bath', 'Upper Bathroom Door', -2.8, 4.0, -1.5, 'z', -1, null);
  addDoor('door_attic', 'Barricaded Attic Door', 2.8, 4.0, -1.5, 'z', 1, 'crowbar', true);
  // First-Floor South Balcony Door leading out onto overlooking veranda balcony
  addDoor('door_balcony', 'First-Floor Balcony Door', 0, 4.0, 11.95, 'x', 1, null);
  // South Foyer Courtyard Door leading outside to the Courtyard & Forest Road
  addDoor('courtyard_door', 'Wada Courtyard Door', 0, 0, 11.95, 'x', 1, 'courtyard_key');

  // Interactive Shuttered & Grilled Windows (real wall cutouts; open shutters let Ghost see through!)
  const addWindow = (
    id: string,
    name: string,
    x: number,
    y: number,
    z: number,
    rotY: number,
    opts: { canClimb?: boolean; canJumpOut?: boolean; jumpDropY?: number } = {}
  ) => {
    const { group, windowEntity } = buildShutteredWindow(id, name, x, y, z, rotY, mats, opts);
    scene.add(group);
    colliders.push(windowEntity.collider);
    // Closed shutter leaves block vision raycasts; when opened they swing clear of the opening!
    raycastWallMeshes.push(windowEntity.shutterLeafL, windowEntity.shutterLeafR);
    windowEntity.interactMesh.userData = { interactKind: 'window', windowId: id };
    windows.push(windowEntity);
    interactables.push(windowEntity.interactMesh);
  };
  addWindow('win_living', 'Living Room Window', -11.95, 0, 9.6, Math.PI / 2, { canClimb: true });
  addWindow('win_ground_bath', 'Bathroom Grilled Window', -11.95, 0, -1.5, Math.PI / 2);
  addWindow('win_kitchen', 'Kitchen Window', 11.95, 0, 9.8, -Math.PI / 2, { canClimb: true });
  addWindow('win_master', 'Master Bedroom Window', -11.95, 4.0, 8.8, Math.PI / 2, {
    canJumpOut: true,
    jumpDropY: 0,
  });
  addWindow('win_guest', 'Guest East Window', 11.95, 4.0, 8.8, -Math.PI / 2);
  addWindow('win_guest_south', 'Guest South Courtyard Window', 8.4, 4.0, 11.95, Math.PI, {
    canJumpOut: true,
    jumpDropY: 0,
  });
  addWindow('win_backyard', 'Backside Pool Window', 4.8, 0, -11.95, 0, {
    canClimb: true,
  });

  // Working Wall Light Switches
  const addSwitch = (id: string, name: string, roomId: string, x: number, y: number, z: number, rotY: number) => {
    const { group, wallSwitch } = buildWallSwitch(id, name, roomId, x, y, z, rotY, mats);
    scene.add(group);
    wallSwitch.interactMesh.userData = { interactKind: 'switch', switchId: id };
    wallSwitches.push(wallSwitch);
    interactables.push(wallSwitch.interactMesh);
  };
  addSwitch('sw_foyer', 'Foyer Light Switch', 'foyer', -2.58, 0, 8.2, Math.PI / 2);
  addSwitch('sw_living', 'Living Room Switch', 'living_room', -3.02, 0, 5.2, -Math.PI / 2);
  addSwitch('sw_kitchen', 'Kitchen Light Switch', 'kitchen', 3.02, 0, 5.2, Math.PI / 2);
  addSwitch('sw_master', 'Master Bedroom Switch', 'master_bedroom', -3.02, 4.0, 5.2, -Math.PI / 2);
  addSwitch('sw_guest', 'Guest Bedroom Switch', 'guest_bedroom', 3.02, 4.0, 5.2, Math.PI / 2);

  // Helper to spawn items
  const spawnItem = (uid: string, itemId: ItemId, x: number, y: number, z: number, parent?: THREE.Object3D) => {
    const mesh = createItemMesh(itemId, mats);
    mesh.position.set(x, y, z);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.45), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 0.08;
    mesh.add(hit);
    (parent ?? scene).add(mesh);

    const entity: WorldItemEntity = { uid, itemId, mesh, interactMesh: hit, collected: false };
    hit.userData = { interactKind: 'item', uid };
    worldItems.push(entity);
    interactables.push(hit);
  };

  // --- FOYER PORCH, CARVED WADA PILLARS & ACCESSIBLE FIRST-FLOOR BALCONY ---
  const porchStep = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.08, 3.0), mats.basementStone);
  porchStep.position.set(0, -0.02, 13.4);
  porchStep.receiveShadow = true;
  scene.add(porchStep);

  // Carved Wooden Wada Pillars (Entrance Veranda supporting balcony + Foyer Deodi + Corridor)
  [
    [-3.9, 0, 14.4, 3.6],
    [3.9, 0, 14.4, 3.6],
    [-2.4, 0, 10.6, 3.6],
    [2.4, 0, 10.6, 3.6],
    [-2.4, 0, 2.0, 3.6],
    [2.4, 0, 2.0, 3.6],
  ].forEach(([px, py, pz, h]) => {
    scene.add(buildWadaPillar(px, py, pz, h, mats));
  });

  // First-Floor South Balcony Carved Railings & Broken Jump-Off Point (X in [1.5, 3.1], Z = 14.7)
  const addBalcRail = (minX: number, maxX: number, minZ: number, maxZ: number, h = 1.02) => {
    const g = new THREE.Mesh(
      new THREE.BoxGeometry(maxX - minX, 0.12, maxZ - minZ),
      mats.teakDark
    );
    g.position.set((minX + maxX) / 2, 4.0 + h - 0.06, (minZ + maxZ) / 2);
    scene.add(g);
    const midBar = new THREE.Mesh(
      new THREE.BoxGeometry(maxX - minX, 0.08, maxZ - minZ),
      mats.teakWood
    );
    midBar.position.set((minX + maxX) / 2, 4.0 + h * 0.45, (minZ + maxZ) / 2);
    scene.add(midBar);
    const spanX = maxX - minX > maxZ - minZ;
    const postCount = Math.max(2, Math.floor((spanX ? maxX - minX : maxZ - minZ) / 0.55));
    for (let i = 0; i <= postCount; i++) {
      const t = i / postCount;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, h, 6), mats.teakWood);
      p.position.set(
        spanX ? THREE.MathUtils.lerp(minX + 0.08, maxX - 0.08, t) : (minX + maxX) / 2,
        4.0 + h / 2,
        spanX ? (minZ + maxZ) / 2 : THREE.MathUtils.lerp(minZ + 0.08, maxZ - 0.08, t)
      );
      scene.add(p);
    }
    colliders.push({
      id: `col_balc_${colliders.length}`,
      minX: minX - 0.05,
      maxX: maxX + 0.05,
      minY: 4.0,
      maxY: 5.5,
      minZ: minZ - 0.05,
      maxZ: maxZ + 0.05,
      active: true,
    });
  };
  addBalcRail(-4.4, -4.24, 12.0, 14.8); // West rail
  addBalcRail(4.24, 4.4, 12.0, 14.8);   // East rail
  addBalcRail(-4.35, 1.5, 14.62, 14.78); // South-West rail
  addBalcRail(3.1, 4.35, 14.62, 14.78);  // South-East rail
  // Broken railing curb (safe against accidental walk-off, interactive jump-off!)
  const brokenCurb = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.24, 0.16), mats.teakDark);
  brokenCurb.position.set(2.3, 4.12, 14.7);
  scene.add(brokenCurb);
  colliders.push({ id: 'col_balc_gap_curb', minX: 1.5, maxX: 3.1, minY: 4.0, maxY: 5.1, minZ: 14.6, maxZ: 14.82, active: true });

  const balcJumpGrp = new THREE.Group();
  balcJumpGrp.position.set(2.3, 4.4, 14.65);
  const balcJumpHit = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.3, 0.6), new THREE.MeshBasicMaterial({ visible: false }));
  balcJumpGrp.add(balcJumpHit);
  scene.add(balcJumpGrp);
  const balcJumpSpec: SpecialInteractable = {
    id: 'balcony_jump',
    kind: 'balcony_jump',
    name: 'Broken Balcony Railing (Jump Outside)',
    mesh: balcJumpGrp,
    interactMesh: balcJumpHit,
    pos: balcJumpGrp.position.clone(),
  };
  balcJumpHit.userData = { interactKind: 'special', specialId: 'balcony_jump' };
  specials.push(balcJumpSpec);
  interactables.push(balcJumpHit);

  // Build Connected Outdoor Estate World (Courtyard, Well, Temple, Shed, Garage, Watchman, Graveyard, Forest)
  const outdoor = buildOutdoorWorld(
    scene,
    mats,
    colliders,
    raycastWallMeshes,
    doors,
    drawers,
    hideSpots,
    movableProps,
    specials,
    interactables
  );

  const makeChandelier = (x: number, y: number, z: number) => {
    const lod = new THREE.LOD();
    lod.position.set(x, y, z);
    const hi = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8), mats.rustedIron);
    rod.position.y = -0.45;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.035, 8, 18), mats.tarnishedBrass);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.9;
    hi.add(rod, ring);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.16, 6), mats.mattressCloth);
      c.position.set(Math.cos(a) * 0.55, -0.8, Math.sin(a) * 0.55);
      hi.add(c);
    }
    const lo = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.6, 6), mats.tarnishedBrass);
    lo.position.y = -0.7;
    lod.addLevel(hi, 0);
    lod.addLevel(lo, 14);
    scene.add(lod);
  };
  makeChandelier(0, 7.6, 7.5);
  makeChandelier(-7.4, 3.6, 7.0);

  // --- LIVING ROOM ---
  const sofa = new THREE.Group();
  sofa.position.set(-9.8, 0, 7.2);
  sofa.rotation.y = Math.PI / 2;
  const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.45, 0.95), mats.teakDark);
  sofaBase.position.y = 0.225;
  const sofaCushion = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.85), mats.crimsonFabric);
  sofaCushion.position.y = 0.52;
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.72, 0.18), mats.teakWood);
  sofaBack.position.set(0, 0.78, -0.38);
  sofa.add(sofaBase, sofaCushion, sofaBack);
  scene.add(sofa);
  colliders.push({ id: 'col_sofa', minX: -10.35, maxX: -9.25, minY: 0, maxY: 1.2, minZ: 5.7, maxZ: 8.7, active: true });

  const centerTable = new THREE.Group();
  centerTable.position.set(-6.8, 0, 7.2);
  const tblTop = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 1.0), mats.teakWood);
  tblTop.position.y = 0.56;
  const tblBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.52, 0.7), mats.teakDark);
  tblBase.position.y = 0.26;
  centerTable.add(tblTop, tblBase);
  scene.add(centerTable);
  colliders.push({ id: 'col_living_tbl', minX: -7.55, maxX: -6.05, minY: 0, maxY: 0.7, minZ: 6.65, maxZ: 7.75, active: true });

  const clockObj = buildGrandfatherClock(-11.3, 0, 3.3, Math.PI / 2, mats);
  scene.add(clockObj.group);
  colliders.push(clockObj.collider);

  const familyPhotoBuild = buildAllFramedPhotos(
    scene,
    mats,
    interactables,
    renderer.capabilities.getMaxAnisotropy()
  );

  const houseDecor = buildHouseDecor(
    scene,
    mats,
    renderer.capabilities.getMaxAnisotropy()
  );
  houseDecor.colliders.forEach((c) => colliders.push(c));

  const addWadaRug = (x: number, y: number, z: number, w: number, d: number) => {
    const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.018, d), mats.crimsonFabric);
    r.position.set(x, y + 0.009, z);
    r.receiveShadow = true;
    scene.add(r);
  };
  addWadaRug(-6.8, 0, 7.2, 3.2, 4.2);
  addWadaRug(0, 0, 8.2, 2.8, 5.0);
  addWadaRug(-7.4, 4.0, 6.8, 3.0, 3.4);
  addWadaRug(7.4, 4.0, 6.8, 3.0, 3.4);

  // Carved Living Room Armchairs flanking center table
  const arm1 = buildArmchair(-5.2, 0, 6.2, -Math.PI * 0.75, mats);
  scene.add(arm1.group);
  colliders.push(arm1.collider);
  const arm2 = buildArmchair(-5.2, 0, 8.2, -Math.PI * 0.25, mats);
  scene.add(arm2.group);
  colliders.push(arm2.collider);

  // Shifted Divan clear of Living Room Window (win_living at X=-11.95, Z=9.6)
  const divan = buildFourPosterBed('hide_living_divan', 'Draped Divan', -6.2, 0, 10.6, Math.PI / 2, mats);
  scene.add(divan.group);
  colliders.push(divan.collider);
  divan.hideSpot.interactMesh.userData = { interactKind: 'hide', hideId: divan.hideSpot.id };
  hideSpots.push(divan.hideSpot);
  interactables.push(divan.hideSpot.interactMesh);

  const stool = buildPushableCrate('prop_living_stool', 'Heavy Carved Stool', -4.2, 0, 9.4, new THREE.Vector3(-1, 0, 0), mats);
  scene.add(stool.group);
  colliders.push(stool.collider);
  stool.interactMesh.userData = { interactKind: 'movable', propId: stool.id };
  movableProps.push(stool);
  interactables.push(stool.interactMesh);

  // --- DINING & KITCHEN (counter shortened at Z=8.4 so East Kitchen window Z=9.8 is open!) ---
  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.92, 4.6), mats.basementStone);
  counter.position.set(11.2, 0.46, 6.0);
  counter.receiveShadow = true;
  scene.add(counter);
  colliders.push({ id: 'col_k_counter', minX: 10.6, maxX: 11.9, minY: 0, maxY: 1.0, minZ: 3.7, maxZ: 8.35, active: true });

  const dTable = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.82, 1.3), mats.teakDark);
  dTable.position.set(6.6, 0.41, 6.6);
  scene.add(dTable);
  colliders.push({ id: 'col_d_table', minX: 5.45, maxX: 7.75, minY: 0, maxY: 0.9, minZ: 5.9, maxZ: 7.3, active: true });
  scene.add(buildKitchenUtensilsGroup(mats));

  const kCup1 = buildCupboardWithDrawer('drawer_kitchen_1', 'Kitchen Spice Drawer', 8.5, 0, 2.6, 0, mats);
  scene.add(kCup1.group);
  colliders.push(kCup1.collider);
  kCup1.drawer.interactMesh.userData = { interactKind: 'drawer', drawerId: kCup1.drawer.id };
  drawers.push(kCup1.drawer);
  interactables.push(kCup1.drawer.interactMesh);

  const kCup2 = buildCupboardWithDrawer('drawer_kitchen_2', 'Kitchen Pantry Drawer', 10.2, 0, 2.6, 0, mats);
  scene.add(kCup2.group);
  colliders.push(kCup2.collider);
  kCup2.drawer.interactMesh.userData = { interactKind: 'drawer', drawerId: kCup2.drawer.id };
  drawers.push(kCup2.drawer);
  interactables.push(kCup2.drawer.interactMesh);
  spawnItem('item_battery_1', 'battery', kCup2.itemAnchor.x, kCup2.itemAnchor.y, kCup2.itemAnchor.z, kCup2.drawer.mesh);
  spawnItem('item_chicken_piece', 'chicken_piece', 11.05, 0.93, 7.75);

  // --- GROUND BATHROOM ---
  const addHauntedMirror = (id: string, name: string, x: number, y: number, z: number, rotY: number, normal: THREE.Vector3) => {
    const m = buildHauntedMirror(id, name, x, y, z, rotY, normal, mats);
    scene.add(m.frameGroup, m.apparitionGroup);
    m.interactMesh.userData = { interactKind: 'mirror', mirrorId: id };
    mirrors.push(m);
    interactables.push(m.interactMesh);
  };

  const buildBathFixtures = (baseY: number, prefix: string) => {
    const tub = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.58, 2.1), mats.bathTile);
    tub.position.set(-11.1, baseY + 0.29, -3.5);
    scene.add(tub);
    colliders.push({ id: `col_${prefix}_tub`, minX: -11.75, maxX: -10.5, minY: baseY, maxY: baseY + 0.7, minZ: -4.6, maxZ: -2.4, active: true });

    const sink = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.85, 0.9), mats.bathTile);
    sink.position.set(-11.3, baseY + 0.425, 0.2);
    scene.add(sink);
    addHauntedMirror(
      `mirror_${prefix}`,
      prefix === 'gbath' ? 'Ground Bathroom Haunted Mirror' : 'Upper Bathroom Haunted Mirror',
      -11.82,
      baseY + 1.55,
      0.2,
      Math.PI / 2,
      new THREE.Vector3(1, 0, 0)
    );
    colliders.push({ id: `col_${prefix}_sink`, minX: -11.75, maxX: -10.9, minY: baseY, maxY: baseY + 0.9, minZ: -0.3, maxZ: 0.7, active: true });

    const fittings = buildBathroomFittingsGroup(baseY, mats);
    scene.add(fittings.group);
    fittings.colliders.forEach((c) => colliders.push(c));
  };
  buildBathFixtures(0, 'gbath');

  // --- STORAGE ROOM ---
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.1, 3.4), mats.teakWood);
  shelf.position.set(11.1, 1.05, -1.5);
  scene.add(shelf);
  colliders.push({ id: 'col_storage_shelf', minX: 10.6, maxX: 11.7, minY: 0, maxY: 2.2, minZ: -3.25, maxZ: 0.25, active: true });

  const storageTable = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.78, 1.0), mats.teakDark);
  storageTable.position.set(7.4, 0.39, -3.9);
  scene.add(storageTable);
  colliders.push({ id: 'col_storage_tbl', minX: 6.65, maxX: 8.15, minY: 0, maxY: 0.85, minZ: -4.45, maxZ: -3.35, active: true });
  spawnItem('item_battery_2', 'battery', 10.9, 1.15, -0.8);

  const storageCrate = buildPushableCrate('prop_storage_crate', 'Supply Crate', 6.5, 0, 0.4, new THREE.Vector3(0, 0, -1), mats);
  scene.add(storageCrate.group);
  colliders.push(storageCrate.collider);
  storageCrate.interactMesh.userData = { interactKind: 'movable', propId: storageCrate.id };
  movableProps.push(storageCrate);
  interactables.push(storageCrate.interactMesh);

  // --- STUDY & SAFE ALCOVE ---
  const studyDesk = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.8, 0.9), mats.teakDark);
  studyDesk.position.set(7.5, 0.4, -10.8);
  scene.add(studyDesk);
  colliders.push({ id: 'col_study_desk', minX: 6.55, maxX: 8.45, minY: 0, maxY: 0.85, minZ: -11.3, maxZ: -10.3, active: true });

  const brassSafe = buildBrassSafe(10.6, 0, -10.8, -Math.PI / 4, mats);
  scene.add(brassSafe.mesh);
  brassSafe.interactMesh.userData = { interactKind: 'special', specialId: 'brass_safe' };
  specials.push(brassSafe);
  interactables.push(brassSafe.interactMesh);
  colliders.push({ id: 'col_brass_safe', minX: 10.1, maxX: 11.1, minY: 0, maxY: 1.05, minZ: -11.3, maxZ: -10.3, active: true });

  const clue2 = buildClueNote(
    'clue_safe_hint',
    'Estate Ledger Page',
    'The Brass Haveli Key is locked inside the Study Safe. Remember the ritual digits inscribed in the Guest Room diary.',
    7.5,
    0.81,
    -10.8,
    -0.15
  );
  scene.add(clue2.mesh);
  clue2.interactMesh.userData = { interactKind: 'clue', clueId: clue2.id };
  clues.push(clue2);
  interactables.push(clue2.interactMesh);

  // Designated Hiding Furniture #1 (Ground Floor Study Alcove Folding Screen)
  const studyScreen = buildHidingScreen('hide_study_screen', 'Carved Folding Screen', 10.6, 0, -6.2, -Math.PI / 2, mats);
  scene.add(studyScreen.group);
  colliders.push(studyScreen.collider);
  studyScreen.hideSpot.interactMesh.userData = { interactKind: 'hide', hideId: studyScreen.hideSpot.id };
  hideSpots.push(studyScreen.hideSpot);
  interactables.push(studyScreen.hideSpot.interactMesh);

  // Secret Study Bookshelf Door & Hidden Archive Vault (X: 12.0 .. 16.2, Z: -11.8 .. -5.2)
  const shelfBuild = buildSecretBookshelf(11.85, 0, -8.3, mats);
  scene.add(shelfBuild.group);
  colliders.push(shelfBuild.entity.collider);
  shelfBuild.entity.leverHit.userData = { interactKind: 'special', specialId: 'bookshelf_lever' };
  shelfBuild.entity.shelfHit.userData = { interactKind: 'special', specialId: 'bookshelf_door' };
  interactables.push(shelfBuild.entity.leverHit, shelfBuild.entity.shelfHit);
  raycastWallMeshes.push(shelfBuild.entity.shelfHit);
  const bookshelfSpec: SpecialInteractable = {
    id: 'bookshelf_lever',
    kind: 'bookshelf_lever',
    name: 'Tilted Crimson Book (Secret Lever)',
    mesh: shelfBuild.group,
    interactMesh: shelfBuild.entity.leverHit,
    pos: new THREE.Vector3(11.67, 1.45, -6.75),
  };
  specials.push(bookshelfSpec);

  const vaultDesk = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.78, 2.1), mats.teakDark);
  vaultDesk.position.set(14.8, 0.39, -8.3);
  scene.add(vaultDesk);
  colliders.push({ id: 'col_vault_desk', minX: 14.2, maxX: 15.4, minY: 0, maxY: 0.85, minZ: -9.4, maxZ: -7.2, active: true });
  spawnItem('item_generator_part', 'generator_part', 14.8, 0.8, -8.8);

  // Master Bedroom Vanity Mirror + Vintage Foyer Rotary Telephone + Evidence Props
  addHauntedMirror(
    'mirror_master',
    'Master Bedroom Vanity Mirror',
    -3.05,
    5.55,
    10.4,
    -Math.PI / 2,
    new THREE.Vector3(-1, 0, 0)
  );

  const foyerPhone = buildVintageTelephone(
    'phone_foyer',
    'Vintage Rotary Telephone',
    2.25,
    0,
    9.4,
    -Math.PI / 2,
    mats
  );
  scene.add(foyerPhone.group);
  colliders.push({ id: 'col_foyer_phone', minX: 1.9, maxX: 2.6, minY: 0, maxY: 1.15, minZ: 9.1, maxZ: 9.75, active: true });
  foyerPhone.interactMesh.userData = { interactKind: 'telephone', phoneId: 'phone_foyer' };
  telephones.push(foyerPhone);
  interactables.push(foyerPhone.interactMesh);

  const spawnEvidence = (evId: string, x: number, y: number, z: number, rotY = 0) => {
    const def = EVIDENCE_BY_ID[evId];
    if (!def) return;
    const ev = buildEvidenceProp(def, x, y, z, rotY, mats);
    scene.add(ev.mesh);
    ev.interactMesh.userData = { interactKind: 'evidence', evidenceId: def.id };
    evidenceItems.push(ev);
    interactables.push(ev.interactMesh);
  };
  spawnEvidence('ev_diary_landlord', 14.8, 0.8, -7.75, 0.25);
  spawnEvidence('ev_news_disappearance', -1.9, 0.02, 9.8, 0.4);
  spawnEvidence('ev_photo_family', -6.85, 0.61, 6.9, -0.3);
  spawnEvidence('ev_news_quarantine', 7.2, 0.8, -4.1, 0.15);
  spawnEvidence('ev_tape_nightwatch', 7.9, 0.81, -10.85, -0.2);
  spawnEvidence('ev_diary_widow', -5.8, 4.82, 2.55, 0.18);
  spawnEvidence('ev_photo_ritual', 2.2, 4.02, 3.8, -0.4);
  spawnEvidence('ev_med_transfer', -2.35, 8.46, -2.5, 0.3);

  // --- FIRST FLOOR: MASTER BEDROOM ---
  const masterBed = buildFourPosterBed('hide_master_bed', 'Four-Poster Teak Bed', -8.8, 4.0, 8.6, Math.PI / 2, mats);
  scene.add(masterBed.group);
  colliders.push(masterBed.collider);
  masterBed.hideSpot.interactMesh.userData = { interactKind: 'hide', hideId: masterBed.hideSpot.id };
  hideSpots.push(masterBed.hideSpot);
  interactables.push(masterBed.hideSpot.interactMesh);

  const masterWardrobe = buildWardrobe('hide_master_wardrobe', 'Carved Teak Wardrobe', -11.1, 4.0, 4.2, Math.PI / 2, mats);
  scene.add(masterWardrobe.group);
  colliders.push(masterWardrobe.collider);
  masterWardrobe.hideSpot.interactMesh.userData = { interactKind: 'hide', hideId: masterWardrobe.hideSpot.id };
  hideSpots.push(masterWardrobe.hideSpot);
  interactables.push(masterWardrobe.hideSpot.interactMesh);

  const mDresser = buildCupboardWithDrawer('drawer_master_1', 'Master Dresser Drawer', -5.8, 4.0, 2.7, 0, mats);
  scene.add(mDresser.group);
  colliders.push(mDresser.collider);
  mDresser.drawer.interactMesh.userData = { interactKind: 'drawer', drawerId: mDresser.drawer.id };
  drawers.push(mDresser.drawer);
  interactables.push(mDresser.drawer.interactMesh);

  // --- FIRST FLOOR: GUEST BEDROOM ---
  const guestBed = buildFourPosterBed('hide_guest_bed', 'Guest Canopy Bed', 8.8, 4.0, 8.6, -Math.PI / 2, mats);
  scene.add(guestBed.group);
  colliders.push(guestBed.collider);
  guestBed.hideSpot.interactMesh.userData = { interactKind: 'hide', hideId: guestBed.hideSpot.id };
  hideSpots.push(guestBed.hideSpot);
  interactables.push(guestBed.hideSpot.interactMesh);

  const guestWardrobe = buildWardrobe('hide_guest_wardrobe', 'Guest Almirah', 11.1, 4.0, 4.2, -Math.PI / 2, mats);
  scene.add(guestWardrobe.group);
  colliders.push(guestWardrobe.collider);
  guestWardrobe.hideSpot.interactMesh.userData = { interactKind: 'hide', hideId: guestWardrobe.hideSpot.id };
  hideSpots.push(guestWardrobe.hideSpot);
  interactables.push(guestWardrobe.hideSpot.interactMesh);

  const guestDesk = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.78, 0.85), mats.teakWood);
  guestDesk.position.set(5.8, 4.39, 10.9);
  scene.add(guestDesk);
  colliders.push({ id: 'col_guest_desk', minX: 5.0, maxX: 6.6, minY: 4.0, maxY: 4.85, minZ: 10.45, maxZ: 11.35, active: true });

  const clue3 = buildClueNote(
    'clue_diary_code',
    "Child's Haunted Diary",
    `Safe Code for tonight: ${targetSafeCode[0]} - ${targetSafeCode[1]} - ${targetSafeCode[2]}. Turn the three brass dials in the Study Alcove to unlock the Haveli Key.`,
    5.5,
    4.79,
    10.9,
    0.2
  );
  scene.add(clue3.mesh);
  clue3.interactMesh.userData = { interactKind: 'clue', clueId: clue3.id };
  clues.push(clue3);
  interactables.push(clue3.interactMesh);

  const musicBoxGrp = new THREE.Group();
  musicBoxGrp.position.set(6.2, 4.78, 10.85);
  const mbBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.22), mats.tarnishedBrass);
  mbBase.position.y = 0.08;
  const mbHit = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.35), new THREE.MeshBasicMaterial({ visible: false }));
  mbHit.position.y = 0.12;
  musicBoxGrp.add(mbBase, mbHit);
  scene.add(musicBoxGrp);
  const musicBoxSpec: SpecialInteractable = {
    id: 'music_box',
    kind: 'music_box',
    name: 'Wind Haunted Music Box',
    mesh: musicBoxGrp,
    interactMesh: mbHit,
    pos: musicBoxGrp.position.clone(),
  };
  mbHit.userData = { interactKind: 'special', specialId: 'music_box' };
  specials.push(musicBoxSpec);
  interactables.push(mbHit);

  // --- UPPER BATHROOM ---
  buildBathFixtures(4.0, 'ubath');
  spawnItem('item_crowbar', 'crowbar', -9.6, 4.02, -3.8);

  // --- ATTIC ---
  for (let rx = -4; rx <= 10; rx += 3.5) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 10.8), mats.teakDark);
    beam.position.set(rx, 10.65, 0);
    scene.add(beam);
  }
  const atticChest = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.65, 0.8), mats.teakDark);
  atticChest.position.set(-2.5, 8.125, -2.5);
  scene.add(atticChest);
  colliders.push({ id: 'col_attic_chest', minX: -3.2, maxX: -1.8, minY: 7.8, maxY: 8.5, minZ: -2.95, maxZ: -2.05, active: true });

  const rockingChair = new THREE.Group();
  rockingChair.position.set(-4.2, 7.8, 2.4);
  rockingChair.rotation.y = Math.PI / 4;
  const rcSeat = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.65), mats.teakWood);
  rcSeat.position.y = 0.48;
  const rcBack = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.72, 0.08), mats.teakWood);
  rcBack.position.set(0, 0.86, -0.28);
  const rcRunL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.9), mats.teakDark);
  rcRunL.position.set(-0.28, 0.04, 0);
  const rcRunR = rcRunL.clone();
  rcRunR.position.x = 0.28;
  rockingChair.add(rcSeat, rcBack, rcRunL, rcRunR);
  scene.add(rockingChair);

  spawnItem('item_bolt_cutters', 'bolt_cutters', -2.5, 8.46, -2.5);
  spawnItem('item_ritual_talisman', 'ritual_talisman', -4.8, 7.82, -4.4);
  spawnItem('item_battery_3', 'battery', 2.2, 7.82, 4.1);

  // Low-clearance attic tie-beam (must crouch underneath to reach chest & talisman)
  const atticLowBeam = buildLowClearanceBeam('col_attic_low_beam', -3.2, 7.8, 0.4, 4.4, 0.65, false, mats);
  scene.add(atticLowBeam.group);
  colliders.push(atticLowBeam.collider);

  // ======================== RANDOMIZED KEY & FUSE PLACEMENTS ========================
  const storageKeyRoll = seededPick(layoutSeed, 1, 2);
  let storageKeyHint = 'inside the Kitchen Spice Drawer';
  if (storageKeyRoll === 0) {
    spawnItem('item_storage_key', 'storage_key', kCup1.itemAnchor.x, kCup1.itemAnchor.y, kCup1.itemAnchor.z, kCup1.drawer.mesh);
    storageKeyHint = 'inside the Kitchen Spice Drawer';
  } else {
    spawnItem('item_storage_key', 'storage_key', -9.2, 0.61, 8.2);
    storageKeyHint = 'resting on the Living Room sofa cushion';
  }

  const clue1 = buildClueNote(
    'clue_caretaker',
    "Caretaker's Torn Note",
    `Master locked the Kothar storage before the blackout. I left the Rusty Storage Key ${storageKeyHint}. Do not run on wooden floorboards—It hunts by sound.`,
    -6.8,
    0.61,
    7.2,
    0.25
  );
  scene.add(clue1.mesh);
  clue1.interactMesh.userData = { interactKind: 'clue', clueId: clue1.id };
  clues.push(clue1);
  interactables.push(clue1.interactMesh);

  const basementKeyRoll = seededPick(layoutSeed, 2, 3);
  if (basementKeyRoll === 0) {
    spawnItem('item_basement_key', 'basement_key', -11.2, 0.87, 0.2);
  } else if (basementKeyRoll === 1) {
    spawnItem('item_basement_key', 'basement_key', 8.0, 0.81, -10.7);
  } else {
    spawnItem('item_basement_key', 'basement_key', 6.1, 4.79, 10.6);
  }

  const fuse1Roll = seededPick(layoutSeed, 3, 2);
  if (fuse1Roll === 0) {
    spawnItem('item_fuse_1', 'fuse_1', 7.4, 0.8, -3.9);
  } else {
    spawnItem('item_fuse_1', 'fuse_1', 11.1, 0.93, 5.2);
  }

  const fuse2Roll = seededPick(layoutSeed, 4, 2);
  if (fuse2Roll === 0) {
    spawnItem('item_fuse_2', 'fuse_2', mDresser.itemAnchor.x, mDresser.itemAnchor.y, mDresser.itemAnchor.z, mDresser.drawer.mesh);
  } else {
    spawnItem('item_fuse_2', 'fuse_2', -11.2, 4.87, 0.2);
  }

  const fuse3Roll = seededPick(layoutSeed, 5, 2);
  if (fuse3Roll === 0) {
    spawnItem('item_fuse_3', 'fuse_3', 6.8, 0.83, 6.8);
  } else {
    spawnItem('item_fuse_3', 'fuse_3', -11.0, 4.59, -3.5);
  }

  // Loose Wall Panel in Darbar Living Room (can hide secret keys behind it!)
  const loosePanel = buildPushableCrate(
    'prop_loose_panel',
    'Loose Teak Wall Panel',
    -11.3,
    0,
    4.6,
    new THREE.Vector3(0, 0, 1),
    mats
  );
  scene.add(loosePanel.group);
  colliders.push(loosePanel.collider);
  loosePanel.interactMesh.userData = { interactKind: 'movable', propId: loosePanel.id };
  movableProps.push(loosePanel);
  interactables.push(loosePanel.interactMesh);

  // --- OUTDOOR & SECRET KEY RANDOMIZED PLACEMENTS ---
  // M1: Courtyard Key (randomized indoors with clue note in Foyer)
  const courtyardKeyRoll = seededPick(layoutSeed, 6, 3);
  let courtyardKeyHint = 'behind the Loose Teak Wall Panel in the Darbar Living Room';
  if (courtyardKeyRoll === 0) {
    spawnItem('item_courtyard_key', 'courtyard_key', -11.3, 0.02, 4.6);
  } else if (courtyardKeyRoll === 1) {
    spawnItem('item_courtyard_key', 'courtyard_key', 10.6, 1.15, -1.5);
    courtyardKeyHint = 'on the tall shelf inside the Kothar Storage Room';
  } else {
    spawnItem('item_courtyard_key', 'courtyard_key', -5.8, 4.82, 2.7);
    courtyardKeyHint = 'on top of the Master Bedroom dresser';
  }

  const clueCourtyard = buildClueNote(
    'clue_courtyard_exit',
    'Watchman Dispatch',
    `The Widow stalks the courtyard and road. I locked the Foyer Courtyard Door and hid the Courtyard Iron Key ${courtyardKeyHint}. Check the Storage Shed West of the yard for the High-Voltage Stun Gun.`,
    1.8,
    0.02,
    10.4,
    -0.4
  );
  scene.add(clueCourtyard.mesh);
  clueCourtyard.interactMesh.userData = { interactKind: 'clue', clueId: clueCourtyard.id };
  clues.push(clueCourtyard);
  interactables.push(clueCourtyard.interactMesh);

  // M2: Temple Sanctum Key behind the Heavy Stone Idol in Old Abandoned Temple
  spawnItem('item_temple_key', 'temple_key', 12.5, 0.38, 24.1);

  // M3 & M5: Well Handle & Broken Garage Key randomized cleanly across outdoor & storage hiding spots
  const outdoorPairRoll = seededPick(layoutSeed, 7, 3);
  let wellHandleHint = 'under the Broken Wooden Box beneath the Water Tank';
  let garageKeyHint = 'under the Mossy Garden Stone in the Abandoned Garden';
  if (outdoorPairRoll === 0) {
    spawnItem('item_well_handle', 'well_handle', 20.5, 0.02, -14.5);
    spawnItem('item_garage_key', 'garage_key', -19.5, 0.02, -7.8);
  } else if (outdoorPairRoll === 1) {
    spawnItem('item_well_handle', 'well_handle', -19.5, 0.02, -7.8);
    spawnItem('item_garage_key', 'garage_key', 7.4, 0.8, -3.4);
    wellHandleHint = 'under the Mossy Garden Stone in the Abandoned Garden';
    garageKeyHint = 'inside the Kothar Storage Room';
  } else {
    spawnItem('item_well_handle', 'well_handle', 6.5, 0.02, 0.4);
    spawnItem('item_garage_key', 'garage_key', 20.5, 0.02, -14.5);
    wellHandleHint = 'beneath the Supply Crate in Kothar Storage Room';
    garageKeyHint = 'under the Broken Wooden Box beneath the Water Tank';
  }

  const clueOutdoor = buildClueNote(
    'clue_outdoor_secrets',
    'Temple Priest Note',
    `The Well Crank Handle was hidden ${wellHandleHint}. The Broken Garage Key lies ${garageKeyHint}. Move the temple idol to claim the Sanctum Key for the locked garage drawer.`,
    11.0,
    0.38,
    21.8,
    0.3
  );
  scene.add(clueOutdoor.mesh);
  clueOutdoor.interactMesh.userData = { interactKind: 'clue', clueId: clueOutdoor.id };
  clues.push(clueOutdoor);
  interactables.push(clueOutdoor.interactMesh);

  // M6: Stun Gun & Stun Batteries inside the Outdoor Storage Shed
  spawnItem('item_stun_gun', 'stun_gun', -22.9, 0.88, 3.0);
  spawnItem('item_stun_battery_1', 'stun_battery', -22.9, 0.88, 4.2);
  spawnItem('item_stun_battery_2', 'stun_battery', 23.6, 0.02, 20.8);

  // M7: Motorcycle Ignition Key inside the Locked Garage Drawer (opened by temple_key)
  spawnItem(
    'item_motorcycle_key',
    'motorcycle_key',
    outdoor.garageDrawerAnchor.x,
    outdoor.garageDrawerAnchor.y,
    outdoor.garageDrawerAnchor.z,
    outdoor.garageDrawer.mesh
  );

  // M8: Petrol Can & Repair Kit randomized between Shed, Garage, Water Tank, and Garden
  const bikePartsRoll = seededPick(layoutSeed, 8, 2);
  if (bikePartsRoll === 0) {
    spawnItem('item_petrol_can', 'petrol_can', -20.2, 0.02, 1.8);
    spawnItem('item_repair_kit', 'repair_kit', 23.8, 0.02, 19.6);
  } else {
    spawnItem('item_petrol_can', 'petrol_can', 18.6, 0.02, -13.2);
    spawnItem('item_repair_kit', 'repair_kit', -20.4, 0.02, 6.1);
  }

  // M9: Main Compound Gate Mechanical Parts (Watchman's Gatehouse, Water Tank Yard, Basement Table, Upper Gallery)
  const balconyPedestal = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.78, 0.75), mats.teakDark);
  balconyPedestal.position.set(-2.0, 4.39, 10.6);
  scene.add(balconyPedestal);
  colliders.push({ id: 'col_gal_pedestal', minX: -2.4, maxX: -1.6, minY: 4.0, maxY: 4.9, minZ: 10.2, maxZ: 11.0, active: true });

  spawnItem('item_gate_gear', 'gate_gear', -8.3, 0.8, 30.1);
  spawnItem('item_gate_chain', 'gate_chain', 18.8, 0.03, -12.4);
  spawnItem('item_gate_bolt_pin', 'gate_bolt_pin', -5.85, -3.07, -1.0);
  spawnItem('item_gate_crank', 'gate_crank', -2.0, 4.79, 10.6);

  const clueWatchman = buildClueNote(
    'clue_watchman_gate',
    'Gatekeeper Logbook',
    'Main Compound Gate is bolted by 3 iron bars. Install the Drive Gear (here on my desk), Heavy Chain (Water Tank Yard), Shear Pin (Cellar Table), and fetch the Iron Crank Handle from the First-Floor Upper Gallery.',
    -8.2,
    0.8,
    30.7,
    0.35
  );
  scene.add(clueWatchman.mesh);
  clueWatchman.interactMesh.userData = { interactKind: 'clue', clueId: clueWatchman.id };
  clues.push(clueWatchman);
  interactables.push(clueWatchman.interactMesh);

  // Merged Decorative Cobwebs & Peeling Damp Plaster Stains across Wada Interior
  const webGeos: THREE.BufferGeometry[] = [];
  const webPlacements: [number, number, number, number, number][] = [
    [-2.5, 3.25, 11.5, 0.75, Math.PI * 0.25],
    [2.5, 3.25, 11.5, 0.75, -Math.PI * 0.25],
    [-11.5, 3.25, 2.5, 0.85, Math.PI * 0.25],
    [11.5, 3.25, -4.5, 0.85, -Math.PI * 0.75],
    [-2.5, 7.25, 11.5, 0.7, Math.PI * 0.25],
    [-5.5, 10.4, -5.0, 1.0, Math.PI * 0.3],
    [11.4, 10.4, 5.0, 1.0, -Math.PI * 0.75],
    [-11.5, -0.55, 2.4, 0.9, Math.PI * 0.25],
    [3.0, -0.55, -11.4, 0.9, -Math.PI * 0.75],
  ];
  webPlacements.forEach(([wx, wy, wz, sc, ry]) => {
    const wg = new THREE.PlaneGeometry(sc, sc);
    wg.rotateX(0.35);
    wg.rotateY(ry);
    wg.translate(wx, wy, wz);
    webGeos.push(wg);
  });
  const mergedWebs = mergeGeometries(webGeos, false);
  webGeos.forEach((g) => g.dispose());
  if (mergedWebs) {
    disposableGeos.push(mergedWebs);
    scene.add(new THREE.Mesh(mergedWebs, mats.cobwebMat));
  }

  const stainGeos: THREE.BufferGeometry[] = [];
  const stainPlacements: [number, number, number, number, number][] = [
    [-11.83, 1.8, 3.8, 1.8, Math.PI / 2],
    [11.83, 1.6, 4.4, 1.6, -Math.PI / 2],
    [-2.62, 1.5, 9.8, 1.4, Math.PI / 2],
    [2.62, 5.4, 4.2, 1.5, -Math.PI / 2],
    [-11.83, -2.0, -0.5, 2.2, Math.PI / 2],
  ];
  stainPlacements.forEach(([sx, sy, sz, sc, ry]) => {
    const sg = new THREE.PlaneGeometry(sc, sc * 0.85);
    sg.rotateY(ry);
    sg.translate(sx, sy, sz);
    stainGeos.push(sg);
  });
  const mergedStains = mergeGeometries(stainGeos, false);
  stainGeos.forEach((g) => g.dispose());
  if (mergedStains) {
    disposableGeos.push(mergedStains);
    scene.add(new THREE.Mesh(mergedStains, mats.stainMat));
  }

  let wellSecretSpawned = false;
  const spawnWellSecretKey = () => {
    if (wellSecretSpawned) return;
    wellSecretSpawned = true;
    spawnItem(
      'item_well_secret_key',
      'well_secret_key',
      outdoor.well.secretKeySpawnPos.x,
      outdoor.well.secretKeySpawnPos.y,
      outdoor.well.secretKeySpawnPos.z
    );
  };

  // Breakable Glass Bottles (Physics Objects to throw/shatter & distract!)
  const addBottle = (id: string, name: string, x: number, y: number, z: number, floorY: number) => {
    const b = buildBreakableBottle(id, name, x, y, z, floorY, mats);
    scene.add(b.mesh);
    b.interactMesh.userData = { interactKind: 'bottle', bottleId: id };
    bottles.push(b);
    interactables.push(b.interactMesh);
  };
  addBottle('bottle_living', 'Dusty Glass Bottle', -6.35, 0.61, 7.0, 0);
  addBottle('bottle_kitchen', 'Glass Pickle Jar', 6.3, 0.83, 6.4, 0);
  addBottle('bottle_storage', 'Old Oil Bottle', 7.8, 0.79, -3.7, 0);

  // --- GROUND CORRIDOR MAIN ELECTRICAL PANEL (Mission 1: Restore Electricity) ---
  const fuseBox = buildFuseBox(-2.51, 0, 2.4, Math.PI / 2, mats);
  scene.add(fuseBox.mesh);
  fuseBox.interactMesh.userData = { interactKind: 'special', specialId: 'main_fusebox' };
  specials.push(fuseBox);
  interactables.push(fuseBox.interactMesh);

  // --- BASEMENT CELLAR & SECRET PASSAGE ---
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 2.2, 12), mats.rustedIron);
  boiler.position.set(-8.8, -2.7, 1.2);
  scene.add(boiler);
  colliders.push({ id: 'col_boiler', minX: -9.6, maxX: -8.0, minY: -3.8, maxY: -1.5, minZ: 0.4, maxZ: 2.0, active: true });

  // Designated Hiding Furniture #2 (Basement Cellar Partition Screen) + Low Steam Pipe (crouch-under)
  const cellarScreen = buildHidingScreen('hide_cellar_screen', 'Cellar Wooden Partition', -10.6, -3.8, -2.0, Math.PI / 2, mats);
  scene.add(cellarScreen.group);
  colliders.push(cellarScreen.collider);
  cellarScreen.hideSpot.interactMesh.userData = { interactKind: 'hide', hideId: cellarScreen.hideSpot.id };
  hideSpots.push(cellarScreen.hideSpot);
  interactables.push(cellarScreen.hideSpot.interactMesh);

  const basementPipe = buildLowClearanceBeam('col_basement_low_pipe', -8.6, -3.8, -3.8, 2.6, 0.65, true, mats);
  scene.add(basementPipe.group);
  colliders.push(basementPipe.collider);

  // Basement Diary Table & Old Basement Diary (Mission 3: Discover the Secret)
  const cellarTable = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 0.8), mats.teakDark);
  cellarTable.position.set(-5.5, -3.8 + 0.36, -1.2);
  scene.add(cellarTable);
  colliders.push({ id: 'col_cellar_table', minX: -6.1, maxX: -4.9, minY: -3.8, maxY: -3.05, minZ: -1.65, maxZ: -0.75, active: true });

  const clueBasementDiary = buildClueNote(
    'clue_basement_diary',
    'Old Basement Diary',
    '1947 Entry: The East stone wall of the cellar hides a subterranean passage leading to the old Yantra chamber and sewer grate. Pull the iron wall lever mounted along the East cellar wall (Z: -0.45) to slide the Yantra slab aside.',
    -5.5,
    -3.07,
    -1.2,
    0.18
  );
  scene.add(clueBasementDiary.mesh);
  clueBasementDiary.interactMesh.userData = { interactKind: 'clue', clueId: clueBasementDiary.id };
  clues.push(clueBasementDiary);
  interactables.push(clueBasementDiary.interactMesh);

  const leverGrp = new THREE.Group();
  leverGrp.position.set(3.26, -2.4, -0.45);
  const leverPlate = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.24), mats.rustedIron);
  const leverArm = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 8), mats.tarnishedBrass);
  leverArm.rotation.z = 0.6;
  leverArm.position.set(-0.14, 0.08, 0);
  const leverHit = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.5), new THREE.MeshBasicMaterial({ visible: false }));
  leverGrp.add(leverPlate, leverArm, leverHit);
  scene.add(leverGrp);
  const leverSpec: SpecialInteractable = {
    id: 'secret_lever',
    kind: 'secret_lever',
    name: 'Hidden Stone Wall Lever',
    mesh: leverGrp,
    interactMesh: leverHit,
    pos: leverGrp.position.clone(),
  };
  leverHit.userData = { interactKind: 'special', specialId: 'secret_lever' };
  specials.push(leverSpec);
  interactables.push(leverHit);

  // Interactive Ritual Altar (3rd Ending: Purge the Curse!)
  const altarGrp = new THREE.Group();
  altarGrp.position.set(8.0, -3.8, 5.8);
  const altar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 1.1), mats.yantraMat);
  altar.position.y = 0.45;
  const altarHit = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 1.3), new THREE.MeshBasicMaterial({ visible: false }));
  altarHit.position.y = 0.6;
  altarGrp.add(altar, altarHit);
  scene.add(altarGrp);
  colliders.push({ id: 'col_altar', minX: 7.15, maxX: 8.85, minY: -3.8, maxY: -2.8, minZ: 5.2, maxZ: 6.4, active: true });

  const altarSpec: SpecialInteractable = {
    id: 'ritual_altar',
    kind: 'ritual_altar',
    name: 'Ancestral Yantra Altar',
    mesh: altarGrp,
    interactMesh: altarHit,
    pos: altarGrp.position.clone(),
  };
  altarHit.userData = { interactKind: 'special', specialId: 'ritual_altar' };
  specials.push(altarSpec);
  interactables.push(altarHit);

  const clue4 = buildClueNote(
    'clue_ritual_exit',
    'Ritualist Confession',
    'Three fates await: escape the Main Gate (Electricity + Brass Key + Yantra Seal), cut the Underground Sewer Grate (Bolt Cutters), or place the Yantra Seal on this Altar once power is restored to banish the curse forever.',
    8.0,
    -2.89,
    5.8,
    0.1
  );
  scene.add(clue4.mesh);
  clue4.interactMesh.userData = { interactKind: 'clue', clueId: clue4.id };
  clues.push(clue4);
  interactables.push(clue4.interactMesh);

  const tunnelGrate = buildTunnelGrate(8.0, -3.8, 11.88, mats);
  scene.add(tunnelGrate.mesh);
  tunnelGrate.interactMesh.userData = { interactKind: 'special', specialId: 'tunnel_grate' };
  specials.push(tunnelGrate);
  interactables.push(tunnelGrate.interactMesh);
  colliders.push({ id: 'col_tunnel_grate', minX: 7.1, maxX: 8.9, minY: -3.8, maxY: -1.0, minZ: 11.65, maxZ: 12.15, active: true });

  // Bulbs tagged by roomId for working light switches!
  const bulbLocations: { roomId: string; x: number; y: number; z: number; floor: MansionLightBulb['floor']; intensity: number; dist: number }[] = [
    { roomId: 'foyer', x: 0, y: 3.35, z: 7.2, floor: 'ground', intensity: 2.8, dist: 12 },
    { roomId: 'ground_corridor', x: 0, y: 3.35, z: -1.5, floor: 'ground', intensity: 2.4, dist: 11 },
    { roomId: 'living_room', x: -7.5, y: 3.35, z: 6.5, floor: 'ground', intensity: 2.6, dist: 12 },
    { roomId: 'kitchen', x: 7.5, y: 3.35, z: 6.5, floor: 'ground', intensity: 2.6, dist: 12 },
    { roomId: 'study_alcove', x: 7.5, y: 3.35, z: -8.0, floor: 'ground', intensity: 2.2, dist: 10 },
    { roomId: 'upper_gallery', x: 0, y: 7.35, z: 2.0, floor: 'first', intensity: 2.6, dist: 12 },
    { roomId: 'master_bedroom', x: -7.5, y: 7.35, z: 6.5, floor: 'first', intensity: 2.4, dist: 11 },
    { roomId: 'guest_bedroom', x: 7.5, y: 7.35, z: 6.5, floor: 'first', intensity: 2.4, dist: 11 },
    { roomId: 'attic', x: 0, y: 10.5, z: 0, floor: 'attic', intensity: 2.0, dist: 12 },
    { roomId: 'basement_cellar', x: -3.0, y: -0.45, z: -6.0, floor: 'basement', intensity: 2.4, dist: 12 },
    { roomId: 'secret_passage', x: 8.0, y: -0.45, z: 6.5, floor: 'basement', intensity: 2.0, dist: 11 },
  ];

  const bulbSphereGeo = new THREE.SphereGeometry(0.08, 8, 8);
  disposableGeos.push(bulbSphereGeo);

  bulbLocations.forEach((b, idx) => {
    const bulbMesh = new THREE.Mesh(bulbSphereGeo, mats.bulbOff);
    bulbMesh.position.set(b.x, b.y, b.z);
    scene.add(bulbMesh);

    const light = new THREE.PointLight(0xffb86c, 0.16, b.dist, 1.8);
    light.position.set(b.x, b.y - 0.15, b.z);
    scene.add(light);

    bulbs.push({
      roomId: b.roomId,
      light,
      bulbMesh,
      baseIntensity: b.intensity,
      floor: b.floor,
      flickerSeed: idx * 1.73,
    });
  });

  // Atmospheric Dust Motes
  const dustCount = graphics.dustCount;
  const dustPositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPositions[i * 3] = (Math.random() - 0.5) * 23;
    dustPositions[i * 3 + 1] = -3.5 + Math.random() * 14.0;
    dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 23;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  disposableGeos.push(dustGeo);

  const dustMat = new THREE.PointsMaterial({
    color: 0xd6cfc2,
    size: 0.045,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.frustumCulled = false;
  scene.add(dustPoints);

  const undergroundSec = buildUndergroundAndSecurity(
    scene,
    mats,
    colliders,
    raycastWallMeshes,
    doors,
    worldItems,
    evidenceItems,
    specials,
    interactables
  );

  const village = buildVillageWorld(
    scene,
    mats,
    colliders,
    raycastWallMeshes,
    doors,
    hideSpots,
    worldItems,
    evidenceItems,
    interactables
  );

  const car = createEstateCar(scene, -4.2, 0, 50.5, Math.PI, mats);
  car.interactMesh.userData = { interactKind: 'car' };
  interactables.push(car.interactMesh);

  const canalBoat = buildSubterraneanCanalAndBoat(
    scene,
    mats,
    colliders,
    specials,
    interactables
  );

  return {
    mats,
    colliders,
    raycastWallMeshes,
    doors,
    drawers,
    hideSpots,
    movableProps,
    windows,
    wallSwitches,
    bottles,
    worldItems,
    clues,
    evidenceItems,
    framedPhotos: familyPhotoBuild.framedPhotos,
    mirrors,
    telephones,
    bookshelf: shelfBuild.entity,
    specials,
    bulbs,
    dustPoints,
    pendulum: clockObj.pendulum,
    rockingChair,
    candleFlames: houseDecor.candleFlames,
    secretWallMesh,
    secretWallCollider,
    outdoor,
    undergroundSec,
    village,
    car,
    canalBoat,
    spawnWellSecretKey,
    interactables,
    dispose: () => {
      envTex.dispose();
      mats.dispose();
      dustMat.dispose();
      familyPhotoBuild.disposableTexs.forEach((t) => t.dispose());
      familyPhotoBuild.disposableMats.forEach((m) => m.dispose());
      familyPhotoBuild.disposableGeos.forEach((g) => g.dispose());
      houseDecor.disposableTexs.forEach((t) => t.dispose());
      houseDecor.disposableMats.forEach((m) => m.dispose());
      houseDecor.disposableGeos.forEach((g) => g.dispose());
      outdoor.disposableMats.forEach((m) => m.dispose());
      outdoor.disposableGeos.forEach((g) => g.dispose());
      undergroundSec.disposableMats.forEach((m) => m.dispose());
      undergroundSec.disposableGeos.forEach((g) => g.dispose());
      village.disposableMats.forEach((m) => m.dispose());
      village.disposableGeos.forEach((g) => g.dispose());
      canalBoat.disposableMats.forEach((m) => m.dispose());
      canalBoat.disposableGeos.forEach((g) => g.dispose());
      car.dispose();
      disposableGeos.forEach((g) => g.dispose());
    },
  };
}
