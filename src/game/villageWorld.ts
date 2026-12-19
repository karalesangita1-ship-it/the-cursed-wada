import * as THREE from 'three';
import { EVIDENCE_BY_ID } from './evidenceData';
import { MaterialLibrary } from './materials';
import {
  BoxCollider,
  buildEvidenceProp,
  buildHingedDoor,
  buildWardrobe,
  createItemMesh,
  DoorEntity,
  EvidenceWorldEntity,
  HideSpotEntity,
  WorldItemEntity,
} from './props';
import { ItemId } from './types';

export interface BuiltVillageWorld {
  streetLights: { light: THREE.PointLight; bulbMat: THREE.MeshStandardMaterial; seed: number }[];
  disposableGeos: THREE.BufferGeometry[];
  disposableMats: THREE.Material[];
}

export function buildVillageWorld(
  scene: THREE.Scene,
  mats: MaterialLibrary,
  colliders: BoxCollider[],
  raycastWallMeshes: THREE.Object3D[],
  doors: DoorEntity[],
  hideSpots: HideSpotEntity[],
  worldItems: WorldItemEntity[],
  evidenceItems: EvidenceWorldEntity[],
  interactables: THREE.Object3D[]
): BuiltVillageWorld {
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];
  const streetLights: BuiltVillageWorld['streetLights'] = [];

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
        id: `col_vil_${colliders.length}`,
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

  // ======================== 1. FLICKERING VILLAGE STREETLAMPS ========================
  const lampSpots: [number, number][] = [
    [3.5, 47.0],
    [-3.6, 68.0],
    [3.5, 89.0],
    [-3.6, 108.0],
  ];
  lampSpots.forEach(([lx, lz], idx) => {
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 4.4, 7)), mats.rustedIron);
    pole.position.set(lx, 2.2, lz);
    const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.06, 0.08)), mats.rustedIron);
    arm.position.set(lx + (lx > 0 ? -0.42 : 0.42), 4.35, lz);
    const bulbMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.5,
      })
    );
    const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 8)), bulbMat);
    bulb.position.set(lx + (lx > 0 ? -0.78 : 0.78), 4.24, lz);
    const lt = new THREE.PointLight(0xf59e0b, 1.35, 13, 1.7);
    lt.position.set(bulb.position.x, 4.0, lz);
    scene.add(pole, arm, bulb, lt);
    streetLights.push({ light: lt, bulbMat, seed: idx * 2.17 });
    colliders.push({
      id: `col_vlamp_${idx}`,
      minX: lx - 0.14,
      maxX: lx + 0.14,
      minY: 0,
      maxY: 4.4,
      minZ: lz - 0.14,
      maxZ: lz + 0.14,
      active: true,
    });
  });

  // ======================== 2. ABANDONED VILLAGE COTTAGE (X: -16..-8, Z: 54..62) ========================
  addBox(-16.0, -8.0, -0.04, 0.02, 54.0, 62.0, mats.woodFloor, false); // floor
  addBox(-16.0, -8.0, 3.1, 3.35, 54.0, 62.0, mats.teakDark, false); // roof
  addBox(-16.15, -15.85, 0, 3.2, 53.9, 62.1, mats.plasterWall, true); // West
  addBox(-16.0, -8.0, 0, 3.2, 53.85, 54.15, mats.plasterWall, true); // North
  addBox(-16.0, -8.0, 0, 3.2, 61.85, 62.15, mats.plasterWall, true); // South
  // East wall split at Z in [57.2, 58.8] for door_village_house
  addBox(-8.15, -7.85, 0, 3.2, 54.0, 57.2, mats.plasterWall, true);
  addBox(-8.15, -7.85, 2.5, 3.2, 57.2, 58.8, mats.plasterWall, true);
  addBox(-8.15, -7.85, 0, 3.2, 58.8, 62.0, mats.plasterWall, true);

  const cottageDoor = buildHingedDoor(
    'door_village_house',
    'Abandoned Cottage Door',
    -8.0,
    0,
    58.0,
    'z',
    -1,
    null,
    mats
  );
  scene.add(cottageDoor.root);
  colliders.push(cottageDoor.door.collider);
  cottageDoor.door.interactMesh.userData = { interactKind: 'door', doorId: 'door_village_house' };
  doors.push(cottageDoor.door);
  interactables.push(cottageDoor.door.interactMesh);
  raycastWallMeshes.push(cottageDoor.door.interactMesh);

  // Cottage table + wardrobe hide spot + Evidence #14 + spare battery
  addBox(-15.2, -13.6, 0, 0.78, 55.2, 56.6, mats.teakDark, true);
  spawnEv('ev_diary_village', -14.4, 0.79, 55.9, 0.3);
  spawnPickable('item_battery_village', 'battery', -14.0, 0.79, 56.2);

  const cottageWardrobe = buildWardrobe(
    'hide_village_wardrobe',
    'Village Cottage Almirah',
    -14.9,
    0,
    60.7,
    Math.PI / 2,
    mats
  );
  scene.add(cottageWardrobe.group);
  colliders.push(cottageWardrobe.collider);
  cottageWardrobe.hideSpot.interactMesh.userData = { interactKind: 'hide', hideId: cottageWardrobe.hideSpot.id };
  hideSpots.push(cottageWardrobe.hideSpot);
  interactables.push(cottageWardrobe.hideSpot.interactMesh);

  // ======================== 3. VILLAGE ROADSIDE SHRINE TEMPLE (X: 8..15.5, Z: 56..64) ========================
  addBox(8.0, 15.5, 0, 0.25, 56.0, 64.0, mats.basementStone, false); // stone plinth
  addBox(8.0, 15.5, 3.6, 3.95, 56.0, 64.0, mats.basementStone, false); // stone slab roof
  addBox(15.2, 15.6, 0.25, 3.7, 56.0, 64.0, mats.basementStone, true); // East back wall
  addBox(8.2, 15.4, 0.25, 3.7, 55.9, 56.25, mats.basementStone, true); // North side
  addBox(8.2, 15.4, 0.25, 3.7, 63.75, 64.1, mats.basementStone, true); // South side
  // Front twin stone pillars
  addBox(8.2, 8.7, 0.25, 3.7, 57.2, 57.7, mats.basementStone, true);
  addBox(8.2, 8.7, 0.25, 3.7, 62.3, 62.8, mats.basementStone, true);
  // Idol Pedestal + Stun Power Cell
  addBox(13.0, 14.3, 0.25, 1.05, 59.3, 60.7, mats.teakDark, true);
  const idol = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.36, 1.15, 10)), mats.tarnishedBrass);
  idol.position.set(13.7, 1.62, 60.0);
  const bell = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.18, 0.28, 10)), mats.tarnishedBrass);
  bell.position.set(10.2, 3.1, 60.0);
  const shrineGlow = new THREE.PointLight(0xff7722, 1.1, 9, 1.8);
  shrineGlow.position.set(12.2, 1.9, 60.0);
  scene.add(idol, bell, shrineGlow);
  spawnPickable('item_stun_battery_3', 'stun_battery', 13.3, 1.06, 59.7);

  // ======================== 4. ABANDONED VILLAGE SCHOOLHOUSE (X: -18.5..-8.5, Z: 74..85) ========================
  addBox(-18.5, -8.5, -0.04, 0.02, 74.0, 85.0, mats.woodFloor, false); // floor
  addBox(-18.5, -8.5, 3.3, 3.6, 74.0, 85.0, mats.teakDark, false); // roof
  addBox(-18.65, -18.35, 0, 3.4, 73.9, 85.1, mats.plasterWall, true); // West
  addBox(-18.5, -8.5, 0, 3.4, 73.85, 74.15, mats.plasterWall, true); // North
  addBox(-18.5, -8.5, 0, 3.4, 84.85, 85.15, mats.plasterWall, true); // South
  // East wall split at Z in [78.7, 80.3] for door_school
  addBox(-8.65, -8.35, 0, 3.4, 74.0, 78.7, mats.plasterWall, true);
  addBox(-8.65, -8.35, 2.5, 3.4, 78.7, 80.3, mats.plasterWall, true);
  addBox(-8.65, -8.35, 0, 3.4, 80.3, 85.0, mats.plasterWall, true);

  const schoolDoor = buildHingedDoor(
    'door_school',
    'Abandoned Schoolhouse Door',
    -8.5,
    0,
    79.5,
    'z',
    -1,
    null,
    mats
  );
  scene.add(schoolDoor.root);
  colliders.push(schoolDoor.door.collider);
  schoolDoor.door.interactMesh.userData = { interactKind: 'door', doorId: 'door_school' };
  doors.push(schoolDoor.door);
  interactables.push(schoolDoor.door.interactMesh);
  raycastWallMeshes.push(schoolDoor.door.interactMesh);

  // Chalkboard + Student Desks + Teacher Desk holding Car Key + Backup Petrol Can
  const boardMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f291e, roughness: 0.85 }));
  const board = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 1.3, 0.08)), boardMat);
  board.position.set(-13.5, 1.75, 84.72);
  scene.add(board);

  [
    [-11.8, 76.8],
    [-11.8, 80.8],
    [-14.6, 76.8],
    [-14.6, 80.8],
  ].forEach(([dx, dz]) => {
    addBox(dx - 0.65, dx + 0.65, 0, 0.72, dz - 0.4, dz + 0.4, mats.teakWood, true);
  });

  // Teacher's Desk in front of chalkboard + Key & Spare Petrol Can
  addBox(-17.4, -15.8, 0, 0.82, 82.4, 83.8, mats.teakDark, true);
  spawnPickable('item_car_key', 'car_key', -16.6, 0.84, 83.1);
  spawnPickable('item_petrol_village', 'petrol_can', -17.1, 0.02, 81.2);

  // ======================== 5. VILLAGE BUS STOP SHELTER (X: 5.5..10.5, Z: 88..94) ========================
  addBox(5.5, 10.5, -0.02, 0.1, 88.0, 94.0, mats.basementStone, false); // concrete pad
  addBox(5.4, 10.6, 2.55, 2.75, 87.9, 94.1, mats.rustedIron, false); // tin roof
  addBox(10.1, 10.45, 0, 2.6, 88.0, 94.0, mats.plasterWall, true); // back wall
  addBox(8.2, 9.6, 0, 0.48, 89.2, 92.8, mats.teakWood, true); // waiting bench
  // Bus Route 13 Sign Post
  const signPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 2.8, 7)), mats.rustedIron);
  signPole.position.set(5.4, 1.4, 88.2);
  const signPlateMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.6 }));
  const signPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.65, 0.45, 0.06)), signPlateMat);
  signPlate.position.set(5.4, 2.5, 88.2);
  scene.add(signPole, signPlate);

  // Evidence #15 (15/15 total!) on the Bus Stop Bench
  spawnEv('ev_news_bus', 8.9, 0.5, 91.0, 0.18);

  return {
    streetLights,
    disposableGeos,
    disposableMats,
  };
}
