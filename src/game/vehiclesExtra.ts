import * as THREE from 'three';
import { MaterialLibrary } from './materials';
import { BoxCollider, SpecialInteractable } from './props';

export interface EstateCarEntity {
  group: THREE.Group;
  interactMesh: THREE.Mesh;
  headlights: THREE.SpotLight[];
  headlightTarget: THREE.Object3D;
  headlightMat: THREE.MeshStandardMaterial;
  position: THREE.Vector3;
  yaw: number;
  speed: number;
  steerAngle: number;
  batteryInstalled: boolean;
  repaired: boolean;
  fueled: boolean;
  fuelPct: number;
  engineOn: boolean;
  headlightOn: boolean;
  mounted: boolean;
  update: (
    dt: number,
    throttle: number,
    brake: number,
    steerInput: number,
    colliders: BoxCollider[],
    onCrash: () => void
  ) => { movedDist: number; speedKmh: number };
  getDriverCameraTransform: (outPos: THREE.Vector3) => void;
  setPositionAndYaw: (x: number, y: number, z: number, yaw: number) => void;
  dispose: () => void;
}

export function createEstateCar(
  scene: THREE.Scene,
  x: number,
  y: number,
  z: number,
  initialYaw: number,
  mats: MaterialLibrary
): EstateCarEntity {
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

  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = initialYaw;

  const bodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x16302b, roughness: 0.44, metalness: 0.42 }));
  const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.9, metalness: 0.05 }));
  const chromeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.25, metalness: 0.85 }));
  const glassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.12,
      metalness: 0.3,
      transparent: true,
      opacity: 0.55,
    })
  );
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfde68a,
      emissiveIntensity: 0,
      roughness: 0.2,
    })
  );
  const tailMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      emissive: 0xdc2626,
      emissiveIntensity: 0.25,
    })
  );

  const chassis = new THREE.Group();
  group.add(chassis);

  // Lower hull + cabin + hood + trunk
  const lowerHull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.86, 0.56, 4.15)), bodyMat);
  lowerHull.position.set(0, 0.54, 0);
  lowerHull.castShadow = true;
  lowerHull.receiveShadow = true;

  const cabin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.62, 0.58, 1.92)), bodyMat);
  cabin.position.set(0, 1.08, 0.2);
  cabin.castShadow = true;

  const windshield = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.52, 0.46, 1.98)), glassMat);
  windshield.position.set(0, 1.06, 0.2);

  const frontBumper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.14, 0.16)), chromeMat);
  frontBumper.position.set(0, 0.32, -2.08);
  const rearBumper = frontBumper.clone();
  rearBumper.position.z = 2.08;
  const grille = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 0.3, 0.08)), chromeMat);
  grille.position.set(0, 0.54, -2.07);

  // Headlight & taillight lenses
  const hlMeshL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12)), headlightMat);
  hlMeshL.rotation.x = Math.PI / 2;
  hlMeshL.position.set(-0.66, 0.58, -2.07);
  const hlMeshR = hlMeshL.clone();
  hlMeshR.position.x = 0.66;

  const tlMeshL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.12, 0.06)), tailMat);
  tlMeshL.position.set(-0.68, 0.6, 2.07);
  const tlMeshR = tlMeshL.clone();
  tlMeshR.position.x = 0.68;

  chassis.add(lowerHull, cabin, windshield, frontBumper, rearBumper, grille, hlMeshL, hlMeshR, tlMeshL, tlMeshR);

  // 4 Wheels
  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 14));
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = trackGeo(new THREE.CylinderGeometry(0.19, 0.19, 0.24, 10));
  rimGeo.rotateZ(Math.PI / 2);

  const makeWheel = () => {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    const rim = new THREE.Mesh(rimGeo, chromeMat);
    wg.add(tire, rim);
    return wg;
  };
  const frontSteerL = new THREE.Group();
  frontSteerL.position.set(-0.88, 0.32, -1.28);
  const wFL = makeWheel();
  frontSteerL.add(wFL);

  const frontSteerR = new THREE.Group();
  frontSteerR.position.set(0.88, 0.32, -1.28);
  const wFR = makeWheel();
  frontSteerR.add(wFR);

  const wRL = makeWheel();
  wRL.position.set(-0.88, 0.32, 1.28);
  const wRR = makeWheel();
  wRR.position.set(0.88, 0.32, 1.28);
  chassis.add(frontSteerL, frontSteerR, wRL, wRR);

  // Twin SpotLights forward
  const headlightTarget = new THREE.Object3D();
  headlightTarget.position.set(0, 0.25, -18);
  group.add(headlightTarget);

  const hlSpot = new THREE.SpotLight(0xfff1c9, 0, 32, Math.PI / 4.8, 0.45, 1.3);
  hlSpot.position.set(0, 0.72, -2.0);
  hlSpot.target = headlightTarget;
  group.add(hlSpot);

  const interactMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.3, 1.7, 4.5)),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  interactMesh.position.set(0, 0.85, 0);
  group.add(interactMesh);
  scene.add(group);

  const position = new THREE.Vector3(x, y, z);

  const entity: EstateCarEntity = {
    group,
    interactMesh,
    headlights: [hlSpot],
    headlightTarget,
    headlightMat,
    position,
    yaw: initialYaw,
    speed: 0,
    steerAngle: 0,
    batteryInstalled: false,
    repaired: false,
    fueled: false,
    fuelPct: 0,
    engineOn: false,
    headlightOn: false,
    mounted: false,

    setPositionAndYaw(nx: number, ny: number, nz: number, nyaw: number) {
      position.set(nx, ny, nz);
      entity.yaw = nyaw;
      group.position.copy(position);
      group.rotation.y = nyaw;
    },

    getDriverCameraTransform(outPos: THREE.Vector3) {
      // Positioned in driver seat overlooking the hood
      const sin = Math.sin(entity.yaw);
      const cos = Math.cos(entity.yaw);
      outPos.set(position.x - cos * 0.35 + sin * 0.1, position.y + 1.24, position.z + sin * 0.35 + cos * 0.1);
    },

    update(dt, throttle, brake, steerInput, colliders, onCrash) {
      const lightActive = entity.mounted && entity.engineOn && entity.headlightOn;
      hlSpot.intensity = lightActive ? 8.5 : entity.headlightOn && entity.batteryInstalled ? 3.5 : 0;
      headlightMat.emissiveIntensity = hlSpot.intensity > 0 ? 2.4 : 0;

      if (entity.engineOn && entity.fuelPct > 0) {
        chassis.position.y = Math.sin(performance.now() * 0.04) * 0.003;
      } else {
        chassis.position.y = 0;
      }

      entity.steerAngle = THREE.MathUtils.damp(entity.steerAngle, steerInput * 0.44, 9, dt);
      frontSteerL.rotation.y = entity.steerAngle;
      frontSteerR.rotation.y = entity.steerAngle;

      const canDrive =
        entity.mounted && entity.batteryInstalled && entity.repaired && entity.engineOn && entity.fuelPct > 0;
      if (canDrive) {
        if (throttle > 0.05) {
          entity.speed += throttle * 8.6 * dt;
          entity.fuelPct = Math.max(0, entity.fuelPct - dt * 0.42);
          if (entity.fuelPct <= 0) {
            entity.engineOn = false;
            entity.fueled = false;
          }
        }
        if (brake > 0.05) {
          if (entity.speed > 0.2) {
            entity.speed -= brake * 14.0 * dt;
          } else {
            entity.speed -= brake * 3.8 * dt;
          }
        }
      }

      const drag = canDrive && throttle > 0.05 ? 0.52 : 2.0;
      entity.speed *= Math.max(0, 1 - drag * dt);
      if (Math.abs(entity.speed) < 0.03 && throttle <= 0.05 && brake <= 0.05) {
        entity.speed = 0;
      }
      entity.speed = THREE.MathUtils.clamp(entity.speed, -3.2, 14.5);

      if (Math.abs(entity.speed) > 0.08) {
        const turnSign = entity.speed >= 0 ? 1 : -1;
        entity.yaw += entity.steerAngle * Math.min(1, Math.abs(entity.speed) / 3.8) * 1.95 * turnSign * dt;
      }

      const fwdX = -Math.sin(entity.yaw);
      const fwdZ = -Math.cos(entity.yaw);
      const stepDist = entity.speed * dt;
      const radius = 1.15;
      const minY = position.y + 0.12;
      const maxY = position.y + 1.5;

      const tryMove = (dx: number, dz: number): boolean => {
        const nx = position.x + dx;
        const nz = position.z + dz;
        if (nx < -28.0 || nx > 28.0 || nz < -29.0 || nz > 122) return false;
        if (nx > -12.6 && nx < 12.6 && nz > -12.6 && nz < 12.6) return false;
        for (const c of colliders) {
          if (!c.active) continue;
          if (maxY <= c.minY || minY >= c.maxY) continue;
          const closestX = Math.max(c.minX, Math.min(nx, c.maxX));
          const closestZ = Math.max(c.minZ, Math.min(nz, c.maxZ));
          const distSq = (nx - closestX) * (nx - closestX) + (nz - closestZ) * (nz - closestZ);
          if (distSq < radius * radius) return false;
        }
        position.x = nx;
        position.z = nz;
        return true;
      };

      const prevX = position.x;
      const prevZ = position.z;
      if (Math.abs(stepDist) > 0.0001) {
        const okX = tryMove(fwdX * stepDist, 0);
        const okZ = tryMove(0, fwdZ * stepDist);
        if (!okX && !okZ) {
          if (Math.abs(entity.speed) > 3.2) onCrash();
          entity.speed *= -0.15;
        }
      }

      const movedDist = Math.hypot(position.x - prevX, position.z - prevZ);
      const spin = (entity.speed >= 0 ? -1 : 1) * (movedDist / 0.32);
      wFL.rotation.x += spin;
      wFR.rotation.x += spin;
      wRL.rotation.x += spin;
      wRR.rotation.x += spin;

      group.position.copy(position);
      group.rotation.y = entity.yaw;

      return {
        movedDist,
        speedKmh: Math.round(Math.abs(entity.speed) * 6.8),
      };
    },

    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
    },
  };

  // Avoid unused warning if mats unused in future
  void mats;
  return entity;
}

export interface BuiltCanalBoat {
  boatGroup: THREE.Group;
  canalWaterMesh: THREE.Mesh;
  dockLight: THREE.PointLight;
  disposableGeos: THREE.BufferGeometry[];
  disposableMats: THREE.Material[];
}

export function buildSubterraneanCanalAndBoat(
  scene: THREE.Scene,
  mats: MaterialLibrary,
  colliders: BoxCollider[],
  specials: SpecialInteractable[],
  interactables: THREE.Object3D[]
): BuiltCanalBoat {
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

  // Subterranean river water channel (X: 5.8..11.8, Z: -27.8..-12.5, y: -3.72)
  const canalWaterGeo = trackGeo(new THREE.PlaneGeometry(6.0, 15.2));
  canalWaterGeo.rotateX(-Math.PI / 2);
  const canalWaterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0b2629,
      roughness: 0.14,
      metalness: 0.45,
      transparent: true,
      opacity: 0.85,
    })
  );
  const canalWaterMesh = new THREE.Mesh(canalWaterGeo, canalWaterMat);
  canalWaterMesh.position.set(8.8, -3.72, -20.2);
  scene.add(canalWaterMesh);

  // Prevent walking off jetty edge into deep water canal (X > 6.2, Z < -13.2)
  colliders.push({
    id: 'col_canal_water_edge',
    minX: 6.1,
    maxX: 11.85,
    minY: -3.8,
    maxY: -1.5,
    minZ: -27.8,
    maxZ: -13.2,
    active: true,
  });

  // Wooden Canal Jetty Dock along West edge (X: 3.7..6.1, Z: -22..-12.5, y: -3.65)
  const jetty = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 0.22, 9.2)), mats.teakDark);
  jetty.position.set(4.9, -3.68, -17.2);
  scene.add(jetty);

  // Mooring post & hanging warm dock lantern
  const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 1.35, 8)), mats.teakWood);
  post.position.set(5.85, -3.1, -18.5);
  const dockLight = new THREE.PointLight(0xf59e0b, 1.65, 11, 1.6);
  dockLight.position.set(5.85, -2.3, -18.5);
  scene.add(post, dockLight);

  // Wooden Motor Boat moored alongside Jetty at (7.45, -3.62, -18.5) facing North (-Z)
  const boatGroup = new THREE.Group();
  boatGroup.position.set(7.45, -3.62, -18.5);

  const hull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 0.55, 3.8)), mats.teakWood);
  hull.position.y = 0.2;
  const bow = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.75, 1.25, 4)), mats.teakDark);
  bow.rotation.x = -Math.PI / 2;
  bow.rotation.z = Math.PI / 4;
  bow.position.set(0, 0.22, -2.35);
  const bench1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.25, 0.08, 0.36)), mats.teakDark);
  bench1.position.set(0, 0.44, -0.6);
  const bench2 = bench1.clone();
  bench2.position.z = 0.8;
  const motor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.52, 0.48)), mats.rustedIron);
  motor.position.set(0, 0.48, 1.92);
  const lanternBulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.09, 8, 8)), mats.bulbOn);
  lanternBulb.position.set(0, 0.65, -1.65);

  const hit = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.2, 1.3, 4.4)),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = 0.5;
  hit.userData = { interactKind: 'special', specialId: 'boat_escape' };
  boatGroup.add(hull, bow, bench1, bench2, motor, lanternBulb, hit);
  scene.add(boatGroup);

  specials.push({
    id: 'boat_escape',
    kind: 'boat_escape',
    name: 'Subterranean Canal Motor Boat',
    mesh: boatGroup,
    interactMesh: hit,
    pos: boatGroup.position.clone(),
  });
  interactables.push(hit);

  return {
    boatGroup,
    canalWaterMesh,
    dockLight,
    disposableGeos,
    disposableMats,
  };
}
