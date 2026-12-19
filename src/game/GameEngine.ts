import * as THREE from 'three';
import { HorrorAudioEngine } from './audio';
import { EnemyAIController } from './enemyAI';
import { createFlashbackFamilyGroup, FlashbackFamilyRig } from './enemyMesh';
import { EnvironmentFX } from './environmentFX';
import { EVIDENCE_BY_ID, TELEPHONE_CALLS } from './evidenceData';
import { getRoomAt, STAIR_RAMPS } from './mansionData';
import { MissionFlags, MissionManager } from './missionManager';
import { createWorldFlashlightMesh, PlayerHandsRig } from './playerHands';
import {
  createItemMesh,
  DoorEntity,
  HauntedMirrorEntity,
  HideSpotEntity,
  WindowEntity,
  WorldItemEntity,
} from './props';
import {
  ActivePuzzle,
  BasementDrainHudState,
  DIFFICULTY_CONFIGS,
  Difficulty,
  EscapeRouteId,
  GateMechanismHudState,
  GeneratorHudState,
  GRAPHICS_CONFIGS,
  GraphicsQuality,
  HudSnapshot,
  ITEM_CATALOG,
  ItemId,
  NIGHT_PROGRESSION,
  SaveGameData,
  WellHudState,
} from './types';
import { buildMansionWorld, BuiltMansion } from './worldBuilder';

const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _move = new THREE.Vector3();
const _camDir = new THREE.Vector3();

export class GameEngine {
  private container: HTMLElement;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private flashlight!: THREE.SpotLight;
  private flashlightTarget!: THREE.Object3D;
  private mansion!: BuiltMansion;
  private hands!: PlayerHandsRig;
  private envFX!: EnvironmentFX;
  private enemy!: EnemyAIController;
  public audio = new HorrorAudioEngine();

  private isSoftwareGl = false;
  private frameId = 0;
  private destroyed = false;
  private paused = false;
  private clock = new THREE.Clock();
  private resizeObserver: ResizeObserver | null = null;

  private difficulty: Difficulty = 'normal';
  private graphics: GraphicsQuality = 'medium';
  private layoutSeed: number;
  private targetSafeCode: [number, number, number];

  // Player state
  private playerPos = new THREE.Vector3(0, 0, 9.6);
  private prevPlayerY = 0;
  private playerYaw = 0;
  private playerPitch = 0;
  private eyeHeight = 1.62;
  private stamina = 100;
  private exhausted = false;
  private battery = 100;
  private flashlightOn = true;
  private crouching = false;
  private running = false;
  private headBobPhase = 0;
  private injuryTimer = 0;

  // Input state (Keyboard + Mobile Touch)
  private keys: Record<string, boolean> = {};
  private joyX = 0;
  private joyY = 0;
  private mobileRun = false;

  // Hiding state & smooth transitions
  private hidingSpot: HideSpotEntity | null = null;
  private activeHideAnimSpot: HideSpotEntity | null = null;
  private hideMode: 'none' | 'entering' | 'inside' | 'exiting' = 'none';
  private hideTargetPos = new THREE.Vector3();
  private hideTargetYaw = 0;
  private hideDoorAngle = 0;
  private preHidePos = new THREE.Vector3();
  private sawPlayerEnterHide = false;

  // Game Progression
  private phase: HudSnapshot['phase'] = 'playing';
  private gameoverReason: HudSnapshot['gameoverReason'];
  private escapeRoute: HudSnapshot['escapeRoute'];
  private livesRemaining = 5;
  private nightTimeRemaining = 120;
  private elapsedSeconds = 0;

  // Night 5 Cinematic Death Cutscene state
  private cutsceneTriggered = false;
  private cutsceneTime = 0;
  private cutsceneStage: 1 | 2 | 3 | 4 = 1;
  private cutsceneDarkness = 0;
  private cutsceneLastHudTick = -1;
  private cutsceneFlickerTimer = 0;
  private cutsceneWasStaged = false;
  private cutsceneStageFlags = { s2Audio: false, s3Drop: false, s4Boom: false };
  private droppedTorchMesh: THREE.Group | null = null;
  private droppedTorchVel = new THREE.Vector3();
  private droppedTorchAngVel = new THREE.Vector3();
  private droppedTorchBounced = false;
  private inventory: (ItemId | null)[] = [null, null, null, null, null, null];
  private selectedSlot = 0;

  private powerRestored = false;
  private powerSurgeBlackout = 0;
  private fuse1Inserted = false;
  private fuse2Inserted = false;
  private fuse3Inserted = false;
  private fuseSwitches: [boolean, boolean, boolean] = [false, false, false];
  private roomSwitches: Record<string, boolean> = {
    foyer: true,
    living_room: true,
    kitchen: true,
    master_bedroom: true,
    guest_bedroom: true,
  };
  private safeUnlocked = false;
  private safeCode: [number, number, number] = [0, 0, 0];
  private secretPassageOpen = false;
  private visitedBasement = false;
  private visitedCourtyard = false;
  private mainGateLocks = { padlock: false, talisman: false, power: false };
  private discoveredClues: string[] = [];
  private missionMgr = new MissionManager();

  // Well, Stun Gun & Motorcycle state
  private wellState: WellHudState = {
    handleAttached: false,
    repaired: false,
    bucketRaised: false,
    keyCollected: false,
    alligatorFed: false,
  };
  private alligatorLungeTimer = 0;
  private alligatorFeedAnimTimer = 0;
  private stunGunOwned = false;
  private stunGunCharges = 2;
  private readonly stunGunMaxCharges = 3;
  private stunAiming = false;
  private stunCooldown = 0;
  private stunArcLine: THREE.Line | null = null;
  private stunArcLight: THREE.PointLight | null = null;
  private stunArcTimer = 0;

  private motoThrottle = 0;
  private motoBrake = 0;
  private motoSteer = 0;
  private motoSpeedKmh = 0;
  private motoSoundTimer = 0;
  private riderLookYawOffset = 0;

  // Main Gate Locking Mechanism & Scripted Window Climb/Jump Physics
  private gateMechanism: GateMechanismHudState = {
    gearInstalled: false,
    chainInstalled: false,
    pinInstalled: false,
    crankAttached: false,
    leverPulled: false,
    crankTurns: 0,
    maxCrankTurns: 3,
    boltsRetracted: 0,
    gateOpen: false,
    keyPadlockOpen: false,
  };
  private climbState: {
    active: boolean;
    t: number;
    dur: number;
    start: THREE.Vector3;
    mid: THREE.Vector3;
    end: THREE.Vector3;
    isJumpFall: boolean;
    windowRef: WindowEntity | null;
  } = {
    active: false,
    t: 0,
    dur: 0.62,
    start: new THREE.Vector3(),
    mid: new THREE.Vector3(),
    end: new THREE.Vector3(),
    isJumpFall: false,
    windowRef: null,
  };

  // Escape Cutscene state (Endings A / B / C / Ritual)
  private escapeCutsceneTime = 0;
  private escapeCutsceneRoute: EscapeRouteId = 'motorcycle';

  // Post-escape Emotional Epilogue Cutscene state
  private epilogueTime = 0;
  private epilogueStage: 1 | 2 | 3 | 4 | 5 = 1;
  private epilogueDarkness = 0;
  private epilogueCaption = '';
  private epilogueShowMessage = false;
  private epilogueLastHudTick = -1;
  private epilogueWarmLights: THREE.PointLight[] = [];
  private epilogueFlashbackRig: FlashbackFamilyRig | null = null;
  private epilogueEnemyPrevScale = new THREE.Vector3(1, 1, 1);

  private activePuzzle: ActivePuzzle | null = null;
  private activeToast: string | null = null;
  private toastTimer = 0;
  private caughtTimer = 0;
  private scareTimer = 16;
  private lastHudPush = 0;
  private hideInspectingWarning = false;
  private raycaster = new THREE.Raycaster();
  private onHudUpdate: (snap: HudSnapshot) => void;
  private onSaveRequested?: (data: SaveGameData) => void;

  private targetInteract: {
    kind: string;
    id: string;
    label: string;
  } | null = null;

  // Stage 2: Secret Study Bookshelf, Haunted Mirrors, Vintage Telephone & Evidence Archive
  private bookshelfOpen = false;
  private collectedEvidence: string[] = [];
  private phoneRinging = false;
  private phoneRingTimer = 22;
  private phoneCallsAnswered = 0;
  private phoneRingSoundCooldown = 0;
  private mirrorRT: THREE.WebGLRenderTarget | null = null;
  private mirrorCam = new THREE.PerspectiveCamera(58, 0.85, 0.1, 22);
  private mirrorFrameSkip = 0;
  private mirrorScareCooldown = 0;
  private lastBoundMirror: HauntedMirrorEntity | null = null;

  // Stage 3: Exterior Generator, Flooded Basement Drainage, CCTV Security Room & Underground Hospital
  private generatorState: GeneratorHudState = {
    repaired: false,
    fueled: false,
    running: false,
  };
  private basementDrain: BasementDrainHudState = {
    flooded: true,
    waterLevelPct: 100,
    valveWheelAttached: false,
    valvesAligned: [false, false, false],
    pumpRunning: false,
  };
  private cctvActive = false;
  private cctvCameraIndex = 0;
  private visitedHospital = false;

  // Stage 4: Estate Sedan Car, Subterranean Canal Boat & Abandoned Village
  private carThrottle = 0;
  private carBrake = 0;
  private carSteer = 0;
  private carSpeedKmh = 0;
  private carSoundTimer = 0;
  private visitedVillage = false;
  private boatState = {
    unlocked: false,
    fueled: false,
  };

  constructor(
    container: HTMLElement,
    difficulty: Difficulty,
    graphics: GraphicsQuality,
    onHudUpdate: (snap: HudSnapshot) => void,
    savedRun?: SaveGameData | null,
    onSaveRequested?: (data: SaveGameData) => void
  ) {
    this.container = container;
    this.difficulty = difficulty;
    this.graphics = graphics;
    this.onHudUpdate = onHudUpdate;
    this.onSaveRequested = onSaveRequested;

    this.layoutSeed = savedRun?.layoutSeed ?? Math.floor(Math.random() * 900000) + 1000;
    this.targetSafeCode = savedRun?.targetSafeCode ?? [
      Math.floor(Math.random() * 9) + 1,
      Math.floor(Math.random() * 9) + 1,
      Math.floor(Math.random() * 9) + 1,
    ];

    const diffCfg = DIFFICULTY_CONFIGS[difficulty];
    this.livesRemaining = diffCfg.maxLives;
    this.nightTimeRemaining = diffCfg.nightDurationSec;

    this.initThree();
    if (savedRun) {
      this.restoreFromSave(savedRun);
    } else {
      this.showToast('Night 1 begins. Explore Wada No. 13 and find a way out.');
    }

    this.bindEvents();
    this.clock.start();
    this.tick();
  }

  private initThree() {
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const gfx = GRAPHICS_CONFIGS[this.graphics];

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && this.graphics !== 'low',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, gfx.pixelRatioCap)
    );
    this.renderer.setSize(
      this.container.clientWidth || window.innerWidth,
      this.container.clientHeight || window.innerHeight
    );
    this.renderer.shadowMap.enabled = gfx.shadows && !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    this.container.appendChild(canvas);

    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.paused = true;
    });
    canvas.addEventListener('webglcontextrestored', () => {
      this.paused = false;
    });

    this.scene = new THREE.Scene();
    const aspect =
      (this.container.clientWidth || window.innerWidth) /
      (this.container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(68, aspect, 0.06, 115);
    this.camera.rotation.order = 'YXZ';

    this.flashlight = new THREE.SpotLight(0xfff1d6, 5.2, 24, Math.PI / 5.4, 0.52, 1.5);
    this.flashlight.castShadow = gfx.shadows && !this.isSoftwareGl;
    this.flashlight.shadow.mapSize.set(gfx.shadowMapSize, gfx.shadowMapSize);
    this.flashlight.shadow.camera.near = 0.2;
    this.flashlight.shadow.camera.far = 24;
    this.flashlightTarget = new THREE.Object3D();
    this.scene.add(this.flashlight, this.flashlightTarget);
    this.flashlight.target = this.flashlightTarget;

    const personalGlow = new THREE.PointLight(0x384454, 0.35, 3.2, 2);
    this.camera.add(personalGlow);
    this.scene.add(this.camera);

    this.mansion = buildMansionWorld(
      this.scene,
      this.renderer,
      gfx,
      this.isSoftwareGl,
      this.layoutSeed,
      this.targetSafeCode
    );

    // First-person animated hands attached to camera
    this.hands = new PlayerHandsRig(this.mansion.mats);
    this.camera.add(this.hands.root);

    // Environmental weather, dust beam, water leakage, pooled rats/insects & glass shards
    this.envFX = new EnvironmentFX(
      this.scene,
      this.camera,
      this.mansion.mats,
      gfx,
      this.mansion.bulbs.map((b) => b.bulbMesh.position)
    );

    this.enemy = new EnemyAIController(this.scene, this.mansion.mats);

    // Electric Stun Gun arc visual & flash light (reused cleanly)
    const arcGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(0, 0, -4),
    ]);
    const arcMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95 });
    this.stunArcLine = new THREE.Line(arcGeo, arcMat);
    this.stunArcLine.visible = false;
    this.stunArcLight = new THREE.PointLight(0x38bdf8, 0, 9, 2);
    this.scene.add(this.stunArcLine, this.stunArcLight);

    this.mirrorRT = new THREE.WebGLRenderTarget(256, 256);
    this.mirrorRT.texture.colorSpace = THREE.SRGBColorSpace;
    this.mirrorRT.texture.wrapS = THREE.RepeatWrapping;
    this.mirrorRT.texture.repeat.x = -1;
    this.mirrorRT.texture.offset.x = 1;

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('mousemove', this.handleMouseMove);
    window.addEventListener('mousedown', this.handleMouseDown);
  }

  private handleResize = () => {
    if (this.destroyed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 0) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    this.audio.init();
    this.keys[e.code] = true;

    if (this.phase !== 'playing' || this.paused) return;

    if (this.cctvActive) {
      if (e.code === 'Escape' || e.code === 'KeyE') this.exitCctvMode();
      else if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.cycleCctvCamera(-1);
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') this.cycleCctvCamera(1);
      return;
    }

    if (e.code === 'KeyF') this.toggleFlashlight();
    if (e.code === 'KeyC') this.toggleCrouch();
    if (e.code === 'KeyE') {
      if (this.mansion.outdoor.motorcycle.mounted) {
        this.mountOrDismountMotorcycle();
      } else if (this.mansion.car.mounted) {
        this.mountOrDismountCar();
      } else {
        this.interact();
      }
    }
    if (e.code === 'KeyH') this.toggleHide();
    if (e.code === 'KeyG') this.dropSelectedItem();
    if (e.code === 'KeyQ') this.toggleAimStunGun();
    if (e.code === 'KeyV') this.fireStunGun();
    if (e.code === 'KeyR') {
      if (this.mansion.outdoor.motorcycle.mounted) this.toggleMotorcycleEngine();
      else if (this.mansion.car.mounted) this.toggleCarEngine();
    }
    if (e.code === 'KeyL') {
      if (this.mansion.outdoor.motorcycle.mounted) this.toggleMotorcycleHeadlight();
      else if (this.mansion.car.mounted) this.toggleCarHeadlight();
    }
    if (e.code === 'KeyB' && this.mansion.car.mounted) this.honkCarHorn();
    if (e.code === 'Digit1') this.selectSlot(0);
    if (e.code === 'Digit2') this.selectSlot(1);
    if (e.code === 'Digit3') this.selectSlot(2);
    if (e.code === 'Digit4') this.selectSlot(3);
    if (e.code === 'Digit5') this.selectSlot(4);
    if (e.code === 'Digit6') this.selectSlot(5);
    if (e.code === 'Escape' && this.activePuzzle) {
      this.closePuzzle();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private handleMouseDown = (e: MouseEvent) => {
    if (
      document.pointerLockElement === this.renderer.domElement &&
      this.phase === 'playing' &&
      !this.paused &&
      !this.activePuzzle
    ) {
      if (e.button === 2 && this.inventory[this.selectedSlot] === 'stun_gun') {
        this.toggleAimStunGun();
      } else if (e.button === 0 && this.inventory[this.selectedSlot] === 'stun_gun') {
        this.fireStunGun();
      }
    }
  };

  private handleMouseMove = (e: MouseEvent) => {
    if (
      document.pointerLockElement === this.renderer.domElement &&
      this.phase === 'playing' &&
      !this.paused &&
      !this.activePuzzle
    ) {
      this.addLookDelta(-e.movementX * 0.0022, -e.movementY * 0.0022);
    }
  };

  public requestPointerLock() {
    this.audio.init();
    if (!this.activePuzzle && this.phase === 'playing' && !this.paused) {
      this.renderer.domElement.requestPointerLock?.();
    }
  }

  // ======================== MOBILE / HUD CONTROLS ========================
  public setJoystick(x: number, y: number) {
    if (this.phase !== 'playing') {
      this.joyX = 0;
      this.joyY = 0;
      return;
    }
    this.joyX = THREE.MathUtils.clamp(x, -1, 1);
    this.joyY = THREE.MathUtils.clamp(y, -1, 1);
  }

  public addLookDelta(dyaw: number, dpitch: number) {
    if (this.phase !== 'playing' || this.paused || this.activePuzzle || this.cctvActive) return;
    if (this.mansion.outdoor.motorcycle.mounted || this.mansion.car.mounted) {
      this.riderLookYawOffset = THREE.MathUtils.clamp(
        this.riderLookYawOffset + dyaw,
        -Math.PI * 0.45,
        Math.PI * 0.45
      );
      this.playerPitch = THREE.MathUtils.clamp(this.playerPitch + dpitch, -0.55, 0.55);
      return;
    }
    this.playerYaw += dyaw;
    this.playerPitch = THREE.MathUtils.clamp(
      this.playerPitch + dpitch,
      -Math.PI * 0.44,
      Math.PI * 0.44
    );
  }

  public setMobileRun(active: boolean) {
    this.mobileRun = this.phase === 'playing' ? active : false;
  }

  // ======================== STUN GUN & MOTORCYCLE CONTROLS ========================
  public toggleAimStunGun() {
    if (
      this.phase !== 'playing' ||
      this.paused ||
      this.mansion.outdoor.motorcycle.mounted ||
      this.mansion.car.mounted ||
      this.hidingSpot
    )
      return;
    if (this.inventory[this.selectedSlot] !== 'stun_gun') {
      const idx = this.inventory.indexOf('stun_gun');
      if (idx >= 0) {
        this.selectSlot(idx);
      } else {
        this.showToast('You do not have the Stun Gun yet. Search the West Storage Shed.');
        return;
      }
    }
    this.stunAiming = !this.stunAiming;
    this.audio.playFlashlightClick();
  }

  public fireStunGun() {
    if (
      this.phase !== 'playing' ||
      this.paused ||
      this.mansion.outdoor.motorcycle.mounted ||
      this.mansion.car.mounted ||
      this.hidingSpot
    )
      return;
    this.audio.init();
    if (this.inventory[this.selectedSlot] !== 'stun_gun') {
      const idx = this.inventory.indexOf('stun_gun');
      if (idx >= 0) this.selectSlot(idx);
      else return;
    }
    if (this.stunCooldown > 0) return;
    if (this.stunGunCharges <= 0) {
      this.audio.playLockedRattle();
      this.showToast('Stun Gun depleted! Select a Stun Power Cell in your Bag to recharge.');
      return;
    }

    this.stunGunCharges--;
    this.stunCooldown = 1.15;
    this.hands.triggerAction('stun_fire');
    this.audio.playStunFire();

    // Compute arc ray from camera forward
    const origin = this.camera.position.clone();
    _camDir.set(0, 0, -1).applyEuler(this.camera.rotation).normalize();
    const muzzleOffset = new THREE.Vector3(0.2, -0.14, -0.32).applyEuler(this.camera.rotation);
    const startPt = origin.clone().add(muzzleOffset);

    this.raycaster.set(origin, _camDir);
    this.raycaster.far = 9.0;
    const wallHits = this.raycaster.intersectObjects(this.mansion.raycastWallMeshes, false);
    const wallDist = wallHits.length > 0 ? wallHits[0].distance : 9.0;

    // Check hit against The Widow (generous mobile-friendly cylinder/capsule + LOS test)
    const toEnemy = new THREE.Vector3().subVectors(
      new THREE.Vector3(this.enemy.position.x, this.enemy.position.y + 1.25, this.enemy.position.z),
      origin
    );
    const enemyDist = toEnemy.length();
    const enemyDir = toEnemy.clone().normalize();
    const dot = _camDir.dot(enemyDir);

    let hitEnemy = false;
    if (enemyDist <= 9.2 && dot > 0.82 && enemyDist <= wallDist + 0.4) {
      hitEnemy = true;
      this.enemy.triggerStun(7.5);
      this.audio.playWidowShriek();
      this.showToast('Direct arc hit! The Widow is paralyzed for 7 seconds — RUN!');
    } else {
      const diff = DIFFICULTY_CONFIGS[this.difficulty];
      const nightNum = Math.min(diff.maxLives, diff.maxLives - this.livesRemaining + 1);
      this.enemy.alertSound(this.playerPos, 14, diff, nightNum);
      this.showToast(`Stun arc discharged (${this.stunGunCharges}/${this.stunGunMaxCharges} charges left).`);
    }

    // Build visible jagged lightning arc line for 0.22s
    const endDist = hitEnemy ? enemyDist : Math.min(wallDist, 7.5);
    const endPt = origin.clone().addScaledVector(_camDir, endDist);
    const pts: THREE.Vector3[] = [startPt];
    for (let s = 1; s < 6; s++) {
      const p = new THREE.Vector3().lerpVectors(startPt, endPt, s / 6);
      p.x += (Math.random() - 0.5) * 0.18;
      p.y += (Math.random() - 0.5) * 0.18;
      p.z += (Math.random() - 0.5) * 0.18;
      pts.push(p);
    }
    pts.push(endPt);

    if (this.stunArcLine && this.stunArcLight) {
      this.stunArcLine.geometry.setFromPoints(pts);
      this.stunArcLine.visible = true;
      this.stunArcLight.position.copy(startPt).lerp(endPt, 0.35);
      this.stunArcLight.intensity = 7.5;
      this.stunArcTimer = 0.22;
    }

    this.saveSnapshot();
    this.pushHud();
  }

  public setMotorcycleControls(throttle: number, brake: number, steer: number) {
    this.motoThrottle = THREE.MathUtils.clamp(throttle, 0, 1);
    this.motoBrake = THREE.MathUtils.clamp(brake, 0, 1);
    this.motoSteer = THREE.MathUtils.clamp(steer, -1, 1);
  }

  public mountOrDismountMotorcycle() {
    if (this.phase !== 'playing' || this.paused) return;
    const moto = this.mansion.outdoor.motorcycle;
    if (moto.mounted) {
      moto.mounted = false;
      moto.speed = 0;
      this.motoThrottle = 0;
      this.motoBrake = 0;
      this.motoSteer = 0;
      this.audio.updateMotorcycleEngine(false, 0);
      // Step off to left side of motorcycle
      const sideX = Math.cos(moto.yaw);
      const sideZ = -Math.sin(moto.yaw);
      let exitX = moto.position.x - sideX * 1.15;
      let exitZ = moto.position.z - sideZ * 1.15;
      if (this.hitsCollider(exitX, exitZ, 0.35, 0.2, 1.5)) {
        exitX = moto.position.x + sideX * 1.15;
        exitZ = moto.position.z + sideZ * 1.15;
      }
      this.playerPos.set(exitX, 0, exitZ);
      this.prevPlayerY = 0;
      this.playerYaw = moto.yaw;
      this.showToast('Dismounted motorcycle.');
      this.saveSnapshot();
      this.pushHud();
    } else {
      this.handleMotorcycleInteract();
    }
  }

  public toggleMotorcycleEngine() {
    if (this.phase !== 'playing' || this.paused) return;
    const moto = this.mansion.outdoor.motorcycle;
    if (!moto.mounted) return;
    this.audio.init();

    if (moto.engineOn) {
      moto.engineOn = false;
      this.audio.updateMotorcycleEngine(false, 0);
      this.showToast('Engine stopped.');
      this.pushHud();
      return;
    }

    const hasKey = this.inventory.includes('motorcycle_key');
    if (!moto.repaired) {
      this.audio.playMotorcycleStart(false);
      this.showToast('Engine damaged! Use Motorcycle Repair Kit on the bike first.');
      return;
    }
    if (!moto.fueled || moto.fuelPct <= 0) {
      this.audio.playMotorcycleStart(false);
      this.showToast('Fuel tank empty! Fill it with the Petrol Can first.');
      return;
    }
    if (!hasKey) {
      this.audio.playMotorcycleStart(false);
      this.showToast('Requires the Motorcycle Ignition Key (locked drawer in Garage).');
      return;
    }

    moto.engineOn = true;
    moto.headlightOn = true;
    this.audio.playMotorcycleStart(true);
    const diff = DIFFICULTY_CONFIGS[this.difficulty];
    const nightNum = Math.min(diff.maxLives, diff.maxLives - this.livesRemaining + 1);
    this.enemy.alertSound(moto.position, 26, diff, nightNum);
    this.showToast('Engine roaring! Ride out through the Outer Forest Gate!');
    this.saveSnapshot();
    this.pushHud();
  }

  public toggleMotorcycleHeadlight() {
    if (this.phase !== 'playing' || this.paused) return;
    const moto = this.mansion.outdoor.motorcycle;
    if (!moto.mounted) return;
    this.audio.playFlashlightClick();
    moto.headlightOn = !moto.headlightOn;
    this.pushHud();
  }

  public setCarControls(throttle: number, brake: number, steer: number) {
    this.carThrottle = THREE.MathUtils.clamp(throttle, 0, 1);
    this.carBrake = THREE.MathUtils.clamp(brake, 0, 1);
    this.carSteer = THREE.MathUtils.clamp(steer, -1, 1);
  }

  public mountOrDismountCar() {
    if (this.phase !== 'playing' || this.paused) return;
    const car = this.mansion.car;
    if (car.mounted) {
      car.mounted = false;
      car.speed = 0;
      this.carThrottle = 0;
      this.carBrake = 0;
      this.carSteer = 0;
      this.audio.updateMotorcycleEngine(false, 0, 'car');
      const sideX = Math.cos(car.yaw);
      const sideZ = -Math.sin(car.yaw);
      let exitX = car.position.x - sideX * 1.55;
      let exitZ = car.position.z - sideZ * 1.55;
      if (this.hitsCollider(exitX, exitZ, 0.35, 0.2, 1.5)) {
        exitX = car.position.x + sideX * 1.55;
        exitZ = car.position.z + sideZ * 1.55;
      }
      this.playerPos.set(exitX, 0, exitZ);
      this.prevPlayerY = 0;
      this.playerYaw = car.yaw;
      this.showToast('Stepped out of the Estate Sedan.');
      this.saveSnapshot();
      this.pushHud();
    } else {
      this.handleCarInteract();
    }
  }

  public toggleCarEngine() {
    if (this.phase !== 'playing' || this.paused) return;
    const car = this.mansion.car;
    if (!car.mounted) return;
    this.audio.init();

    if (car.engineOn) {
      car.engineOn = false;
      this.audio.updateMotorcycleEngine(false, 0, 'car');
      this.showToast('Sedan engine turned off.');
      this.pushHud();
      return;
    }

    if (!car.batteryInstalled) {
      this.audio.playMotorcycleStart(false);
      this.showToast('No ignition power! Install the 12V Car Battery first.');
      return;
    }
    if (!car.repaired) {
      this.audio.playMotorcycleStart(false);
      this.showToast('Starter belt snapped! Use the Mechanic Repair Kit on the car first.');
      return;
    }
    if (!car.fueled || car.fuelPct <= 0) {
      this.audio.playMotorcycleStart(false);
      this.showToast('Fuel tank empty! Fill the car using the Petrol Can.');
      return;
    }
    if (!this.inventory.includes('car_key')) {
      this.audio.playMotorcycleStart(false);
      this.showToast('Requires the Estate Sedan Car Key (inside the Village Schoolhouse).');
      return;
    }

    car.engineOn = true;
    car.headlightOn = true;
    this.audio.playMotorcycleStart(true);
    const diff = DIFFICULTY_CONFIGS[this.difficulty];
    const nightNum = Math.min(diff.maxLives, diff.maxLives - this.livesRemaining + 1);
    this.enemy.alertSound(car.position, 28, diff, nightNum);
    this.showToast('V8 engine rumbles alive! Drive South past the Village Highway (Z>116)!');
    this.saveSnapshot();
    this.pushHud();
  }

  public toggleCarHeadlight() {
    if (this.phase !== 'playing' || this.paused) return;
    const car = this.mansion.car;
    if (!car.mounted) return;
    this.audio.playFlashlightClick();
    car.headlightOn = !car.headlightOn;
    this.pushHud();
  }

  public honkCarHorn() {
    if (this.phase !== 'playing' || this.paused) return;
    const car = this.mansion.car;
    if (!car.mounted || !car.batteryInstalled) return;
    this.audio.init();
    this.audio.playCarHorn();
    const diff = DIFFICULTY_CONFIGS[this.difficulty];
    const nightNum = Math.min(diff.maxLives, diff.maxLives - this.livesRemaining + 1);
    this.enemy.alertSound(car.position, 30, diff, nightNum);
    this.showToast('Car horn echoed down the abandoned village road!');
  }

  public toggleCrouch() {
    if (this.phase !== 'playing' || this.paused) return;
    if (this.hidingSpot || this.hideMode !== 'none') return;
    if (this.crouching && !this.canStandUp()) {
      this.audio.playLockedRattle();
      this.showToast('Low clearance above — stay crouched!');
      return;
    }
    this.crouching = !this.crouching;
  }

  private canStandUp(): boolean {
    const r = 0.32;
    const minY = this.playerPos.y + 1.02;
    const maxY = this.playerPos.y + 1.64;
    return !this.hitsCollider(this.playerPos.x, this.playerPos.z, r, minY, maxY);
  }

  public toggleFlashlight() {
    if (this.phase !== 'playing' || this.paused) return;
    this.audio.init();
    this.audio.playFlashlightClick();
    if (this.battery <= 0) {
      this.flashlightOn = false;
      this.showToast('Flashlight battery is depleted. Use a Dry Cell Battery from Inventory.');
      return;
    }
    this.flashlightOn = !this.flashlightOn;
  }

  public selectSlot(idx: number) {
    if (this.phase !== 'playing' || idx < 0 || idx >= 6) return;
    this.selectedSlot = idx;
    const item = this.inventory[this.selectedSlot];
    if (item !== 'stun_gun') {
      this.stunAiming = false;
    }
    this.hands.setHeldItem(item, this.mansion.mats);
  }

  public useInventoryItem(idx: number) {
    if (idx < 0 || idx >= 6) return;
    const item = this.inventory[idx];
    if (!item) return;

    this.selectedSlot = idx;
    this.hands.setHeldItem(item, this.mansion.mats);

    if (item === 'battery') {
      this.inventory[idx] = null;
      this.battery = Math.min(100, this.battery + 55);
      this.flashlightOn = true;
      this.hands.triggerAction('use');
      this.audio.playPickup();
      this.hands.setHeldItem(null, this.mansion.mats);
      this.showToast('Dry Cell Battery inserted (+55% Flashlight).');
      this.saveSnapshot();
      this.pushHud();
      return;
    }

    if (item === 'stun_battery') {
      if (!this.stunGunOwned && !this.inventory.includes('stun_gun')) {
        this.showToast('Find the High-Voltage Stun Gun in the West Storage Shed first.');
        return;
      }
      if (this.stunGunCharges >= this.stunGunMaxCharges) {
        this.showToast('Stun Gun is already at full charge.');
        return;
      }
      this.inventory[idx] = null;
      this.stunGunCharges = Math.min(this.stunGunMaxCharges, this.stunGunCharges + 2);
      this.hands.triggerAction('use');
      this.audio.playPickup();
      this.hands.setHeldItem(null, this.mansion.mats);
      this.showToast(`Stun Gun recharged (${this.stunGunCharges}/${this.stunGunMaxCharges} charges).`);
      this.saveSnapshot();
      this.pushHud();
      return;
    }

    if (item === 'stun_gun') {
      this.stunGunOwned = true;
      this.stunAiming = true;
      this.showToast('Stun Gun aimed! Press Fire [Left Click / V] to stun The Widow.');
      this.pushHud();
      return;
    }

    if (item === 'fuse_1' || item === 'fuse_2' || item === 'fuse_3') {
      const fuseBox = this.mansion.specials.find((s) => s.id === 'main_fusebox');
      if (fuseBox && fuseBox.pos.distanceTo(this.playerPos) < 3.4) {
        this.insertFusesFromInventory();
        this.activePuzzle = {
          type: 'fusebox',
          title: 'Main Electrical Panel',
          subtitle: 'Insert all 3 Electrical Fuses and align all 3 breakers ON.',
        };
      } else {
        this.showToast('Take this fuse to the Main Electrical Panel in the Ground Floor Central Corridor.');
      }
      return;
    }

    if (
      item === 'storage_key' ||
      item === 'basement_key' ||
      item === 'courtyard_key' ||
      item === 'garage_key' ||
      item === 'hospital_key' ||
      item === 'crowbar'
    ) {
      const matchingDoor = this.mansion.doors.find(
        (d) =>
          d.lockedBy === item &&
          Math.hypot(
            (d.collider.minX + d.collider.maxX) / 2 - this.playerPos.x,
            (d.collider.minZ + d.collider.maxZ) / 2 - this.playerPos.z
          ) < 3.2 &&
          Math.abs(d.collider.minY - this.playerPos.y) < 1.8
      );
      if (matchingDoor) {
        this.hands.triggerAction('door');
        this.tryToggleDoor(matchingDoor);
        this.pushHud();
      } else {
        this.showToast(`Walk up to the locked door requiring ${ITEM_CATALOG[item].name} to use it.`);
      }
      return;
    }

    if (item === 'generator_part') {
      const gen = this.mansion.specials.find((s) => s.id === 'backup_generator');
      if (gen && gen.pos.distanceTo(this.playerPos) < 3.8) {
        this.installGeneratorPart();
      } else {
        this.showToast('Bring the Alternator Coil & Belt to the Exterior Backup Generator (Water Tank Yard).');
      }
      return;
    }

    if (item === 'valve_wheel') {
      const v3 = this.mansion.specials.find((s) => s.id === 'drain_valve_2');
      if (v3 && v3.pos.distanceTo(this.playerPos) < 3.8) {
        this.attachDrainValveWheel();
      } else {
        this.showToast('Fit the Cast-Iron Valve Wheel onto North Sump Valve #3 in the Basement.');
      }
      return;
    }

    if (item === 'temple_key') {
      const dr = this.mansion.outdoor.garageDrawer;
      if (dr.lockedBy === 'temple_key' && dr.closedPos.distanceTo(this.playerPos) < 3.4) {
        dr.lockedBy = null;
        dr.isOpen = true;
        this.inventory[idx] = null;
        this.hands.setHeldItem(null, this.mansion.mats);
        this.audio.playPickup();
        this.audio.playDrawerSlide();
        this.showToast('Unlocked Locked Garage Drawer! Check inside for the Motorcycle Key.');
        this.saveSnapshot();
        this.pushHud();
      } else {
        this.showToast('Take the Temple Sanctum Key to the Locked Drawer inside the Broken Garage.');
      }
      return;
    }

    if (item === 'chicken_piece') {
      const well = this.mansion.outdoor.well.specialPulley;
      if (well.pos.distanceTo(this.playerPos) < 3.8) {
        this.handleSpecialInteract('well_pulley');
      } else {
        this.showToast('Take the Raw Chicken Piece to the Old Stone Well (West Courtyard) to feed the Alligator.');
      }
      return;
    }

    if (item === 'well_handle') {
      const well = this.mansion.outdoor.well.specialPulley;
      if (well.pos.distanceTo(this.playerPos) < 3.6) {
        this.handleSpecialInteract('well_pulley');
      } else {
        this.showToast('Attach the Well Pulley Handle to the Old Stone Well in the West Courtyard.');
      }
      return;
    }

    if (item === 'well_secret_key') {
      const outerGate = this.mansion.outdoor.outerGate.special;
      if (outerGate.pos.distanceTo(this.playerPos) < 4.5) {
        this.handleSpecialInteract('outer_exit_gate');
      } else {
        this.showToast('Use the Well Seal Key on the Outer Forest Gate (South Courtyard) or Well Escape.');
      }
      return;
    }

    if (item === 'car_battery') {
      if (this.mansion.car.position.distanceTo(this.playerPos) < 4.5) {
        this.handleCarInteract();
      } else {
        this.showToast('Carry the 12V Car Battery to the Estate Sedan parked south of the Outer Gate.');
      }
      return;
    }

    if (item === 'boat_key') {
      const boat = this.mansion.specials.find((s) => s.id === 'boat_escape');
      if (boat && boat.pos.distanceTo(this.playerPos) < 4.2) {
        this.handleSpecialInteract('boat_escape');
      } else {
        this.showToast('Take the Canal Boat Brass Key to the Subterranean Canal Boat (North of Basement).');
      }
      return;
    }

    if (item === 'petrol_can' || item === 'repair_kit' || item === 'motorcycle_key' || item === 'car_key') {
      const gen = this.mansion.specials.find((s) => s.id === 'backup_generator');
      if (item === 'petrol_can' && gen && gen.pos.distanceTo(this.playerPos) < 3.8) {
        this.fuelBackupGenerator();
        return;
      }
      const boat = this.mansion.specials.find((s) => s.id === 'boat_escape');
      if (item === 'petrol_can' && boat && boat.pos.distanceTo(this.playerPos) < 4.2) {
        this.handleSpecialInteract('boat_escape');
        return;
      }
      const car = this.mansion.car;
      if (car.position.distanceTo(this.playerPos) < 4.5 && item !== 'motorcycle_key') {
        this.handleCarInteract();
        return;
      }
      const moto = this.mansion.outdoor.motorcycle;
      if (moto.position.distanceTo(this.playerPos) < 3.6 && item !== 'car_key') {
        this.handleMotorcycleInteract();
      } else {
        this.showToast(`Bring ${ITEM_CATALOG[item].name} to its matching vehicle, generator, or boat.`);
      }
      return;
    }

    if (item === 'main_gate_key') {
      const outerGate = this.mansion.outdoor.outerGate.special;
      const foyerGate = this.mansion.specials.find((s) => s.id === 'main_gate');
      if (outerGate.pos.distanceTo(this.playerPos) < 4.5) {
        this.handleSpecialInteract('outer_exit_gate');
      } else if (foyerGate && foyerGate.pos.distanceTo(this.playerPos) < 3.4) {
        this.tryEscapeMainGate();
      } else {
        this.showToast('Bring the Brass Haveli Key to the Outer Forest Exit Gate.');
      }
      return;
    }

    if (item === 'bolt_cutters') {
      const grate = this.mansion.specials.find((s) => s.id === 'tunnel_grate');
      const esc = this.mansion.outdoor.undergroundEscapeDoor;
      if (grate && grate.pos.distanceTo(this.playerPos) < 3.6) {
        this.tryEscapeTunnel();
      } else if (esc.pos.distanceTo(this.playerPos) < 3.6) {
        this.handleSpecialInteract('underground_escape_door');
      } else {
        this.showToast('Use Bolt Cutters on the Underground Tunnel Grate or Forest Hatch in the Secret Passage.');
      }
      return;
    }

    if (item === 'ritual_talisman') {
      const altar = this.mansion.specials.find((s) => s.id === 'ritual_altar');
      const outerGate = this.mansion.outdoor.outerGate.special;
      if (altar && altar.pos.distanceTo(this.playerPos) < 3.4) {
        this.handleSpecialInteract('ritual_altar');
      } else if (outerGate.pos.distanceTo(this.playerPos) < 4.5) {
        this.handleSpecialInteract('outer_exit_gate');
      } else {
        this.showToast('Place on the Basement Yantra Altar to break the curse.');
      }
    }
  }

  public dropItemAtSlot(idx: number) {
    if (idx < 0 || idx >= 6) return;
    this.selectedSlot = idx;
    this.dropSelectedItem();
  }

  public dropSelectedItem() {
    if (this.hidingSpot || this.phase !== 'playing') return;
    const itemId = this.inventory[this.selectedSlot];
    if (!itemId) return;

    this.inventory[this.selectedSlot] = null;
    this.hands.setHeldItem(null, this.mansion.mats);
    this.hands.triggerAction('grab');

    const dropPos = this.playerPos.clone();
    dropPos.y += 0.03;

    const mesh = createItemMesh(itemId, this.mansion.mats);
    mesh.position.copy(dropPos);
    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.35, 0.45),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.y = 0.08;
    mesh.add(hit);
    this.scene.add(mesh);

    const uid = `drop_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const entity: WorldItemEntity = { uid, itemId, mesh, interactMesh: hit, collected: false };
    hit.userData = { interactKind: 'item', uid };
    this.mansion.worldItems.push(entity);
    this.mansion.interactables.push(hit);

    this.audio.playDropClatter();
    this.enemy.alertSound(dropPos, 15, DIFFICULTY_CONFIGS[this.difficulty]);
    this.showToast(`Dropped ${ITEM_CATALOG[itemId].name}. The noise echoed!`);
    this.saveSnapshot();
    this.pushHud();
  }

  public toggleHide() {
    if (this.phase !== 'playing' || this.paused) return;
    if (this.hideMode === 'entering' || this.hideMode === 'exiting') return;

    if (this.hidingSpot) {
      this.hideMode = 'exiting';
      this.hideTargetPos.copy(this.preHidePos);
      this.activeHideAnimSpot = this.hidingSpot;
      this.audio.playDoorCreak(false);
      return;
    }

    const near = this.findNearestHideSpot();
    if (!near) {
      this.showToast('No hiding spot nearby. Move close to a bed, wardrobe, or folding screen.');
      return;
    }

    this.preHidePos.copy(this.playerPos);
    this.hidingSpot = near;
    this.activeHideAnimSpot = near;
    this.hideMode = 'entering';
    this.hideTargetPos.copy(near.hidePos);
    this.hideTargetYaw = near.lookYaw;
    this.crouching = false;
    this.sawPlayerEnterHide = this.enemy.state === 'chase';

    this.audio.playDoorCreak(true);
    this.showToast(`Hiding ${near.kind === 'bed' ? 'under' : near.kind === 'furniture' ? 'behind' : 'inside'} ${near.name}`);
  }

  public setPaused(p: boolean) {
    this.paused = p;
    if (p) {
      document.exitPointerLock?.();
      this.saveSnapshot();
    }
  }

  public closePuzzle() {
    this.activePuzzle = null;
  }

  public playEvidenceTape(evId: string) {
    const def = EVIDENCE_BY_ID[evId];
    if (!def) return;
    this.audio.init();
    this.audio.playAudioTapeLog(def.audioToneSeed ?? 1);
    this.showToast(`Playing ${def.title}...`);
  }

  // ======================== STAGE 3: GENERATOR, DRAINAGE & CCTV ========================
  public installGeneratorPart() {
    if (this.generatorState.repaired) return;
    const partIdx = this.inventory.indexOf('generator_part');
    if (partIdx < 0) {
      this.audio.playLockedRattle();
      this.showToast('Missing Alternator Coil & Belt (check Secret Study Archive Vault).');
      return;
    }
    this.inventory[partIdx] = null;
    this.hands.setHeldItem(this.inventory[this.selectedSlot], this.mansion.mats);
    this.generatorState.repaired = true;
    this.audio.playPickup();
    this.showToast('Installed Alternator Coil & Belt into Backup Generator!');
    this.saveSnapshot();
    this.pushHud();
  }

  public fuelBackupGenerator() {
    if (this.generatorState.fueled) return;
    if (!this.inventory.includes('petrol_can')) {
      this.audio.playLockedRattle();
      this.showToast('Missing Aged Petrol Can! Search the Old Courtyard or Garage.');
      return;
    }
    this.generatorState.fueled = true;
    this.audio.playPickup();
    this.showToast('Fueled Exterior Backup Generator (Petrol Can kept for vehicles).');
    this.saveSnapshot();
    this.pushHud();
  }

  public toggleBackupGenerator() {
    this.audio.init();
    if (!this.generatorState.repaired) {
      this.audio.playGeneratorStart(false);
      this.showToast('Install Alternator Coil & Belt first!');
      return;
    }
    if (!this.generatorState.fueled) {
      this.audio.playGeneratorStart(false);
      this.showToast('Pour Petrol into the generator fuel tank first!');
      return;
    }
    this.generatorState.running = !this.generatorState.running;
    this.audio.playGeneratorStart(this.generatorState.running);
    if (this.generatorState.running) {
      const diff = DIFFICULTY_CONFIGS[this.difficulty];
      const nightNum = Math.min(diff.maxLives, diff.maxLives - this.livesRemaining + 1);
      this.enemy.alertSound(new THREE.Vector3(18, 0, -7.8), 18, diff, nightNum);
      this.showToast('Backup Generator roaring! CCTV Security Room & Basement Pump are now ONLINE.');
      this.activePuzzle = null;
    } else {
      this.showToast('Backup Generator shut down.');
    }
    this.saveSnapshot();
    this.pushHud();
  }

  public attachDrainValveWheel() {
    if (this.basementDrain.valveWheelAttached) return;
    const wIdx = this.inventory.indexOf('valve_wheel');
    if (wIdx < 0) {
      this.audio.playLockedRattle();
      this.showToast('Valve Wheel missing! Find the Cast-Iron Valve Wheel on the dry cellar crates.');
      return;
    }
    this.inventory[wIdx] = null;
    this.hands.setHeldItem(this.inventory[this.selectedSlot], this.mansion.mats);
    this.basementDrain.valveWheelAttached = true;
    this.mansion.undergroundSec.drainValves[2].wheelMesh.visible = true;
    this.audio.playPickup();
    this.showToast('Fitted Valve Wheel onto North Sump Valve #3! Turn all 3 valves open.');
    this.saveSnapshot();
    this.pushHud();
  }

  public toggleDrainValve(idx: 0 | 1 | 2) {
    this.audio.init();
    if (idx === 2 && !this.basementDrain.valveWheelAttached) {
      if (this.inventory.includes('valve_wheel')) {
        this.attachDrainValveWheel();
      } else {
        this.audio.playLockedRattle();
        this.showToast('North Sump Valve #3 stem is bare—find the Cast-Iron Valve Wheel nearby!');
      }
      return;
    }
    const cur = this.basementDrain.valvesAligned[idx];
    this.basementDrain.valvesAligned[idx] = !cur;
    const valve = this.mansion.undergroundSec.drainValves[idx];
    valve.turned = !cur;
    valve.wheelMesh.rotation.z = valve.turned ? Math.PI * 0.75 : 0;
    this.audio.playValveTurn();
    const openCount = this.basementDrain.valvesAligned.filter(Boolean).length;
    this.showToast(
      valve.turned
        ? `${valve.name} OPENED (${openCount}/3 aligned).`
        : `${valve.name} CLOSED (${openCount}/3 aligned).`
    );
    this.saveSnapshot();
    this.pushHud();
  }

  public activateDrainagePump() {
    this.audio.init();
    if (!this.basementDrain.flooded) {
      this.showToast('Basement is already drained!');
      return;
    }
    if (!this.generatorState.running) {
      this.audio.playLockedRattle();
      this.showToast('Drainage Pump has no power! Start the Exterior Backup Generator first.');
      return;
    }
    if (!this.basementDrain.valveWheelAttached || !this.basementDrain.valvesAligned.every(Boolean)) {
      this.audio.playLockedRattle();
      this.showToast('Align all 3 Basement Sump Valves OPEN first (including fitting Valve #3 wheel).');
      return;
    }
    this.basementDrain.pumpRunning = true;
    this.audio.playGeneratorStart(true);
    this.activePuzzle = null;
    this.showToast('Drainage Pump engaged! Floodwater is receding rapidly...');
    this.saveSnapshot();
    this.pushHud();
  }

  public cycleCctvCamera(delta: 1 | -1) {
    if (!this.cctvActive) return;
    const count = this.mansion.undergroundSec.cctvCameras.length;
    this.cctvCameraIndex = (this.cctvCameraIndex + delta + count) % count;
    this.audio.playFlashlightClick();
    this.pushHud();
  }

  public exitCctvMode() {
    if (!this.cctvActive) return;
    this.cctvActive = false;
    this.hands.root.visible = true;
    this.audio.playFlashlightClick();
    this.pushHud();
  }

  public installGatePart(kind: 'gear' | 'chain' | 'pin') {
    const outer = this.mansion.outdoor.outerGate;
    const itemId: ItemId =
      kind === 'gear' ? 'gate_gear' : kind === 'chain' ? 'gate_chain' : 'gate_bolt_pin';
    const already =
      kind === 'gear'
        ? this.gateMechanism.gearInstalled
        : kind === 'chain'
        ? this.gateMechanism.chainInstalled
        : this.gateMechanism.pinInstalled;
    if (already) return;

    if (!this.inventory.includes(itemId)) {
      this.audio.playLockedRattle();
      this.showToast(`Missing ${ITEM_CATALOG[itemId].name}. Search the Watchman Cabin, Tank Tower, or Cellar.`);
      return;
    }

    const idx = this.inventory.indexOf(itemId);
    if (idx >= 0) {
      this.inventory[idx] = null;
      this.hands.setHeldItem(this.inventory[this.selectedSlot], this.mansion.mats);
    }

    if (kind === 'gear') {
      this.gateMechanism.gearInstalled = true;
      outer.mechGearMesh.visible = true;
    } else if (kind === 'chain') {
      this.gateMechanism.chainInstalled = true;
      outer.mechChainMesh.visible = true;
    } else {
      this.gateMechanism.pinInstalled = true;
      outer.mechPinMesh.visible = true;
    }

    this.audio.playGateGearInsert();
    this.showToast(`Installed ${ITEM_CATALOG[itemId].name} into the Gate Lockbox.`);
    this.saveSnapshot();
    this.pushHud();
  }

  public attachGateCrank() {
    if (this.gateMechanism.crankAttached) return;
    if (!this.inventory.includes('gate_crank')) {
      this.audio.playLockedRattle();
      this.showToast('Missing Iron Gate Crank Handle! Search the Upper Gallery inside the Wada.');
      return;
    }
    const idx = this.inventory.indexOf('gate_crank');
    if (idx >= 0) {
      this.inventory[idx] = null;
      this.hands.setHeldItem(this.inventory[this.selectedSlot], this.mansion.mats);
    }
    this.gateMechanism.crankAttached = true;
    this.mansion.outdoor.outerGate.mechCrankGroup.visible = true;
    this.audio.playGateGearInsert();
    this.showToast('Mounted Iron Gate Crank Handle onto the winch shaft!');
    this.saveSnapshot();
    this.pushHud();
  }

  public pullGateLever() {
    if (
      !this.gateMechanism.gearInstalled ||
      !this.gateMechanism.chainInstalled ||
      !this.gateMechanism.pinInstalled
    ) {
      this.audio.playLockedRattle();
      this.showToast('Install the Drive Gear, Chain, and Locking Bolt Shear Pin first.');
      return;
    }
    this.gateMechanism.leverPulled = !this.gateMechanism.leverPulled;
    this.audio.playGateBoltSlide();
    this.showToast(
      this.gateMechanism.leverPulled
        ? 'Release Lever engaged! Turn the Crank Handle 3 times to retract the locking bolts.'
        : 'Release Lever disengaged.'
    );
    this.saveSnapshot();
    this.pushHud();
  }

  public unlockGatePadlock() {
    if (this.gateMechanism.keyPadlockOpen) return;
    const hasKey =
      this.inventory.includes('main_gate_key') ||
      this.inventory.includes('well_secret_key') ||
      this.inventory.includes('bolt_cutters') ||
      this.wellState.keyCollected;
    if (!hasKey) {
      this.audio.playLockedRattle();
      this.showToast('Need Brass Haveli Key, Well Seal Key, or Bolt Cutters (or complete 3 crank turns to shear the latch).');
      return;
    }
    this.gateMechanism.keyPadlockOpen = true;
    this.mansion.outdoor.outerGate.padlockMesh.visible = false;
    this.audio.playPickup();
    this.showToast('Auxiliary Brass Padlock removed from the Main Compound Gate!');
    this.saveSnapshot();
    this.pushHud();
  }

  public turnGateCrank() {
    if (
      !this.gateMechanism.gearInstalled ||
      !this.gateMechanism.chainInstalled ||
      !this.gateMechanism.pinInstalled
    ) {
      this.audio.playLockedRattle();
      this.showToast('Mechanism incomplete! Install Gear, Chain, and Shear Pin first.');
      return;
    }
    if (!this.gateMechanism.crankAttached) {
      this.audio.playLockedRattle();
      this.showToast('Attach the Iron Gate Crank Handle first.');
      return;
    }
    if (!this.gateMechanism.leverPulled) {
      this.audio.playLockedRattle();
      this.showToast('Pull the Release Lever to engage the ratchet before cranking!');
      return;
    }

    const outer = this.mansion.outdoor.outerGate;
    if (this.gateMechanism.crankTurns < this.gateMechanism.maxCrankTurns) {
      this.gateMechanism.crankTurns++;
      this.gateMechanism.boltsRetracted = this.gateMechanism.crankTurns;
      this.audio.playGateCrankGrind();
      this.audio.playGateBoltSlide();

      const diff = DIFFICULTY_CONFIGS[this.difficulty];
      const nightNum = Math.min(diff.maxLives, diff.maxLives - this.livesRemaining + 1);
      this.enemy.alertSound(outer.special.pos, 22, diff, nightNum);

      if (this.gateMechanism.crankTurns >= this.gateMechanism.maxCrankTurns) {
        this.gateMechanism.gateOpen = true;
        this.gateMechanism.keyPadlockOpen = true;
        outer.isOpen = true;
        outer.collider.active = false;
        outer.padlockMesh.visible = false;
        this.audio.playDoorCreak(true);
        this.activePuzzle = null;
        this.showToast('All 3 iron bolts retracted! The Main Compound Gate swings open to the Village Road!');
      } else {
        this.showToast(
          `Winch cranked (${this.gateMechanism.crankTurns}/3) — Locking bolt #${this.gateMechanism.crankTurns} retracted.`
        );
      }
      this.saveSnapshot();
      this.pushHud();
    }
  }

  public toggleFuseSwitch(idx: 0 | 1 | 2) {
    if (!this.fuse1Inserted || !this.fuse2Inserted || !this.fuse3Inserted) {
      this.showToast('Insert all 3 Electrical Fuses (A, B, C) first!');
      this.audio.playLockedRattle();
      return;
    }
    this.fuseSwitches[idx] = !this.fuseSwitches[idx];
    if (idx === 0) this.fuseSwitches[1] = !this.fuseSwitches[1];
    if (idx === 2) this.fuseSwitches[1] = !this.fuseSwitches[1];

    this.audio.playFlashlightClick();

    if (this.fuseSwitches[0] && this.fuseSwitches[1] && this.fuseSwitches[2]) {
      this.restorePower();
    }
  }

  public insertFusesFromInventory() {
    let insertedAny = false;
    for (let i = 0; i < 6; i++) {
      if (this.inventory[i] === 'fuse_1' && !this.fuse1Inserted) {
        this.fuse1Inserted = true;
        this.inventory[i] = null;
        insertedAny = true;
      }
      if (this.inventory[i] === 'fuse_2' && !this.fuse2Inserted) {
        this.fuse2Inserted = true;
        this.inventory[i] = null;
        insertedAny = true;
      }
      if (this.inventory[i] === 'fuse_3' && !this.fuse3Inserted) {
        this.fuse3Inserted = true;
        this.inventory[i] = null;
        insertedAny = true;
      }
    }
    this.hands.setHeldItem(this.inventory[this.selectedSlot], this.mansion.mats);
    if (insertedAny) {
      this.audio.playPickup();
      this.showToast('Electrical fuse seated into the breaker panel.');
      this.saveSnapshot();
    } else if (!this.fuse1Inserted || !this.fuse2Inserted || !this.fuse3Inserted) {
      this.showToast('Missing fuses! Search Storage, Kitchen, Dining, Upper Bath & Master Dresser.');
      this.audio.playLockedRattle();
    }
  }

  private restorePower() {
    if (this.powerRestored) return;
    this.powerRestored = true;
    this.mainGateLocks.power = true;
    this.audio.playPowerRestore();
    this.enemy.alertSound(new THREE.Vector3(-2.5, 0, 2.4), 16, DIFFICULTY_CONFIGS[this.difficulty]);

    const fuseBox = this.mansion.specials.find((s) => s.id === 'main_fusebox');
    const ind = fuseBox?.mesh.getObjectByName('fusebox_indicator') as THREE.Mesh | undefined;
    if (ind) {
      (ind.material as THREE.MeshStandardMaterial).color.setHex(0x22c55e);
      (ind.material as THREE.MeshStandardMaterial).emissive.setHex(0x16a34a);
    }

    const gate = this.mansion.specials.find((s) => s.id === 'main_gate');
    const mag = gate?.mesh.getObjectByName('gate_maglock') as THREE.Mesh | undefined;
    if (mag) {
      (mag.material as THREE.MeshStandardMaterial).color.setHex(0x22c55e);
      (mag.material as THREE.MeshStandardMaterial).emissive.setHex(0x16a34a);
    }

    this.mansion.bulbs.forEach((b) => {
      const switchOn = this.roomSwitches[b.roomId] ?? true;
      b.bulbMesh.material = switchOn ? this.mansion.mats.bulbOn : this.mansion.mats.bulbOff;
      b.light.intensity = switchOn ? b.baseIntensity : 0;
    });

    this.activePuzzle = null;
    this.showToast('Electricity restored! Wall switches & electronic locks are online.');
    this.saveSnapshot();
  }

  public rotateSafeDial(idx: 0 | 1 | 2, delta: 1 | -1) {
    this.safeCode[idx] = (this.safeCode[idx] + delta + 10) % 10;
    this.audio.playFlashlightClick();
    if (
      this.safeCode[0] === this.targetSafeCode[0] &&
      this.safeCode[1] === this.targetSafeCode[1] &&
      this.safeCode[2] === this.targetSafeCode[2] &&
      !this.safeUnlocked
    ) {
      this.safeUnlocked = true;
      this.audio.playPickup();
      this.activePuzzle = null;
      if (this.addToInventory('main_gate_key')) {
        this.showToast('Safe unlocked! Obtained Brass Haveli Key.');
      } else {
        const mesh = createItemMesh('main_gate_key', this.mansion.mats);
        mesh.position.set(10.0, 0.05, -9.8);
        const hit = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, 0.35, 0.45),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        mesh.add(hit);
        this.scene.add(mesh);
        const uid = 'safe_main_gate_key';
        this.mansion.worldItems.push({
          uid,
          itemId: 'main_gate_key',
          mesh,
          interactMesh: hit,
          collected: false,
        });
        hit.userData = { interactKind: 'item', uid };
        this.mansion.interactables.push(hit);
        this.showToast('Safe unlocked! Brass Haveli Key dropped on floor (inventory full).');
      }
      this.saveSnapshot();
    }
  }

  public interact() {
    if (this.phase !== 'playing' || this.paused || this.activePuzzle) return;

    if (this.hidingSpot) {
      this.toggleHide();
      return;
    }

    if (!this.targetInteract) {
      const nearHide = this.findNearestHideSpot();
      if (nearHide) this.toggleHide();
      return;
    }

    const { kind, id } = this.targetInteract;

    if (kind === 'door') {
      const door = this.mansion.doors.find((d) => d.id === id);
      if (door) {
        this.hands.triggerAction('door');
        this.tryToggleDoor(door);
      }
    } else if (kind === 'drawer') {
      const drawer = this.mansion.drawers.find((d) => d.id === id);
      if (drawer) {
        if (drawer.lockedBy) {
          const needed = drawer.lockedBy;
          if (this.inventory.includes(needed)) {
            const kIdx = this.inventory.indexOf(needed);
            if (kIdx >= 0) {
              this.inventory[kIdx] = null;
              this.hands.setHeldItem(this.inventory[this.selectedSlot], this.mansion.mats);
            }
            drawer.lockedBy = null;
            drawer.isOpen = true;
            this.hands.triggerAction('grab');
            this.audio.playPickup();
            this.audio.playDrawerSlide();
            this.showToast(`Unlocked ${drawer.name} with ${ITEM_CATALOG[needed].name}!`);
            this.saveSnapshot();
          } else {
            this.audio.playLockedRattle();
            this.showToast(`Locked. Requires ${ITEM_CATALOG[needed].name}.`);
          }
          return;
        }
        this.hands.triggerAction('grab');
        drawer.isOpen = !drawer.isOpen;
        this.audio.playDrawerSlide();
        const diff = DIFFICULTY_CONFIGS[this.difficulty];
        const nightNum = Math.min(diff.maxLives, diff.maxLives - this.livesRemaining + 1);
        this.enemy.alertSound(this.playerPos, 6.5, diff, nightNum);
      }
    } else if (kind === 'window') {
      const win = this.mansion.windows.find((w) => w.id === id);
      if (win) {
        this.hands.triggerAction('door');
        const diff = DIFFICULTY_CONFIGS[this.difficulty];
        const nightNum = Math.min(diff.maxLives, diff.maxLives - this.livesRemaining + 1);
        if (!win.isShutterOpen) {
          win.isShutterOpen = true;
          this.audio.playDoorCreak(true);
          this.showToast(`Opened ${win.name} shutters. Storm wind rushes in.`);
          this.saveSnapshot();
        } else if (!win.glassBroken) {
          win.glassBroken = true;
          win.glassMesh.visible = false;
          this.audio.playGlassBreak();
          this.envFX.spawnGlassBurst(win.worldPos, win.floorY);
          this.enemy.alertSound(win.worldPos, 22, diff, nightNum);
          this.showToast('Shattered the window glass! The crash echoed through the Wada!');
          this.saveSnapshot();
        } else if ((win.canClimb || win.canJumpOut) && !win.isGrillOpen) {
          win.isGrillOpen = true;
          this.audio.playLockedRattle();
          this.showToast(`Unlatched ${win.name} iron security grill!`);
          this.saveSnapshot();
        } else if (win.canClimb) {
          const distA = this.playerPos.distanceTo(win.sideA);
          const distB = this.playerPos.distanceTo(win.sideB);
          const dest = distA <= distB ? win.sideB : win.sideA;
          this.crouching = false;
          this.running = false;
          this.stunAiming = false;
          this.climbState = {
            active: true,
            t: 0,
            dur: 0.62,
            start: this.playerPos.clone(),
            mid: new THREE.Vector3(win.worldPos.x, win.floorY + 1.15, win.worldPos.z),
            end: dest.clone(),
            isJumpFall: false,
            windowRef: win,
          };
          this.audio.playDoorCreak(true);
          this.showToast(`Climbing through ${win.name}...`);
        } else if (win.canJumpOut && this.playerPos.y > 2.4) {
          this.crouching = false;
          this.running = false;
          this.stunAiming = false;
          this.climbState = {
            active: true,
            t: 0,
            dur: 0.85,
            start: this.playerPos.clone(),
            mid: new THREE.Vector3(win.worldPos.x, win.floorY + 1.25, win.worldPos.z + 0.65),
            end: win.sideB.clone(),
            isJumpFall: true,
            windowRef: win,
          };
          this.audio.playDoorCreak(true);
          this.showToast(`Leaping out of ${win.name} into the compound!`);
        } else {
          win.isShutterOpen = false;
          this.audio.playDoorCreak(false);
          this.saveSnapshot();
        }
      }
    } else if (kind === 'switch') {
      const sw = this.mansion.wallSwitches.find((s) => s.id === id);
      if (sw) {
        this.hands.triggerAction('use');
        this.audio.playFlashlightClick();
        if (!this.powerRestored) {
          this.showToast('No power. Restore the Basement Breaker Box first.');
          return;
        }
        sw.isOn = !sw.isOn;
        sw.leverMesh.rotation.x = sw.isOn ? -0.45 : 0.45;
        this.roomSwitches[sw.roomId] = sw.isOn;
        this.saveSnapshot();
      }
    } else if (kind === 'bottle') {
      const b = this.mansion.bottles.find((bt) => bt.id === id && !bt.broken && !bt.thrown);
      if (b) {
        this.hands.triggerAction('grab');
        b.thrown = true;
        _camDir.set(0, 0.15, -1).applyEuler(this.camera.rotation).normalize();
        b.vel.copy(_camDir).multiplyScalar(7.5);
        b.vel.y += 1.8;
        this.showToast(`Tossed ${b.name}!`);
      }
    } else if (kind === 'item') {
      const item = this.mansion.worldItems.find((w) => w.uid === id && !w.collected);
      if (item) {
        this.hands.triggerAction('grab');
        if (item.itemId === 'well_secret_key') {
          this.wellState.keyCollected = true;
        }
        if (this.addToInventory(item.itemId)) {
          item.collected = true;
          item.mesh.visible = false;
          if (item.itemId === 'stun_gun') {
            this.stunGunOwned = true;
          }
          this.audio.playPickup();
          this.showToast(`Collected ${ITEM_CATALOG[item.itemId].name}`);
          this.saveSnapshot();
        } else if (item.itemId === 'battery') {
          item.collected = true;
          item.mesh.visible = false;
          this.battery = Math.min(100, this.battery + 55);
          this.flashlightOn = true;
          this.audio.playPickup();
          this.showToast('Inventory full — Dry Cell Battery charged flashlight (+55%).');
          this.saveSnapshot();
        } else if (item.itemId === 'stun_battery' && this.stunGunOwned) {
          item.collected = true;
          item.mesh.visible = false;
          this.stunGunCharges = Math.min(this.stunGunMaxCharges, this.stunGunCharges + 2);
          this.audio.playPickup();
          this.showToast(`Stun Gun charged (+2 cells -> ${this.stunGunCharges}/${this.stunGunMaxCharges}).`);
          this.saveSnapshot();
        } else {
          this.showToast('Inventory full (6/6). Drop an item [G] first.');
          this.audio.playLockedRattle();
        }
      }
    } else if (kind === 'hide') {
      this.toggleHide();
    } else if (kind === 'motorcycle') {
      this.handleMotorcycleInteract();
    } else if (kind === 'car') {
      this.handleCarInteract();
    } else if (kind === 'movable') {
      const prop = this.mansion.movableProps.find((p) => p.id === id);
      if (prop && prop.movesDone < prop.maxMoves) {
        this.hands.triggerAction('use');
        prop.movesDone++;
        const delta = prop.pushDir.clone().multiplyScalar(prop.moveStep);
        prop.group.position.add(delta);
        prop.collider.minX += delta.x;
        prop.collider.maxX += delta.x;
        prop.collider.minZ += delta.z;
        prop.collider.maxZ += delta.z;
        this.audio.playDrawerSlide();
        const diff = DIFFICULTY_CONFIGS[this.difficulty];
        const nightNum = Math.min(diff.maxLives, diff.maxLives - this.livesRemaining + 1);
        this.enemy.alertSound(prop.group.position, 10, diff, nightNum);
        this.showToast(`Pushed ${prop.name} aside!`);
        this.saveSnapshot();
      } else {
        this.showToast('It cannot be pushed further.');
      }
    } else if (kind === 'clue') {
      const clue = this.mansion.clues.find((c) => c.id === id);
      if (clue) {
        this.hands.triggerAction('grab');
        if (!this.discoveredClues.includes(clue.id)) {
          this.discoveredClues.push(clue.id);
        }
        document.exitPointerLock?.();
        this.activePuzzle = { type: 'note', title: clue.title, body: clue.body };
        this.audio.playPickup();
        this.saveSnapshot();
      }
    } else if (kind === 'framed_photo') {
      const fp = this.mansion.framedPhotos.find((p) => p.id === id);
      if (fp) {
        this.hands.triggerAction('grab');
        if (!this.discoveredClues.includes(fp.id)) {
          this.discoveredClues.push(fp.id);
        }
        document.exitPointerLock?.();
        this.activePuzzle = {
          type: 'note',
          title: fp.title,
          subtitle: fp.subtitle,
          body: fp.storyText,
          photoDataUrl: fp.dataUrl,
        };
        this.audio.playPickup();
        this.saveSnapshot();
        this.pushHud();
      }
    } else if (kind === 'evidence') {
      const ev = this.mansion.evidenceItems.find((e) => e.id === id && !e.collected);
      if (ev) {
        this.hands.triggerAction('grab');
        ev.collected = true;
        ev.mesh.visible = false;
        if (!this.collectedEvidence.includes(ev.id)) {
          this.collectedEvidence.push(ev.id);
        }
        if (ev.def.kind === 'audio_tape') {
          this.audio.playAudioTapeLog(ev.def.audioToneSeed ?? 1);
        } else {
          this.audio.playPickup();
        }
        document.exitPointerLock?.();
        this.activePuzzle = {
          type: 'note',
          title: `${ev.def.title} (${this.collectedEvidence.length}/15 Evidence)`,
          subtitle: ev.def.subtitle,
          body: ev.def.body,
        };
        this.showToast(`Archived ${ev.def.title} in Journal (${this.collectedEvidence.length}/15).`);
        this.saveSnapshot();
        this.pushHud();
      }
    } else if (kind === 'telephone') {
      this.hands.triggerAction('grab');
      this.answerTelephone();
    } else if (kind === 'mirror') {
      const mir = this.mansion.mirrors.find((m) => m.id === id);
      if (mir) {
        if (this.mirrorScareCooldown <= 0) {
          this.triggerMirrorHaunt(mir, true);
        } else {
          this.showToast('Cold condensation blurs the silvered glass...');
        }
      }
    } else if (kind === 'special') {
      this.hands.triggerAction('use');
      this.handleSpecialInteract(id);
    }
  }

  private answerTelephone() {
    this.audio.init();
    const call = TELEPHONE_CALLS[this.phoneCallsAnswered % TELEPHONE_CALLS.length];
    const wasRinging = this.phoneRinging;
    this.phoneRinging = false;
    this.phoneRingTimer = 38 + Math.random() * 18;
    this.phoneCallsAnswered++;
    this.audio.playTelephoneVoice();
    if (!this.discoveredClues.includes(call.id)) {
      this.discoveredClues.push(call.id);
    }
    document.exitPointerLock?.();
    this.activePuzzle = {
      type: 'telephone',
      title: wasRinging ? 'Incoming Call — Line 13' : 'Receiver Static — Line 13',
      subtitle: `${call.caller} · ${call.clueHint}`,
      body: call.transcript,
    };
    const diff = DIFFICULTY_CONFIGS[this.difficulty];
    const nightNum = Math.min(diff.maxLives, diff.maxLives - this.livesRemaining + 1);
    this.enemy.alertSound(this.playerPos, 9.5, diff, nightNum);
    this.saveSnapshot();
    this.pushHud();
  }

  private triggerMirrorHaunt(mir: HauntedMirrorEntity, fromInteract = false) {
    mir.scaredOnce = true;
    mir.apparitionTimer = 1.65;
    this.mirrorScareCooldown = 22;
    this.audio.playMirrorScare();
    this.showToast(
      fromInteract
        ? 'Cracks splinter across the mirror—someone is standing behind you!'
        : 'A pale figure flickered behind you inside the mirror...'
    );
  }

  private toggleBookshelfSecret() {
    this.bookshelfOpen = !this.bookshelfOpen;
    const bs = this.mansion.bookshelf;
    bs.isOpen = this.bookshelfOpen;
    bs.collider.active = !this.bookshelfOpen;
    bs.leverBook.rotation.z = this.bookshelfOpen ? -0.32 : 0.28;
    this.audio.playDoorCreak(this.bookshelfOpen);
    const diff = DIFFICULTY_CONFIGS[this.difficulty];
    const nightNum = Math.min(diff.maxLives, diff.maxLives - this.livesRemaining + 1);
    this.enemy.alertSound(new THREE.Vector3(11.85, 0, -8.3), 10, diff, nightNum);
    this.showToast(
      this.bookshelfOpen
        ? 'Click! The Study Bookshelf swung open, revealing the Secret Archive Vault!'
        : 'The Secret Study Bookshelf clicked shut.'
    );
    this.saveSnapshot();
    this.pushHud();
  }

  private handleSpecialInteract(id: string) {
    if (id === 'main_fusebox') {
      document.exitPointerLock?.();
      this.insertFusesFromInventory();
      this.activePuzzle = {
        type: 'fusebox',
        title: 'Main Electrical Panel',
        subtitle: 'Insert all 3 Electrical Fuses and align all 3 breakers ON.',
      };
    } else if (id === 'brass_safe') {
      if (this.safeUnlocked) {
        this.showToast('The Brass Safe is already empty.');
        return;
      }
      document.exitPointerLock?.();
      this.activePuzzle = {
        type: 'safe',
        title: '3-Dial Brass Safe',
        subtitle: 'Align the 3 ancestral digits to unlock the Haveli Key.',
      };
    } else if (id === 'secret_lever') {
      if (this.secretPassageOpen) {
        this.showToast('The secret stone passage is already open.');
        return;
      }
      this.secretPassageOpen = true;
      this.mansion.secretWallCollider.active = false;
      this.audio.playDoorCreak(true);
      this.enemy.alertSound(this.playerPos, 11, DIFFICULTY_CONFIGS[this.difficulty]);
      this.showToast('Grinding stone echoes... Secret Underground Passage opened!');
      this.saveSnapshot();
    } else if (id === 'music_box') {
      this.audio.playWhisperOrScare('musicbox');
      const diff = DIFFICULTY_CONFIGS[this.difficulty];
      const nightNum = Math.min(diff.maxLives, diff.maxLives - this.livesRemaining + 1);
      this.enemy.alertSound(this.playerPos, 24, diff, nightNum);
      this.showToast('The haunted melody echoes upstairs—The Widow heard it!');
    } else if (id === 'ritual_altar') {
      if (!this.powerRestored) {
        this.audio.playLockedRattle();
        this.showToast('The Yantra Altar lies dormant. Restore mansion electricity first.');
        return;
      }
      if (!this.inventory.includes('ritual_talisman')) {
        this.audio.playLockedRattle();
        this.showToast('Place the Copper Yantra Seal (from the Attic) on the Altar to banish the curse.');
        return;
      }
      this.triggerEscapeCutscene(
        this.collectedEvidence.length >= 8 ? 'secret_true_ending' : 'ritual_banish'
      );
    } else if (id === 'well_pulley') {
      const well = this.mansion.outdoor.well;
      if (!this.wellState.alligatorFed) {
        if (this.inventory.includes('chicken_piece')) {
          const idx = this.inventory.indexOf('chicken_piece');
          if (idx >= 0) this.inventory[idx] = null;
          this.hands.setHeldItem(this.inventory[this.selectedSlot], this.mansion.mats);
          this.wellState.alligatorFed = true;
          this.alligatorFeedAnimTimer = 2.8;
          well.alligator.chickenBaitMesh.visible = true;
          this.audio.playAlligatorFeed();
          this.showToast(
            'You tossed the Raw Chicken Piece into the well! The Alligator devours it and retreats—pull the bucket now!'
          );
          this.saveSnapshot();
          this.pushHud();
        } else {
          this.alligatorLungeTimer = 1.1;
          this.audio.playAlligatorSnap();
          this.showToast(
            'A ferocious Alligator snaps from the well water! Find a Raw Chicken Piece in the Kitchen to feed it first.'
          );
        }
        return;
      }
      if (!this.wellState.handleAttached) {
        if (this.inventory.includes('well_handle')) {
          const idx = this.inventory.indexOf('well_handle');
          if (idx >= 0) this.inventory[idx] = null;
          this.hands.setHeldItem(this.inventory[this.selectedSlot], this.mansion.mats);
          this.wellState.handleAttached = true;
          well.crankHandleMesh.visible = true;
          this.audio.playPickup();
          this.showToast('Attached Well Pulley Handle! Interact again to pull the bucket up.');
          this.saveSnapshot();
        } else {
          this.audio.playLockedRattle();
          this.showToast('Winch handle missing. Find the Well Pulley Handle outdoors.');
        }
      } else if (!this.wellState.bucketRaised) {
        this.wellState.repaired = true;
        this.wellState.bucketRaised = true;
        this.audio.playWellCrank();
        this.mansion.spawnWellSecretKey();
        const diff = DIFFICULTY_CONFIGS[this.difficulty];
        const nightNum = Math.min(diff.maxLives, diff.maxLives - this.livesRemaining + 1);
        this.enemy.alertSound(well.specialPulley.pos, 14, diff, nightNum);
        this.showToast('Pulled the bucket from the Old Well! Grab the Well Seal Key!');
        this.saveSnapshot();
      } else {
        this.showToast('The bucket is raised. Pick up the key or descend via the Well Escape Winch.');
      }
    } else if (id === 'well_escape') {
      const hasKey = this.wellState.keyCollected || this.inventory.includes('well_secret_key');
      if (this.wellState.repaired && hasKey) {
        this.triggerEscapeCutscene('well_escape');
      } else {
        this.audio.playLockedRattle();
        this.showToast('Repair the Well Pulley with the Handle and raise the Well Seal Key first.');
      }
    } else if (id === 'outer_exit_gate' || id === 'gate_mechanism') {
      const outer = this.mansion.outdoor.outerGate;
      if (outer.isOpen) {
        this.showToast('The Main Compound Gate is open! Step or ride down the Village Road to escape.');
        return;
      }
      document.exitPointerLock?.();
      this.activePuzzle = {
        type: 'gate_mechanism',
        title: 'Main Compound Gate Mechanism',
        subtitle:
          'Install Drive Gear, Drive Chain & Shear Pin, mount Crank Handle, pull Release Lever, and turn Crank 3 times to retract all 3 locking bolts.',
      };
      this.pushHud();
    } else if (id === 'balcony_jump') {
      if (this.playerPos.y < 2.4) {
        this.showToast('Climb to the First-Floor Balcony to leap over the broken railing.');
        return;
      }
      this.crouching = false;
      this.running = false;
      this.stunAiming = false;
      this.climbState = {
        active: true,
        t: 0,
        dur: 0.82,
        start: this.playerPos.clone(),
        mid: new THREE.Vector3(2.3, 4.65, 15.15),
        end: new THREE.Vector3(2.3, 0.0, 16.35),
        isJumpFall: true,
        windowRef: null,
      };
      this.audio.playDoorCreak(true);
      this.showToast('Leaping down from the First-Floor Balcony!');
    } else if (id === 'underground_escape_door') {
      if (!this.secretPassageOpen) {
        this.audio.playLockedRattle();
        this.showToast('Open the Secret Underground Passage from the Basement first.');
        return;
      }
      if (this.inventory.includes('bolt_cutters') || this.inventory.includes('crowbar')) {
        this.triggerEscapeCutscene('underground_tunnel');
      } else {
        this.audio.playLockedRattle();
        this.showToast('Heavy chains block the Forest Hatch. Bring Bolt Cutters or Crowbar.');
      }
    } else if (id === 'main_gate') {
      this.tryEscapeMainGate();
    } else if (id === 'tunnel_grate') {
      this.tryEscapeTunnel();
    } else if (id === 'bookshelf_lever' || id === 'bookshelf_door') {
      this.toggleBookshelfSecret();
    } else if (id === 'backup_generator') {
      document.exitPointerLock?.();
      this.activePuzzle = {
        type: 'generator',
        title: 'Exterior Backup Generator',
        subtitle: 'Powers the CCTV Security Room, Basement Drainage Pump & Underground Hospital.',
      };
    } else if (id === 'drain_valve_0') {
      this.toggleDrainValve(0);
    } else if (id === 'drain_valve_1') {
      this.toggleDrainValve(1);
    } else if (id === 'drain_valve_2') {
      this.toggleDrainValve(2);
    } else if (id === 'drain_pump') {
      document.exitPointerLock?.();
      this.activePuzzle = {
        type: 'drainage',
        title: 'Basement Drainage Pump Console',
        subtitle: 'Requires Exterior Generator power and all 3 Sump Valves aligned open.',
      };
    } else if (id === 'cctv_terminal') {
      if (!this.generatorState.running) {
        this.audio.playLockedRattle();
        this.showToast('CCTV Monitor Bank offline! Start the Exterior Backup Generator first.');
        return;
      }
      this.cctvActive = true;
      this.stunAiming = false;
      this.hands.root.visible = false;
      document.exitPointerLock?.();
      this.audio.playFlashlightClick();
      this.pushHud();
    } else if (id === 'boat_escape') {
      if (this.basementDrain.flooded) {
        this.audio.playLockedRattle();
        this.showToast('Canal lock gate submerged under Basement floodwater! Drain the Basement first.');
        return;
      }
      if (!this.boatState.fueled) {
        if (this.inventory.includes('petrol_can')) {
          this.boatState.fueled = true;
          this.audio.playPickup();
          this.showToast('Fueled the Subterranean Canal Boat (Petrol Can kept for vehicles).');
          this.saveSnapshot();
          this.pushHud();
          return;
        }
        this.audio.playLockedRattle();
        this.showToast('Outboard boat tank is dry. Bring the Petrol Can.');
        return;
      }
      if (!this.boatState.unlocked) {
        if (this.inventory.includes('boat_key')) {
          const kIdx = this.inventory.indexOf('boat_key');
          if (kIdx >= 0) {
            this.inventory[kIdx] = null;
            this.hands.setHeldItem(this.inventory[this.selectedSlot], this.mansion.mats);
          }
          this.boatState.unlocked = true;
          this.audio.playPickup();
          this.showToast('Unlocked brass boat ignition! Interact again to escape via the Subterranean River.');
          this.saveSnapshot();
          this.pushHud();
          return;
        }
        this.audio.playLockedRattle();
        this.showToast('Brass outboard ignition locked. Find the Canal Boat Brass Key in the Quarantine Ward.');
        return;
      }
      this.triggerEscapeCutscene('boat_escape');
    }
  }

  private handleCarInteract() {
    const car = this.mansion.car;
    if (!car.batteryInstalled && this.inventory.includes('car_battery')) {
      const bIdx = this.inventory.indexOf('car_battery');
      if (bIdx >= 0) {
        this.inventory[bIdx] = null;
        this.hands.setHeldItem(this.inventory[this.selectedSlot], this.mansion.mats);
      }
      car.batteryInstalled = true;
      this.audio.playPickup();
      this.showToast('Installed 12V Car Battery under the Estate Sedan hood.');
      this.saveSnapshot();
      this.pushHud();
      return;
    }
    if (!car.repaired && this.inventory.includes('repair_kit')) {
      car.repaired = true;
      this.audio.playPickup();
      this.showToast('Repaired Estate Sedan starter & belt (Repair Kit kept in bag).');
      this.saveSnapshot();
      this.pushHud();
      return;
    }
    if (!car.fueled && this.inventory.includes('petrol_can')) {
      car.fueled = true;
      car.fuelPct = 100;
      this.audio.playPickup();
      this.showToast('Filled Estate Sedan tank with Petrol (Petrol Can kept in bag).');
      this.saveSnapshot();
      this.pushHud();
      return;
    }

    this.stunAiming = false;
    this.crouching = false;
    car.mounted = true;
    this.riderLookYawOffset = 0;
    this.playerPitch = -0.04;
    if (car.batteryInstalled && car.repaired && car.fueled && this.inventory.includes('car_key') && !car.engineOn) {
      car.engineOn = true;
      car.headlightOn = true;
      this.audio.playMotorcycleStart(true);
      this.showToast('Started Estate Sedan! Drive South through the Abandoned Village to escape!');
    } else {
      const need: string[] = [];
      if (!car.batteryInstalled) need.push('12V Car Battery');
      if (!car.repaired) need.push('Repair Kit');
      if (!car.fueled) need.push('Petrol Can');
      if (!this.inventory.includes('car_key')) need.push('Estate Sedan Car Key');
      this.showToast(
        need.length > 0
          ? `Entered Estate Sedan. Still needed: ${need.join(' · ')}`
          : 'Entered Estate Sedan! Tap START to fire the engine.'
      );
    }
    this.saveSnapshot();
    this.pushHud();
  }

  private handleMotorcycleInteract() {
    const moto = this.mansion.outdoor.motorcycle;
    if (!moto.repaired && this.inventory.includes('repair_kit')) {
      moto.repaired = true;
      this.audio.playPickup();
      this.showToast('Repaired the motorcycle engine (Repair Kit kept for other vehicles).');
      this.saveSnapshot();
      this.pushHud();
      return;
    }
    if (!moto.fueled && this.inventory.includes('petrol_can')) {
      moto.fueled = true;
      moto.fuelPct = 100;
      this.audio.playPickup();
      this.showToast('Filled the fuel tank with aged petrol (Petrol Can kept for generator/car).');
      this.saveSnapshot();
      this.pushHud();
      return;
    }

    // Mount motorcycle!
    this.stunAiming = false;
    this.crouching = false;
    moto.mounted = true;
    this.riderLookYawOffset = 0;
    this.playerPitch = -0.05;
    if (moto.repaired && moto.fueled && this.inventory.includes('motorcycle_key') && !moto.engineOn) {
      moto.engineOn = true;
      moto.headlightOn = true;
      this.audio.playMotorcycleStart(true);
      this.showToast('Mounted & started Motorcycle! Ride out through the Outer Forest Gate!');
    } else if (!moto.repaired || !moto.fueled) {
      const need: string[] = [];
      if (!moto.repaired) need.push('Repair Kit');
      if (!moto.fueled) need.push('Petrol Can');
      if (!this.inventory.includes('motorcycle_key')) need.push('Motorcycle Key');
      this.showToast(`Mounted Motorcycle. Still needed: ${need.join(' · ')}`);
    } else if (!this.inventory.includes('motorcycle_key')) {
      this.showToast('Needs Motorcycle Ignition Key (inside Locked Garage Drawer).');
    } else {
      this.showToast('Mounted Motorcycle! Tap Engine Start to ride.');
    }
    this.saveSnapshot();
    this.pushHud();
  }

  private tryEscapeMainGate() {
    const held = this.inventory[this.selectedSlot];
    const hasKey = this.inventory.includes('main_gate_key');
    const hasTalisman = this.inventory.includes('ritual_talisman');

    if (!this.mainGateLocks.padlock && (held === 'main_gate_key' || hasKey)) {
      this.mainGateLocks.padlock = true;
      const idx = this.inventory.indexOf('main_gate_key');
      if (idx >= 0) this.inventory[idx] = null;
      const pad = this.mansion.specials.find((s) => s.id === 'main_gate')?.mesh.getObjectByName('gate_padlock');
      if (pad) pad.visible = false;
      this.audio.playPickup();
      this.showToast('Brass Padlock unlocked!');
    }
    if (!this.mainGateLocks.talisman && (held === 'ritual_talisman' || hasTalisman)) {
      this.mainGateLocks.talisman = true;
      const idx = this.inventory.indexOf('ritual_talisman');
      if (idx >= 0) this.inventory[idx] = null;
      const tal = this.mansion.specials.find((s) => s.id === 'main_gate')?.mesh.getObjectByName('gate_talisman');
      if (tal) tal.visible = false;
      this.audio.playPickup();
      this.showToast('Cursed Yantra Ward shattered!');
    }

    this.hands.setHeldItem(this.inventory[this.selectedSlot], this.mansion.mats);

    if (this.mainGateLocks.padlock && this.mainGateLocks.talisman && this.mainGateLocks.power) {
      this.triggerEscapeCutscene('main_gate');
      return;
    }

    const missing: string[] = [];
    if (!this.mainGateLocks.power) missing.push('Restore Electricity');
    if (!this.mainGateLocks.padlock) missing.push('Brass Haveli Key');
    if (!this.mainGateLocks.talisman) missing.push('Copper Yantra Seal');
    this.audio.playLockedRattle();
    this.showToast(`Main Gate sealed. Still needed: ${missing.join(' · ')}`);
    this.saveSnapshot();
  }

  private tryEscapeTunnel() {
    if (this.inventory.includes('bolt_cutters')) {
      this.triggerEscapeCutscene('underground_tunnel');
    } else {
      this.audio.playLockedRattle();
      this.showToast('Thick iron chains bind the grate. Find Heavy Bolt Cutters in the Attic.');
    }
  }

  private triggerEscapeCutscene(route: EscapeRouteId) {
    if (this.cutsceneTriggered || this.phase !== 'playing') return;
    this.cutsceneTriggered = true;
    this.phase = 'escape_cutscene';
    this.escapeRoute = route;
    this.escapeCutsceneRoute = route;
    this.escapeCutsceneTime = 0;
    this.activePuzzle = null;
    this.activeToast = null;
    this.joyX = 0;
    this.joyY = 0;
    this.motoThrottle = 0;
    this.motoBrake = 0;
    this.motoSteer = 0;
    this.carThrottle = 0;
    this.carBrake = 0;
    this.carSteer = 0;
    document.exitPointerLock?.();
    this.audio.playEscapeChime();
    this.pushHud();
  }

  private updateEscapeCutscene(dt: number) {
    this.escapeCutsceneTime += dt;
    const t = this.escapeCutsceneTime;
    const moto = this.mansion.outdoor.motorcycle;
    const car = this.mansion.car;

    this.envFX.update(
      dt,
      this.elapsedSeconds + t,
      this.playerPos,
      false,
      this.powerRestored,
      () => {},
      () => {},
      this.playerYaw
    );

    if (this.escapeCutsceneRoute === 'motorcycle') {
      moto.mounted = true;
      moto.engineOn = true;
      moto.headlightOn = true;
      moto.yaw = Math.PI;
      moto.position.x = THREE.MathUtils.damp(moto.position.x, 0, 3, dt);
      moto.position.z += dt * 11.5;
      moto.group.position.copy(moto.position);
      moto.group.rotation.y = moto.yaw;
      this.audio.updateMotorcycleEngine(true, 0.9, 'moto');
      this.camera.position.set(moto.position.x + 1.45, 1.55, moto.position.z - 3.6);
      this.camera.lookAt(moto.position.x, 0.9, moto.position.z + 5.0);
    } else if (this.escapeCutsceneRoute === 'car_escape') {
      car.mounted = true;
      car.engineOn = true;
      car.headlightOn = true;
      car.yaw = Math.PI;
      car.position.x = THREE.MathUtils.damp(car.position.x, 0, 3, dt);
      car.position.z += dt * 12.8;
      car.group.position.copy(car.position);
      car.group.rotation.y = car.yaw;
      this.audio.updateMotorcycleEngine(true, 0.9, 'car');
      this.camera.position.set(car.position.x + 2.35, 1.85, car.position.z - 4.8);
      this.camera.lookAt(car.position.x, 1.0, car.position.z + 5.5);
    } else if (this.escapeCutsceneRoute === 'boat_escape') {
      const boat = this.mansion.canalBoat.boatGroup;
      boat.position.z -= dt * 5.8;
      this.audio.updateMotorcycleEngine(true, 0.85, 'boat');
      this.camera.position.set(boat.position.x - 1.2, boat.position.y + 1.85, boat.position.z + 3.6);
      this.camera.lookAt(boat.position.x, boat.position.y + 0.5, boat.position.z - 6.0);
    } else if (this.escapeCutsceneRoute === 'underground_tunnel') {
      this.audio.updateMotorcycleEngine(false, 0);
      const p = THREE.MathUtils.clamp(t / 3.4, 0, 1);
      this.camera.position.set(
        THREE.MathUtils.lerp(11.2, 15.5, p),
        THREE.MathUtils.lerp(-2.2, 1.65, p),
        THREE.MathUtils.lerp(9.2, 18.0, p)
      );
      this.camera.lookAt(18.0, 1.8, 30.0);
    } else if (this.escapeCutsceneRoute === 'well_escape') {
      this.audio.updateMotorcycleEngine(false, 0);
      const p = THREE.MathUtils.clamp(t / 3.4, 0, 1);
      this.camera.position.set(
        THREE.MathUtils.lerp(-9.5, -18.0, p),
        THREE.MathUtils.lerp(0.6, 2.2, p),
        THREE.MathUtils.lerp(22.0, 42.0, p)
      );
      this.camera.lookAt(-22.0, 2.4, 62.0);
    } else if (this.escapeCutsceneRoute === 'secret_true_ending' || this.escapeCutsceneRoute === 'ritual_banish') {
      this.audio.updateMotorcycleEngine(false, 0);
      const p = THREE.MathUtils.clamp(t / 3.4, 0, 1);
      this.camera.position.set(
        THREE.MathUtils.lerp(-2.0, -3.2, p),
        THREE.MathUtils.lerp(-2.1, -1.35, p),
        THREE.MathUtils.lerp(-6.2, -3.4, p)
      );
      this.camera.lookAt(-3.0, -2.5, -9.8);
    } else {
      this.audio.updateMotorcycleEngine(false, 0);
      const p = THREE.MathUtils.clamp(t / 3.2, 0, 1);
      this.camera.position.set(0, 1.7 + p * 0.4, 114 + p * 12);
      this.camera.lookAt(0, 2.2, 85);
    }

    if (t >= 3.4) {
      this.audio.updateMotorcycleEngine(false, 0);
      this.triggerEmotionalEpilogueCutscene();
    }
  }

  public skipEpilogueCutscene() {
    if (this.phase !== 'epilogue_cutscene') return;
    this.finishEmotionalEpilogueCutscene();
  }

  private finishEmotionalEpilogueCutscene() {
    this.audio.stopEmotionalPianoScore();
    this.audio.fadeAmbientOut(0.9);
    if (this.epilogueFlashbackRig) {
      this.scene.remove(this.epilogueFlashbackRig.root);
      this.epilogueFlashbackRig.dispose();
      this.epilogueFlashbackRig = null;
    }
    this.epilogueWarmLights.forEach((l) => this.scene.remove(l));
    this.epilogueWarmLights = [];
    this.enemy.rig.root.scale.copy(this.epilogueEnemyPrevScale);
    this.enemy.rig.updateAnimation(0.016, 0, false, false, { humanMorph: 0, sittingCry: false });
    this.phase = 'escaped';
    this.epilogueDarkness = 1;
    this.pushHud();
  }

  private triggerEmotionalEpilogueCutscene() {
    this.phase = 'epilogue_cutscene';
    this.epilogueTime = 0;
    this.epilogueStage = 1;
    this.epilogueDarkness = 0.85;
    this.epilogueCaption = '';
    this.epilogueShowMessage = false;
    this.epilogueLastHudTick = -1;

    this.hands.setTorchDropped(true);
    this.flashlightOn = false;
    this.flashlight.intensity = 0;
    this.audio.updateMotorcycleEngine(false, 0);
    this.audio.startEmotionalPianoScore();

    // Ensure Master Bedroom door is gently ajar for her slow walk inside
    const masterDoor = this.mansion.doors.find((d) => d.id === 'door_master');
    if (masterDoor) {
      masterDoor.isOpen = true;
      masterDoor.collider.active = false;
      masterDoor.pivot.rotation.y = Math.PI * 0.48;
    }

    // Add warm nostalgic bedroom & memory-wall lighting
    const wallPhotoLight = new THREE.PointLight(0xffcc88, 0, 8.5, 1.6);
    wallPhotoLight.position.set(-10.1, 5.9, 6.45);
    const bedroomFillLight = new THREE.PointLight(0xfde68a, 0, 12.0, 1.7);
    bedroomFillLight.position.set(-6.5, 6.2, 6.6);
    const exteriorMoonLight = new THREE.PointLight(0x93c5fd, 2.2, 42, 1.2);
    exteriorMoonLight.position.set(6.5, 11.5, 21.0);
    this.scene.add(wallPhotoLight, bedroomFillLight, exteriorMoonLight);
    this.epilogueWarmLights = [wallPhotoLight, bedroomFillLight, exteriorMoonLight];

    // Spawn animated 3D childhood flashback family group in the Living Room
    const flashback = createFlashbackFamilyGroup();
    flashback.root.position.set(-6.8, 0, 4.95);
    flashback.root.rotation.y = 0.25;
    this.scene.add(flashback.root);
    this.epilogueFlashbackRig = flashback;

    this.epilogueEnemyPrevScale.copy(this.enemy.rig.root.scale);
    this.enemy.rig.root.visible = false;
    this.pushHud();
  }

  private updateEmotionalEpilogueCutscene(dt: number) {
    this.epilogueTime += dt;
    const t = this.epilogueTime;

    const [wallPhotoLight, bedroomFillLight, exteriorMoonLight] = this.epilogueWarmLights;

    // Gentle storm/rain exterior + nostalgic ambiance
    this.envFX.update(
      dt,
      this.elapsedSeconds + t,
      this.camera.position,
      false,
      t >= 4.0,
      () => {},
      () => {},
      0
    );

    if (t < 4.2) {
      // STAGE 1: Cinematic exterior shot of the rain-swept Wada after escape
      this.epilogueStage = 1;
      const p = THREE.MathUtils.clamp(t / 4.2, 0, 1);
      this.epilogueDarkness = t < 0.7 ? 1 - t / 0.7 : t > 3.7 ? (t - 3.7) / 0.5 : 0;
      this.epilogueShowMessage = false;
      this.epilogueCaption =
        t > 0.8 ? 'Outside the gates of House No. 13, the monsoon rain still falls...' : '';

      this.enemy.rig.root.visible = false;
      if (this.epilogueFlashbackRig) this.epilogueFlashbackRig.root.visible = false;
      if (wallPhotoLight) wallPhotoLight.intensity = 0;
      if (bedroomFillLight) bedroomFillLight.intensity = 0;
      if (exteriorMoonLight) exteriorMoonLight.intensity = 2.6;

      this.camera.position.set(
        THREE.MathUtils.lerp(13.2, 5.2, p),
        THREE.MathUtils.lerp(4.4, 5.4, p),
        THREE.MathUtils.lerp(29.5, 22.8, p)
      );
      this.camera.lookAt(0, 4.3, 11.4);
    } else if (t < 9.6) {
      // STAGE 2: The Widow slowly walks into her old bedroom & looks at childhood school & family portraits
      this.epilogueStage = 2;
      const s2t = t - 4.2;
      const p = THREE.MathUtils.clamp(s2t / 5.4, 0, 1);
      this.epilogueDarkness =
        s2t < 0.45 ? 1 - s2t / 0.45 : s2t > 5.0 ? ((s2t - 5.0) / 0.4) * 0.85 : 0;
      this.epilogueShowMessage = false;
      this.epilogueCaption =
        s2t < 2.9
          ? 'Alone in the quiet Wada, she returns slowly to her old bedroom...'
          : 'She pauses before her childhood school photograph and family portrait.';

      if (exteriorMoonLight) exteriorMoonLight.intensity = 0;
      if (wallPhotoLight) wallPhotoLight.intensity = 2.4;
      if (bedroomFillLight) bedroomFillLight.intensity = 1.65;
      if (this.epilogueFlashbackRig) this.epilogueFlashbackRig.root.visible = false;

      this.enemy.rig.root.visible = true;
      const walkEnd = 0.56;
      const walkP = THREE.MathUtils.clamp(p / walkEnd, 0, 1);
      const wx = THREE.MathUtils.lerp(-3.2, -9.85, walkP);
      const wz = THREE.MathUtils.lerp(6.48, 6.45, walkP);
      this.enemy.rig.root.position.set(wx, 4.0, wz);
      this.enemy.rig.root.rotation.set(0, -Math.PI / 2, 0);

      // Slowly look from school uniform photo (Z=5.55) to parents family portrait (Z=7.45)
      const isWalking = walkP < 0.99;
      const inspectP = THREE.MathUtils.clamp((p - walkEnd) / (1 - walkEnd), 0, 1);
      const lookYaw = isWalking ? 0 : Math.sin((inspectP - 0.35) * Math.PI) * 0.52;
      const subtleMorph = THREE.MathUtils.clamp(inspectP * 0.25, 0, 0.25);

      this.enemy.rig.updateAnimation(dt, isWalking ? 1.35 : 0, false, false, {
        motionless: !isWalking,
        humanMorph: subtleMorph,
        lookYaw,
        lookPitch: isWalking ? 0.04 : -0.1,
      });

      if (p < 0.45) {
        const cp = p / 0.45;
        this.camera.position.set(
          THREE.MathUtils.lerp(-5.4, -7.8, cp),
          5.38,
          THREE.MathUtils.lerp(7.95, 7.55, cp)
        );
        this.camera.lookAt(wx - 0.4, 5.42, wz);
      } else {
        const cp = (p - 0.45) / 0.55;
        this.camera.position.set(
          THREE.MathUtils.lerp(-8.1, -8.85, cp),
          THREE.MathUtils.lerp(5.45, 5.52, cp),
          THREE.MathUtils.lerp(8.2, 7.4, cp)
        );
        this.camera.lookAt(-11.4, 5.54, THREE.MathUtils.lerp(5.8, 6.95, cp));
      }
    } else if (t < 15.6) {
      // STAGE 3: Animated 3D Flashbacks of happy childhood with parents & school days
      this.epilogueStage = 3;
      const s3t = t - 9.6;
      const p = THREE.MathUtils.clamp(s3t / 6.0, 0, 1);
      this.epilogueDarkness =
        s3t < 0.45 ? (1 - s3t / 0.45) * 0.85 : s3t > 5.55 ? ((s3t - 5.55) / 0.45) * 0.85 : 0;
      this.epilogueShowMessage = false;
      this.epilogueCaption =
        s3t < 3.1
          ? 'Once, she was only an innocent little girl—loved, protected, and happy.'
          : 'Laughing in her school uniform beside her mother and father, long before the tragedy.';

      this.enemy.rig.root.visible = false;
      if (wallPhotoLight) wallPhotoLight.intensity = 0;
      if (bedroomFillLight) bedroomFillLight.intensity = 0;

      if (this.epilogueFlashbackRig) {
        this.epilogueFlashbackRig.root.visible = true;
        this.epilogueFlashbackRig.update(dt, s3t);
      }

      if (s3t < 3.2) {
        const cp = s3t / 3.2;
        this.camera.position.set(
          THREE.MathUtils.lerp(-4.6, -6.2, cp),
          THREE.MathUtils.lerp(1.48, 1.32, cp),
          THREE.MathUtils.lerp(8.1, 7.2, cp)
        );
        this.camera.lookAt(-6.8, 1.12, 4.95);
      } else {
        const cp = (s3t - 3.2) / 2.8;
        this.camera.position.set(
          THREE.MathUtils.lerp(-7.6, -6.2, cp),
          THREE.MathUtils.lerp(1.22, 1.38, cp),
          THREE.MathUtils.lerp(6.85, 6.45, cp)
        );
        this.camera.lookAt(-6.95, 1.15, 5.05);
      }

      // Gradually pre-warm her human morph while flashback unfolds
      const midMorph = THREE.MathUtils.lerp(0.25, 0.72, p);
      this.enemy.rig.updateAnimation(dt, 0, false, false, { motionless: true, humanMorph: midMorph });
    } else if (t < 20.6) {
      // STAGE 4: Morph completely into original human form & sit beside mother's photo crying silently
      this.epilogueStage = 4;
      const s4t = t - 15.6;
      const p = THREE.MathUtils.clamp(s4t / 5.0, 0, 1);
      this.epilogueDarkness = s4t < 0.45 ? (1 - s4t / 0.45) * 0.85 : 0;
      this.epilogueShowMessage = false;
      this.epilogueCaption =
        s4t < 2.2
          ? 'As the curse loosens, her monstrous shadow fades back into the girl she truly was.'
          : 'Seated beside her mother’s portrait, she weeps silently in the rain-lit room.';

      if (this.epilogueFlashbackRig) this.epilogueFlashbackRig.root.visible = false;
      if (wallPhotoLight) wallPhotoLight.intensity = 2.75;
      if (bedroomFillLight) bedroomFillLight.intensity = 1.9;

      const humanMorph = THREE.MathUtils.clamp(0.72 + (s4t / 1.8) * 0.28, 0.72, 1.0);
      // Gently return from supernatural 2.25m stretch to natural human stature (~0.82 scale)
      const scaleBlend = THREE.MathUtils.lerp(1.0, 0.82, humanMorph);
      this.enemy.rig.root.scale.setScalar(scaleBlend);
      this.enemy.rig.root.visible = true;
      this.enemy.rig.root.position.set(-11.15, 4.0, 6.45);
      this.enemy.rig.root.rotation.set(0, -Math.PI / 2, 0);

      this.enemy.rig.updateAnimation(dt, 0, false, false, {
        humanMorph,
        sittingCry: true,
        lookPitch: 0.26,
        lookYaw: 0,
      });

      this.camera.position.set(
        THREE.MathUtils.lerp(-8.7, -9.55, p),
        THREE.MathUtils.lerp(4.92, 4.84, p),
        THREE.MathUtils.lerp(8.1, 7.5, p)
      );
      this.camera.lookAt(-11.35, THREE.MathUtils.lerp(4.95, 5.15, p), 6.45);
    } else {
      // STAGE 5: Emotional story message & slow fade to black -> Final Credits
      this.epilogueStage = 5;
      const s5t = t - 20.6;
      this.epilogueCaption = '';
      this.epilogueShowMessage = true;

      if (this.epilogueFlashbackRig) this.epilogueFlashbackRig.root.visible = false;
      if (wallPhotoLight) wallPhotoLight.intensity = Math.max(0.3, 2.75 - s5t * 0.55);
      if (bedroomFillLight) bedroomFillLight.intensity = Math.max(0.2, 1.9 - s5t * 0.4);

      this.enemy.rig.root.visible = true;
      this.enemy.rig.root.scale.setScalar(0.82);
      this.enemy.rig.root.position.set(-11.15, 4.0, 6.45);
      this.enemy.rig.root.rotation.set(0, -Math.PI / 2, 0);
      this.enemy.rig.updateAnimation(dt, 0, false, false, {
        humanMorph: 1,
        sittingCry: true,
        lookPitch: 0.28,
        lookYaw: 0,
      });

      const driftP = THREE.MathUtils.clamp(s5t / 4.2, 0, 1);
      this.camera.position.set(
        THREE.MathUtils.lerp(-9.55, -8.55, driftP),
        THREE.MathUtils.lerp(4.84, 5.25, driftP),
        THREE.MathUtils.lerp(7.5, 8.2, driftP)
      );
      this.camera.lookAt(-11.35, 5.18, 6.45);

      this.epilogueDarkness = THREE.MathUtils.clamp((s5t - 1.4) / 2.4, 0, 1);
      if (s5t >= 4.4) {
        this.finishEmotionalEpilogueCutscene();
        return;
      }
    }

    const hudTick = Math.floor(t * 20);
    if (hudTick !== this.epilogueLastHudTick) {
      this.epilogueLastHudTick = hudTick;
      this.pushHud();
    }
  }

  private triggerNight5DeathCutscene() {
    if (this.cutsceneTriggered || this.phase === 'escaped' || this.phase === 'gameover') return;
    this.cutsceneTriggered = true;
    this.phase = 'death_cutscene';
    this.gameoverReason = 'night5_expired';
    this.cutsceneTime = 0;
    this.cutsceneStage = 1;
    this.cutsceneDarkness = 0;
    this.cutsceneLastHudTick = -1;
    this.cutsceneFlickerTimer = 0.25;
    this.cutsceneStageFlags = { s2Audio: false, s3Drop: false, s4Boom: false };

    // Stop normal gameplay, clear UI/inputs & release pointer lock
    this.activePuzzle = null;
    this.activeToast = null;
    this.toastTimer = 0;
    this.targetInteract = null;
    this.hidingSpot = null;
    this.hideMode = 'none';
    if (this.activeHideAnimSpot?.doorLeft && this.activeHideAnimSpot?.doorRight) {
      this.activeHideAnimSpot.doorLeft.rotation.y = 0;
      this.activeHideAnimSpot.doorRight.rotation.y = 0;
    }
    this.activeHideAnimSpot = null;
    this.crouching = false;
    this.running = false;
    this.joyX = 0;
    this.joyY = 0;
    this.mobileRun = false;
    this.keys = {};
    document.exitPointerLock?.();

    // Ensure flashlight has enough dying beam to reveal the ghost in the dark hall
    this.flashlightOn = true;
    this.battery = Math.max(this.battery, 14);
    this.hands.setTorchDropped(false);

    // Fade ambient audio
    this.audio.init();
    this.audio.fadeAmbientOut(1.8);

    // Stage ghost at far end of Ground Central Corridor (hidden until Scene 2)
    this.enemy.position.set(0, 0, -4.5);
    this.enemy.yaw = 0;
    this.enemy.rig.root.position.copy(this.enemy.position);
    this.enemy.rig.root.rotation.set(0, 0, 0);
    this.enemy.rig.root.visible = false;

    const alreadyInCorridor =
      Math.abs(this.playerPos.x) < 1.9 &&
      this.playerPos.y > -0.4 &&
      this.playerPos.y < 0.8 &&
      this.playerPos.z > 2.5;
    this.cutsceneWasStaged = alreadyInCorridor;
    if (alreadyInCorridor) {
      this.playerPos.y = 0;
    }

    this.pushHud(0, 0.75);
  }

  private updateDeathCutscene(dt: number) {
    this.cutsceneTime += dt;
    const t = this.cutsceneTime;

    // Keep environmental atmosphere alive (wind/rain/dust)
    this.mansion.pendulum.rotation.z = Math.sin((this.elapsedSeconds + t) * 2.1) * 0.14;
    this.envFX.update(
      dt,
      this.elapsedSeconds + t,
      this.playerPos,
      this.flashlightOn,
      false,
      () => {},
      () => {},
      this.playerYaw
    );

    if (t < 2.4) {
      // ======================== SCENE 1: LIGHTS FLICKER & DISTANT STEPS ========================
      this.cutsceneStage = 1;
      this.cutsceneFlickerTimer -= dt;
      const flickerOn = Math.sin(t * 41) * Math.cos(t * 67) > 0.1;
      if (this.cutsceneFlickerTimer <= 0) {
        this.cutsceneFlickerTimer = 0.34 + Math.random() * 0.28;
        this.audio.playLightFlickerBuzz();
      }

      // Brief blackout cut at ~1.05s..1.32s to smoothly frame player at South end of Central Corridor
      if (t >= 1.05 && t < 1.32) {
        this.cutsceneDarkness = 0.94;
        if (!this.cutsceneWasStaged) {
          this.cutsceneWasStaged = true;
          this.playerPos.set(0, 0, 5.4);
          this.eyeHeight = 1.62;
          this.playerYaw = 0;
          this.playerPitch = 0.02;
        }
      } else {
        this.cutsceneDarkness = 0;
      }

      if (this.cutsceneWasStaged) {
        this.playerPos.x = THREE.MathUtils.damp(this.playerPos.x, 0, 5, dt);
        this.playerPos.y = 0;
        this.playerPos.z = THREE.MathUtils.damp(this.playerPos.z, 5.4, 5, dt);
        let dy = -this.playerYaw;
        while (dy > Math.PI) dy -= Math.PI * 2;
        while (dy < -Math.PI) dy += Math.PI * 2;
        this.playerYaw += dy * Math.min(1, dt * 6);
        this.playerPitch = THREE.MathUtils.damp(this.playerPitch, 0.02, 6, dt);
      }

      const breathShake = Math.sin(t * 4.5) * 0.008;
      this.camera.position.set(
        this.playerPos.x + breathShake * 0.5,
        this.playerPos.y + 1.62 + breathShake,
        this.playerPos.z
      );
      this.camera.rotation.set(this.playerPitch, this.playerYaw, 0, 'YXZ');

      this.flashlight.intensity = flickerOn ? 4.4 : 0.75;
      this.flashlight.position.copy(this.camera.position);
      _camDir.set(0, 0, -1).applyEuler(this.camera.rotation);
      this.flashlightTarget.position.copy(this.camera.position).addScaledVector(_camDir, 5);

      for (const b of this.mansion.bulbs) {
        const nearGround = Math.abs(b.bulbMesh.position.y - 2.6) < 2.5;
        b.light.intensity = nearGround && flickerOn ? b.baseIntensity * 0.75 : 0;
        b.bulbMesh.material = nearGround && flickerOn ? this.mansion.mats.bulbOn : this.mansion.mats.bulbOff;
      }

      this.hands.update(dt, this.elapsedSeconds + t, 0, false, false, true, false, false);
      this.audio.playEnemySpatialStep(13.5 - t * 1.6, -0.1, false, 0.68);
    } else if (t < 6.8) {
      // ======================== SCENE 2: 3D GHOST APPEARS & STALKS CORRIDOR ========================
      this.cutsceneStage = 2;
      this.cutsceneDarkness = 0;
      this.playerPos.set(0, 0, 5.4);
      this.enemy.rig.root.visible = true;

      if (!this.cutsceneStageFlags.s2Audio) {
        this.cutsceneStageFlags.s2Audio = true;
        this.audio.playCutsceneHorrorSwell();
      }

      const p = THREE.MathUtils.clamp((t - 2.4) / 4.4, 0, 1);
      const ghostZ = THREE.MathUtils.lerp(-4.5, 4.15, p);
      const ghostX = Math.sin(t * 1.7) * 0.045;
      this.enemy.position.set(ghostX, 0, ghostZ);
      this.enemy.rig.root.position.copy(this.enemy.position);
      this.enemy.rig.root.rotation.set(0, 0, 0);
      this.enemy.rig.updateAnimation(dt, 1.95, false, false);

      const distToGhost = Math.max(0.9, 5.4 - ghostZ);
      this.audio.playEnemySpatialStep(distToGhost, Math.sin(t * 2.2) * 0.14, false, 0.56);

      // First-person terrified breathing & subtle gaze lock onto ghost down corridor
      const tremorX = Math.sin(t * 6.5) * 0.008;
      const tremorY = Math.cos(t * 5.2) * 0.009;
      this.camera.position.set(tremorX, 1.62 + tremorY, 5.4);
      this.camera.lookAt(ghostX, 1.56, ghostZ);

      // Bulbs fail sequentially behind the advancing ghost
      const sputter = Math.sin(t * 33) * Math.cos(t * 47) > 0.45;
      for (const b of this.mansion.bulbs) {
        const onGround = Math.abs(b.bulbMesh.position.y - 2.6) < 2.5;
        const aheadOfGhost = b.bulbMesh.position.z > ghostZ + 0.5;
        if (onGround && aheadOfGhost && sputter) {
          b.light.intensity = b.baseIntensity * 0.35;
          b.bulbMesh.material = this.mansion.mats.bulbOn;
        } else {
          b.light.intensity = 0;
          b.bulbMesh.material = this.mansion.mats.bulbOff;
        }
      }

      this.flashlight.intensity = 4.9 + Math.sin(t * 29) * 0.45;
      this.flashlight.position.copy(this.camera.position);
      this.flashlightTarget.position.set(ghostX, 1.25, ghostZ);

      this.hands.update(dt, this.elapsedSeconds + t, 0, false, false, true, false, true);
    } else if (t < 9.6) {
      // ======================== SCENE 3: CATCH LUNGE, SHAKE & DROPPED FLASHLIGHT ========================
      this.cutsceneStage = 3;
      const s3t = t - 6.8;

      if (!this.cutsceneStageFlags.s3Drop) {
        this.cutsceneStageFlags.s3Drop = true;
        this.audio.playCaughtImpact();
        this.audio.playChaseSting();
        this.audio.playDropClatter();
        this.hands.setTorchDropped(true);

        const dropped = createWorldFlashlightMesh(this.mansion.mats);
        dropped.position.set(-0.22, 1.32, 5.05);
        this.scene.add(dropped);
        this.droppedTorchMesh = dropped;
        this.droppedTorchVel.set(-0.42, 0.55, -1.35);
        this.droppedTorchAngVel.set(8.2, 3.6, -5.4);
        this.droppedTorchBounced = false;
      }

      // Bulbs all die as ghost closes in
      for (const b of this.mansion.bulbs) {
        b.light.intensity = 0;
        b.bulbMesh.material = this.mansion.mats.bulbOff;
      }

      // Scripted catch animation on actual 3D ghost rig
      const lungeT = THREE.MathUtils.clamp(s3t / 0.48, 0, 1);
      const ghostZ = THREE.MathUtils.lerp(4.15, 4.54, lungeT);
      const ghostX = Math.sin(s3t * 10) * 0.02;
      this.enemy.rig.root.position.set(ghostX, 0, ghostZ);
      this.enemy.rig.root.rotation.set(0, 0, 0);
      this.enemy.rig.torso.rotation.x = THREE.MathUtils.lerp(0.12, 0.42, lungeT);
      this.enemy.rig.torso.rotation.z = Math.sin(s3t * 14) * 0.05;
      this.enemy.rig.armL.rotation.x = THREE.MathUtils.lerp(-0.4, -1.52, lungeT) + Math.sin(s3t * 24) * 0.08;
      this.enemy.rig.armR.rotation.x = THREE.MathUtils.lerp(-0.4, -1.52, lungeT) - Math.sin(s3t * 24) * 0.08;
      this.enemy.rig.armL.rotation.z = -0.18;
      this.enemy.rig.armR.rotation.z = 0.18;
      this.enemy.rig.head.rotation.z = -0.18 + Math.sin(s3t * 19) * 0.06;
      this.enemy.rig.head.rotation.y = Math.sin(s3t * 11) * 0.08;
      this.enemy.rig.auraLight.intensity = 2.6 + Math.sin(s3t * 22) * 0.4;

      // Controlled camera shake & slump
      const slump = THREE.MathUtils.smoothstep(s3t, 0.25, 2.25);
      const shakeAmp = Math.max(0, 1 - s3t / 2.3) * 0.052;
      const sx = Math.sin(s3t * 47) * shakeAmp;
      const sy = Math.cos(s3t * 59) * shakeAmp * 0.7;
      const camY = THREE.MathUtils.lerp(1.62, 1.16, slump) + sy;
      this.camera.position.set(sx, camY, 5.4 + slump * 0.18);
      this.camera.lookAt(ghostX, 1.54, ghostZ);
      this.camera.rotateZ(Math.sin(s3t * 38) * shakeAmp * 1.4);

      // Physics update for dropped 3D flashlight
      if (this.droppedTorchMesh) {
        this.droppedTorchVel.y -= 9.8 * dt;
        this.droppedTorchMesh.position.addScaledVector(this.droppedTorchVel, dt);
        this.droppedTorchMesh.rotation.x += this.droppedTorchAngVel.x * dt;
        this.droppedTorchMesh.rotation.y += this.droppedTorchAngVel.y * dt;
        this.droppedTorchMesh.rotation.z += this.droppedTorchAngVel.z * dt;

        if (this.droppedTorchMesh.position.y <= 0.032) {
          this.droppedTorchMesh.position.y = 0.032;
          if (!this.droppedTorchBounced && this.droppedTorchVel.y < -0.5) {
            this.droppedTorchVel.y = -this.droppedTorchVel.y * 0.34;
            this.droppedTorchVel.x *= 0.52;
            this.droppedTorchVel.z *= 0.52;
            this.droppedTorchBounced = true;
            this.audio.playDropClatter();
          } else {
            this.droppedTorchVel.y = 0;
            this.droppedTorchVel.x *= Math.max(0, 1 - dt * 5.5);
            this.droppedTorchVel.z *= Math.max(0, 1 - dt * 5.5);
            this.droppedTorchAngVel.multiplyScalar(Math.max(0, 1 - dt * 6.5));
            this.droppedTorchMesh.rotation.x = THREE.MathUtils.damp(this.droppedTorchMesh.rotation.x, 0.04, 8, dt);
          }
        }

        const beamDir = new THREE.Vector3(0, 0, -1).applyEuler(this.droppedTorchMesh.rotation).normalize();
        this.flashlight.position.copy(this.droppedTorchMesh.position);
        this.flashlightTarget.position.copy(this.droppedTorchMesh.position).addScaledVector(beamDir, 3.5);
        const lowFlicker = Math.sin(s3t * 37) > 0.65 ? 1.4 : 4.2;
        this.flashlight.intensity = lowFlicker;
      }

      this.hands.update(dt, this.elapsedSeconds + t, 0, false, false, false, false, true);
      this.cutsceneDarkness = THREE.MathUtils.clamp(((s3t - 0.35) / 2.45) * 0.88, 0, 0.88);
    } else {
      // ======================== SCENE 4: FADE TO BLACK & YOU DIED ========================
      this.cutsceneStage = 4;
      const s4t = t - 9.6;
      this.cutsceneDarkness = THREE.MathUtils.clamp(0.88 + (s4t / 0.75) * 0.12, 0.88, 1);
      this.flashlight.intensity = Math.max(0, this.flashlight.intensity - dt * 8);

      if (s4t >= 0.1 && !this.cutsceneStageFlags.s4Boom) {
        this.cutsceneStageFlags.s4Boom = true;
        this.audio.playYouDiedBoom();
      }

      if (s4t >= 1.65) {
        if (this.droppedTorchMesh) {
          this.scene.remove(this.droppedTorchMesh);
          this.droppedTorchMesh = null;
        }
        this.phase = 'gameover';
        this.gameoverReason = 'night5_expired';
        this.pushHud(0, 1);
        return;
      }
    }

    const hudTick = Math.floor(t * 25);
    if (hudTick !== this.cutsceneLastHudTick) {
      this.cutsceneLastHudTick = hudTick;
      this.pushHud(0, 1);
    }
  }

  private tryToggleDoor(door: DoorEntity, byEnemy = false) {
    if (byEnemy && (door.id === 'courtyard_door' || door.id === 'door_balcony')) {
      return;
    }
    if (door.id === 'door_hospital' && this.basementDrain.flooded) {
      if (byEnemy) return;
      this.audio.playLockedRattle();
      this.showToast('Quarantine Floodgate submerged! Drain the Basement water first.');
      return;
    }

    if (door.lockedBy !== null) {
      if (byEnemy) return;
      const needed = door.lockedBy;
      const canSideGateUnlock =
        door.id === 'door_side_gate' &&
        (this.inventory.includes('well_secret_key') ||
          this.inventory.includes('main_gate_key') ||
          this.inventory.includes('bolt_cutters'));
      if (canSideGateUnlock || this.inventory.includes(needed)) {
        if (canSideGateUnlock) {
          door.lockedBy = null;
          if (door.lockMesh) door.lockMesh.visible = false;
          this.audio.playPickup();
          this.showToast(`Unlatched ${door.name}!`);
          this.saveSnapshot();
        } else {
          const idx = this.inventory.indexOf(needed);
          if (needed !== 'crowbar' && idx >= 0) {
            this.inventory[idx] = null;
            this.hands.setHeldItem(this.inventory[this.selectedSlot], this.mansion.mats);
          }
          door.lockedBy = null;
          if (door.lockMesh) door.lockMesh.visible = false;
          this.audio.playPickup();
          this.showToast(
            door.isBarricaded
              ? `Pried off planks on ${door.name}!`
              : `Unlocked ${door.name} with ${ITEM_CATALOG[needed].name}.`
          );
          this.saveSnapshot();
        }
      } else {
        this.audio.playLockedRattle();
        this.showToast(`Locked. Requires ${ITEM_CATALOG[needed].name}.`);
        return;
      }
    }

    door.isOpen = !door.isOpen;
    door.collider.active = !door.isOpen;
    this.audio.playDoorCreak(door.isOpen);
    if (!byEnemy) {
      const diff = DIFFICULTY_CONFIGS[this.difficulty];
      const nightNum = Math.min(diff.maxLives, diff.maxLives - this.livesRemaining + 1);
      this.enemy.alertSound(this.playerPos, 8.5, diff, nightNum);
    }
  }

  private addToInventory(itemId: ItemId): boolean {
    if (this.inventory[this.selectedSlot] === null) {
      this.inventory[this.selectedSlot] = itemId;
      this.hands.setHeldItem(itemId, this.mansion.mats);
      return true;
    }
    const empty = this.inventory.indexOf(null);
    if (empty >= 0) {
      this.inventory[empty] = itemId;
      this.selectedSlot = empty;
      this.hands.setHeldItem(itemId, this.mansion.mats);
      return true;
    }
    return false;
  }

  private findNearestHideSpot(): HideSpotEntity | null {
    let best: HideSpotEntity | null = null;
    let bestD = 2.35;
    for (const h of this.mansion.hideSpots) {
      if (Math.abs(h.hidePos.y - this.playerPos.y) > 1.8) continue;
      const d = Math.hypot(h.exitPos.x - this.playerPos.x, h.exitPos.z - this.playerPos.z);
      const d2 = Math.hypot(h.hidePos.x - this.playerPos.x, h.hidePos.z - this.playerPos.z);
      const minD = Math.min(d, d2);
      if (minD < bestD) {
        bestD = minD;
        best = h;
      }
    }
    return best;
  }

  private showToast(msg: string) {
    this.activeToast = msg;
    this.toastTimer = 4.2;
  }

  // ======================== MAIN SIMULATION LOOP ========================
  private tick = () => {
    if (this.destroyed) return;
    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.08);

    if (!this.paused) {
      this.updateSimulation(dt);
    }

    if (this.phase === 'playing' && !this.paused && !this.activePuzzle && !this.cctvActive) {
      this.renderNearestMirror();
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private renderNearestMirror() {
    if (!this.mirrorRT || this.mansion.mirrors.length === 0) return;
    this.mirrorFrameSkip = (this.mirrorFrameSkip + 1) % 2;
    if (this.mirrorFrameSkip !== 0) return;

    let nearest: HauntedMirrorEntity | null = null;
    let bestD = 4.2;
    for (const m of this.mansion.mirrors) {
      if (Math.abs(this.playerPos.y - m.floorY) > 1.8) continue;
      const d = m.worldPos.distanceTo(this.camera.position);
      if (d < bestD) {
        bestD = d;
        nearest = m;
      }
    }
    if (!nearest) return;

    // Ensure player is standing on reflective front side of the glass
    const sideDot =
      (this.camera.position.x - nearest.worldPos.x) * nearest.normal.x +
      (this.camera.position.z - nearest.worldPos.z) * nearest.normal.z;
    if (sideDot <= 0.05) return;

    if (this.lastBoundMirror && this.lastBoundMirror !== nearest) {
      const prevMat = this.lastBoundMirror.mirrorMesh.material as THREE.MeshBasicMaterial;
      if (prevMat.map === this.mirrorRT.texture) {
        prevMat.map = null;
        prevMat.color.setHex(0x94a3b8);
        prevMat.needsUpdate = true;
      }
    }
    const mirMat = nearest.mirrorMesh.material as THREE.MeshBasicMaterial;
    if (mirMat.map !== this.mirrorRT.texture) {
      mirMat.map = this.mirrorRT.texture;
      mirMat.color.setHex(0xffffff);
      mirMat.needsUpdate = true;
      this.lastBoundMirror = nearest;
    }

    // Position virtual camera at mirror face looking toward player & corridor behind them
    this.mirrorCam.position.copy(nearest.worldPos).addScaledVector(nearest.normal, 0.06);
    this.mirrorCam.lookAt(
      this.camera.position.x,
      Math.max(nearest.floorY + 0.8, this.camera.position.y - 0.08),
      this.camera.position.z
    );

    const prevTarget = this.renderer.getRenderTarget();
    const prevFrameVis = nearest.frameGroup.visible;
    nearest.frameGroup.visible = false;

    let showApp = false;
    if (nearest.apparitionTimer > 0) {
      showApp = true;
      _fwd.set(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw));
      nearest.apparitionGroup.position.set(
        this.playerPos.x - _fwd.x * 1.15,
        nearest.floorY,
        this.playerPos.z - _fwd.z * 1.15
      );
      nearest.apparitionGroup.rotation.y = Math.atan2(
        this.playerPos.x - nearest.apparitionGroup.position.x,
        this.playerPos.z - nearest.apparitionGroup.position.z
      );
      nearest.apparitionGroup.visible = true;
    }

    this.renderer.setRenderTarget(this.mirrorRT);
    this.renderer.render(this.scene, this.mirrorCam);
    this.renderer.setRenderTarget(prevTarget);

    nearest.frameGroup.visible = prevFrameVis;
    if (showApp) {
      nearest.apparitionGroup.visible = false;
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.destroyed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateSimulation(dt: number) {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.activeToast = null;
    }

    if (this.phase === 'death_cutscene') {
      this.updateDeathCutscene(dt);
      return;
    }

    if (this.phase === 'escape_cutscene') {
      this.updateEscapeCutscene(dt);
      return;
    }

    if (this.phase === 'epilogue_cutscene') {
      this.updateEmotionalEpilogueCutscene(dt);
      return;
    }

    const diff = DIFFICULTY_CONFIGS[this.difficulty];

    if (this.phase === 'caught') {
      this.caughtTimer -= dt;
      this.camera.lookAt(
        this.enemy.position.x,
        this.enemy.position.y + 1.55,
        this.enemy.position.z
      );
      if (this.caughtTimer <= 0) {
        if (this.livesRemaining <= 1) {
          this.livesRemaining = 0;
          this.triggerNight5DeathCutscene();
          return;
        }
        this.livesRemaining--;
        this.nightTimeRemaining = diff.nightDurationSec;
        this.phase = 'playing';
        this.hidingSpot = null;
        this.hideMode = 'none';
        this.activeHideAnimSpot = null;
        this.playerPos.set(0, 0, 9.5);
        this.prevPlayerY = 0;
        this.playerYaw = 0;
        this.playerPitch = 0;
        this.stamina = 100;
        this.exhausted = false;
        this.injuryTimer = 12.0; // Temporary injury limp on waking up!
        this.enemy.resetForNewNight(this.playerPos);
        this.showToast(
          `Night ${diff.maxLives - this.livesRemaining + 1}/${diff.maxLives}: You woke up injured—movement is impaired!`
        );
        this.saveSnapshot();
        this.pushHud();
      }
      return;
    }

    if (this.phase !== 'playing') return;

    this.elapsedSeconds += dt;
    this.nightTimeRemaining = Math.max(0, this.nightTimeRemaining - dt);
    if (this.nightTimeRemaining <= 0) {
      if (this.livesRemaining > 1) {
        this.livesRemaining--;
        this.nightTimeRemaining = diff.nightDurationSec;
        const nextNight = diff.maxLives - this.livesRemaining + 1;
        this.audio.playWhisperOrScare('thud');
        this.showToast(`Midnight tolls... Night ${nextNight} of ${diff.maxLives} begins.`);
        this.saveSnapshot();
        this.pushHud();
      } else {
        this.livesRemaining = 0;
        this.triggerNight5DeathCutscene();
        return;
      }
    }

    if (this.injuryTimer > 0) this.injuryTimer = Math.max(0, this.injuryTimer - dt);
    if (this.powerSurgeBlackout > 0) this.powerSurgeBlackout = Math.max(0, this.powerSurgeBlackout - dt);
    if (this.stunCooldown > 0) this.stunCooldown = Math.max(0, this.stunCooldown - dt);
    if (this.stunArcTimer > 0) {
      this.stunArcTimer -= dt;
      if (this.stunArcTimer <= 0 && this.stunArcLine && this.stunArcLight) {
        this.stunArcLine.visible = false;
        this.stunArcLight.intensity = 0;
      }
    }

    const currentNightNum = Math.min(diff.maxLives, diff.maxLives - this.livesRemaining + 1);
    const injured = this.injuryTimer > 0;
    const moto = this.mansion.outdoor.motorcycle;
    const car = this.mansion.car;

    // 1. Player Movement, Vehicle Driving, Smooth Hide Transitions, Stamina & Surface Noise
    let noiseLevel = 0;
    let currentMoveSpeed = 0;
    const room = getRoomAt(this.playerPos.x, this.playerPos.y, this.playerPos.z);
    if (room.id === 'basement_cellar') {
      this.visitedBasement = true;
    }
    if (room.id === 'underground_hospital') {
      this.visitedHospital = true;
    }
    if (this.playerPos.z > 12.2 || Math.abs(this.playerPos.x) > 12.2 || this.playerPos.z < -12.2) {
      this.visitedCourtyard = true;
    }
    if (room.floor === 'outdoor' && this.playerPos.z > 48.0) {
      this.visitedVillage = true;
    }

    const inBackyardWater =
      this.playerPos.y > -0.4 &&
      this.playerPos.y < 1.2 &&
      this.playerPos.x >= -8.5 &&
      this.playerPos.x <= 10.5 &&
      this.playerPos.z <= -12.2 &&
      this.playerPos.z >= -17.8;

    const wadingInWater =
      (this.basementDrain.flooded &&
        this.playerPos.y < -2.75 &&
        this.playerPos.x >= -12.0 &&
        this.playerPos.z <= 12.0) ||
      inBackyardWater;

    // Smooth Hide Entry / Exit & Wardrobe Door Animation
    if (this.activeHideAnimSpot && this.activeHideAnimSpot.doorLeft && this.activeHideAnimSpot.doorRight) {
      const targetDoor =
        this.hideMode === 'entering' || this.hideMode === 'exiting'
          ? 0.58
          : this.hideMode === 'inside'
          ? 0.08
          : 0;
      this.hideDoorAngle = THREE.MathUtils.damp(this.hideDoorAngle, targetDoor, 11, dt);
      this.activeHideAnimSpot.doorLeft.rotation.y = this.hideDoorAngle;
      this.activeHideAnimSpot.doorRight.rotation.y = -this.hideDoorAngle;
      if (this.hideMode === 'none' && this.hideDoorAngle < 0.01) {
        this.activeHideAnimSpot.doorLeft.rotation.y = 0;
        this.activeHideAnimSpot.doorRight.rotation.y = 0;
        this.activeHideAnimSpot = null;
      }
    }

    if (this.hideMode === 'entering' || this.hideMode === 'exiting') {
      this.playerPos.x = THREE.MathUtils.damp(this.playerPos.x, this.hideTargetPos.x, 10, dt);
      this.playerPos.y = THREE.MathUtils.damp(this.playerPos.y, this.hideTargetPos.y, 10, dt);
      this.playerPos.z = THREE.MathUtils.damp(this.playerPos.z, this.hideTargetPos.z, 10, dt);
      if (this.hideMode === 'entering') {
        let dy = this.hideTargetYaw - this.playerYaw;
        while (dy > Math.PI) dy -= Math.PI * 2;
        while (dy < -Math.PI) dy += Math.PI * 2;
        this.playerYaw += dy * Math.min(1, dt * 10);
        this.playerPitch = THREE.MathUtils.damp(this.playerPitch, 0, 10, dt);
      }
      if (this.playerPos.distanceTo(this.hideTargetPos) < 0.06) {
        this.playerPos.copy(this.hideTargetPos);
        if (this.hideMode === 'entering') {
          this.hideMode = 'inside';
        } else {
          this.hideMode = 'none';
          this.hidingSpot = null;
          this.sawPlayerEnterHide = false;
        }
      }
    }

    if (moto.mounted) {
      car.update(dt, 0, 0, 0, this.mansion.colliders, () => {});
      this.carSpeedKmh = 0;
      this.running = false;
      this.stamina = Math.min(100, this.stamina + dt * 14);
      const kbThr = this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0;
      const kbBrk = this.keys['KeyS'] || this.keys['ArrowDown'] || this.keys['Space'] ? 1 : 0;
      const kbSteer =
        (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0) -
        (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0);

      const thr = Math.max(this.motoThrottle, kbThr);
      const brk = Math.max(this.motoBrake, kbBrk);
      const str = THREE.MathUtils.clamp(this.motoSteer + kbSteer, -1, 1);

      const res = moto.update(dt, thr, brk, str, this.mansion.colliders, () => {
        this.audio.playDropClatter();
        this.enemy.alertSound(moto.position, 22, diff, currentNightNum);
        this.showToast('Crashed into obstacle!');
      });
      this.motoSpeedKmh = res.speedKmh;
      this.playerPos.copy(moto.position);
      this.prevPlayerY = 0;

      // Engine audio & noise attraction
      this.audio.updateMotorcycleEngine(moto.engineOn, Math.min(1, Math.abs(moto.speed) / 11), 'moto');
      if (moto.engineOn) {
        noiseLevel = 0.72 + Math.min(0.28, res.speedKmh / 90);
        this.motoSoundTimer -= dt;
        if (this.motoSoundTimer <= 0) {
          this.motoSoundTimer = 0.9;
          this.enemy.alertSound(moto.position, 28, diff, currentNightNum);
        }
      }

      // Motorcycle Escape Victory past the South Abandoned Village Highway
      if (moto.position.z > 116.0 && this.mansion.outdoor.outerGate.isOpen) {
        this.triggerEscapeCutscene('motorcycle');
        return;
      }

      moto.getRiderCameraTransform(this.camera.position);
      this.playerYaw = moto.yaw + this.riderLookYawOffset;
      this.camera.rotation.set(this.playerPitch, this.playerYaw, -moto.steerAngle * 0.14, 'YXZ');
    } else if (car.mounted) {
      moto.update(dt, 0, 0, 0, this.mansion.colliders, () => {});
      this.motoSpeedKmh = 0;
      this.running = false;
      this.stamina = Math.min(100, this.stamina + dt * 16);
      const kbThr = this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0;
      const kbBrk = this.keys['KeyS'] || this.keys['ArrowDown'] || this.keys['Space'] ? 1 : 0;
      const kbSteer =
        (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0) -
        (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0);

      const thr = Math.max(this.carThrottle, kbThr);
      const brk = Math.max(this.carBrake, kbBrk);
      const str = THREE.MathUtils.clamp(this.carSteer + kbSteer, -1, 1);

      const res = car.update(dt, thr, brk, str, this.mansion.colliders, () => {
        this.audio.playDropClatter();
        this.enemy.alertSound(car.position, 25, diff, currentNightNum);
        this.showToast('Sedan collided with roadside debris!');
      });
      this.carSpeedKmh = res.speedKmh;
      this.playerPos.copy(car.position);
      this.prevPlayerY = 0;

      this.audio.updateMotorcycleEngine(car.engineOn, Math.min(1, Math.abs(car.speed) / 13), 'car');
      if (car.engineOn) {
        noiseLevel = 0.7 + Math.min(0.3, res.speedKmh / 95);
        this.carSoundTimer -= dt;
        if (this.carSoundTimer <= 0) {
          this.carSoundTimer = 0.9;
          this.enemy.alertSound(car.position, 30, diff, currentNightNum);
        }
      }

      if (car.position.z > 116.0 && this.mansion.outdoor.outerGate.isOpen) {
        this.triggerEscapeCutscene('car_escape');
        return;
      }

      car.getDriverCameraTransform(this.camera.position);
      this.playerYaw = car.yaw + this.riderLookYawOffset;
      this.camera.rotation.set(this.playerPitch, this.playerYaw, -car.steerAngle * 0.08, 'YXZ');
    } else {
      // Passive update for parked vehicles
      moto.update(dt, 0, 0, 0, this.mansion.colliders, () => {});
      car.update(dt, 0, 0, 0, this.mansion.colliders, () => {});
      this.motoSpeedKmh = 0;
      this.carSpeedKmh = 0;
      this.audio.updateMotorcycleEngine(false, 0);

      if (this.climbState.active) {
        this.running = false;
        this.climbState.t = Math.min(1, this.climbState.t + dt / this.climbState.dur);
        const t = this.climbState.t;
        const u = 1 - t;
        const { start, mid, end } = this.climbState;
        this.playerPos.set(
          u * u * start.x + 2 * u * t * mid.x + t * t * end.x,
          u * u * start.y + 2 * u * t * mid.y + t * t * end.y,
          u * u * start.z + 2 * u * t * mid.z + t * t * end.z
        );
        this.prevPlayerY = this.playerPos.y;
        noiseLevel = 0.45;
        if (this.climbState.t >= 1) {
          this.climbState.active = false;
          if (this.climbState.isJumpFall) {
            this.audio.playDropClatter();
            this.hands.triggerLandingImpact(2.6);
            this.injuryTimer = Math.max(this.injuryTimer, 4.0);
            this.enemy.alertSound(this.playerPos, 17, diff, currentNightNum);
            this.showToast('Hard landing! Watch your footing!');
          }
        }
      } else if (!this.hidingSpot && this.hideMode === 'none' && !this.activePuzzle && !this.cctvActive) {
        let forwardInput =
          (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) -
          (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0);
        let strafeInput =
          (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) -
          (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0);

        forwardInput += this.joyY;
        strafeInput += this.joyX;

        const inputMag = Math.hypot(forwardInput, strafeInput);
        const wantsRun =
          (this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.mobileRun) &&
          !this.crouching &&
          !injured &&
          !this.exhausted &&
          !wadingInWater &&
          inputMag > 0.2;

        if (wantsRun && this.stamina > 0) {
          this.running = true;
          this.stamina = Math.max(0, this.stamina - dt * 24);
          if (this.stamina <= 0) {
            this.exhausted = true;
            this.running = false;
            this.showToast('Exhausted! Slow down to catch your breath.');
          }
        } else {
          this.running = false;
          this.stamina = Math.min(100, this.stamina + dt * (inputMag > 0.1 ? 9 : 18));
          if (this.exhausted && this.stamina >= 22) {
            this.exhausted = false;
          }
        }

        const baseSpeed = this.crouching ? 1.85 : this.running ? 4.85 : 3.1;
        const speed = (injured ? baseSpeed * 0.68 : baseSpeed) * (wadingInWater ? 0.58 : 1);

        if (inputMag > 0.05) {
          currentMoveSpeed = speed;
          const norm = inputMag > 1 ? 1 / inputMag : 1;
          const f = forwardInput * norm;
          const s = strafeInput * norm;

          _fwd.set(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw));
          _right.set(Math.cos(this.playerYaw), 0, -Math.sin(this.playerYaw));

          _move.set(0, 0, 0).addScaledVector(_fwd, f).addScaledVector(_right, s);
          const stepDist = speed * dt;
          this.movePlayerWithCollisions(_move.x * stepDist, _move.z * stepDist);

          // Walked South past the Abandoned Village onto the Open Highway!
          if (this.playerPos.z > 116.0 && this.mansion.outdoor.outerGate.isOpen) {
            this.triggerEscapeCutscene('main_gate');
            return;
          }

          // Detect descending/falling step impact
          const dropY = this.prevPlayerY - this.playerPos.y;
          if (dropY > 0.18) {
            this.hands.triggerLandingImpact(dropY * 2.5);
          }
          this.prevPlayerY = this.playerPos.y;

          this.headBobPhase += dt * (this.running ? 13 : this.crouching ? 5.5 : wadingInWater ? 6.2 : 8.5);
          if (wadingInWater) {
            this.audio.playSplashStep(this.crouching, this.running);
          } else {
            this.audio.playFootstep(room.surface, this.crouching, this.running);
          }

          // Surface-material noise multiplier (creaking wood & deep water splashes carry farther)
          const surfaceNoiseMul = wadingInWater ? 1.45 : room.surface === 'wood' ? 1.35 : 0.92;
          noiseLevel = this.crouching ? 0.15 : this.running ? 0.95 : wadingInWater ? 0.56 : 0.42;
          if (this.running) {
            this.enemy.alertSound(this.playerPos, 11.5 * surfaceNoiseMul, diff, currentNightNum);
          } else if (!this.crouching || wadingInWater) {
            this.enemy.alertSound(this.playerPos, 4.2 * surfaceNoiseMul, diff, currentNightNum);
          }
        }
      } else if (this.hidingSpot || this.activePuzzle || this.cctvActive) {
        this.running = false;
        this.stamina = Math.min(100, this.stamina + dt * 16);
        if (this.exhausted && this.stamina >= 22) {
          this.exhausted = false;
        }
      }

      const targetEye = this.hidingSpot
        ? this.hidingSpot.kind === 'bed'
          ? 0.25
          : this.hidingSpot.kind === 'furniture'
          ? 1.08
          : 1.45
        : this.crouching
        ? 0.95
        : 1.62;
      this.eyeHeight = THREE.MathUtils.damp(this.eyeHeight, targetEye, 11, dt);

      const bobOffset =
        !this.hidingSpot && noiseLevel > 0.1
          ? Math.sin(this.headBobPhase) * (this.running ? 0.055 : 0.028)
          : 0;
      const limpRoll = injured ? Math.sin(this.headBobPhase * 0.5) * 0.042 : 0;

      if (this.cctvActive) {
        const cams = this.mansion.undergroundSec.cctvCameras;
        const cam = cams[this.cctvCameraIndex] ?? cams[0];
        this.camera.position.copy(cam.pos);
        this.camera.lookAt(cam.lookAt);
      } else {
        this.camera.position.set(
          this.playerPos.x,
          this.playerPos.y + this.eyeHeight + bobOffset,
          this.playerPos.z
        );
        this.camera.rotation.set(this.playerPitch, this.playerYaw, limpRoll, 'YXZ');
      }
    }

    // Update animated first-person hands
    this.hands.update(
      dt,
      this.elapsedSeconds,
      currentMoveSpeed,
      this.crouching,
      this.running,
      this.flashlightOn,
      this.hidingSpot !== null,
      injured,
      this.stunAiming && this.inventory[this.selectedSlot] === 'stun_gun',
      moto.mounted || car.mounted
    );

    // 2. Flashlight Battery & Flicker
    if (this.flashlightOn) {
      this.battery = Math.max(0, this.battery - dt * diff.batteryDrainRate);
      if (this.battery <= 0) {
        this.flashlightOn = false;
        this.audio.playFlashlightClick();
        this.showToast('Flashlight battery died!');
      }
    }
    const lowFlicker =
      this.flashlightOn &&
      this.battery < 16 &&
      Math.sin(this.elapsedSeconds * 29) * Math.cos(this.elapsedSeconds * 11) > 0.65
        ? 0.25
        : 1.0;
    this.flashlight.intensity = !this.cctvActive && this.flashlightOn ? 5.2 * lowFlicker : 0;
    this.flashlight.position.copy(this.camera.position);
    _camDir.set(0, 0, -1).applyEuler(this.camera.rotation);
    this.flashlightTarget.position.copy(this.camera.position).addScaledVector(_camDir, 4);

    // 3. Animate Doors, Drawers, Windows, Bottles, Secret Wall, Clock & Bulbs
    for (const d of this.mansion.doors) {
      const target = d.isOpen ? d.openAngle : d.closedAngle;
      d.currentAngle = THREE.MathUtils.damp(d.currentAngle, target, 8, dt);
      d.pivot.rotation.y = d.currentAngle;
    }
    for (const dr of this.mansion.drawers) {
      dr.progress = THREE.MathUtils.damp(dr.progress, dr.isOpen ? 1 : 0, 10, dt);
      dr.mesh.position.copy(dr.closedPos).addScaledVector(dr.slideVec, dr.progress);
    }
    for (const w of this.mansion.windows) {
      w.shutterProgress = THREE.MathUtils.damp(w.shutterProgress, w.isShutterOpen ? 1 : 0, 8, dt);
      w.shutterL.rotation.y = w.shutterProgress * 2.15;
      w.shutterR.rotation.y = -w.shutterProgress * 2.15;
      w.grillProgress = THREE.MathUtils.damp(w.grillProgress, w.isGrillOpen ? 1 : 0, 9, dt);
      w.grillGroup.rotation.y = -w.grillProgress * 1.65;
    }

    // Physics update for thrown glass bottles
    for (const b of this.mansion.bottles) {
      if (!b.thrown || b.broken) continue;
      b.vel.y -= 9.8 * dt;
      b.mesh.position.addScaledVector(b.vel, dt);
      b.mesh.rotation.x += dt * 9;
      const hitWall = this.hitsCollider(
        b.mesh.position.x,
        b.mesh.position.z,
        0.1,
        b.mesh.position.y,
        b.mesh.position.y + 0.18
      );
      const groundY = this.resolveElevation(
        b.mesh.position.x,
        b.mesh.position.z,
        b.mesh.position.y
      );
      if (hitWall || b.mesh.position.y <= groundY + 0.08) {
        const impactY = Math.max(groundY, b.mesh.position.y);
        b.broken = true;
        b.thrown = false;
        b.mesh.visible = false;
        this.audio.playGlassBreak();
        this.envFX.spawnGlassBurst(b.mesh.position, groundY);
        this.enemy.alertSound(
          new THREE.Vector3(b.mesh.position.x, impactY, b.mesh.position.z),
          22,
          diff
        );
        this.showToast('Glass shattered! Kala-Pret is drawn to the crash!');
      }
    }

    if (this.secretPassageOpen) {
      this.mansion.secretWallMesh.position.y = THREE.MathUtils.damp(
        this.mansion.secretWallMesh.position.y,
        -6.8,
        4,
        dt
      );
    }

    // Animate Study Secret Bookshelf pivot
    const bs = this.mansion.bookshelf;
    bs.openProgress = THREE.MathUtils.damp(bs.openProgress, this.bookshelfOpen ? 1 : 0, 5.5, dt);
    bs.pivot.rotation.y = -bs.openProgress * (Math.PI * 0.56);

    // Vintage Telephone periodic incoming clue calls
    this.phoneRingTimer -= dt;
    if (!this.phoneRinging && this.phoneRingTimer <= 0) {
      this.phoneRinging = true;
      this.phoneRingTimer = 26;
      this.audio.playPhoneRing();
      this.showToast('The vintage rotary telephone is ringing in the Main Foyer...');
    } else if (this.phoneRinging) {
      this.phoneRingSoundCooldown -= dt;
      if (this.phoneRingSoundCooldown <= 0) {
        this.phoneRingSoundCooldown = 3.6;
        this.audio.playPhoneRing();
      }
      if (this.phoneRingTimer <= 0) {
        this.phoneRinging = false;
        this.phoneRingTimer = 32;
      }
    }
    const phonePulse = this.phoneRinging ? (Math.sin(this.elapsedSeconds * 16) > 0 ? 1.8 : 0.15) : 0;
    for (const ph of this.mansion.telephones) {
      (ph.ringIndicator.material as THREE.MeshStandardMaterial).emissiveIntensity = phonePulse;
    }

    // Haunted Mirrors gaze trigger & supernatural crack decay
    if (this.mirrorScareCooldown > 0) this.mirrorScareCooldown = Math.max(0, this.mirrorScareCooldown - dt);
    _camDir.set(0, 0, -1).applyEuler(this.camera.rotation);
    for (const mir of this.mansion.mirrors) {
      if (mir.apparitionTimer > 0) {
        mir.apparitionTimer = Math.max(0, mir.apparitionTimer - dt);
        (mir.crackMesh.material as THREE.MeshBasicMaterial).opacity = Math.min(0.65, mir.apparitionTimer * 0.55);
      } else {
        const cm = mir.crackMesh.material as THREE.MeshBasicMaterial;
        if (cm.opacity > 0) cm.opacity = Math.max(0, cm.opacity - dt * 0.35);
      }
      if (!mir.scaredOnce && this.mirrorScareCooldown <= 0 && Math.abs(this.playerPos.y - mir.floorY) < 1.5) {
        const dist = mir.worldPos.distanceTo(this.camera.position);
        if (dist < 2.6) {
          const toMir = _fwd.subVectors(mir.worldPos, this.camera.position).normalize();
          if (_camDir.dot(toMir) > 0.72) {
            this.triggerMirrorHaunt(mir, false);
          }
        }
      }
    }

    // Animate Backside Flooded Water, Well Alligator, Well Bucket/Pulley & Outer Forest Exit Gate swing
    this.mansion.outdoor.backyardWaterMesh.position.y =
      0.14 + Math.sin(this.elapsedSeconds * 1.9) * 0.008;

    const well = this.mansion.outdoor.well;
    const ripplePhase = (this.elapsedSeconds % 1.8) / 1.8;
    const rippleSc = 0.75 + ripplePhase * 1.15;
    well.wellRippleMesh.scale.set(rippleSc, rippleSc, 1);
    (well.wellRippleMesh.material as THREE.MeshBasicMaterial).opacity =
      (1 - ripplePhase) * (this.wellState.alligatorFed ? 0.14 : 0.34);

    if (this.alligatorFeedAnimTimer > 0) {
      this.alligatorFeedAnimTimer = Math.max(0, this.alligatorFeedAnimTimer - dt);
      well.alligator.chickenBaitMesh.visible = this.alligatorFeedAnimTimer > 0.75;
      well.alligator.lowerJaw.rotation.x = Math.abs(Math.sin(this.elapsedSeconds * 13)) * 0.38;
      well.alligator.tailGroup.rotation.y = Math.sin(this.elapsedSeconds * 11) * 0.34;
      const targetFeedY = this.alligatorFeedAnimTimer > 0.9 ? 0.48 : 0.28;
      well.alligator.root.position.y = THREE.MathUtils.damp(well.alligator.root.position.y, targetFeedY, 6, dt);
    } else if (this.alligatorLungeTimer > 0) {
      this.alligatorLungeTimer = Math.max(0, this.alligatorLungeTimer - dt);
      well.alligator.root.position.y = THREE.MathUtils.damp(well.alligator.root.position.y, 0.56, 12, dt);
      well.alligator.lowerJaw.rotation.x = THREE.MathUtils.damp(well.alligator.lowerJaw.rotation.x, 0.54, 14, dt);
      well.alligator.tailGroup.rotation.y = Math.sin(this.elapsedSeconds * 18) * 0.4;
    } else if (this.wellState.alligatorFed) {
      well.alligator.chickenBaitMesh.visible = false;
      well.alligator.root.position.y = THREE.MathUtils.damp(well.alligator.root.position.y, 0.26, 3.5, dt);
      well.alligator.root.position.x = THREE.MathUtils.damp(well.alligator.root.position.x, -0.26, 3, dt);
      well.alligator.lowerJaw.rotation.x = THREE.MathUtils.damp(well.alligator.lowerJaw.rotation.x, 0.03, 5, dt);
      well.alligator.tailGroup.rotation.y = Math.sin(this.elapsedSeconds * 1.4) * 0.12;
    } else {
      well.alligator.chickenBaitMesh.visible = false;
      well.alligator.root.rotation.y += dt * 0.32;
      well.alligator.root.position.y = 0.42 + Math.sin(this.elapsedSeconds * 2.4) * 0.025;
      well.alligator.lowerJaw.rotation.x =
        0.06 + Math.max(0, Math.sin(this.elapsedSeconds * 2.1)) * 0.24;
      well.alligator.tailGroup.rotation.y = Math.sin(this.elapsedSeconds * 3.8) * 0.22;
    }

    if (this.wellState.bucketRaised) {
      const prevBucketY = well.bucketGroup.position.y;
      well.bucketGroup.position.y = THREE.MathUtils.damp(well.bucketGroup.position.y, 1.18, 3.5, dt);
      well.ropeMesh.scale.y = THREE.MathUtils.clamp((1.92 - well.bucketGroup.position.y) / 1.6, 0.25, 1.1);
      if (well.bucketGroup.position.y - prevBucketY > 0.001) {
        well.pulleyWheel.rotation.x += dt * 4.5;
        well.crankHandleMesh.rotation.z -= dt * 4.5;
      }
    }
    const outerGate = this.mansion.outdoor.outerGate;
    outerGate.openProgress = THREE.MathUtils.damp(outerGate.openProgress, outerGate.isOpen ? 1 : 0, 5, dt);
    outerGate.gateL.rotation.y = outerGate.openProgress * (Math.PI * 0.48);
    outerGate.gateR.rotation.y = -outerGate.openProgress * (Math.PI * 0.48);
    outerGate.boltTop.position.x = THREE.MathUtils.damp(
      outerGate.boltTop.position.x,
      this.gateMechanism.boltsRetracted >= 1 ? -0.95 : 0,
      8,
      dt
    );
    outerGate.boltMid.position.x = THREE.MathUtils.damp(
      outerGate.boltMid.position.x,
      this.gateMechanism.boltsRetracted >= 2 ? -0.95 : 0,
      8,
      dt
    );
    outerGate.boltBot.position.x = THREE.MathUtils.damp(
      outerGate.boltBot.position.x,
      this.gateMechanism.boltsRetracted >= 3 ? -0.95 : 0,
      8,
      dt
    );
    const targetCrankRot = -this.gateMechanism.crankTurns * Math.PI * 2;
    outerGate.mechCrankGroup.rotation.z = THREE.MathUtils.damp(
      outerGate.mechCrankGroup.rotation.z,
      targetCrankRot,
      7,
      dt
    );
    outerGate.mechGearMesh.rotation.z = THREE.MathUtils.damp(
      outerGate.mechGearMesh.rotation.z,
      -targetCrankRot * 0.5,
      7,
      dt
    );
    outerGate.mechLeverArm.rotation.z = THREE.MathUtils.damp(
      outerGate.mechLeverArm.rotation.z,
      this.gateMechanism.leverPulled ? -0.55 : 0.45,
      9,
      dt
    );

    this.mansion.pendulum.rotation.z = Math.sin(this.elapsedSeconds * 2.1) * 0.14;
    this.mansion.rockingChair.rotation.x = Math.sin(this.elapsedSeconds * 1.4) * 0.08;
    const flames = this.mansion.candleFlames;
    for (let i = 0; i < flames.length; i++) {
      const f = flames[i];
      const wobble = 0.88 + Math.sin(this.elapsedSeconds * 11.5 + i * 1.9) * 0.12 + Math.cos(this.elapsedSeconds * 19.3 + i * 0.7) * 0.06;
      f.scale.set(0.95 + (wobble - 0.88) * 0.35, wobble, 0.95 + (wobble - 0.88) * 0.35);
    }

    const dustAttr = this.mansion.dustPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < dustAttr.count; i++) {
      let py = dustAttr.getY(i) + dt * 0.08;
      if (py > 10.6) py = -3.6;
      dustAttr.setY(i, py);
    }
    dustAttr.needsUpdate = true;

    // Rain exposure based on outdoor / open windows / foyer gate + dynamic weather soundscape
    const nearOpenWindow = this.mansion.windows.some(
      (w) => w.isShutterOpen && w.worldPos.distanceTo(this.playerPos) < 6.5
    );
    const outdoors =
      this.playerPos.z > 12.2 || Math.abs(this.playerPos.x) > 12.2 || this.playerPos.z < -12.2;
    this.audio.setWeatherSound(
      this.envFX.getWeatherState(),
      outdoors ? 1.0 : room.id === 'foyer' || nearOpenWindow ? 0.78 : 0.14
    );

    // Update EnvironmentFX (Dynamic Weather, Rain, Thunder, Beam Dust, Water Leaks, Rats, Insects, Shards)
    this.envFX.update(
      dt,
      this.elapsedSeconds,
      this.playerPos,
      this.flashlightOn,
      this.powerRestored && this.powerSurgeBlackout <= 0,
      () => this.audio.playThunder(),
      (pan) => this.audio.playWaterDrip(pan),
      this.playerYaw,
      () => this.audio.playWindGust()
    );

    // Floor-occluded ceiling lights + room switch state + occasional power surges
    for (const b of this.mansion.bulbs) {
      const sameOrAdjFloor = Math.abs(b.bulbMesh.position.y - (this.playerPos.y + 2)) < 5.5;
      if (!sameOrAdjFloor) {
        b.light.intensity = 0;
        continue;
      }
      const swOn = this.roomSwitches[b.roomId] ?? true;
      if (this.powerRestored && this.powerSurgeBlackout <= 0 && swOn) {
        const hum = Math.sin(this.elapsedSeconds * 14 + b.flickerSeed) > 0.96 ? 0.55 : 1.0;
        b.light.intensity = b.baseIntensity * hum;
        b.bulbMesh.material = this.mansion.mats.bulbOn;
      } else {
        const spark =
          Math.sin(this.elapsedSeconds * 7 + b.flickerSeed) *
          Math.sin(this.elapsedSeconds * 19 + b.flickerSeed);
        b.light.intensity = !this.powerRestored && spark > 0.88 ? 0.45 : this.powerSurgeBlackout > 0 ? 0.05 : 0.1;
        b.bulbMesh.material = this.mansion.mats.bulbOff;
      }
    }

    // Stage 3: Flooded Basement Drainage, Generator, CCTV & Underground Hospital Lighting
    const uSec = this.mansion.undergroundSec;
    if (this.basementDrain.pumpRunning) {
      this.basementDrain.waterLevelPct = Math.max(0, this.basementDrain.waterLevelPct - dt * 22);
      if (this.basementDrain.waterLevelPct <= 0) {
        this.basementDrain.flooded = false;
        this.basementDrain.pumpRunning = false;
        uSec.waterMesh.visible = false;
        this.audio.playPickup();
        this.showToast('Basement drained! Quarantine Ward floodgate & North Canal are now clear!');
        this.saveSnapshot();
      }
    }
    if (uSec.waterMesh.visible) {
      uSec.waterMesh.position.y =
        THREE.MathUtils.lerp(-3.88, -2.92, this.basementDrain.waterLevelPct / 100) +
        (this.basementDrain.flooded ? Math.sin(this.elapsedSeconds * 2.1) * 0.014 : 0);
    }

    const genRun = this.generatorState.running;
    uSec.generatorBeaconMat.color.setHex(genRun ? 0x22c55e : 0xef4444);
    uSec.generatorBeaconMat.emissive.setHex(genRun ? 0x16a34a : 0xdc2626);
    uSec.generatorGroup.position.y = genRun ? Math.sin(this.elapsedSeconds * 44) * 0.004 : 0;
    uSec.cctvStatusMat.color.setHex(genRun ? 0x22c55e : 0xef4444);
    uSec.cctvStatusMat.emissive.setHex(genRun ? 0x16a34a : 0xdc2626);
    uSec.cctvMonitorMats.forEach((m) => {
      m.emissive.setHex(genRun ? 0x15803d : 0x052e16);
      m.emissiveIntensity = genRun ? 0.85 : 0.12;
    });
    const pumpReady = genRun && this.basementDrain.valveWheelAttached && this.basementDrain.valvesAligned.every(Boolean);
    uSec.pumpLedMat.color.setHex(!this.basementDrain.flooded || pumpReady ? 0x22c55e : 0xef4444);
    uSec.pumpLedMat.emissive.setHex(!this.basementDrain.flooded || pumpReady ? 0x16a34a : 0xdc2626);

    const auxPowerLit = genRun && this.powerSurgeBlackout <= 0;
    uSec.cctvBulb.bulbMesh.material = auxPowerLit ? this.mansion.mats.bulbOn : this.mansion.mats.bulbOff;
    uSec.cctvBulb.light.intensity = auxPowerLit ? uSec.cctvBulb.baseIntensity : 0.12;
    for (const hb of uSec.hospitalBulbs) {
      hb.bulbMesh.material = auxPowerLit ? this.mansion.mats.bulbOn : this.mansion.mats.bulbOff;
      hb.light.intensity = auxPowerLit ? hb.baseIntensity : 0.08;
    }
    for (const sl of this.mansion.village.streetLights) {
      const flk = Math.sin(this.elapsedSeconds * 11 + sl.seed) * Math.cos(this.elapsedSeconds * 23 + sl.seed);
      const on = flk > -0.62;
      sl.light.intensity = on ? 1.55 : 0.15;
      sl.bulbMat.emissiveIntensity = on ? 1.25 : 0.12;
    }

    // 4. Center Raycast Target
    this.updateRaycastTarget();

    // 5. Random Suspenseful Horror Events & Occasional Power Surges
    this.scareTimer -= dt;
    if (this.scareTimer <= 0) {
      this.scareTimer = 18 + Math.random() * 16;
      const roll = Math.random();
      if (this.powerRestored && roll < 0.28) {
        this.powerSurgeBlackout = 3.2;
        this.audio.playWhisperOrScare('thud');
        this.showToast('A sudden power surge dimmed the mansion lights...');
      } else if (roll < 0.55) {
        this.audio.playWhisperOrScare('whisper');
      } else if (roll < 0.85) {
        this.audio.playWhisperOrScare('thud');
      } else {
        this.audio.playWhisperOrScare('musicbox');
      }
    }

    // 6. Enemy AI Update (The Widow — indoor + outdoor navigation + Deception AI + Advanced Hide Investigation)
    const aiRes = this.enemy.update(
      dt,
      this.playerPos,
      this.playerYaw,
      this.hidingSpot !== null,
      this.sawPlayerEnterHide,
      this.flashlightOn,
      diff,
      this.mansion.doors,
      this.mansion.hideSpots,
      this.mansion.raycastWallMeshes,
      this.secretPassageOpen,
      (door) => this.tryToggleDoor(door, true),
      () => this.audio.playChaseSting(),
      (dist, pan, chasing) => this.audio.playEnemySpatialStep(dist, pan, chasing),
      currentNightNum,
      this.exhausted,
      (kind, pan, dist) => {
        if (kind === 'phantom_step') this.audio.playPhantomStep(pan, dist);
        else if (kind === 'whisper') this.audio.playDirectionalWhisper(pan);
      },
      this.bookshelfOpen,
      this.mansion.windows
    );

    this.hideInspectingWarning = aiRes.hideInspectingWarning;
    const peekingSpot = this.enemy.getInspectingSpot();
    if (peekingSpot && peekingSpot.doorLeft && peekingSpot.doorRight && this.hidingSpot?.id === peekingSpot.id) {
      const peekAng = 0.24 + Math.sin(this.elapsedSeconds * 5) * 0.04;
      peekingSpot.doorLeft.rotation.y = THREE.MathUtils.damp(peekingSpot.doorLeft.rotation.y, peekAng, 7, dt);
      peekingSpot.doorRight.rotation.y = THREE.MathUtils.damp(peekingSpot.doorRight.rotation.y, -peekAng, 7, dt);
    }

    this.audio.updateHeartbeat(aiRes.dangerLevel);
    this.audio.updateBreathing(aiRes.dangerLevel, this.stamina < 28, injured, this.exhausted);

    if (aiRes.caughtPlayer) {
      if (this.cctvActive) {
        this.cctvActive = false;
        this.hands.root.visible = true;
      }
      if (moto.mounted) {
        moto.mounted = false;
        moto.speed = 0;
        this.audio.updateMotorcycleEngine(false, 0);
      }
      this.phase = 'caught';
      this.caughtTimer = 1.65;
      this.activePuzzle = null;
      document.exitPointerLock?.();
      this.audio.playCaughtImpact();
      this.audio.playWidowShriek();
      this.pushHud(noiseLevel, aiRes.dangerLevel, wadingInWater);
      return;
    }

    // Evaluate structured 4-Mission progression & notify on newly completed mission
    const missionEval = this.missionMgr.evaluate(this.getMissionFlags());
    if (missionEval.newlyCompletedTitles.length > 0) {
      this.audio.playPickup();
      this.showToast(`Mission Completed: ${missionEval.newlyCompletedTitles[0]}!`);
      this.saveSnapshot();
      this.pushHud(noiseLevel, aiRes.dangerLevel, wadingInWater);
      return;
    }

    if (this.elapsedSeconds - this.lastHudPush > 0.065) {
      this.lastHudPush = this.elapsedSeconds;
      this.pushHud(noiseLevel, aiRes.dangerLevel, wadingInWater);
    }
  }

  private movePlayerWithCollisions(dx: number, dz: number) {
    const r = 0.36;
    const minY = this.playerPos.y + 0.18;
    const maxY = this.playerPos.y + (this.crouching ? 0.98 : 1.56);

    const tryX = this.playerPos.x + dx;
    if (!this.hitsCollider(tryX, this.playerPos.z, r, minY, maxY)) {
      this.playerPos.x = tryX;
    }
    const tryZ = this.playerPos.z + dz;
    if (!this.hitsCollider(this.playerPos.x, tryZ, r, minY, maxY)) {
      this.playerPos.z = tryZ;
    }

    this.playerPos.y = this.resolveElevation(this.playerPos.x, this.playerPos.z, this.playerPos.y);
  }

  private hitsCollider(x: number, z: number, r: number, minY: number, maxY: number): boolean {
    for (const c of this.mansion.colliders) {
      if (!c.active) continue;
      if (maxY < c.minY || minY > c.maxY) continue;
      const closestX = THREE.MathUtils.clamp(x, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(z, c.minZ, c.maxZ);
      const distSq = (x - closestX) ** 2 + (z - closestZ) ** 2;
      if (distSq < r * r) return true;
    }
    return false;
  }

  private resolveElevation(x: number, z: number, curY: number): number {
    for (const st of STAIR_RAMPS) {
      if (x >= st.minX && x <= st.maxX && z >= st.minZ && z <= st.maxZ) {
        const minRampY = Math.min(st.startY, st.endY) - 0.6;
        const maxRampY = Math.max(st.startY, st.endY) + 0.6;
        if (curY >= minRampY && curY <= maxRampY) {
          const coord = st.axis === 'z' ? z : x;
          const t = THREE.MathUtils.clamp(
            (coord - st.startCoord) / (st.endCoord - st.startCoord),
            0,
            1
          );
          return THREE.MathUtils.lerp(st.startY, st.endY, t);
        }
      }
    }

    if (curY < -1.9) return -3.8;
    if (curY < 2.0) return 0.0;
    if (curY < 5.9) return 4.0;
    return 7.8;
  }

  private updateRaycastTarget() {
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    this.raycaster.far = 2.8;
    const hits = this.raycaster.intersectObjects(this.mansion.interactables, false);
    this.targetInteract = null;

    if (hits.length === 0) return;
    const hit = hits[0].object;
    const ud = hit.userData;
    if (!ud) return;

    if (ud.interactKind === 'door') {
      const door = this.mansion.doors.find((d) => d.id === ud.doorId);
      if (door) {
        if (door.lockedBy) {
          const has = this.inventory.includes(door.lockedBy);
          this.targetInteract = {
            kind: 'door',
            id: door.id,
            label: has
              ? `${door.isBarricaded ? 'Pry Open' : 'Unlock'} ${door.name}`
              : `${door.name} (Needs ${ITEM_CATALOG[door.lockedBy].name})`,
          };
        } else {
          this.targetInteract = {
            kind: 'door',
            id: door.id,
            label: `${door.isOpen ? 'Close' : 'Open'} ${door.name}`,
          };
        }
      }
    } else if (ud.interactKind === 'drawer') {
      const dr = this.mansion.drawers.find((d) => d.id === ud.drawerId);
      if (dr) {
        if (dr.lockedBy) {
          const has = this.inventory.includes(dr.lockedBy);
          this.targetInteract = {
            kind: 'drawer',
            id: dr.id,
            label: has
              ? `Unlock ${dr.name}`
              : `${dr.name} (Needs ${ITEM_CATALOG[dr.lockedBy].name})`,
          };
        } else {
          this.targetInteract = {
            kind: 'drawer',
            id: dr.id,
            label: `${dr.isOpen ? 'Close' : 'Search'} ${dr.name}`,
          };
        }
      }
    } else if (ud.interactKind === 'window') {
      const win = this.mansion.windows.find((w) => w.id === ud.windowId);
      if (win) {
        this.targetInteract = {
          kind: 'window',
          id: win.id,
          label: !win.isShutterOpen
            ? `Open ${win.name} Shutters`
            : !win.glassBroken
            ? `Break ${win.name} Glass`
            : (win.canClimb || win.canJumpOut) && !win.isGrillOpen
            ? `Unlatch ${win.name} Iron Grill`
            : win.canClimb
            ? `Climb Through ${win.name}`
            : win.canJumpOut && this.playerPos.y > 2.4
            ? `Jump Outside Through ${win.name}`
            : `Close ${win.name} Shutters`,
        };
      }
    } else if (ud.interactKind === 'switch') {
      const sw = this.mansion.wallSwitches.find((s) => s.id === ud.switchId);
      if (sw) {
        this.targetInteract = {
          kind: 'switch',
          id: sw.id,
          label: `Toggle ${sw.name}`,
        };
      }
    } else if (ud.interactKind === 'bottle') {
      const bt = this.mansion.bottles.find((b) => b.id === ud.bottleId && !b.broken && !b.thrown);
      if (bt) {
        this.targetInteract = {
          kind: 'bottle',
          id: bt.id,
          label: `Throw ${bt.name} (Distraction)`,
        };
      }
    } else if (ud.interactKind === 'item') {
      const item = this.mansion.worldItems.find((w) => w.uid === ud.uid && !w.collected);
      if (item) {
        this.targetInteract = {
          kind: 'item',
          id: item.uid,
          label: `Pick up ${ITEM_CATALOG[item.itemId].name}`,
        };
      }
    } else if (ud.interactKind === 'hide') {
      const hs = this.mansion.hideSpots.find((h) => h.id === ud.hideId);
      if (hs) {
        this.targetInteract = {
          kind: 'hide',
          id: hs.id,
          label: `Hide in ${hs.name}`,
        };
      }
    } else if (ud.interactKind === 'movable') {
      const mp = this.mansion.movableProps.find((p) => p.id === ud.propId);
      if (mp && mp.movesDone < mp.maxMoves) {
        this.targetInteract = {
          kind: 'movable',
          id: mp.id,
          label: `Push ${mp.name}`,
        };
      }
    } else if (ud.interactKind === 'clue') {
      const cl = this.mansion.clues.find((c) => c.id === ud.clueId);
      if (cl) {
        this.targetInteract = {
          kind: 'clue',
          id: cl.id,
          label: `Read ${cl.title}`,
        };
      }
    } else if (ud.interactKind === 'framed_photo') {
      const fp = this.mansion.framedPhotos.find((p) => p.id === ud.photoId);
      if (fp) {
        this.targetInteract = {
          kind: 'framed_photo',
          id: fp.id,
          label: `Examine ${fp.title}`,
        };
      }
    } else if (ud.interactKind === 'motorcycle') {
      const moto = this.mansion.outdoor.motorcycle;
      let label = 'Mount Motorcycle';
      if (!moto.repaired && this.inventory.includes('repair_kit')) {
        label = 'Repair Motorcycle Engine (Use Repair Kit)';
      } else if (!moto.fueled && this.inventory.includes('petrol_can')) {
        label = 'Refuel Motorcycle (Use Petrol Can)';
      } else if (!moto.repaired || !moto.fueled) {
        label = 'Inspect Motorcycle (Needs Repair Kit & Petrol)';
      }
      this.targetInteract = { kind: 'motorcycle', id: 'motorcycle', label };
    } else if (ud.interactKind === 'car') {
      const car = this.mansion.car;
      let label = 'Enter Estate Sedan Car';
      if (!car.batteryInstalled && this.inventory.includes('car_battery')) {
        label = 'Install 12V Car Battery in Estate Sedan';
      } else if (!car.repaired && this.inventory.includes('repair_kit')) {
        label = 'Repair Estate Sedan Engine (Use Repair Kit)';
      } else if (!car.fueled && this.inventory.includes('petrol_can')) {
        label = 'Refuel Estate Sedan (Use Petrol Can)';
      } else if (!car.batteryInstalled || !car.repaired || !car.fueled) {
        label = 'Inspect Estate Sedan (Needs 12V Battery, Repair Kit & Petrol)';
      }
      this.targetInteract = { kind: 'car', id: 'estate_car', label };
    } else if (ud.interactKind === 'evidence') {
      const ev = this.mansion.evidenceItems.find((e) => e.id === ud.evidenceId && !e.collected);
      if (ev) {
        this.targetInteract = {
          kind: 'evidence',
          id: ev.id,
          label: `Collect ${ev.def.title}`,
        };
      }
    } else if (ud.interactKind === 'telephone') {
      const ph = this.mansion.telephones.find((t) => t.id === ud.phoneId);
      if (ph) {
        this.targetInteract = {
          kind: 'telephone',
          id: ph.id,
          label: this.phoneRinging ? `Answer Ringing ${ph.name}` : `Listen to ${ph.name}`,
        };
      }
    } else if (ud.interactKind === 'mirror') {
      const mir = this.mansion.mirrors.find((m) => m.id === ud.mirrorId);
      if (mir) {
        this.targetInteract = {
          kind: 'mirror',
          id: mir.id,
          label: `Look in ${mir.name}`,
        };
      }
    } else if (ud.interactKind === 'special') {
      const sp = this.mansion.specials.find((s) => s.id === ud.specialId);
      if (sp) {
        let label = sp.name;
        if (sp.id === 'well_pulley') {
          if (!this.wellState.alligatorFed) {
            label = this.inventory.includes('chicken_piece')
              ? 'Feed Chicken Piece to Well Alligator'
              : 'Old Well (Alligator Inside — Needs Chicken Piece)';
          } else if (!this.wellState.handleAttached) {
            label = this.inventory.includes('well_handle')
              ? 'Attach Well Pulley Handle'
              : 'Old Well Winch (Needs Well Pulley Handle)';
          } else if (!this.wellState.bucketRaised) {
            label = 'Pull Bucket From Well';
          } else {
            label = 'Old Well Bucket (Raised)';
          }
        } else if (sp.id === 'outer_exit_gate' || sp.id === 'gate_mechanism') {
          label = this.mansion.outdoor.outerGate.isOpen
            ? 'Main Compound Gate (Open)'
            : 'Inspect Main Gate Locking Mechanism';
        }
        this.targetInteract = {
          kind: 'special',
          id: sp.id,
          label,
        };
      } else if (ud.specialId === 'bookshelf_door') {
        this.targetInteract = {
          kind: 'special',
          id: 'bookshelf_door',
          label: this.bookshelfOpen ? 'Close Secret Bookshelf' : 'Sealed Oak Bookshelf (Check Crimson Book)',
        };
      }
    }
  }

  private getMissionFlags(): MissionFlags {
    const basementDoor = this.mansion.doors.find((d) => d.id === 'door_basement');
    const courtyardDoor = this.mansion.doors.find((d) => d.id === 'courtyard_door');
    const garageDoor = this.mansion.outdoor.garageDoor;
    const garageDrawer = this.mansion.outdoor.garageDrawer;

    const collectedSet = new Set(
      this.mansion.worldItems.filter((w) => w.collected).map((w) => w.uid)
    );
    const fusesInsertedCount =
      (this.fuse1Inserted ? 1 : 0) + (this.fuse2Inserted ? 1 : 0) + (this.fuse3Inserted ? 1 : 0);
    const searchedDrawersCount = this.mansion.drawers.filter((d) => d.isOpen).length;

    return {
      inventory: this.inventory,
      collectedWorldItems: collectedSet,
      fusesInsertedCount,
      powerRestored: this.powerRestored,
      searchedDrawersCount,
      discoveredClues: this.discoveredClues,
      courtyardUnlocked: !courtyardDoor || courtyardDoor.lockedBy === null,
      visitedCourtyard: this.visitedCourtyard,
      basementUnlocked: !basementDoor || basementDoor.lockedBy === null,
      visitedBasement: this.visitedBasement,
      secretPassageOpen: this.secretPassageOpen,
      safeUnlocked: this.safeUnlocked,
      garageUnlocked: garageDoor.lockedBy === null,
      garageDrawerUnlocked: garageDrawer.lockedBy === null,
      wellState: this.wellState,
      stunGunOwned: this.stunGunOwned,
      motorcycleRepaired: this.mansion.outdoor.motorcycle.repaired,
      motorcycleFueled: this.mansion.outdoor.motorcycle.fueled,
      outerGateOpen: this.mansion.outdoor.outerGate.isOpen,
      mainGateLocks: this.mainGateLocks,
      escaped: this.phase === 'escaped',
    };
  }

  private pushHud(noiseLevel = 0, dangerLevel = 0, wadingInWater = false) {
    const room = getRoomAt(this.playerPos.x, this.playerPos.y, this.playerPos.z);
    const nearHide = this.findNearestHideSpot();
    const missionEval = this.missionMgr.evaluate(this.getMissionFlags());
    const diff = DIFFICULTY_CONFIGS[this.difficulty];
    const nightNum = Math.min(diff.maxLives, diff.maxLives - this.livesRemaining + 1);
    const nightMeta = NIGHT_PROGRESSION[Math.max(0, Math.min(NIGHT_PROGRESSION.length - 1, nightNum - 1))];
    const moto = this.mansion.outdoor.motorcycle;
    const cams = this.mansion.undergroundSec.cctvCameras;
    const activeCam = cams[this.cctvCameraIndex] ?? cams[0];
    const widowSpottedOnCam =
      this.cctvActive &&
      this.generatorState.running &&
      this.enemy.position.distanceTo(activeCam.pos) < 13.5;

    const collectedKeys = this.inventory.filter(
      (id): id is ItemId => id !== null && ITEM_CATALOG[id].icon === 'key'
    );

    this.onHudUpdate({
      phase: this.phase,
      gameoverReason: this.gameoverReason,
      cutsceneStage: this.phase === 'death_cutscene' ? this.cutsceneStage : undefined,
      cutsceneDarkness: this.phase === 'death_cutscene' ? this.cutsceneDarkness : undefined,
      epilogueStage: this.phase === 'epilogue_cutscene' ? this.epilogueStage : undefined,
      epilogueDarkness: this.phase === 'epilogue_cutscene' ? this.epilogueDarkness : undefined,
      epilogueCaption: this.phase === 'epilogue_cutscene' ? this.epilogueCaption : undefined,
      epilogueShowMessage: this.phase === 'epilogue_cutscene' ? this.epilogueShowMessage : undefined,
      escapeRoute: this.escapeRoute,
      stamina: this.stamina,
      exhausted: this.exhausted,
      battery: this.battery,
      flashlightOn: this.flashlightOn,
      crouching: this.crouching,
      canStand: !this.crouching || this.canStandUp(),
      injured: this.injuryTimer > 0,
      wadingInWater,
      weatherLabel: this.envFX.getWeatherLabel(),
      hidingSpotName: this.hidingSpot?.name ?? null,
      nearHideSpotName: nearHide?.name ?? null,
      hideInspectingWarning: this.hideInspectingWarning,
      promptText: moto.mounted || this.mansion.car.mounted || this.cctvActive ? null : this.targetInteract?.label ?? null,
      promptKind: moto.mounted || this.mansion.car.mounted || this.cctvActive ? null : this.targetInteract?.kind ?? null,
      noiseLevel,
      enemyDanger: dangerLevel,
      enemyState: this.enemy.state,
      enemyStunRemaining: this.enemy.getStunRemaining(),
      nightNumber: nightNum,
      nightLabel: nightMeta.label,
      inventory: [...this.inventory],
      selectedSlot: this.selectedSlot,
      livesRemaining: this.livesRemaining,
      maxLives: diff.maxLives,
      nightTimeRemaining: this.nightTimeRemaining,
      elapsedSeconds: this.elapsedSeconds,
      currentRoom: this.cctvActive ? activeCam.name : room.name,
      objectiveText: missionEval.snapshot.activeSummary,
      missionState: missionEval.snapshot,
      powerRestored: this.powerRestored,
      generatorState: { ...this.generatorState },
      basementDrain: {
        flooded: this.basementDrain.flooded,
        waterLevelPct: Math.round(this.basementDrain.waterLevelPct),
        valveWheelAttached: this.basementDrain.valveWheelAttached,
        valvesAligned: [...this.basementDrain.valvesAligned] as [boolean, boolean, boolean],
        pumpRunning: this.basementDrain.pumpRunning,
      },
      cctv: {
        active: this.cctvActive,
        powerOnline: this.generatorState.running,
        cameraIndex: this.cctvCameraIndex,
        cameraName: activeCam.name,
        cameraCount: cams.length,
        widowSpottedOnCam,
      },
      phoneRinging: this.phoneRinging,
      phoneCallsAnswered: this.phoneCallsAnswered,
      bookshelfOpen: this.bookshelfOpen,
      discoveredClues: [...this.discoveredClues],
      collectedEvidence: [...this.collectedEvidence],
      collectedKeys,
      stunGun: {
        owned: this.stunGunOwned || this.inventory.includes('stun_gun'),
        equipped: this.inventory[this.selectedSlot] === 'stun_gun',
        aiming: this.stunAiming && this.inventory[this.selectedSlot] === 'stun_gun',
        charges: this.stunGunCharges,
        maxCharges: this.stunGunMaxCharges,
        cooldownPct: Math.min(100, Math.round((this.stunCooldown / 1.15) * 100)),
      },
      motorcycle: {
        mounted: moto.mounted,
        repaired: moto.repaired,
        fueled: moto.fueled,
        fuelPct: Math.round(moto.fuelPct),
        engineOn: moto.engineOn,
        headlightOn: moto.headlightOn,
        speedKmh: this.motoSpeedKmh,
        gateOpen: this.mansion.outdoor.outerGate.isOpen,
      },
      car: {
        mounted: this.mansion.car.mounted,
        repaired: this.mansion.car.repaired,
        batteryInstalled: this.mansion.car.batteryInstalled,
        fueled: this.mansion.car.fueled,
        fuelPct: Math.round(this.mansion.car.fuelPct),
        engineOn: this.mansion.car.engineOn,
        headlightOn: this.mansion.car.headlightOn,
        speedKmh: this.carSpeedKmh,
      },
      boat: {
        boarded: false,
        basementDrained: !this.basementDrain.flooded,
        fueled: this.boatState.fueled,
        unlocked: this.boatState.unlocked,
      },
      wellState: { ...this.wellState },
      gateMechanism: {
        ...this.gateMechanism,
        gateOpen: this.mansion.outdoor.outerGate.isOpen,
      },
      activeToast: this.activeToast,
      activePuzzle: this.activePuzzle,
      fuseStates: {
        fuse1: this.fuse1Inserted,
        fuse2: this.fuse2Inserted,
        fuse3: this.fuse3Inserted,
        switches: [...this.fuseSwitches] as [boolean, boolean, boolean],
      },
      safeCode: [...this.safeCode] as [number, number, number],
    });
  }

  public getSaveData(): SaveGameData {
    const moto = this.mansion.outdoor.motorcycle;
    return {
      version: 3,
      difficulty: this.difficulty,
      graphics: this.graphics,
      playerPos: [this.playerPos.x, this.playerPos.y, this.playerPos.z],
      playerYaw: this.playerYaw,
      livesRemaining: this.livesRemaining,
      nightTimeRemaining: this.nightTimeRemaining,
      battery: this.battery,
      elapsedSeconds: this.elapsedSeconds,
      inventory: [...this.inventory],
      selectedSlot: this.selectedSlot,
      unlockedDoorIds: this.mansion.doors.filter((d) => d.lockedBy === null).map((d) => d.id),
      openedDrawerIds: this.mansion.drawers.filter((d) => d.isOpen).map((d) => d.id),
      collectedWorldItems: this.mansion.worldItems.filter((w) => w.collected).map((w) => w.uid),
      droppedItems: this.mansion.worldItems
        .filter((w) => w.uid.startsWith('drop_') && !w.collected)
        .map((w) => ({ id: w.itemId, pos: [w.mesh.position.x, w.mesh.position.y, w.mesh.position.z] })),
      movedProps: this.mansion.movableProps.map((p) => ({
        id: p.id,
        pos: [p.group.position.x, p.group.position.y, p.group.position.z],
      })),
      powerRestored: this.powerRestored,
      fuse1Inserted: this.fuse1Inserted,
      fuse2Inserted: this.fuse2Inserted,
      fuse3Inserted: this.fuse3Inserted,
      safeUnlocked: this.safeUnlocked,
      secretPassageOpen: this.secretPassageOpen,
      bookshelfOpen: this.bookshelfOpen,
      visitedBasement: this.visitedBasement,
      visitedCourtyard: this.visitedCourtyard,
      visitedVillage: this.visitedVillage,
      visitedHospital: this.visitedHospital,
      completedMissionIds: this.missionMgr.getCompletedMissionIds(),
      mainGateLocks: { ...this.mainGateLocks },
      discoveredClues: [...this.discoveredClues],
      collectedEvidence: [...this.collectedEvidence],
      phoneCallsAnswered: this.phoneCallsAnswered,
      stunGunOwned: this.stunGunOwned,
      stunGunCharges: this.stunGunCharges,
      wellState: { ...this.wellState },
      generatorState: { ...this.generatorState },
      basementDrain: {
        flooded: this.basementDrain.flooded,
        waterLevelPct: this.basementDrain.waterLevelPct,
        valveWheelAttached: this.basementDrain.valveWheelAttached,
        valvesAligned: [...this.basementDrain.valvesAligned] as [boolean, boolean, boolean],
        pumpRunning: this.basementDrain.pumpRunning,
      },
      motorcycleState: {
        repaired: moto.repaired,
        fueled: moto.fueled,
        fuelPct: moto.fuelPct,
        engineOn: false,
        headlightOn: moto.headlightOn,
        pos: [moto.position.x, moto.position.y, moto.position.z],
        yaw: moto.yaw,
        outerGateOpen: this.mansion.outdoor.outerGate.isOpen,
      },
      carState: {
        repaired: this.mansion.car.repaired,
        batteryInstalled: this.mansion.car.batteryInstalled,
        fueled: this.mansion.car.fueled,
        fuelPct: this.mansion.car.fuelPct,
        headlightOn: this.mansion.car.headlightOn,
        pos: [this.mansion.car.position.x, this.mansion.car.position.y, this.mansion.car.position.z],
        yaw: this.mansion.car.yaw,
      },
      boatState: { ...this.boatState },
      openedWindowStates: this.mansion.windows.map((w) => ({
        id: w.id,
        shutterOpen: w.isShutterOpen,
        glassBroken: w.glassBroken,
        grillOpen: w.isGrillOpen,
      })),
      gateMechanismState: {
        gearInstalled: this.gateMechanism.gearInstalled,
        chainInstalled: this.gateMechanism.chainInstalled,
        pinInstalled: this.gateMechanism.pinInstalled,
        crankAttached: this.gateMechanism.crankAttached,
        leverPulled: this.gateMechanism.leverPulled,
        crankTurns: this.gateMechanism.crankTurns,
        keyPadlockOpen: this.gateMechanism.keyPadlockOpen,
      },
      savedAt: Date.now(),
      layoutSeed: this.layoutSeed,
      targetSafeCode: [...this.targetSafeCode] as [number, number, number],
      roomSwitches: { ...this.roomSwitches },
    };
  }

  private saveSnapshot() {
    if (this.phase === 'playing' && this.onSaveRequested) {
      this.onSaveRequested(this.getSaveData());
    }
  }

  private restoreFromSave(s: SaveGameData) {
    this.playerPos.set(s.playerPos[0], s.playerPos[1], s.playerPos[2]);
    this.prevPlayerY = this.playerPos.y;
    this.playerYaw = s.playerYaw;
    const diffCfg = DIFFICULTY_CONFIGS[this.difficulty];
    this.livesRemaining = Math.max(1, Math.min(diffCfg.maxLives, s.livesRemaining));
    this.nightTimeRemaining = s.nightTimeRemaining ?? diffCfg.nightDurationSec;
    this.battery = s.battery;
    this.elapsedSeconds = s.elapsedSeconds;
    const paddedInv: (ItemId | null)[] = [null, null, null, null, null, null];
    s.inventory.slice(0, 6).forEach((item, idx) => {
      paddedInv[idx] = item;
    });
    this.inventory = paddedInv;
    this.selectedSlot = Math.min(5, Math.max(0, s.selectedSlot));
    this.fuse1Inserted = s.fuse1Inserted;
    this.fuse2Inserted = s.fuse2Inserted;
    this.fuse3Inserted = s.fuse3Inserted ?? false;
    this.safeUnlocked = s.safeUnlocked;
    this.visitedBasement = s.visitedBasement ?? false;
    this.visitedCourtyard = s.visitedCourtyard ?? false;
    this.stunGunOwned = s.stunGunOwned ?? this.inventory.includes('stun_gun');
    this.stunGunCharges = s.stunGunCharges ?? 2;

    if (s.wellState) {
      this.wellState = {
        ...s.wellState,
        alligatorFed: s.wellState.alligatorFed ?? false,
      };
      const well = this.mansion.outdoor.well;
      if (this.wellState.alligatorFed) {
        well.alligator.root.position.set(-0.26, 0.26, 0.24);
      }
      if (this.wellState.handleAttached) {
        well.crankHandleMesh.visible = true;
      }
      if (this.wellState.bucketRaised) {
        well.bucketGroup.position.y = 1.18;
        if (!this.wellState.keyCollected && !s.collectedWorldItems.includes('item_well_secret_key')) {
          this.mansion.spawnWellSecretKey();
        }
      }
    }

    if (s.motorcycleState) {
      const moto = this.mansion.outdoor.motorcycle;
      moto.repaired = s.motorcycleState.repaired;
      moto.fueled = s.motorcycleState.fueled;
      moto.fuelPct = s.motorcycleState.fuelPct;
      moto.headlightOn = s.motorcycleState.headlightOn;
      moto.setPositionAndYaw(
        s.motorcycleState.pos[0],
        s.motorcycleState.pos[1],
        s.motorcycleState.pos[2],
        s.motorcycleState.yaw
      );
      if (s.motorcycleState.outerGateOpen) {
        const og = this.mansion.outdoor.outerGate;
        og.isOpen = true;
        og.openProgress = 1;
        og.collider.active = false;
        og.padlockMesh.visible = false;
      }
    }

    if (s.completedMissionIds) {
      this.missionMgr = new MissionManager(s.completedMissionIds);
    }
    this.mainGateLocks = { ...s.mainGateLocks };
    this.discoveredClues = [...s.discoveredClues];
    if (s.roomSwitches) {
      this.roomSwitches = { ...this.roomSwitches, ...s.roomSwitches };
      for (const sw of this.mansion.wallSwitches) {
        const on = this.roomSwitches[sw.roomId] ?? true;
        sw.isOn = on;
        sw.leverMesh.rotation.x = on ? -0.45 : 0.45;
      }
    }

    this.hands.setHeldItem(this.inventory[this.selectedSlot], this.mansion.mats);

    for (const d of this.mansion.doors) {
      if (s.unlockedDoorIds.includes(d.id)) {
        d.lockedBy = null;
        if (d.lockMesh) d.lockMesh.visible = false;
      }
    }
    for (const dr of this.mansion.drawers) {
      if (s.openedDrawerIds.includes(dr.id)) {
        dr.lockedBy = null;
        dr.isOpen = true;
        dr.progress = 1;
      }
    }
    for (const w of this.mansion.worldItems) {
      if (s.collectedWorldItems.includes(w.uid)) {
        w.collected = true;
        w.mesh.visible = false;
      }
    }
    if (s.droppedItems) {
      for (const di of s.droppedItems) {
        const mesh = createItemMesh(di.id, this.mansion.mats);
        mesh.position.set(di.pos[0], di.pos[1], di.pos[2]);
        const hit = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, 0.35, 0.45),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        hit.position.y = 0.08;
        mesh.add(hit);
        this.scene.add(mesh);
        const uid = `drop_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        this.mansion.worldItems.push({ uid, itemId: di.id, mesh, interactMesh: hit, collected: false });
        hit.userData = { interactKind: 'item', uid };
        this.mansion.interactables.push(hit);
      }
    }
    if (s.movedProps) {
      for (const mp of s.movedProps) {
        const prop = this.mansion.movableProps.find((p) => p.id === mp.id);
        if (prop) {
          const dx = mp.pos[0] - prop.group.position.x;
          const dz = mp.pos[2] - prop.group.position.z;
          if (Math.hypot(dx, dz) > 0.1) {
            prop.group.position.set(mp.pos[0], mp.pos[1], mp.pos[2]);
            prop.collider.minX += dx;
            prop.collider.maxX += dx;
            prop.collider.minZ += dz;
            prop.collider.maxZ += dz;
            prop.movesDone = prop.maxMoves;
          }
        }
      }
    }
    if (s.secretPassageOpen) {
      this.secretPassageOpen = true;
      this.mansion.secretWallCollider.active = false;
      this.mansion.secretWallMesh.position.y = -6.8;
    }
    if (s.bookshelfOpen) {
      this.bookshelfOpen = true;
      this.mansion.bookshelf.isOpen = true;
      this.mansion.bookshelf.openProgress = 1;
      this.mansion.bookshelf.collider.active = false;
      this.mansion.bookshelf.pivot.rotation.y = -Math.PI * 0.56;
      this.mansion.bookshelf.leverBook.rotation.z = -0.32;
    }
    if (s.collectedEvidence) {
      this.collectedEvidence = [...s.collectedEvidence];
      for (const ev of this.mansion.evidenceItems) {
        if (this.collectedEvidence.includes(ev.id)) {
          ev.collected = true;
          ev.mesh.visible = false;
        }
      }
    }
    this.phoneCallsAnswered = s.phoneCallsAnswered ?? 0;
    this.visitedHospital = s.visitedHospital ?? false;
    this.visitedVillage = s.visitedVillage ?? false;
    if (s.carState) {
      const car = this.mansion.car;
      car.repaired = s.carState.repaired;
      car.batteryInstalled = s.carState.batteryInstalled;
      car.fueled = s.carState.fueled;
      car.fuelPct = s.carState.fuelPct;
      car.headlightOn = s.carState.headlightOn;
      car.setPositionAndYaw(s.carState.pos[0], s.carState.pos[1], s.carState.pos[2], s.carState.yaw);
    }
    if (s.boatState) {
      this.boatState = { ...s.boatState };
    }
    if (s.generatorState) {
      this.generatorState = { ...s.generatorState };
    }
    if (s.basementDrain) {
      this.basementDrain = {
        flooded: s.basementDrain.flooded,
        waterLevelPct: s.basementDrain.waterLevelPct,
        valveWheelAttached: s.basementDrain.valveWheelAttached,
        valvesAligned: [...s.basementDrain.valvesAligned] as [boolean, boolean, boolean],
        pumpRunning: s.basementDrain.pumpRunning,
      };
      const uSec = this.mansion.undergroundSec;
      uSec.waterMesh.visible = this.basementDrain.flooded;
      uSec.waterMesh.position.y = THREE.MathUtils.lerp(
        -3.88,
        -2.92,
        this.basementDrain.waterLevelPct / 100
      );
      uSec.drainValves[2].wheelMesh.visible = this.basementDrain.valveWheelAttached;
      uSec.drainValves.forEach((v, i) => {
        v.turned = this.basementDrain.valvesAligned[i];
        v.wheelMesh.rotation.z = v.turned ? Math.PI * 0.75 : 0;
      });
    }
    if (s.openedWindowStates) {
      for (const ws of s.openedWindowStates) {
        const w = this.mansion.windows.find((win) => win.id === ws.id);
        if (w) {
          w.isShutterOpen = ws.shutterOpen;
          w.shutterProgress = ws.shutterOpen ? 1 : 0;
          w.shutterL.rotation.y = w.shutterProgress * 2.15;
          w.shutterR.rotation.y = -w.shutterProgress * 2.15;
          w.glassBroken = ws.glassBroken;
          w.glassMesh.visible = !ws.glassBroken;
          w.isGrillOpen = ws.grillOpen;
          w.grillProgress = ws.grillOpen ? 1 : 0;
          w.grillGroup.rotation.y = -w.grillProgress * 1.65;
        }
      }
    }
    if (s.gateMechanismState) {
      const gms = s.gateMechanismState;
      this.gateMechanism = {
        gearInstalled: gms.gearInstalled,
        chainInstalled: gms.chainInstalled,
        pinInstalled: gms.pinInstalled,
        crankAttached: gms.crankAttached,
        leverPulled: gms.leverPulled,
        crankTurns: gms.crankTurns,
        maxCrankTurns: 3,
        boltsRetracted: gms.crankTurns,
        gateOpen: this.mansion.outdoor.outerGate.isOpen || gms.crankTurns >= 3,
        keyPadlockOpen: gms.keyPadlockOpen,
      };
      const og = this.mansion.outdoor.outerGate;
      og.mechGearMesh.visible = gms.gearInstalled;
      og.mechChainMesh.visible = gms.chainInstalled;
      og.mechPinMesh.visible = gms.pinInstalled;
      og.mechCrankGroup.visible = gms.crankAttached;
      og.mechLeverArm.rotation.z = gms.leverPulled ? -0.55 : 0.45;
      og.boltTop.position.x = gms.crankTurns >= 1 ? -0.95 : 0;
      og.boltMid.position.x = gms.crankTurns >= 2 ? -0.95 : 0;
      og.boltBot.position.x = gms.crankTurns >= 3 ? -0.95 : 0;
      if (gms.keyPadlockOpen) og.padlockMesh.visible = false;
      if (gms.crankTurns >= 3) {
        og.isOpen = true;
        og.openProgress = 1;
        og.collider.active = false;
        og.padlockMesh.visible = false;
      }
    }
    if (s.powerRestored) {
      this.fuseSwitches = [true, true, true];
      this.restorePower();
    }
    this.enemy.resetForNewNight(this.playerPos);
    this.showToast('Resumed your survival night inside Wada No. 13.');
  }

  public dispose() {
    this.destroyed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('mousemove', this.handleMouseMove);
    window.removeEventListener('mousedown', this.handleMouseDown);
    this.mirrorRT?.dispose();
    this.mirrorRT = null;
    if (this.epilogueFlashbackRig) {
      this.scene.remove(this.epilogueFlashbackRig.root);
      this.epilogueFlashbackRig.dispose();
      this.epilogueFlashbackRig = null;
    }
    this.epilogueWarmLights.forEach((l) => this.scene.remove(l));
    this.epilogueWarmLights = [];
    this.stunArcLine?.geometry.dispose();
    (this.stunArcLine?.material as THREE.Material | undefined)?.dispose();
    this.audio.dispose();
    this.hands.dispose();
    this.envFX.dispose();
    this.mansion.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
