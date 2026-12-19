import * as THREE from 'three';
import { MaterialLibrary } from './materials';
import { GraphicsConfig, WeatherState } from './types';

interface RatActor {
  group: THREE.Group;
  tail: THREE.Mesh;
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  t: number;
  dir: 1 | -1;
  speed: number;
  floorY: number;
}

interface InsectActor {
  mesh: THREE.Mesh;
  center: THREE.Vector3;
  radius: number;
  speed: number;
  phase: number;
}

interface ShardBody {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  active: boolean;
  life: number;
  floorY: number;
}

interface LeakDrip {
  mesh: THREE.Mesh;
  x: number;
  z: number;
  topY: number;
  floorY: number;
  vy: number;
}

const WEATHER_ORDER: WeatherState[] = [
  'calm_drizzle',
  'heavy_monsoon',
  'thunder_squall',
  'dense_fog',
];

const WEATHER_LABELS: Record<WeatherState, string> = {
  calm_drizzle: 'Midnight Drizzle',
  heavy_monsoon: 'Heavy Monsoon',
  dense_fog: 'Dense Mist',
  thunder_squall: 'Thunder Squall',
};

export class EnvironmentFX {
  private scene: THREE.Scene;
  private rainPoints: THREE.Points;
  private rainMat: THREE.PointsMaterial;
  private beamDust: THREE.Points;
  private lightningLight: THREE.DirectionalLight;
  private lightningTimer = 14;
  private lightningFlash = 0;

  private weatherState: WeatherState = 'calm_drizzle';
  private weatherIdx = 0;
  private weatherTimer = 34;
  private fogDensity = 0.036;
  private windX = -1.2;

  private rats: RatActor[] = [];
  private insects: InsectActor[] = [];
  private shards: ShardBody[] = [];
  private drips: LeakDrip[] = [];
  private disposableGeos: THREE.BufferGeometry[] = [];
  private disposableMats: THREE.Material[] = [];

  constructor(
    scene: THREE.Scene,
    camera: THREE.Camera,
    mats: MaterialLibrary,
    gfx: GraphicsConfig,
    bulbPositions: THREE.Vector3[]
  ) {
    this.scene = scene;
    // 1. Exterior Rain System (follows outer estate & village perimeter; skips indoors)
    const rainCount = gfx.rainCount;
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      let rx = 0;
      let rz = 16;
      for (let attempt = 0; attempt < 10; attempt++) {
        rx = (Math.random() - 0.5) * 96; // [-48, 48]
        rz = -34 + Math.random() * 160; // [-34, 126] covers estate & village
        const insideMansion = rx > -12.3 && rx < 12.3 && rz > -12.3 && rz < 12.3;
        const insideShed = rx > -24.3 && rx < -18.2 && rz > 0.7 && rz < 7.3;
        const insideGarage = rx > 17.7 && rx < 25.2 && rz > 13.7 && rz < 22.3;
        if (!insideMansion && !insideShed && !insideGarage) break;
      }
      rainPos[i * 3] = rx;
      rainPos[i * 3 + 1] = Math.random() * 14;
      rainPos[i * 3 + 2] = rz;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0x9cb3c9,
      size: 0.085,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    });
    this.rainMat = rainMat;
    this.rainPoints = new THREE.Points(rainGeo, rainMat);
    this.rainPoints.frustumCulled = false;
    scene.add(this.rainPoints);
    this.disposableGeos.push(rainGeo);
    this.disposableMats.push(rainMat);

    // 2. Lightning Flash Directional Light
    this.lightningLight = new THREE.DirectionalLight(0xc7dcff, 0);
    this.lightningLight.position.set(-14, 24, 18);
    scene.add(this.lightningLight);

    // 3. Dedicated Swirling Dust Inside Flashlight Beam (camera-local cone!)
    const beamCount = Math.max(40, Math.floor(gfx.dustCount * 0.35));
    const beamPos = new Float32Array(beamCount * 3);
    for (let i = 0; i < beamCount; i++) {
      const z = -(0.9 + Math.random() * 7.2);
      const spread = Math.abs(z) * 0.24;
      beamPos[i * 3] = (Math.random() - 0.5) * spread;
      beamPos[i * 3 + 1] = (Math.random() - 0.5) * spread;
      beamPos[i * 3 + 2] = z;
    }
    const beamGeo = new THREE.BufferGeometry();
    beamGeo.setAttribute('position', new THREE.BufferAttribute(beamPos, 3));
    const beamMat = new THREE.PointsMaterial({
      color: 0xfef3c7,
      size: 0.028,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.beamDust = new THREE.Points(beamGeo, beamMat);
    this.beamDust.frustumCulled = false;
    camera.add(this.beamDust);
    this.disposableGeos.push(beamGeo);
    this.disposableMats.push(beamMat);

    // 4. Water Leakage Puddles & Dripping Droplets (Basement & Ground Bath)
    const puddleMat = new THREE.MeshStandardMaterial({
      color: 0x1e2b33,
      roughness: 0.06,
      metalness: 0.25,
      transparent: true,
      opacity: 0.78,
    });
    const puddleGeo = new THREE.CircleGeometry(0.95, 16);
    this.disposableGeos.push(puddleGeo);
    this.disposableMats.push(puddleMat);

    const leakSpots = [
      { x: -5.2, z: -3.2, topY: -0.3, floorY: -3.79 },
      { x: 1.5, z: -7.5, topY: -0.3, floorY: -3.79 },
      { x: -9.8, z: -3.2, topY: 3.4, floorY: 0.015 },
    ];
    const dropGeo = new THREE.SphereGeometry(0.028, 6, 6);
    const dropMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      roughness: 0.1,
      metalness: 0.1,
      transparent: true,
      opacity: 0.8,
    });
    this.disposableGeos.push(dropGeo);
    this.disposableMats.push(dropMat);

    leakSpots.forEach((lk) => {
      const puddle = new THREE.Mesh(puddleGeo, puddleMat);
      puddle.rotation.x = -Math.PI / 2;
      puddle.position.set(lk.x, lk.floorY, lk.z);
      scene.add(puddle);

      const drop = new THREE.Mesh(dropGeo, dropMat);
      drop.position.set(lk.x, lk.topY, lk.z);
      scene.add(drop);
      this.drips.push({ mesh: drop, x: lk.x, z: lk.z, topY: lk.topY, floorY: lk.floorY, vy: 0 });
    });

    // 5. Pooled Rats & Insects (skip on Low preset to keep Android frames locked at 30+ FPS)
    if (gfx.enableExtraCritters) {
      const ratFur = new THREE.MeshStandardMaterial({ color: 0x2b2523, roughness: 0.85 });
      this.disposableMats.push(ratFur);

      const ratRoutes = [
        { a: new THREE.Vector3(-10.5, -3.8, -1.5), b: new THREE.Vector3(-4.0, -3.8, -1.5), y: -3.8 },
        { a: new THREE.Vector3(3.8, 0, -4.2), b: new THREE.Vector3(10.5, 0, -4.2), y: 0 },
        { a: new THREE.Vector3(-11.0, 0, 10.8), b: new THREE.Vector3(-4.5, 0, 10.8), y: 0 },
        { a: new THREE.Vector3(4.5, -3.8, 1.5), b: new THREE.Vector3(10.5, -3.8, 9.2), y: -3.8 },
      ];

      ratRoutes.forEach((rt, idx) => {
        const g = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.28), ratFur);
        body.position.y = 0.06;
        const head = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.12, 6), ratFur);
        head.rotation.x = Math.PI / 2;
        head.position.set(0, 0.06, 0.18);
        const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.24, 5), ratFur);
        tail.rotation.x = Math.PI / 2.2;
        tail.position.set(0, 0.04, -0.22);
        g.add(body, head, tail);
        g.position.copy(rt.a);
        scene.add(g);

        this.rats.push({
          group: g,
          tail,
          startPos: rt.a,
          endPos: rt.b,
          t: (idx * 0.27) % 1,
          dir: 1,
          speed: 0.28 + idx * 0.05,
          floorY: rt.y,
        });
      });

      // Bulb-Circling Moths/Insects
      const mothGeo = new THREE.BoxGeometry(0.04, 0.012, 0.03);
      const mothMat = new THREE.MeshBasicMaterial({ color: 0xe7d9b9 });
      this.disposableGeos.push(mothGeo);
      this.disposableMats.push(mothMat);

      bulbPositions.slice(0, 6).forEach((bp, idx) => {
        for (let m = 0; m < 2; m++) {
          const mesh = new THREE.Mesh(mothGeo, mothMat);
          scene.add(mesh);
          this.insects.push({
            mesh,
            center: bp.clone().add(new THREE.Vector3(0, -0.2, 0)),
            radius: 0.22 + m * 0.14,
            speed: 3.4 + m * 1.2 + idx * 0.3,
            phase: idx * 1.5 + m * 2.1,
          });
        }
      });
    }

    // 6. Pooled Glass Shards for Breakable Window Panes & Bottles
    const shardGeo = new THREE.ConeGeometry(0.05, 0.14, 3);
    const shardMat = mats.windowGlass;
    this.disposableGeos.push(shardGeo);
    for (let i = 0; i < 28; i++) {
      const mesh = new THREE.Mesh(shardGeo, shardMat);
      mesh.visible = false;
      scene.add(mesh);
      this.shards.push({
        mesh,
        vel: new THREE.Vector3(),
        active: false,
        life: 0,
        floorY: 0,
      });
    }
  }

  public spawnGlassBurst(origin: THREE.Vector3, floorY: number) {
    let spawned = 0;
    for (const s of this.shards) {
      if (s.active) continue;
      s.active = true;
      s.life = 2.6;
      s.floorY = floorY + 0.03;
      s.mesh.visible = true;
      s.mesh.position.copy(origin).add(
        new THREE.Vector3((Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4)
      );
      s.vel.set((Math.random() - 0.5) * 3.2, 0.8 + Math.random() * 2.0, (Math.random() - 0.5) * 3.2);
      spawned++;
      if (spawned >= 12) break;
    }
  }

  public getWeatherState(): WeatherState {
    return this.weatherState;
  }

  public getWeatherLabel(): string {
    return WEATHER_LABELS[this.weatherState];
  }

  public update(
    dt: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    flashlightOn: boolean,
    powerRestored: boolean,
    onThunder: () => void,
    onWaterDrip: (pan: number) => void,
    playerYaw: number,
    onWindGust?: () => void
  ) {
    // Dynamic Weather Transition Scheduler
    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      this.weatherIdx = (this.weatherIdx + 1) % WEATHER_ORDER.length;
      this.weatherState = WEATHER_ORDER[this.weatherIdx];
      this.weatherTimer = 30 + Math.random() * 16;
      if (this.weatherState === 'thunder_squall' || this.weatherState === 'heavy_monsoon') {
        onWindGust?.();
      }
    }

    const targetFog =
      this.weatherState === 'dense_fog'
        ? 0.064
        : this.weatherState === 'thunder_squall'
        ? 0.046
        : this.weatherState === 'heavy_monsoon'
        ? 0.04
        : 0.029;
    this.fogDensity = THREE.MathUtils.damp(this.fogDensity, targetFog, 0.35, dt);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = this.fogDensity;
    }

    const rainSpeed =
      this.weatherState === 'thunder_squall'
        ? 22.5
        : this.weatherState === 'heavy_monsoon'
        ? 19.2
        : this.weatherState === 'dense_fog'
        ? 10.5
        : 14.5;
    const targetWindX =
      this.weatherState === 'thunder_squall'
        ? -4.2
        : this.weatherState === 'heavy_monsoon'
        ? -2.6
        : -0.9;
    this.windX = THREE.MathUtils.damp(this.windX, targetWindX, 1.5, dt);
    this.rainMat.opacity =
      this.weatherState === 'dense_fog'
        ? 0.22
        : this.weatherState === 'thunder_squall'
        ? 0.72
        : this.weatherState === 'heavy_monsoon'
        ? 0.62
        : 0.42;

    // Rain animation
    const rAttr = this.rainPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < rAttr.count; i++) {
      let x = rAttr.getX(i) + dt * this.windX;
      let y = rAttr.getY(i) - dt * rainSpeed;
      if (y < -0.5) {
        y = 13.5;
        x = (Math.random() - 0.5) * 96;
      }
      rAttr.setX(i, x);
      rAttr.setY(i, y);
    }
    rAttr.needsUpdate = true;

    // Lightning & Thunder
    this.lightningTimer -= dt;
    if (this.lightningTimer <= 0) {
      this.lightningTimer =
        this.weatherState === 'thunder_squall'
          ? 6 + Math.random() * 8
          : this.weatherState === 'heavy_monsoon'
          ? 12 + Math.random() * 14
          : 22 + Math.random() * 20;
      this.lightningFlash = 1.0;
      const thunderDelay = this.weatherState === 'thunder_squall' ? 180 + Math.random() * 320 : 420 + Math.random() * 680;
      window.setTimeout(() => onThunder(), thunderDelay);
    }
    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.4);
      const pulse = this.lightningFlash > 0.35 && this.lightningFlash < 0.52 ? 0.25 : 1.0;
      this.lightningLight.intensity = this.lightningFlash * 3.4 * pulse;
    } else {
      this.lightningLight.intensity = 0;
    }

    // Flashlight beam dust motes
    this.beamDust.visible = flashlightOn;
    if (flashlightOn) {
      const bAttr = this.beamDust.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < bAttr.count; i++) {
        let y = bAttr.getY(i) + Math.sin(elapsed * 1.6 + i) * dt * 0.14;
        if (y > 1.8) y = -1.6;
        bAttr.setY(i, y);
      }
      bAttr.needsUpdate = true;
    }

    // Water Leakage Drips (only animate/audio when player is near same floor!)
    for (const d of this.drips) {
      if (Math.abs(d.floorY - playerPos.y) > 2.4) continue;
      d.vy -= 9.8 * dt;
      d.mesh.position.y += d.vy * dt;
      if (d.mesh.position.y <= d.floorY) {
        d.mesh.position.y = d.topY;
        d.vy = 0;
        const dist = Math.hypot(d.x - playerPos.x, d.z - playerPos.z);
        if (dist < 10) {
          const dx = d.x - playerPos.x;
          const dz = d.z - playerPos.z;
          const rightX = Math.cos(playerYaw);
          const rightZ = -Math.sin(playerYaw);
          const pan = (dx * rightX + dz * rightZ) / Math.max(1, dist);
          onWaterDrip(pan);
        }
      }
    }

    // Rats (Floor-occluded + panic scatter when player gets close)
    for (const r of this.rats) {
      const onSameFloor = Math.abs(r.floorY - playerPos.y) < 2.2;
      r.group.visible = onSameFloor;
      if (!onSameFloor) continue;

      const distToPlayer = r.group.position.distanceTo(playerPos);
      const speedMul = distToPlayer < 4.5 ? 2.4 : 1.0;
      r.t += dt * r.speed * speedMul * r.dir;
      if (r.t >= 1) {
        r.t = 1;
        r.dir = -1;
      } else if (r.t <= 0) {
        r.t = 0;
        r.dir = 1;
      }
      r.group.position.lerpVectors(r.startPos, r.endPos, r.t);
      const target = r.dir === 1 ? r.endPos : r.startPos;
      r.group.lookAt(target.x, r.floorY, target.z);
      r.tail.rotation.y = Math.sin(elapsed * 18) * 0.35;
    }

    // Insects orbiting lit bulbs
    for (const ins of this.insects) {
      const near = powerRestored && Math.abs(ins.center.y - (playerPos.y + 1.6)) < 3.5;
      ins.mesh.visible = near;
      if (!near) continue;
      const a = elapsed * ins.speed + ins.phase;
      ins.mesh.position.set(
        ins.center.x + Math.cos(a) * ins.radius,
        ins.center.y + Math.sin(a * 1.7) * 0.08,
        ins.center.z + Math.sin(a) * ins.radius
      );
    }

    // Pooled Glass Shards Physics
    for (const s of this.shards) {
      if (!s.active) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        s.mesh.visible = false;
        continue;
      }
      s.vel.y -= 9.8 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mesh.rotation.x += dt * 7;
      s.mesh.rotation.z += dt * 5;
      if (s.mesh.position.y < s.floorY) {
        s.mesh.position.y = s.floorY;
        s.vel.y = Math.abs(s.vel.y) * 0.28;
        s.vel.x *= 0.55;
        s.vel.z *= 0.55;
      }
    }
  }

  public dispose() {
    this.disposableGeos.forEach((g) => g.dispose());
    this.disposableMats.forEach((m) => m.dispose());
  }
}
