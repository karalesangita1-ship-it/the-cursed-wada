import * as THREE from 'three';
import { MaterialLibrary } from './materials';
import { BoxCollider } from './props';

export interface MotorcycleEntity {
  group: THREE.Group;
  interactMesh: THREE.Mesh;
  headlight: THREE.SpotLight;
  headlightTarget: THREE.Object3D;
  headlightBulb: THREE.Mesh;
  position: THREE.Vector3;
  yaw: number;
  speed: number;
  steerAngle: number;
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
  getRiderCameraTransform: (outPos: THREE.Vector3) => void;
  setPositionAndYaw: (x: number, y: number, z: number, yaw: number) => void;
}

export function createMotorcycle(
  x: number,
  y: number,
  z: number,
  initialYaw: number,
  mats: MaterialLibrary
): MotorcycleEntity {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = initialYaw;

  const paintMat = new THREE.MeshStandardMaterial({
    color: 0x6b1d1a,
    roughness: 0.48,
    metalness: 0.35,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x161618,
    roughness: 0.9,
    metalness: 0.05,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0x9ca3af,
    roughness: 0.28,
    metalness: 0.85,
  });
  const seatMat = new THREE.MeshStandardMaterial({
    color: 0x261a14,
    roughness: 0.85,
    metalness: 0.05,
  });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: new THREE.Color(0xfde68a),
    emissiveIntensity: 0,
    roughness: 0.2,
  });

  // Chassis group (tilts slightly on turns / bounces on bump)
  const chassis = new THREE.Group();
  group.add(chassis);

  // Rear wheel
  const rearWheel = new THREE.Group();
  rearWheel.position.set(0, 0.32, 0.72);
  const rTire = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.075, 10, 20), tireMat);
  rTire.rotation.y = Math.PI / 2;
  const rRim = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.08, 12), chromeMat);
  rRim.rotation.z = Math.PI / 2;
  rearWheel.add(rTire, rRim);
  chassis.add(rearWheel);

  // Main tubular frame & engine block
  const frameBeam = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 1.18), mats.rustedIron);
  frameBeam.position.set(0, 0.56, 0.12);
  const engineBlock = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.38), chromeMat);
  engineBlock.position.set(0, 0.42, 0.05);
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.95, 10), chromeMat);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(0.18, 0.28, 0.46);
  chassis.add(frameBeam, engineBlock, exhaust);

  // Teardrop fuel tank & padded leather saddle
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.52), paintMat);
  tank.position.set(0, 0.78, -0.18);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.58), seatMat);
  seat.position.set(0, 0.74, 0.36);
  const rearFender = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.44), paintMat);
  rearFender.position.set(0, 0.65, 0.76);
  rearFender.rotation.x = 0.28;
  chassis.add(tank, seat, rearFender);

  // Steerable front fork + front wheel + handlebars + headlight
  const steerPivot = new THREE.Group();
  steerPivot.position.set(0, 0.76, -0.56);
  chassis.add(steerPivot);

  const forkL = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.64, 8), chromeMat);
  forkL.position.set(-0.11, -0.22, -0.06);
  forkL.rotation.x = -0.32;
  const forkR = forkL.clone();
  forkR.position.x = 0.11;

  const frontWheel = new THREE.Group();
  frontWheel.position.set(0, -0.44, -0.16);
  const fTire = rTire.clone();
  const fRim = rRim.clone();
  frontWheel.add(fTire, fRim);

  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.68, 8), chromeMat);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 0.14, 0.02);

  const gripL = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.13, 8), tireMat);
  gripL.rotation.z = Math.PI / 2;
  gripL.position.set(-0.31, 0.14, 0.04);
  const gripR = gripL.clone();
  gripR.position.x = 0.31;

  const meterDial = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 12), chromeMat);
  meterDial.rotation.x = Math.PI / 3;
  meterDial.position.set(0, 0.14, -0.06);

  const headlightHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.14, 12), mats.rustedIron);
  headlightHousing.rotation.x = Math.PI / 2;
  headlightHousing.position.set(0, 0.03, -0.16);

  const headlightBulb = new THREE.Mesh(new THREE.CircleGeometry(0.078, 12), bulbMat);
  headlightBulb.rotation.y = Math.PI;
  headlightBulb.position.set(0, 0.03, -0.232);

  steerPivot.add(forkL, forkR, frontWheel, handlebar, gripL, gripR, meterDial, headlightHousing, headlightBulb);

  // Real SpotLight attached to handlebar assembly
  const headlight = new THREE.SpotLight(0xfff1c9, 0, 32, Math.PI / 4.2, 0.55, 1.5);
  headlight.position.set(0, 0.03, -0.25);
  const headlightTarget = new THREE.Object3D();
  headlightTarget.position.set(0, -0.8, -14);
  steerPivot.add(headlightTarget);
  headlight.target = headlightTarget;
  steerPivot.add(headlight);

  // Invisible interaction proxy covering motorcycle body
  const interactMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 1.2, 2.0),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  interactMesh.position.set(0, 0.65, 0.05);
  group.add(interactMesh);

  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && o !== interactMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  const position = new THREE.Vector3(x, y, z);
  const entity: MotorcycleEntity = {
    group,
    interactMesh,
    headlight,
    headlightTarget,
    headlightBulb,
    position,
    yaw: initialYaw,
    speed: 0,
    steerAngle: 0,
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

    getRiderCameraTransform(outPos: THREE.Vector3) {
      // Positioned cleanly behind handlebars in natural rider eye-line (~1.34m off ground)
      const sin = Math.sin(entity.yaw);
      const cos = Math.cos(entity.yaw);
      outPos.set(position.x + sin * 0.25, position.y + 1.34, position.z + cos * 0.25);
    },

    update(
      dt: number,
      throttle: number,
      brake: number,
      steerInput: number,
      colliders: BoxCollider[],
      onCrash: () => void
    ) {
      // Sync headlight visuals
      const lightActive = entity.mounted && entity.engineOn && entity.headlightOn;
      headlight.intensity = lightActive ? 7.5 : entity.headlightOn && entity.repaired ? 3.2 : 0;
      bulbMat.emissiveIntensity = headlight.intensity > 0 ? 2.4 : 0;

      // Engine idle rumble
      if (entity.engineOn && entity.fuelPct > 0) {
        chassis.position.y = Math.sin(performance.now() * 0.045) * 0.004;
      } else {
        chassis.position.y = 0;
      }

      // Smooth handlebar steering
      entity.steerAngle = THREE.MathUtils.damp(entity.steerAngle, steerInput * 0.48, 10, dt);
      steerPivot.rotation.y = entity.steerAngle;

      // Acceleration & braking
      const canDrive = entity.mounted && entity.repaired && entity.engineOn && entity.fuelPct > 0;
      if (canDrive) {
        if (throttle > 0.05) {
          entity.speed += throttle * 7.8 * dt;
          entity.fuelPct = Math.max(0, entity.fuelPct - dt * 0.48);
          if (entity.fuelPct <= 0) {
            entity.engineOn = false;
            entity.fueled = false;
          }
        }
        if (brake > 0.05) {
          if (entity.speed > 0.2) {
            entity.speed -= brake * 12.0 * dt;
          } else {
            entity.speed -= brake * 3.4 * dt; // slow reverse gear
          }
        }
      }

      // Rolling drag
      const drag = canDrive && throttle > 0.05 ? 0.55 : 2.1;
      entity.speed *= Math.max(0, 1 - drag * dt);
      if (Math.abs(entity.speed) < 0.03 && throttle <= 0.05 && brake <= 0.05) {
        entity.speed = 0;
      }
      entity.speed = THREE.MathUtils.clamp(entity.speed, -2.8, 12.5);

      // Steering turn rate proportional to forward/reverse speed
      if (Math.abs(entity.speed) > 0.08) {
        const turnSign = entity.speed >= 0 ? 1 : -1;
        entity.yaw += entity.steerAngle * Math.min(1, Math.abs(entity.speed) / 3.5) * 2.4 * turnSign * dt;
      }

      // Banking lean
      chassis.rotation.z = THREE.MathUtils.damp(
        chassis.rotation.z,
        -entity.steerAngle * Math.min(1, Math.abs(entity.speed) / 8) * 0.35,
        8,
        dt
      );

      // Integrate displacement + AABB collision resolution
      const fwdX = -Math.sin(entity.yaw);
      const fwdZ = -Math.cos(entity.yaw);
      const stepDist = entity.speed * dt;

      const radius = 0.62;
      const bikeMinY = position.y + 0.1;
      const bikeMaxY = position.y + 1.4;

      const tryMove = (dx: number, dz: number): boolean => {
        const nx = position.x + dx;
        const nz = position.z + dz;
        // Keep within outer estate + abandoned village highway bounds
        if (nx < -28.5 || nx > 28.5 || nz < -29.5 || nz > 122) return false;
        // Don't drive inside mansion walls
        if (nx > -12.3 && nx < 12.3 && nz > -12.3 && nz < 12.3) return false;

        for (const c of colliders) {
          if (!c.active) continue;
          if (bikeMaxY <= c.minY || bikeMinY >= c.maxY) continue;
          const closestX = Math.max(c.minX, Math.min(nx, c.maxX));
          const closestZ = Math.max(c.minZ, Math.min(nz, c.maxZ));
          const distSq = (nx - closestX) * (nx - closestX) + (nz - closestZ) * (nz - closestZ);
          if (distSq < radius * radius) {
            return false;
          }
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
          if (Math.abs(entity.speed) > 3.2) {
            onCrash();
          }
          entity.speed *= -0.15;
        }
      }

      const movedDist = Math.hypot(position.x - prevX, position.z - prevZ);
      const wheelSpin = (entity.speed >= 0 ? -1 : 1) * (movedDist / 0.28);
      frontWheel.rotation.x += wheelSpin;
      rearWheel.rotation.x += wheelSpin;

      group.position.copy(position);
      group.rotation.y = entity.yaw;

      return {
        movedDist,
        speedKmh: Math.round(Math.abs(entity.speed) * 6.5),
      };
    },
  };

  return entity;
}
