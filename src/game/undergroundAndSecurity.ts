import * as THREE from 'three';
import { EVIDENCE_BY_ID } from './evidenceData';
import { MaterialLibrary } from './materials';
import {
  BoxCollider,
  buildEvidenceProp,
  buildHingedDoor,
  createItemMesh,
  DoorEntity,
  EvidenceWorldEntity,
  SpecialInteractable,
  WorldItemEntity,
} from './props';
import { ItemId } from './types';

export interface CctvCameraView {
  id: string;
  name: string;
  pos: THREE.Vector3;
  lookAt: THREE.Vector3;
}

export interface DrainValveEntity {
  index: 0 | 1 | 2;
  id: string;
  name: string;
  wheelMesh: THREE.Group;
  interactMesh: THREE.Mesh;
  turned: boolean;
}

export interface BuiltUndergroundAndSecurity {
  waterMesh: THREE.Mesh;
  waterMat: THREE.MeshStandardMaterial;
  generatorBeaconMat: THREE.MeshStandardMaterial;
  generatorGroup: THREE.Group;
  cctvMonitorMats: THREE.MeshStandardMaterial[];
  cctvStatusMat: THREE.MeshStandardMaterial;
  cctvCameras: CctvCameraView[];
  pumpLedMat: THREE.MeshStandardMaterial;
  drainValves: DrainValveEntity[];
  hospitalBulbs: { light: THREE.PointLight; bulbMesh: THREE.Mesh; baseIntensity: number }[];
  cctvBulb: { light: THREE.PointLight; bulbMesh: THREE.Mesh; baseIntensity: number };
  disposableGeos: THREE.BufferGeometry[];
  disposableMats: THREE.Material[];
}

export function buildUndergroundAndSecurity(
  scene: THREE.Scene,
  mats: MaterialLibrary,
  colliders: BoxCollider[],
  raycastWallMeshes: THREE.Object3D[],
  doors: DoorEntity[],
  worldItems: WorldItemEntity[],
  evidenceItems: EvidenceWorldEntity[],
  specials: SpecialInteractable[],
  interactables: THREE.Object3D[]
): BuiltUndergroundAndSecurity {
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  const addBox = (
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    minZ: number,
    maxZ: number,
    mat: THREE.Material,
    collide = true
  ) => {
    const sx = maxX - minX;
    const sy = maxY - minY;
    const sz = maxZ - minZ;
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sx, sy, sz)), mat);
    mesh.position.set((minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    raycastWallMeshes.push(mesh);
    if (collide) {
      colliders.push({
        id: `col_u3_${colliders.length}`,
        minX,
        maxX,
        minY,
        maxY,
        minZ,
        maxZ,
        active: true,
      });
    }
    return mesh;
  };

  const spawnPickable = (uid: string, itemId: ItemId, x: number, y: number, z: number) => {
    const mesh = createItemMesh(itemId, mats);
    mesh.position.set(x, y, z);
    const hit = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.45, 0.35, 0.45)),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.y = 0.08;
    mesh.add(hit);
    scene.add(mesh);
    hit.userData = { interactKind: 'item', uid };
    worldItems.push({ uid, itemId, mesh, interactMesh: hit, collected: false });
    interactables.push(hit);
  };

  const spawnEv = (evId: string, x: number, y: number, z: number, rotY = 0) => {
    const def = EVIDENCE_BY_ID[evId];
    if (!def) return;
    const ev = buildEvidenceProp(def, x, y, z, rotY, mats);
    scene.add(ev.mesh);
    ev.interactMesh.userData = { interactKind: 'evidence', evidenceId: def.id };
    evidenceItems.push(ev);
    interactables.push(ev.interactMesh);
  };

  // ======================== 1. EXTERIOR BACKUP GENERATOR (Water Tank Yard: 18.0, 0, -7.8) ========================
  const genPos = new THREE.Vector3(18.0, 0, -7.8);
  const generatorGroup = new THREE.Group();
  generatorGroup.position.copy(genPos);

  const genSkid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.16, 1.3)), mats.rustedIron);
  genSkid.position.y = 0.08;
  const genBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x365314, roughness: 0.6, metalness: 0.45 }));
  const genBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.85, 1.15, 1.05)), genBodyMat);
  genBody.position.y = 0.72;
  const genExhaust = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 0.85, 8)), mats.rustedIron);
  genExhaust.position.set(0.65, 1.55, -0.25);
  const genGrill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.72, 0.72)), mats.teakDark);
  genGrill.position.set(-0.92, 0.72, 0);
  const genTank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.55, 10)), mats.tarnishedBrass);
  genTank.rotation.z = Math.PI / 2;
  genTank.position.set(-0.2, 1.42, 0.2);

  const generatorBeaconMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.9,
      roughness: 0.3,
    })
  );
  const genBeacon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 10, 10)), generatorBeaconMat);
  genBeacon.position.set(0.2, 1.38, 0.35);

  const genHit = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.2, 1.7, 1.5)),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  genHit.position.y = 0.85;
  genHit.userData = { interactKind: 'special', specialId: 'backup_generator' };
  generatorGroup.add(genSkid, genBody, genExhaust, genGrill, genTank, genBeacon, genHit);
  scene.add(generatorGroup);

  colliders.push({
    id: 'col_backup_generator',
    minX: genPos.x - 1.08,
    maxX: genPos.x + 1.08,
    minY: 0,
    maxY: 1.8,
    minZ: genPos.z - 0.68,
    maxZ: genPos.z + 0.68,
    active: true,
  });
  specials.push({
    id: 'backup_generator',
    kind: 'generator',
    name: 'Exterior Backup Generator',
    mesh: generatorGroup,
    interactMesh: genHit,
    pos: genPos.clone(),
  });
  interactables.push(genHit);

  // ======================== 2. CCTV SECURITY ROOM (X: -10.0..-4.6, Z: 14.6..18.8) ========================
  addBox(-10.0, -4.6, -0.05, 0.02, 14.6, 18.8, mats.tileFloor, false); // floor
  addBox(-10.0, -4.6, 3.25, 3.55, 14.6, 18.8, mats.plasterWall, false); // roof
  addBox(-10.15, -9.85, 0, 3.4, 14.5, 18.9, mats.plasterWall, true); // West
  addBox(-10.0, -4.6, 0, 3.4, 14.45, 14.75, mats.plasterWall, true); // North
  addBox(-10.0, -4.6, 0, 3.4, 18.65, 18.95, mats.plasterWall, true); // South
  // East wall split at Z in [15.9, 17.5] for door_cctv
  addBox(-4.75, -4.45, 0, 3.4, 14.6, 15.9, mats.plasterWall, true);
  addBox(-4.75, -4.45, 2.5, 3.4, 15.9, 17.5, mats.plasterWall, true);
  addBox(-4.75, -4.45, 0, 3.4, 17.5, 18.8, mats.plasterWall, true);

  const cctvDoorBuild = buildHingedDoor(
    'door_cctv',
    'CCTV Security Room Door',
    -4.6,
    0,
    16.7,
    'z',
    -1,
    null,
    mats
  );
  scene.add(cctvDoorBuild.root);
  colliders.push(cctvDoorBuild.door.collider);
  cctvDoorBuild.door.interactMesh.userData = { interactKind: 'door', doorId: 'door_cctv' };
  doors.push(cctvDoorBuild.door);
  interactables.push(cctvDoorBuild.door.interactMesh);
  raycastWallMeshes.push(cctvDoorBuild.door.interactMesh);

  // Security desk + 3 CRT Monitor Bank + Status LED
  const secDesk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.8, 2.5)), mats.teakDark);
  secDesk.position.set(-8.7, 0.4, 16.7);
  scene.add(secDesk);
  colliders.push({ id: 'col_cctv_desk', minX: -9.2, maxX: -8.2, minY: 0, maxY: 0.86, minZ: 15.4, maxZ: 18.0, active: true });

  const cctvMonitorMats: THREE.MeshStandardMaterial[] = [];
  [-0.75, 0, 0.75].forEach((oz, idx) => {
    const casing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.42, 0.56)), mats.rustedIron);
    casing.position.set(-8.85, 1.02, 16.7 + oz);
    const scrMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        emissive: 0x052e16,
        emissiveIntensity: 0.15,
        roughness: 0.2,
      })
    );
    cctvMonitorMats.push(scrMat);
    const scr = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.44, 0.32)), scrMat);
    scr.rotation.y = Math.PI / 2;
    scr.position.set(-8.61, 1.02, 16.7 + oz + (idx === 1 ? 0 : 0));
    scene.add(casing, scr);
  });

  const cctvStatusMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.0 })
  );
  const cctvTermGroup = new THREE.Group();
  const cctvLed = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.04, 8, 8)), cctvStatusMat);
  cctvLed.position.set(-8.62, 1.28, 16.7);

  const cctvHit = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.1, 1.2, 2.4)),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  cctvHit.position.set(-8.65, 1.05, 16.7);
  cctvHit.userData = { interactKind: 'special', specialId: 'cctv_terminal' };
  cctvTermGroup.add(cctvLed, cctvHit);
  scene.add(cctvTermGroup);
  specials.push({
    id: 'cctv_terminal',
    kind: 'cctv_terminal',
    name: 'CCTV Security Monitor Bank',
    mesh: cctvTermGroup,
    interactMesh: cctvHit,
    pos: new THREE.Vector3(-8.65, 0, 16.7),
  });
  interactables.push(cctvHit);

  const cctvBulbMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.07, 8, 8)), mats.bulbOff);
  cctvBulbMesh.position.set(-7.2, 3.12, 16.7);
  const cctvLight = new THREE.PointLight(0x93c5fd, 0.15, 8, 1.8);
  cctvLight.position.set(-7.2, 2.95, 16.7);
  scene.add(cctvBulbMesh, cctvLight);

  // Key & Evidence Tape inside CCTV Security Room
  spawnPickable('item_hospital_key', 'hospital_key', -8.55, 0.82, 15.8);
  spawnEv('ev_tape_operator', -8.55, 0.82, 17.55, 0.25);

  const cctvCameras: CctvCameraView[] = [
    {
      id: 'cam_foyer',
      name: 'CAM-01 Main Foyer',
      pos: new THREE.Vector3(2.4, 3.1, 11.4),
      lookAt: new THREE.Vector3(-0.5, 0.9, 5.5),
    },
    {
      id: 'cam_basement',
      name: 'CAM-02 Flooded Basement',
      pos: new THREE.Vector3(2.9, -0.65, 2.2),
      lookAt: new THREE.Vector3(-6.0, -3.1, -6.0),
    },
    {
      id: 'cam_courtyard',
      name: 'CAM-03 Wada Courtyard',
      pos: new THREE.Vector3(-4.4, 3.35, 14.8),
      lookAt: new THREE.Vector3(2.0, 0.9, 25.0),
    },
    {
      id: 'cam_hospital',
      name: 'CAM-04 Underground Hospital',
      pos: new THREE.Vector3(-12.6, -0.65, 1.8),
      lookAt: new THREE.Vector3(-19.5, -2.9, -5.5),
    },
    {
      id: 'cam_village',
      name: 'CAM-05 Village Crossroads',
      pos: new THREE.Vector3(3.8, 4.4, 48.0),
      lookAt: new THREE.Vector3(-2.5, 1.0, 62.0),
    },
  ];

  // ======================== 3. FLOODED BASEMENT & DRAINAGE PUZZLE ========================
  // Murky flooded cellar water sheet across X in [-12, 12], Z in [-12, 12]
  const waterGeo = trackGeo(new THREE.PlaneGeometry(24, 24, 16, 16));
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0c2427,
      roughness: 0.14,
      metalness: 0.35,
      transparent: true,
      opacity: 0.78,
    })
  );
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(0, -2.92, 0);
  scene.add(waterMesh);

  // Crate shelf in Basement Boiler corner keeping Valve Wheel above flood line
  addBox(-11.0, -9.6, -3.8, -2.86, 0.7, 2.0, mats.teakDark, true);
  spawnPickable('item_valve_wheel', 'valve_wheel', -10.3, -2.84, 1.35);

  // 3 Manifold Pipe Valves
  const buildValve = (
    index: 0 | 1 | 2,
    id: string,
    name: string,
    x: number,
    y: number,
    z: number,
    rotY: number,
    wheelInitiallyVisible: boolean
  ): DrainValveEntity => {
    const grp = new THREE.Group();
    grp.position.set(x, y, z);
    grp.rotation.y = rotY;

    const pipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 1.4, 8)), mats.rustedIron);
    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 8)), mats.tarnishedBrass);
    stem.rotation.x = Math.PI / 2;
    stem.position.z = 0.12;
    grp.add(pipe, stem);

    const wheelMesh = new THREE.Group();
    wheelMesh.position.z = 0.24;
    const wheelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.5, metalness: 0.4 }));
    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.2, 0.035, 8, 14)), wheelMat);
    const bar1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.03, 0.03)), wheelMat);
    const bar2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.38, 0.03)), wheelMat);
    wheelMesh.add(rim, bar1, bar2);
    wheelMesh.visible = wheelInitiallyVisible;
    grp.add(wheelMesh);

    const hit = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.65, 0.75, 0.65)),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.z = 0.2;
    hit.userData = { interactKind: 'special', specialId: id };
    grp.add(hit);
    scene.add(grp);

    specials.push({
      id,
      kind: 'drain_valve',
      name,
      mesh: grp,
      interactMesh: hit,
      pos: new THREE.Vector3(x, y, z),
    });
    interactables.push(hit);

    return { index, id, name, wheelMesh, interactMesh: hit, turned: false };
  };

  const drainValves: DrainValveEntity[] = [
    buildValve(0, 'drain_valve_0', 'Cellar West Manifold Valve #1', -11.75, -2.25, -4.4, Math.PI / 2, true),
    buildValve(1, 'drain_valve_1', 'Boiler Pipe Valve #2', -7.95, -2.2, 1.2, Math.PI / 2, true),
    buildValve(2, 'drain_valve_2', 'North Sump Valve #3 (Needs Wheel)', -3.2, -2.25, -11.75, 0, false),
  ];

  // Drainage Pump Panel
  const pumpGrp = new THREE.Group();
  pumpGrp.position.set(-5.2, -2.25, -11.75);
  const pumpBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 0.95, 0.24)), mats.rustedIron);
  const pumpLedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.0 })
  );
  const pumpLed = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 8, 8)), pumpLedMat);
  pumpLed.position.set(0.2, 0.3, 0.14);
  const pumpHit = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.95, 1.1, 0.55)),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  pumpHit.position.z = 0.2;
  pumpHit.userData = { interactKind: 'special', specialId: 'drain_pump' };
  pumpGrp.add(pumpBox, pumpLed, pumpHit);
  scene.add(pumpGrp);
  specials.push({
    id: 'drain_pump',
    kind: 'drain_pump',
    name: 'Basement Drainage Pump Console',
    mesh: pumpGrp,
    interactMesh: pumpHit,
    pos: pumpGrp.position.clone(),
  });
  interactables.push(pumpHit);

  // ======================== 4. SECRET UNDERGROUND HOSPITAL WING (X: -24.5..-12.0, Z: -11.5..2.5) ========================
  const hospitalDoorBuild = buildHingedDoor(
    'door_hospital',
    'Underground Quarantine Ward Door',
    -11.95,
    -3.8,
    -4.9,
    'z',
    1,
    'hospital_key',
    mats
  );
  scene.add(hospitalDoorBuild.root);
  colliders.push(hospitalDoorBuild.door.collider);
  hospitalDoorBuild.door.interactMesh.userData = { interactKind: 'door', doorId: 'door_hospital' };
  doors.push(hospitalDoorBuild.door);
  interactables.push(hospitalDoorBuild.door.interactMesh);
  raycastWallMeshes.push(hospitalDoorBuild.door.interactMesh);

  // Hospital Iron Beds & IV Drip Stands
  const bedCoords: [number, number][] = [
    [-21.8, -8.5],
    [-21.8, -1.0],
    [-16.2, -8.5],
    [-16.2, -1.0],
  ];
  bedCoords.forEach(([bx, bz], idx) => {
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.45, 1.05)), mats.rustedIron);
    frame.position.set(bx, -3.55, bz);
    const mattress = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.96, 0.16, 0.94)), mats.mattressCloth);
    mattress.position.set(bx, -3.26, bz);
    const ivPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 1.65, 6)), mats.rustedIron);
    ivPole.position.set(bx - 0.85, -2.97, bz + 0.62);
    scene.add(frame, mattress, ivPole);
    colliders.push({
      id: `col_hosp_bed_${idx}`,
      minX: bx - 1.08,
      maxX: bx + 1.08,
      minY: -3.8,
      maxY: -2.4,
      minZ: bz - 0.56,
      maxZ: bz + 0.56,
      active: true,
    });
  });

  // Operating & Archive Desk in Center West of Hospital
  addBox(-23.9, -22.8, -3.8, -2.98, -6.2, -3.4, mats.teakDark, true);
  // Medical Shelf along South Hospital Wall
  addBox(-20.2, -17.6, -3.8, -2.55, 1.4, 2.25, mats.teakWood, true);

  // Hospital Overhead Fluorescent Bulbs (powered when Backup Generator runs)
  const hospitalBulbs: { light: THREE.PointLight; bulbMesh: THREE.Mesh; baseIntensity: number }[] = [];
  [-15.5, -21.5].forEach((hx) => {
    const bm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.07, 0.18)), mats.bulbOff);
    bm.position.set(hx, -0.45, -4.5);
    const lt = new THREE.PointLight(0xdbeafe, 0.08, 12, 1.6);
    lt.position.set(hx, -0.65, -4.5);
    scene.add(bm, lt);
    hospitalBulbs.push({ light: lt, bulbMesh: bm, baseIntensity: 2.3 });
  });

  // Hospital Pickups & 4 Discoverable Medical Records / Photos / Tapes
  spawnPickable('item_car_battery', 'car_battery', -18.9, -2.52, 1.8);
  spawnPickable('item_boat_key', 'boat_key', -23.35, -2.96, -5.4);
  spawnEv('ev_photo_ward', -16.2, -3.16, -8.5, 0.25);
  spawnEv('ev_tape_doctor', -23.35, -2.96, -4.1, -0.2);
  spawnEv('ev_med_patient0', -21.8, -3.16, -1.0, 0.15);
  spawnEv('ev_med_autopsy', -23.35, -2.96, -4.85, 0.35);

  return {
    waterMesh,
    waterMat,
    generatorBeaconMat,
    generatorGroup,
    cctvMonitorMats,
    cctvStatusMat,
    cctvCameras,
    pumpLedMat,
    drainValves,
    hospitalBulbs,
    cctvBulb: { light: cctvLight, bulbMesh: cctvBulbMesh, baseIntensity: 2.2 },
    disposableGeos,
    disposableMats,
  };
}
