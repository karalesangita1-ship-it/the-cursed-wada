import * as THREE from 'three';
import { MaterialLibrary } from './materials';
import { createMotorcycle, MotorcycleEntity } from './motorcycle';
import {
  BoxCollider,
  buildCupboardWithDrawer,
  buildHidingScreen,
  buildHingedDoor,
  buildPushableCrate,
  buildWardrobe,
  buildWellAlligator,
  DoorEntity,
  DrawerEntity,
  HideSpotEntity,
  MovablePropEntity,
  SpecialInteractable,
  WellAlligatorRig,
} from './props';
import { ItemId } from './types';

export interface WellAssembly {
  specialPulley: SpecialInteractable;
  specialEscape: SpecialInteractable;
  crankHandleMesh: THREE.Group;
  pulleyWheel: THREE.Mesh;
  ropeMesh: THREE.Mesh;
  bucketGroup: THREE.Group;
  wellWaterMesh: THREE.Mesh;
  wellRippleMesh: THREE.Mesh;
  alligator: WellAlligatorRig;
  secretKeySpawnPos: THREE.Vector3;
}

export interface OuterGateAssembly {
  special: SpecialInteractable;
  mechSpecial: SpecialInteractable;
  gateL: THREE.Group;
  gateR: THREE.Group;
  padlockMesh: THREE.Mesh;
  boltTop: THREE.Mesh;
  boltMid: THREE.Mesh;
  boltBot: THREE.Mesh;
  mechGearMesh: THREE.Group;
  mechChainMesh: THREE.Group;
  mechPinMesh: THREE.Mesh;
  mechCrankGroup: THREE.Group;
  mechLeverArm: THREE.Group;
  collider: BoxCollider;
  isOpen: boolean;
  openProgress: number;
}

export interface BuiltOutdoorWorld {
  motorcycle: MotorcycleEntity;
  well: WellAssembly;
  outerGate: OuterGateAssembly;
  shedDoor: DoorEntity;
  garageDoor: DoorEntity;
  sideGateDoor: DoorEntity;
  watchmanDoor: DoorEntity;
  garageDrawer: DrawerEntity;
  garageDrawerAnchor: THREE.Vector3;
  templeIdolProp: MovablePropEntity;
  gardenStoneProp: MovablePropEntity;
  tankBoxProp: MovablePropEntity;
  undergroundEscapeDoor: SpecialInteractable;
  backyardWaterMesh: THREE.Mesh;
  outdoorLights: THREE.PointLight[];
  disposableGeos: THREE.BufferGeometry[];
  disposableMats: THREE.Material[];
}

export function buildOutdoorWorld(
  scene: THREE.Scene,
  mats: MaterialLibrary,
  colliders: BoxCollider[],
  raycastWallMeshes: THREE.Object3D[],
  doors: DoorEntity[],
  drawers: DrawerEntity[],
  hideSpots: HideSpotEntity[],
  movableProps: MovablePropEntity[],
  specials: SpecialInteractable[],
  interactables: THREE.Object3D[]
): BuiltOutdoorWorld {
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];
  const outdoorLights: THREE.PointLight[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  // 1. Extended Ground Terrain (240m x 260m) + Cobblestone Courtyard + Forest & Village Road
  const groundGeo = trackGeo(new THREE.PlaneGeometry(240, 260));
  groundGeo.rotateX(-Math.PI / 2);
  const groundMesh = new THREE.Mesh(groundGeo, mats.terrainGround);
  groundMesh.position.set(0, -0.02, 30);
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);

  // Courtyard cobblestone apron & pathways
  const addCobblePatch = (x: number, z: number, w: number, d: number) => {
    const geo = trackGeo(new THREE.BoxGeometry(w, 0.05, d));
    const m = new THREE.Mesh(geo, mats.cobbleStone);
    m.position.set(x, -0.01, z);
    m.receiveShadow = true;
    scene.add(m);
  };
  addCobblePatch(0, 19.5, 16, 16); // Central courtyard plaza
  addCobblePatch(0, 31, 4.4, 11); // Approach to Outer Gate
  addCobblePatch(-11, 13, 14, 2.8); // West path to Shed & Garden
  addCobblePatch(15.5, 18, 12, 3.6); // Driveway to Broken Garage

  // Forest & Village Road extending South from Outer Gate (Z: 35 .. 127)
  const roadGeo = trackGeo(new THREE.PlaneGeometry(6.0, 92));
  roadGeo.rotateX(-Math.PI / 2);
  const roadMesh = new THREE.Mesh(roadGeo, mats.forestRoad);
  roadMesh.position.set(0, -0.004, 81);
  roadMesh.receiveShadow = true;
  scene.add(roadMesh);

  // Subtle moonlight lamps near outer porch & temple
  const porchLantern = new THREE.PointLight(0xd97706, 1.35, 12, 1.8);
  porchLantern.position.set(0, 2.8, 13.0);
  scene.add(porchLantern);
  outdoorLights.push(porchLantern);

  // 2. Broken Boundary Walls around Estate (X=±31, Z=-31, Z=36 with gate gap)
  const addBoundaryWall = (minX: number, maxX: number, minZ: number, maxZ: number, height = 2.6) => {
    const sx = maxX - minX;
    const sz = maxZ - minZ;
    const geo = trackGeo(new THREE.BoxGeometry(sx, height, sz));
    const mesh = new THREE.Mesh(geo, mats.basementStone);
    mesh.position.set((minX + maxX) / 2, height / 2, (minZ + maxZ) / 2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    raycastWallMeshes.push(mesh);
    colliders.push({
      id: `col_bound_${colliders.length}`,
      minX,
      maxX,
      minY: 0,
      maxY: height + 0.6,
      minZ,
      maxZ,
      active: true,
    });
  };

  // Broken West Wall Split around Breach Gap (Z in [-18.5, -15.5]) + East Wall Split around Side Gate (Z in [4.1, 5.9])
  addBoundaryWall(-31.4, -30.8, -31.4, -18.5, 2.5); // West N
  addBoundaryWall(-31.4, -30.8, -15.5, 36.2, 2.5);  // West S
  // Broken rubble sill & flanking shattered stones at West Breach
  const rubbleSill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.24, 3.0)), mats.basementStone);
  rubbleSill.position.set(-31.1, 0.12, -17.0);
  scene.add(rubbleSill);
  [[-31.6, -18.1], [-30.4, -15.9], [-31.9, -16.2]].forEach(([rx, rz]) => {
    const chunk = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.42, 0)), mats.basementStone);
    chunk.position.set(rx, 0.25, rz);
    scene.add(chunk);
  });

  addBoundaryWall(30.8, 31.4, -31.4, 4.1, 2.5);   // East N
  addBoundaryWall(30.8, 31.4, 5.9, 36.2, 2.5);    // East S
  const sideGateLintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.7, 0.45, 2.0)), mats.basementStone);
  sideGateLintel.position.set(31.1, 2.65, 5.0);
  scene.add(sideGateLintel);

  const sideGateDoorBuild = buildHingedDoor(
    'door_side_gate',
    'Locked East Compound Gate',
    31.1,
    0,
    5.0,
    'z',
    1,
    'well_secret_key',
    mats
  );
  scene.add(sideGateDoorBuild.root);
  doors.push(sideGateDoorBuild.door);
  colliders.push(sideGateDoorBuild.door.collider);
  sideGateDoorBuild.door.interactMesh.userData = { interactKind: 'door', doorId: 'door_side_gate' };
  interactables.push(sideGateDoorBuild.door.interactMesh);
  raycastWallMeshes.push(sideGateDoorBuild.door.interactMesh);

  addBoundaryWall(-31.0, 31.0, -31.4, -30.8, 2.4); // North wall
  addBoundaryWall(-31.0, -2.5, 35.7, 36.3, 2.6); // South-West wall
  addBoundaryWall(2.5, 31.0, 35.7, 36.3, 2.6); // South-East wall
  // Stone pillars flanking Outer Forest Exit Gate
  addBoundaryWall(-2.9, -2.4, 35.4, 36.6, 3.2);
  addBoundaryWall(2.4, 2.9, 35.4, 36.6, 3.2);

  // Outer Forest Exit Gate (X in [-2.4, 2.4], Z = 36.0) with 3 Sliding Bolts + Mechanism Lockbox
  const gateGroup = new THREE.Group();
  gateGroup.position.set(0, 0, 36.0);
  const gateL = new THREE.Group();
  gateL.position.set(-2.35, 0, 0);
  const gateR = new THREE.Group();
  gateR.position.set(2.35, 0, 0);

  const buildIronGateLeaf = (dir: 1 | -1): THREE.Group => {
    const g = new THREE.Group();
    const topBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 0.1, 0.1)), mats.rustedIron);
    topBar.position.set(dir * 1.15, 2.35, 0);
    const botBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 0.1, 0.1)), mats.rustedIron);
    botBar.position.set(dir * 1.15, 0.28, 0);
    g.add(topBar, botBar);
    for (let i = 0; i <= 7; i++) {
      const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6)), mats.rustedIron);
      bar.position.set(dir * (0.1 + i * 0.31), 1.3, 0);
      g.add(bar);
    }
    return g;
  };
  gateL.add(buildIronGateLeaf(1));
  gateR.add(buildIronGateLeaf(-1));

  const outerPadlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.3, 0.18)), mats.tarnishedBrass);
  outerPadlock.position.set(0, 1.35, -0.06);

  // 3 Horizontal Iron Locking Bolts spanning across the center seam (retract as gate crank turns!)
  const boltGeo = trackGeo(new THREE.BoxGeometry(1.15, 0.075, 0.09));
  const boltTop = new THREE.Mesh(boltGeo, mats.rustedIron);
  boltTop.position.set(0, 2.05, -0.08);
  const boltMid = new THREE.Mesh(boltGeo, mats.rustedIron);
  boltMid.position.set(0, 1.35, -0.08);
  const boltBot = new THREE.Mesh(boltGeo, mats.rustedIron);
  boltBot.position.set(0, 0.62, -0.08);

  const outerGateHit = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.6, 2.6, 0.8)),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  outerGateHit.position.set(0, 1.3, 0);
  gateGroup.add(gateL, gateR, outerPadlock, boltTop, boltMid, boltBot, outerGateHit);
  scene.add(gateGroup);

  // Main Gate Mechanical Gear/Winch Lockbox mounted on the East Pillar (X = 2.65, Z = 35.15)
  const mechBoxGrp = new THREE.Group();
  mechBoxGrp.position.set(2.65, 1.25, 35.15);
  const housing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.82, 0.34)), mats.rustedIron);
  const plate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.68, 0.05)), mats.teakDark);
  plate.position.z = -0.17;

  // Socket 1: Gear (hidden until installed)
  const mechGearMesh = new THREE.Group();
  mechGearMesh.position.set(-0.12, 0.14, -0.22);
  const gearDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 12)), mats.tarnishedBrass);
  gearDisc.rotation.x = Math.PI / 2;
  mechGearMesh.add(gearDisc);
  for (let t = 0; t < 8; t++) {
    const ang = (t / 8) * Math.PI * 2;
    const tooth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.03, 0.045)), mats.rustedIron);
    tooth.position.set(Math.cos(ang) * 0.12, Math.sin(ang) * 0.12, 0);
    mechGearMesh.add(tooth);
  }
  mechGearMesh.visible = false;

  // Socket 2: Chain (hidden until installed)
  const mechChainMesh = new THREE.Group();
  mechChainMesh.position.set(0.06, 0.0, -0.22);
  for (let i = 0; i < 4; i++) {
    const link = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.045, 0.012, 6, 10)), mats.rustedIron);
    link.position.set(0, -0.18 + i * 0.1, 0);
    mechChainMesh.add(link);
  }
  mechChainMesh.visible = false;

  // Socket 3: Shear Pin (hidden until installed)
  const mechPinMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 8)), mats.tarnishedBrass);
  mechPinMesh.rotation.z = Math.PI / 2;
  mechPinMesh.position.set(0.05, -0.24, -0.22);
  mechPinMesh.visible = false;

  // Crank Socket & Handle (hidden until gate_crank attached)
  const mechCrankGroup = new THREE.Group();
  mechCrankGroup.position.set(0.26, 0.12, -0.2);
  const mechCrankArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.24, 0.04)), mats.tarnishedBrass);
  mechCrankArm.position.y = 0.1;
  const mechCrankGrip = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.16, 8)), mats.teakWood);
  mechCrankGrip.rotation.x = Math.PI / 2;
  mechCrankGrip.position.set(0, 0.21, -0.09);
  mechCrankGroup.add(mechCrankArm, mechCrankGrip);
  mechCrankGroup.visible = false;

  // Mechanical Release Lever
  const mechLeverArm = new THREE.Group();
  mechLeverArm.position.set(-0.22, -0.2, -0.2);
  const lBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 8)), mats.rustedIron);
  lBar.position.y = 0.16;
  const lKnob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 8, 8)), mats.crimsonFabric);
  lKnob.position.y = 0.32;
  mechLeverArm.add(lBar, lKnob);
  mechLeverArm.rotation.z = 0.45;

  const mechHit = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.95, 1.15, 0.7)),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  mechHit.position.set(0, 0, -0.18);
  mechBoxGrp.add(
    housing,
    plate,
    mechGearMesh,
    mechChainMesh,
    mechPinMesh,
    mechCrankGroup,
    mechLeverArm,
    mechHit
  );
  scene.add(mechBoxGrp);

  const mechSpecial: SpecialInteractable = {
    id: 'gate_mechanism',
    kind: 'gate_mechanism',
    name: 'Main Gate Locking Mechanism',
    mesh: mechBoxGrp,
    interactMesh: mechHit,
    pos: mechBoxGrp.position.clone(),
  };
  mechHit.userData = { interactKind: 'special', specialId: 'gate_mechanism' };
  specials.push(mechSpecial);
  interactables.push(mechHit);

  const outerGateCollider: BoxCollider = {
    id: 'col_outer_exit_gate',
    minX: -2.4,
    maxX: 2.4,
    minY: 0,
    maxY: 2.8,
    minZ: 35.6,
    maxZ: 36.4,
    active: true,
  };
  colliders.push(outerGateCollider);
  const outerGateSpecial: SpecialInteractable = {
    id: 'outer_exit_gate',
    kind: 'outer_exit_gate',
    name: 'Outer Compound Exit Gate',
    mesh: gateGroup,
    interactMesh: outerGateHit,
    pos: new THREE.Vector3(0, 0, 36.0),
  };
  outerGateHit.userData = { interactKind: 'special', specialId: 'outer_exit_gate' };
  specials.push(outerGateSpecial);
  interactables.push(outerGateHit);

  // 3. Old Stone Well (-9.5, 0, 22.0) — Pulley Handle + Bucket + Well Escape
  const wellPos = new THREE.Vector3(-9.5, 0, 22.0);
  const wellGroup = new THREE.Group();
  wellGroup.position.copy(wellPos);

  const wellRim = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.15, 1.25, 0.92, 16, 1, true)),
    mats.basementStone
  );
  wellRim.position.y = 0.46;
  const wellCap = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.06, 0.16, 8, 16)),
    mats.basementStone
  );
  wellCap.rotation.x = Math.PI / 2;
  wellCap.position.y = 0.92;
  const wellPit = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.95, 14)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x030304 }))
  );
  wellPit.rotation.x = -Math.PI / 2;
  wellPit.position.y = 0.12;

  const wellWaterMesh = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(1.04, 20)),
    trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x0c2e2c,
        roughness: 0.14,
        metalness: 0.1,
        transparent: true,
        opacity: 0.86,
      })
    )
  );
  wellWaterMesh.rotation.x = -Math.PI / 2;
  wellWaterMesh.position.y = 0.44;

  const wellRippleMesh = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.32, 0.44, 20)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x4fd1c5,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
      })
    )
  );
  wellRippleMesh.rotation.x = -Math.PI / 2;
  wellRippleMesh.position.set(0.08, 0.455, 0.16);

  // Fierce 3D Alligator lurking inside the Old Stone Well water
  const alligator = buildWellAlligator(trackGeo, trackMat);
  alligator.root.position.set(0.14, 0.42, 0.24);
  alligator.root.rotation.y = Math.PI * 0.28;

  const postL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 1.75, 0.14)), mats.teakDark);
  postL.position.set(-1.05, 1.65, 0);
  const postR = postL.clone();
  postR.position.x = 1.05;
  const roofBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.14, 0.24)), mats.teakWood);
  roofBeam.position.set(0, 2.52, 0);
  const axle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 2.2, 8)), mats.rustedIron);
  axle.rotation.z = Math.PI / 2;
  axle.position.set(0, 1.92, 0);
  const pulleyWheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.18, 12)), mats.teakDark);
  pulleyWheel.rotation.z = Math.PI / 2;
  pulleyWheel.position.set(0, 1.92, 0);

  // Crank handle (hidden until player attaches well_handle)
  const crankHandleMesh = new THREE.Group();
  crankHandleMesh.position.set(1.12, 1.92, 0);
  const cArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.28, 0.04)), mats.rustedIron);
  cArm.position.y = 0.12;
  const cGrip = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 8)), mats.teakWood);
  cGrip.rotation.z = Math.PI / 2;
  cGrip.position.set(0.09, 0.24, 0);
  crankHandleMesh.add(cArm, cGrip);
  crankHandleMesh.visible = false;

  const ropeMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 1.6, 6)), mats.mattressCloth);
  ropeMesh.position.set(0, 1.15, 0);

  const bucketGroup = new THREE.Group();
  bucketGroup.position.set(0, 0.35, 0); // Starts submerged inside well shaft; rises to y=1.18 when cranked!
  const bucketBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.17, 0.32, 10)), mats.teakWood);
  bucketBody.position.y = 0.16;
  const bucketRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.22, 0.02, 6, 12)), mats.rustedIron);
  bucketRim.rotation.x = Math.PI / 2;
  bucketRim.position.y = 0.3;
  bucketGroup.add(bucketBody, bucketRim);

  const wellHit = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.5, 2.6, 2.5)),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  wellHit.position.y = 1.3;

  wellGroup.add(
    wellRim,
    wellCap,
    wellPit,
    wellWaterMesh,
    wellRippleMesh,
    alligator.root,
    postL,
    postR,
    roofBeam,
    axle,
    pulleyWheel,
    crankHandleMesh,
    ropeMesh,
    bucketGroup,
    wellHit
  );
  scene.add(wellGroup);

  colliders.push({
    id: 'col_old_well',
    minX: wellPos.x - 1.2,
    maxX: wellPos.x + 1.2,
    minY: 0,
    maxY: 2.8,
    minZ: wellPos.z - 1.2,
    maxZ: wellPos.z + 1.2,
    active: true,
  });

  const wellPulleySpecial: SpecialInteractable = {
    id: 'well_pulley',
    kind: 'well_pulley',
    name: 'Old Well Winch Mechanism',
    mesh: wellGroup,
    interactMesh: wellHit,
    pos: wellPos.clone(),
  };
  wellHit.userData = { interactKind: 'special', specialId: 'well_pulley' };
  specials.push(wellPulleySpecial);
  interactables.push(wellHit);

  // Separate escape prompt marker on side of well rim (only triggers once repaired & key collected)
  const wellEscapeHit = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.9, 1.1, 0.9)),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  wellEscapeHit.position.set(wellPos.x + 1.35, 1.0, wellPos.z);
  scene.add(wellEscapeHit);
  const wellEscapeSpecial: SpecialInteractable = {
    id: 'well_escape',
    kind: 'well_escape',
    name: 'Well Subterranean Winch Descent',
    mesh: wellGroup,
    interactMesh: wellEscapeHit,
    pos: wellEscapeHit.position.clone(),
  };
  wellEscapeHit.userData = { interactKind: 'special', specialId: 'well_escape' };
  specials.push(wellEscapeSpecial);
  interactables.push(wellEscapeHit);

  // 4. Small Abandoned Temple (12.5, 0, 23.0) with Pushable Idol Statue hiding temple_key
  const templeGrp = new THREE.Group();
  templeGrp.position.set(12.5, 0, 23.0);
  const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 0.36, 4.8)), mats.basementStone);
  plinth.position.y = 0.18;
  templeGrp.add(plinth);
  [
    [-1.9, -1.9],
    [1.9, -1.9],
    [-1.9, 1.9],
    [1.9, 1.9],
  ].forEach(([px, pz]) => {
    const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 2.7, 10)), mats.basementStone);
    col.position.set(px, 1.71, pz);
    col.castShadow = true;
    templeGrp.add(col);
  });
  const roofBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.0, 0.34, 5.0)), mats.basementStone);
  roofBase.position.y = 3.2;
  const shikhara = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.6, 2.2, 4)), mats.basementStone);
  shikhara.rotation.y = Math.PI / 4;
  shikhara.position.y = 4.45;
  const templeDiya = new THREE.PointLight(0xf59e0b, 1.6, 8.5, 2.0);
  templeDiya.position.set(0, 1.4, -0.6);
  templeGrp.add(roofBase, shikhara, templeDiya);
  outdoorLights.push(templeDiya);
  scene.add(templeGrp);

  // Pushable Heavy Idol Statue inside the temple hiding temple_key behind it!
  const templeIdolProp = buildPushableCrate(
    'prop_temple_idol',
    'Heavy Stone Temple Idol',
    12.5,
    0.36,
    24.1,
    new THREE.Vector3(-1, 0, 0),
    mats
  );
  scene.add(templeIdolProp.group);
  colliders.push(templeIdolProp.collider);
  templeIdolProp.interactMesh.userData = { interactKind: 'movable', propId: templeIdolProp.id };
  movableProps.push(templeIdolProp);
  interactables.push(templeIdolProp.interactMesh);

  // 5. Storage Shed (West Yard: X in [-24, -18.5], Z in [1.0, 7.0], door facing East at X=-18.5, Z=4.0)
  const addBuildingWall = (minX: number, maxX: number, minY: number, maxY: number, minZ: number, maxZ: number, mat: THREE.Material) => {
    const geo = trackGeo(new THREE.BoxGeometry(maxX - minX, maxY - minY, maxZ - minZ));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set((minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    raycastWallMeshes.push(mesh);
    colliders.push({
      id: `col_bld_${colliders.length}`,
      minX,
      maxX,
      minY,
      maxY,
      minZ,
      maxZ,
      active: true,
    });
  };

  addBuildingWall(-24.2, -23.9, 0, 3.0, 1.0, 7.0, mats.teakDark); // Back
  addBuildingWall(-24.0, -18.5, 0, 3.0, 0.85, 1.15, mats.teakDark); // North
  addBuildingWall(-24.0, -18.5, 0, 3.0, 6.85, 7.15, mats.teakDark); // South
  addBuildingWall(-18.65, -18.35, 0, 3.0, 1.0, 3.2, mats.teakDark); // East N
  addBuildingWall(-18.65, -18.35, 0, 3.0, 4.8, 7.0, mats.teakDark); // East S
  addBuildingWall(-18.65, -18.35, 2.55, 3.0, 3.2, 4.8, mats.teakDark); // Lintel
  addBuildingWall(-24.3, -18.2, 3.0, 3.2, 0.7, 7.3, mats.corrugatedMetal); // Shed roof

  const shedDoorBuild = buildHingedDoor('door_shed', 'Storage Shed Door', -18.5, 0, 4.0, 'z', 1, null, mats);
  scene.add(shedDoorBuild.root);
  doors.push(shedDoorBuild.door);
  colliders.push(shedDoorBuild.door.collider);
  shedDoorBuild.door.interactMesh.userData = { interactKind: 'door', doorId: 'door_shed' };
  interactables.push(shedDoorBuild.door.interactMesh);
  raycastWallMeshes.push(shedDoorBuild.door.interactMesh);

  // Workbench inside Storage Shed (holds Stun Gun + Stun Battery)
  addBuildingWall(-23.6, -22.2, 0, 0.86, 2.0, 5.2, mats.teakWood);

  // 6. Broken Garage (East Yard: X in [18.0, 25.0], Z in [14.0, 22.0], door facing West at X=18.0, Z=18.0)
  addBuildingWall(24.7, 25.0, 0, 3.4, 14.0, 22.0, mats.plasterWall); // Back
  addBuildingWall(18.0, 25.0, 0, 3.4, 13.85, 14.15, mats.plasterWall); // North
  addBuildingWall(18.0, 25.0, 0, 3.4, 21.85, 22.15, mats.plasterWall); // South
  addBuildingWall(17.85, 18.15, 0, 3.4, 14.0, 17.2, mats.plasterWall); // West N
  addBuildingWall(17.85, 18.15, 0, 3.4, 18.8, 22.0, mats.plasterWall); // West S
  addBuildingWall(17.85, 18.15, 2.55, 3.4, 17.2, 18.8, mats.teakDark); // Lintel
  addBuildingWall(17.7, 25.2, 3.4, 3.65, 13.7, 22.3, mats.corrugatedMetal); // Garage roof

  const garageDoorBuild = buildHingedDoor(
    'door_garage',
    'Broken Garage Door',
    18.0,
    0,
    18.0,
    'z',
    -1,
    'garage_key',
    mats
  );
  scene.add(garageDoorBuild.root);
  doors.push(garageDoorBuild.door);
  colliders.push(garageDoorBuild.door.collider);
  garageDoorBuild.door.interactMesh.userData = { interactKind: 'door', doorId: 'door_garage' };
  interactables.push(garageDoorBuild.door.interactMesh);
  raycastWallMeshes.push(garageDoorBuild.door.interactMesh);

  // Locked Garage Drawer (opened by temple_key -> reveals motorcycle_key!)
  const garageDrawerCup = buildCupboardWithDrawer(
    'drawer_garage_locked',
    'Locked Garage Tool Drawer',
    22.8,
    0,
    15.0,
    0,
    mats
  );
  garageDrawerCup.drawer.lockedBy = 'temple_key';
  scene.add(garageDrawerCup.group);
  colliders.push(garageDrawerCup.collider);
  garageDrawerCup.drawer.interactMesh.userData = {
    interactKind: 'drawer',
    drawerId: garageDrawerCup.drawer.id,
  };
  drawers.push(garageDrawerCup.drawer);
  interactables.push(garageDrawerCup.drawer.interactMesh);

  // 7. 3D Playable Motorcycle parked inside the Broken Garage (facing West out the door!)
  const motorcycle = createMotorcycle(21.4, 0, 18.2, Math.PI / 2, mats);
  scene.add(motorcycle.group);
  motorcycle.interactMesh.userData = { interactKind: 'motorcycle' };
  interactables.push(motorcycle.interactMesh);

  // 8. Abandoned Garden (West/NW Yard) — Garden Stone & Bench
  const gardenBench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.5, 0.65)), mats.basementStone);
  gardenBench.position.set(-20.0, 0.25, -11.5);
  scene.add(gardenBench);
  colliders.push({
    id: 'col_garden_bench',
    minX: -21.1,
    maxX: -18.9,
    minY: 0,
    maxY: 0.7,
    minZ: -11.85,
    maxZ: -11.15,
    active: true,
  });

  const gardenStoneProp = buildPushableCrate(
    'prop_garden_stone',
    'Mossy Garden Stone',
    -19.5,
    0,
    -7.8,
    new THREE.Vector3(0, 0, -1),
    mats
  );
  scene.add(gardenStoneProp.group);
  colliders.push(gardenStoneProp.collider);
  gardenStoneProp.interactMesh.userData = { interactKind: 'movable', propId: gardenStoneProp.id };
  movableProps.push(gardenStoneProp);
  interactables.push(gardenStoneProp.interactMesh);

  // 9. Graveyard (North Yard, Z in [-29, -17], X in [-13, +4]) — InstancedMesh Tombstones
  const tombGeo = trackGeo(new THREE.BoxGeometry(0.68, 1.15, 0.24));
  const graveCount = 18;
  const graveInst = new THREE.InstancedMesh(tombGeo, mats.basementStone, graveCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < graveCount; i++) {
    const col = i % 6;
    const row = Math.floor(i / 6);
    const gx = -11.5 + col * 2.8 + ((i * 7) % 3) * 0.25;
    const gz = -27.5 + row * 3.8 + ((i * 5) % 2) * 0.35;
    dummy.position.set(gx, 0.55, gz);
    dummy.rotation.set(((i % 3) - 1) * 0.08, ((i % 5) - 2) * 0.09, ((i % 4) - 1.5) * 0.07);
    dummy.updateMatrix();
    graveInst.setMatrixAt(i, dummy.matrix);
    colliders.push({
      id: `col_grave_${i}`,
      minX: gx - 0.4,
      maxX: gx + 0.4,
      minY: 0,
      maxY: 1.3,
      minZ: gz - 0.2,
      maxZ: gz + 0.2,
      active: true,
    });
  }
  graveInst.computeBoundingSphere();
  graveInst.castShadow = true;
  graveInst.receiveShadow = true;
  scene.add(graveInst);

  // 10. Water Tank Tower (NE Yard: 20.5, 0, -14.5) + Broken Wooden Box underneath
  const tankGrp = new THREE.Group();
  tankGrp.position.set(20.5, 0, -14.5);
  [
    [-1.4, -1.4],
    [1.4, -1.4],
    [-1.4, 1.4],
    [1.4, 1.4],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 5.4, 6)), mats.rustedIron);
    leg.position.set(lx, 2.7, lz);
    tankGrp.add(leg);
    colliders.push({
      id: `col_wt_leg_${colliders.length}`,
      minX: 20.5 + lx - 0.2,
      maxX: 20.5 + lx + 0.2,
      minY: 0,
      maxY: 3.0,
      minZ: -14.5 + lz - 0.2,
      maxZ: -14.5 + lz + 0.2,
      active: true,
    });
  });
  const tankDrum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.75, 1.75, 2.6, 16)), mats.rustedIron);
  tankDrum.position.y = 6.7;
  tankGrp.add(tankDrum);
  scene.add(tankGrp);

  const tankBoxProp = buildPushableCrate(
    'prop_tank_box',
    'Broken Wooden Box',
    20.5,
    0,
    -14.5,
    new THREE.Vector3(-1, 0, 0),
    mats
  );
  scene.add(tankBoxProp.group);
  colliders.push(tankBoxProp.collider);
  tankBoxProp.interactMesh.userData = { interactKind: 'movable', propId: tankBoxProp.id };
  movableProps.push(tankBoxProp);
  interactables.push(tankBoxProp.interactMesh);

  // 11. Underground Tunnel Entrance Ruin (SE Courtyard: X=8.0, Z: 12.1 -> 17.8)
  // Flanking stone side walls along the descending stairs so cellar blends naturally into courtyard
  addBuildingWall(6.85, 7.15, -3.8, 0.9, 12.0, 17.8, mats.basementStone);
  addBuildingWall(8.85, 9.15, -3.8, 0.9, 12.0, 17.8, mats.basementStone);
  addBuildingWall(7.0, 9.0, 0.6, 0.9, 12.0, 13.5, mats.basementStone); // Short bulkhead lip

  // Secret Underground Passage Forest Breakout Hatch (in Secret Basement Chamber East Alcove)
  const escHatchGrp = new THREE.Group();
  escHatchGrp.position.set(11.65, -3.8, 9.2);
  const hatchFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 2.3, 1.6)), mats.rustedIron);
  hatchFrame.position.y = 1.15;
  const hatchHit = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.7, 2.4, 1.8)),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hatchHit.position.set(-0.2, 1.15, 0);
  escHatchGrp.add(hatchFrame, hatchHit);
  scene.add(escHatchGrp);
  const undergroundEscapeDoor: SpecialInteractable = {
    id: 'underground_escape_door',
    kind: 'underground_escape_door',
    name: 'Secret Subterranean Forest Passage',
    mesh: escHatchGrp,
    interactMesh: hatchHit,
    pos: escHatchGrp.position.clone(),
  };
  hatchHit.userData = { interactKind: 'special', specialId: 'underground_escape_door' };
  specials.push(undergroundEscapeDoor);
  interactables.push(hatchHit);

  // 12. Overgrown Trees & Bushes (InstancedMesh for crisp 30+ FPS on Android)
  const treeCoords: [number, number, number][] = [];
  // Perimeter forest outside walls + flanking Forest Road
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const rad = 35 + (i % 5) * 4.5;
    const tx = Math.cos(a) * rad;
    const tz = Math.sin(a) * rad;
    // Keep Forest Road lane clear
    if (tz > 34 && Math.abs(tx) < 4.5) continue;
    treeCoords.push([tx, tz, 0.85 + (i % 4) * 0.2]);
  }
  // Forest & Village road corridor trees (flank wide around Village structures Z=50..98)
  for (let rz = 40; rz <= 118; rz += 8) {
    const inVillageZone = rz >= 50 && rz <= 96;
    const offset = inVillageZone ? 22.5 : 5.8;
    treeCoords.push([-offset - (rz % 3), rz, 1.05]);
    treeCoords.push([offset + (rz % 4) * 0.6, rz + 2, 1.12]);
  }
  // A few gnarled trees inside abandoned garden & graveyard
  treeCoords.push([-25.5, -14, 0.95], [-26.5, 16, 1.0], [-14.5, -26.5, 1.1], [25.5, -24, 1.05]);

  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.42, 4.8, 7));
  const crownGeo = trackGeo(new THREE.ConeGeometry(2.2, 5.4, 7));
  const trunkInst = new THREE.InstancedMesh(trunkGeo, mats.treeBark, treeCoords.length);
  const crownInst = new THREE.InstancedMesh(crownGeo, mats.treeFoliage, treeCoords.length);

  treeCoords.forEach(([tx, tz, sc], idx) => {
    dummy.position.set(tx, 2.4 * sc, tz);
    dummy.rotation.set(0, idx * 0.7, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx, 5.8 * sc, tz);
    dummy.scale.set(sc, sc * 1.15, sc);
    dummy.updateMatrix();
    crownInst.setMatrixAt(idx, dummy.matrix);

    if (Math.abs(tx) < 33 && Math.abs(tz) < 38) {
      colliders.push({
        id: `col_tree_${idx}`,
        minX: tx - 0.45 * sc,
        maxX: tx + 0.45 * sc,
        minY: 0,
        maxY: 4.5,
        minZ: tz - 0.45 * sc,
        maxZ: tz + 0.45 * sc,
        active: true,
      });
    }
  });
  trunkInst.computeBoundingSphere();
  crownInst.computeBoundingSphere();
  scene.add(trunkInst, crownInst);

  // Overgrown Bushes (InstancedMesh)
  const bushGeo = trackGeo(new THREE.DodecahedronGeometry(0.75, 0));
  const bushCount = 48;
  const bushInst = new THREE.InstancedMesh(bushGeo, mats.treeFoliage, bushCount);
  for (let i = 0; i < bushCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const bx = i < 24 ? -28 + (i % 6) * 2.6 : side * (16 + (i % 5) * 2.8);
    const bz = i < 24 ? -16 + Math.floor(i / 6) * 6.5 : -24 + (i % 12) * 4.8;
    dummy.position.set(bx, 0.48, bz);
    dummy.rotation.set(0, i * 0.9, 0);
    dummy.scale.set(1.1 + (i % 3) * 0.25, 0.72, 1.0);
    dummy.updateMatrix();
    bushInst.setMatrixAt(i, dummy.matrix);
  }
  bushInst.computeBoundingSphere();
  scene.add(bushInst);

  // 13. Watchman's Gatehouse (Chowkidar Cabin: X in [-9.6, -4.6], Z in [27.5, 33.0], door East at -4.6, 0, 30.2)
  addBuildingWall(-9.75, -9.45, 0, 2.9, 27.5, 33.0, mats.plasterWall); // West back
  addBuildingWall(-9.6, -4.6, 0, 2.9, 27.35, 27.65, mats.plasterWall); // North
  addBuildingWall(-9.6, -4.6, 0, 2.9, 32.85, 33.15, mats.plasterWall); // South
  addBuildingWall(-4.75, -4.45, 0, 2.9, 27.5, 29.4, mats.plasterWall); // East N
  addBuildingWall(-4.75, -4.45, 0, 2.9, 31.0, 33.0, mats.plasterWall); // East S
  addBuildingWall(-4.75, -4.45, 2.55, 2.9, 29.4, 31.0, mats.teakDark); // Lintel
  addBuildingWall(-9.8, -4.3, 2.9, 3.18, 27.2, 33.3, mats.corrugatedMetal); // Roof

  const watchmanDoorBuild = buildHingedDoor(
    'door_watchman',
    "Watchman's Gatehouse Door",
    -4.6,
    0,
    30.2,
    'z',
    1,
    null,
    mats
  );
  scene.add(watchmanDoorBuild.root);
  doors.push(watchmanDoorBuild.door);
  colliders.push(watchmanDoorBuild.door.collider);
  watchmanDoorBuild.door.interactMesh.userData = { interactKind: 'door', doorId: 'door_watchman' };
  interactables.push(watchmanDoorBuild.door.interactMesh);
  raycastWallMeshes.push(watchmanDoorBuild.door.interactMesh);

  // Watchman desk + lantern inside Gatehouse
  addBuildingWall(-8.9, -7.7, 0, 0.78, 29.6, 31.2, mats.teakDark);
  const watchmanLantern = new THREE.PointLight(0xf59e0b, 1.35, 8.5, 1.9);
  watchmanLantern.position.set(-7.1, 2.35, 30.2);
  scene.add(watchmanLantern);
  outdoorLights.push(watchmanLantern);

  // Hidable Steel Locker inside Watchman's Gatehouse
  const watchmanLocker = buildWardrobe(
    'hide_watchman_locker',
    "Watchman's Steel Locker",
    -8.6,
    0,
    28.3,
    0,
    mats
  );
  scene.add(watchmanLocker.group);
  colliders.push(watchmanLocker.collider);
  watchmanLocker.hideSpot.interactMesh.userData = {
    interactKind: 'hide',
    hideId: watchmanLocker.hideSpot.id,
  };
  hideSpots.push(watchmanLocker.hideSpot);
  interactables.push(watchmanLocker.hideSpot.interactMesh);

  // 14. Outdoor Garden & Courtyard Hiding Spots (Dense Bushes & Timber Crates)
  const addBushHideSpot = (id: string, name: string, x: number, z: number, rotY: number) => {
    const scr = buildHidingScreen(id, name, x, 0, z, rotY, mats);
    // Dress outdoor hiding screen in dense overgrown garden foliage so it looks natural outside
    const hedge = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(1.05, 0)), mats.treeFoliage);
    hedge.position.set(0, 0.9, 0.25);
    hedge.scale.set(1.25, 1.05, 0.72);
    scr.group.add(hedge);
    scene.add(scr.group);
    colliders.push(scr.collider);
    scr.hideSpot.interactMesh.userData = { interactKind: 'hide', hideId: scr.hideSpot.id };
    hideSpots.push(scr.hideSpot);
    interactables.push(scr.hideSpot.interactMesh);
  };
  addBushHideSpot('hide_garden_bush', 'Dense Garden Hedge', -15.2, 13.8, Math.PI / 2);
  addBushHideSpot('hide_well_bush', 'Courtyard Banyan Scrub', -13.6, 25.4, Math.PI * 0.25);
  addBushHideSpot('hide_temple_crates', 'Temple Yard Supply Alcove', 15.8, 26.8, -Math.PI * 0.3);

  // 15. Instanced Grass Tufts across Garden, Graveyard & Compound Edges (single draw call)
  const grassBladeGeo = trackGeo(new THREE.ConeGeometry(0.09, 0.38, 4));
  const grassCount = 150;
  const grassInst = new THREE.InstancedMesh(grassBladeGeo, mats.treeFoliage, grassCount);
  for (let i = 0; i < grassCount; i++) {
    const angle = (i * 2.39996) % (Math.PI * 2);
    const radius = 14.5 + (i % 19) * 0.95;
    let gx = Math.cos(angle) * radius;
    let gz = Math.sin(angle) * radius;
    if (gz > 26 && Math.abs(gx) < 3.5) gx += gx >= 0 ? 5.5 : -5.5;
    dummy.position.set(gx, 0.16, gz);
    dummy.rotation.set(((i % 5) - 2) * 0.08, i * 1.1, ((i % 3) - 1) * 0.07);
    dummy.scale.set(0.9 + (i % 3) * 0.25, 0.8 + (i % 4) * 0.22, 0.9);
    dummy.updateMatrix();
    grassInst.setMatrixAt(i, dummy.matrix);
  }
  grassInst.computeBoundingSphere();
  scene.add(grassInst);

  // 16. Flooded Backside Water Pool (North of Mansion Z: -17.8 .. -12.18, right outside win_backyard!)
  const poolBedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0d1514,
      roughness: 0.94,
    })
  );
  const poolBed = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(19.0, 5.6)), poolBedMat);
  poolBed.rotation.x = -Math.PI / 2;
  poolBed.position.set(1.0, 0.015, -15.0);
  poolBed.receiveShadow = true;

  const backyardWaterMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0f2f35,
      roughness: 0.14,
      metalness: 0.08,
      transparent: true,
      opacity: 0.84,
    })
  );
  const backyardWaterMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(19.0, 5.6, 16, 6)), backyardWaterMat);
  backyardWaterMesh.rotation.x = -Math.PI / 2;
  backyardWaterMesh.position.set(1.0, 0.14, -15.0);
  backyardWaterMesh.receiveShadow = true;
  scene.add(poolBed, backyardWaterMesh);

  // Low walkable mossy stone edge curbing along pool perimeter (zero entrapment)
  const curbN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(19.2, 0.18, 0.24)), mats.basementStone);
  curbN.position.set(1.0, 0.09, -17.8);
  const curbW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.18, 5.7)), mats.basementStone);
  curbW.position.set(-8.5, 0.09, -15.0);
  const curbE = curbW.clone();
  curbE.position.x = 10.5;
  scene.add(curbN, curbW, curbE);

  // Subtle moonlight reflection lamp hovering softly over the backside water outside win_backyard
  const backPoolLight = new THREE.PointLight(0x38bdf8, 0.72, 11, 2.0);
  backPoolLight.position.set(4.8, 1.9, -13.9);
  scene.add(backPoolLight);
  outdoorLights.push(backPoolLight);

  return {
    motorcycle,
    well: {
      specialPulley: wellPulleySpecial,
      specialEscape: wellEscapeSpecial,
      crankHandleMesh,
      pulleyWheel,
      ropeMesh,
      bucketGroup,
      wellWaterMesh,
      wellRippleMesh,
      alligator,
      secretKeySpawnPos: new THREE.Vector3(wellPos.x, 1.24, wellPos.z),
    },
    outerGate: {
      special: outerGateSpecial,
      mechSpecial,
      gateL,
      gateR,
      padlockMesh: outerPadlock,
      boltTop,
      boltMid,
      boltBot,
      mechGearMesh,
      mechChainMesh,
      mechPinMesh,
      mechCrankGroup,
      mechLeverArm,
      collider: outerGateCollider,
      isOpen: false,
      openProgress: 0,
    },
    shedDoor: shedDoorBuild.door,
    garageDoor: garageDoorBuild.door,
    sideGateDoor: sideGateDoorBuild.door,
    watchmanDoor: watchmanDoorBuild.door,
    garageDrawer: garageDrawerCup.drawer,
    garageDrawerAnchor: garageDrawerCup.itemAnchor,
    templeIdolProp,
    gardenStoneProp,
    tankBoxProp,
    undergroundEscapeDoor,
    backyardWaterMesh,
    outdoorLights,
    disposableGeos,
    disposableMats,
  };
}
