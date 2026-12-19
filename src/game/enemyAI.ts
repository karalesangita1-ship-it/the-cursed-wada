import * as THREE from 'three';
import { WAYPOINTS, WaypointNode } from './mansionData';
import { DoorEntity, HideSpotEntity, WindowEntity } from './props';
import { createDecoyShadowMesh, createEnemyMesh, DecoyShadowRig, EnemyMeshRig } from './enemyMesh';
import { MaterialLibrary } from './materials';
import { DifficultyConfig, EnemyState, NIGHT_PROGRESSION } from './types';

const _dir = new THREE.Vector3();
const _toPlayer = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _horizDir = new THREE.Vector3();
const _doorCenter = new THREE.Vector3();
const _targetWpVec = new THREE.Vector3();

export type DeceptionEventKind = 'phantom_step' | 'whisper' | 'decoy';

export class EnemyAIController {
  public rig: EnemyMeshRig;
  public decoyRig: DecoyShadowRig;
  public position = new THREE.Vector3(7.2, 4.0, 6.5);
  public yaw = 0;
  public state: EnemyState = 'patrol';

  private path: WaypointNode[] = [];
  private pathIndex = 0;
  private stateTimer = 0;
  private stunTimer = 0;
  private stunDuration = 7.0;
  private motionlessTimer = 0;
  private motionlessCooldown = 9.0;
  private doorPeekTimer = 0;
  private pendingOpenDoor: DoorEntity | null = null;
  private investigatePos: THREE.Vector3 | null = null;
  private lastKnownPlayerPos: THREE.Vector3 | null = null;
  private inspectingHideSpot: HideSpotEntity | null = null;
  private hideInspectPhase: 'none' | 'approaching' | 'peeking' = 'none';
  private hideInspectTimer = 0;
  private checkedSpotId: string | null = null;

  private deceptionTimer = 15.0;
  private decoyTimer = 0;
  private decoyPos = new THREE.Vector3();

  private raycaster = new THREE.Raycaster();
  private wpMap = new Map<string, WaypointNode>();

  constructor(scene: THREE.Scene, mats?: MaterialLibrary) {
    this.rig = createEnemyMesh(mats);
    this.rig.root.position.copy(this.position);
    scene.add(this.rig.root);

    this.decoyRig = createDecoyShadowMesh();
    scene.add(this.decoyRig.root);

    WAYPOINTS.forEach((w) => this.wpMap.set(w.id, w));
    this.pickRandomPatrolPath();
  }

  public isInspectingHideSpot(): boolean {
    return this.hideInspectPhase === 'peeking' && this.inspectingHideSpot !== null;
  }

  public getInspectingSpot(): HideSpotEntity | null {
    return this.hideInspectPhase === 'peeking' ? this.inspectingHideSpot : null;
  }

  public getStunRemaining(): number {
    return this.state === 'stunned' ? Math.max(0, this.stunTimer) : 0;
  }

  public triggerStun(durationSec = 7.5): void {
    this.state = 'stunned';
    this.stunDuration = durationSec;
    this.stunTimer = durationSec;
    this.motionlessTimer = 0;
    this.doorPeekTimer = 0;
    this.pendingOpenDoor = null;
    this.inspectingHideSpot = null;
    this.hideInspectPhase = 'none';
    this.hideInspectTimer = 0;
    this.decoyTimer = 0;
    this.decoyRig.root.visible = false;
  }

  public resetForNewNight(playerPos: THREE.Vector3) {
    if (playerPos.y > 2.5) {
      this.position.set(-7.2, 0, 6.5);
    } else {
      this.position.set(7.2, 4.0, 6.5);
    }
    this.rig.root.position.copy(this.position);
    this.state = 'patrol';
    this.stunTimer = 0;
    this.motionlessTimer = 0;
    this.doorPeekTimer = 0;
    this.pendingOpenDoor = null;
    this.investigatePos = null;
    this.lastKnownPlayerPos = null;
    this.inspectingHideSpot = null;
    this.hideInspectPhase = 'none';
    this.hideInspectTimer = 0;
    this.checkedSpotId = null;
    this.decoyTimer = 0;
    this.decoyRig.root.visible = false;
    this.stateTimer = 0;
    this.pickRandomPatrolPath();
  }

  public alertSound(
    soundPos: THREE.Vector3,
    loudnessRadius: number,
    diff: DifficultyConfig,
    nightNumber = 1
  ) {
    if (this.state === 'stunned') return;
    const nightMod = NIGHT_PROGRESSION[Math.min(NIGHT_PROGRESSION.length - 1, Math.max(0, nightNumber - 1))];
    const dist = this.position.distanceTo(soundPos);
    const effectiveRadius = loudnessRadius * diff.hearingMultiplier * nightMod.hearingMul;
    if (dist <= effectiveRadius && this.state !== 'chase') {
      this.motionlessTimer = 0;
      this.doorPeekTimer = 0;
      this.pendingOpenDoor = null;
      this.investigatePos = soundPos.clone();
      this.inspectingHideSpot = null;
      this.checkedSpotId = null;
      this.state = 'investigate';
      this.stateTimer = diff.searchDuration * nightMod.searchAggressionMul;
      this.buildPathTo(soundPos);
    }
  }

  private isIndoorWaypoint(w: WaypointNode): boolean {
    return !w.id.startsWith('out_') && w.id !== 'f1_balcony_out';
  }

  private isPlayerOutdoors(pos: THREE.Vector3): boolean {
    if (pos.y < -0.5) return false;
    if (pos.z > 12.0 || pos.z < -12.0 || pos.x < -12.0) return true;
    if (pos.x > 12.0) {
      return !(pos.x <= 16.3 && pos.z >= -11.9 && pos.z <= -5.1);
    }
    return false;
  }

  private nearestWaypoint(pos: THREE.Vector3): WaypointNode {
    const indoor = WAYPOINTS.filter((w) => this.isIndoorWaypoint(w));
    let best = indoor[0] || WAYPOINTS[0];
    let bestDist = Infinity;
    for (const w of indoor) {
      const dy = Math.abs(w.y - pos.y) * 3.5;
      const d = Math.hypot(w.x - pos.x, w.z - pos.z) + dy;
      if (d < bestDist) {
        bestDist = d;
        best = w;
      }
    }
    return best;
  }

  private isWindowPassable(windowId: string, windows?: WindowEntity[]): boolean {
    if (!windows) return false;
    const w = windows.find((win) => win.id === windowId);
    if (!w) return false;
    return w.isShutterOpen && w.glassBroken && (!w.canClimb || w.isGrillOpen);
  }

  private buildPathTo(
    target: THREE.Vector3,
    doors?: DoorEntity[],
    secretWallOpen = false,
    bookshelfOpen = false,
    windows?: WindowEntity[]
  ) {
    const start = this.nearestWaypoint(this.position);
    const goal = this.nearestWaypoint(target);
    if (start.id === goal.id) {
      this.path = [goal];
      this.pathIndex = 0;
      return;
    }

    const doorMap = new Map<string, DoorEntity>();
    if (doors) doors.forEach((d) => doorMap.set(d.id, d));

    const openSet = new Set<string>([start.id]);
    const cameFrom = new Map<string, string>();
    const gScore = new Map<string, number>([[start.id, 0]]);
    const fScore = new Map<string, number>([
      [start.id, Math.hypot(goal.x - start.x, goal.y - start.y, goal.z - start.z)],
    ]);

    while (openSet.size > 0) {
      let currentId = '';
      let lowest = Infinity;
      for (const id of openSet) {
        const sc = fScore.get(id) ?? Infinity;
        if (sc < lowest) {
          lowest = sc;
          currentId = id;
        }
      }

      if (currentId === goal.id) {
        const totalPath: WaypointNode[] = [];
        let cur: string | undefined = currentId;
        while (cur) {
          const node = this.wpMap.get(cur);
          if (node) totalPath.unshift(node);
          cur = cameFrom.get(cur);
        }
        this.path = totalPath;
        this.pathIndex = 0;
        return;
      }

      openSet.delete(currentId);
      const current = this.wpMap.get(currentId)!;

      for (const nid of current.neighbors) {
        const neighbor = this.wpMap.get(nid);
        if (!neighbor || !this.isIndoorWaypoint(neighbor)) continue;

        if (neighbor.doorId === 'secret_wall' && !secretWallOpen) continue;
        if (neighbor.doorId === 'bookshelf_door' && !bookshelfOpen) continue;
        if (neighbor.doorId && doors) {
          const door = doorMap.get(neighbor.doorId);
          if (door && door.lockedBy !== null) continue;
        }
        if (neighbor.windowId && !this.isWindowPassable(neighbor.windowId, windows)) continue;

        const tentativeG =
          (gScore.get(currentId) ?? Infinity) +
          Math.hypot(neighbor.x - current.x, neighbor.y - current.y, neighbor.z - current.z);

        if (tentativeG < (gScore.get(nid) ?? Infinity)) {
          cameFrom.set(nid, currentId);
          gScore.set(nid, tentativeG);
          fScore.set(
            nid,
            tentativeG + Math.hypot(goal.x - neighbor.x, goal.y - neighbor.y, goal.z - neighbor.z)
          );
          openSet.add(nid);
        }
      }
    }

    this.pickRandomPatrolPath(doors, secretWallOpen, bookshelfOpen, windows);
  }

  private pickRandomPatrolPath(
    doors?: DoorEntity[],
    secretWallOpen = false,
    bookshelfOpen = false,
    windows?: WindowEntity[]
  ) {
    const candidates = WAYPOINTS.filter((w) => {
      if (!this.isIndoorWaypoint(w)) return false;
      if (w.doorId === 'secret_wall' && !secretWallOpen) return false;
      if (w.doorId === 'bookshelf_door' && !bookshelfOpen) return false;
      if (w.windowId && !this.isWindowPassable(w.windowId, windows)) return false;
      if (!w.doorId || !doors) return true;
      const d = doors.find((dr) => dr.id === w.doorId);
      return !d || d.lockedBy === null;
    });
    const pick = candidates[Math.floor(Math.random() * candidates.length)] || WAYPOINTS[0];
    this.buildPathTo(_targetWpVec.set(pick.x, pick.y, pick.z), doors, secretWallOpen, bookshelfOpen, windows);
  }

  private canSeePlayer(
    playerPos: THREE.Vector3,
    isPlayerHidden: boolean,
    flashlightOn: boolean,
    diff: DifficultyConfig,
    wallMeshes: THREE.Object3D[]
  ): boolean {
    if (isPlayerHidden) return false;

    const eyePos = _rayOrigin.set(this.position.x, this.position.y + 1.82, this.position.z);
    const targetPos = _toPlayer.set(playerPos.x, playerPos.y + 1.2, playerPos.z);
    const dist = eyePos.distanceTo(targetPos);

    const effectiveRange = flashlightOn ? diff.visionRange * 1.25 : diff.visionRange;
    if (dist > effectiveRange) return false;

    _dir.subVectors(targetPos, eyePos).normalize();
    _forward.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)).normalize();

    _horizDir.set(_dir.x, 0, _dir.z).normalize();
    const angleDeg = THREE.MathUtils.radToDeg(
      Math.acos(THREE.MathUtils.clamp(_forward.dot(_horizDir), -1, 1))
    );

    if (dist > 2.5 && angleDeg > diff.visionFovDeg * 0.5) {
      return false;
    }

    this.raycaster.set(eyePos, _dir);
    this.raycaster.far = dist;
    const hits = this.raycaster.intersectObjects(wallMeshes, false);
    if (hits.length > 0 && hits[0].distance < dist - 0.3) {
      return false;
    }

    return true;
  }

  private findNearbyHideSpotOnFloor(hideSpots: HideSpotEntity[]): HideSpotEntity | null {
    let best: HideSpotEntity | null = null;
    let bestD = 7.5;
    for (const h of hideSpots) {
      if (this.isPlayerOutdoors(h.hidePos)) continue;
      if (Math.abs(h.hidePos.y - this.position.y) > 1.8) continue;
      const d = Math.hypot(h.exitPos.x - this.position.x, h.exitPos.z - this.position.z);
      if (d < bestD) {
        bestD = d;
        best = h;
      }
    }
    return best;
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    playerYaw: number,
    isPlayerHidden: boolean,
    sawPlayerEnterHide: boolean,
    flashlightOn: boolean,
    diff: DifficultyConfig,
    doors: DoorEntity[],
    hideSpots: HideSpotEntity[],
    wallMeshes: THREE.Object3D[],
    secretWallOpen: boolean,
    onOpenDoor: (door: DoorEntity) => void,
    onChaseStart: () => void,
    onEnemyStep: (dist: number, pan: number, chasing: boolean) => void,
    nightNumber = 1,
    playerExhausted = false,
    onDeception?: (kind: DeceptionEventKind, pan: number, dist: number) => void,
    bookshelfOpen = false,
    windows?: WindowEntity[]
  ): { caughtPlayer: boolean; dangerLevel: number; hideInspectingWarning: boolean } {
    const nightMod = NIGHT_PROGRESSION[Math.min(NIGHT_PROGRESSION.length - 1, Math.max(0, nightNumber - 1))];
    const effectiveHideCheck = THREE.MathUtils.clamp(diff.hideCheckChance + nightMod.hideCheckBonus, 0.05, 0.96);
    const effectiveWalk = diff.enemyWalkSpeed * nightMod.walkSpeedMul;
    const effectiveChase = diff.enemyChaseSpeed * nightMod.chaseSpeedMul;
    const effectiveSearchDur = diff.searchDuration * nightMod.searchAggressionMul;

    const distToPlayer = this.position.distanceTo(playerPos);
    const sameFloor = Math.abs(this.position.y - playerPos.y) < 2.2;

    // Update spectral decoy visibility / flashlight banishment
    if (this.decoyTimer > 0) {
      this.decoyTimer -= dt;
      const distToDecoy = this.decoyPos.distanceTo(playerPos);
      _toPlayer.subVectors(this.decoyPos, playerPos);
      _toPlayer.y = 0;
      const len = _toPlayer.length();
      if (len > 0.01) _toPlayer.divideScalar(len);
      _forward.set(-Math.sin(playerYaw), 0, -Math.cos(playerYaw));
      const directBeamHit = flashlightOn && _forward.dot(_toPlayer) > 0.94 && distToDecoy < 18;
      if (distToDecoy < 4.4 || directBeamHit || this.state === 'chase' || this.state === 'stunned') {
        this.decoyTimer = Math.min(this.decoyTimer, 0.18);
      }
      if (this.decoyTimer <= 0) {
        this.decoyRig.root.visible = false;
      } else {
        this.decoyRig.root.visible = true;
        this.decoyRig.root.position.copy(this.decoyPos);
        this.decoyRig.root.rotation.y = Math.atan2(
          playerPos.x - this.decoyPos.x,
          playerPos.z - this.decoyPos.z
        );
        this.decoyRig.update(dt, Math.min(1, this.decoyTimer * 2.2));
      }
    }

    // Handle stunned state & recovery
    if (this.state === 'stunned') {
      this.stunTimer -= dt;
      const stunProgress = 1 - THREE.MathUtils.clamp(this.stunTimer / this.stunDuration, 0, 1);
      this.rig.root.position.copy(this.position);
      this.rig.root.rotation.y = this.yaw;
      this.rig.updateAnimation(dt, 0, false, false, { stunned: true, stunProgress });

      if (this.stunTimer <= 0) {
        this.state = 'search';
        this.stateTimer = 3.8;
        this.lastKnownPlayerPos = null;
        this.pickRandomPatrolPath(doors, secretWallOpen, bookshelfOpen, windows);
      }

      const dangerLevel = sameFloor ? THREE.MathUtils.clamp(0.35 - distToPlayer / 24, 0, 0.35) : 0.05;
      return { caughtPlayer: false, dangerLevel, hideInspectingWarning: false };
    }

    // Ghost Deception AI Scheduler (only when not directly chasing or stunned)
    if (this.state !== 'chase' && !isPlayerHidden) {
      this.deceptionTimer -= dt;
      if (this.deceptionTimer <= 0 && distToPlayer > 5.0) {
        this.deceptionTimer = Math.max(10, 21 - nightNumber * 1.6) + Math.random() * 9;
        const roll = Math.random();
        if (roll < 0.38) {
          // Phantom footsteps behind / flanking player
          const pan = (Math.random() - 0.5) * 1.4;
          onDeception?.('phantom_step', pan, 5.2 + Math.random() * 3.5);
        } else if (roll < 0.72) {
          // Directional whisper lure to left or right
          const pan = Math.random() < 0.5 ? -0.82 : 0.82;
          onDeception?.('whisper', pan, 6.0);
        } else if (this.decoyTimer <= 0) {
          // Spectral shadow decoy 10-14m ahead off-center
          const ang = playerYaw + Math.PI + (Math.random() < 0.5 ? 0.32 : -0.32);
          const dist = 10.5 + Math.random() * 3.5;
          this.decoyPos.set(
            playerPos.x + Math.sin(ang) * dist,
            playerPos.y,
            playerPos.z + Math.cos(ang) * dist
          );
          this.decoyTimer = 2.6;
          onDeception?.('decoy', 0, dist);
        }
      }
    }

    const sees = this.canSeePlayer(playerPos, isPlayerHidden, flashlightOn, diff, wallMeshes);
    const prevState = this.state;

    if (sees || (isPlayerHidden && sawPlayerEnterHide && distToPlayer < 9)) {
      this.state = 'chase';
      this.motionlessTimer = 0;
      this.doorPeekTimer = 0;
      this.pendingOpenDoor = null;
      this.lastKnownPlayerPos = playerPos.clone();
      this.inspectingHideSpot = null;
      this.hideInspectPhase = 'none';
      this.hideInspectTimer = 0;
      this.checkedSpotId = null;
      this.stateTimer = effectiveSearchDur;
      if (prevState !== 'chase') {
        onChaseStart();
      }
    } else if (this.state === 'chase') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = 'search';
        this.stateTimer = effectiveSearchDur * 0.9;
        this.checkedSpotId = null;
        if (Math.random() < effectiveHideCheck) {
          this.inspectingHideSpot = this.findNearbyHideSpotOnFloor(hideSpots);
          this.hideInspectPhase = this.inspectingHideSpot ? 'approaching' : 'none';
        }
      }
    } else if (this.state === 'investigate') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = 'search';
        this.stateTimer = 4.5 * nightMod.searchAggressionMul;
        this.checkedSpotId = null;
        if (Math.random() < effectiveHideCheck) {
          this.inspectingHideSpot = this.findNearbyHideSpotOnFloor(hideSpots);
          this.hideInspectPhase = this.inspectingHideSpot ? 'approaching' : 'none';
        }
      }
    } else if (this.state === 'search') {
      // Hold off dropping out of search while actively peeking inside a wardrobe/bed
      if (this.hideInspectPhase !== 'peeking') {
        this.stateTimer -= dt;
      }
      if (this.stateTimer <= 0 && this.hideInspectPhase !== 'peeking') {
        this.state = 'patrol';
        this.inspectingHideSpot = null;
        this.hideInspectPhase = 'none';
        this.hideInspectTimer = 0;
        this.checkedSpotId = null;
        this.pickRandomPatrolPath(doors, secretWallOpen, bookshelfOpen, windows);
      }
    }

    // Occasional eerie motionless silhouette pause in corridors/courtyard while patrolling
    if (this.state === 'patrol' && this.motionlessTimer <= 0 && this.doorPeekTimer <= 0) {
      this.motionlessCooldown -= dt;
      if (this.motionlessCooldown <= 0 && distToPlayer > 5.0 && distToPlayer < 24.0) {
        this.motionlessTimer = 2.4 + Math.random() * 1.4;
        this.motionlessCooldown = 14 + Math.random() * 10;
        // Turn head/body slowly toward corridor axis or player
        this.yaw = Math.atan2(playerPos.x - this.position.x, playerPos.z - this.position.z);
      }
    }

    let moveSpeed = effectiveWalk;
    let targetPoint: THREE.Vector3 | null = null;
    let isMotionless = false;
    let isDoorPeeking = false;
    let hideInspectingWarning = false;

    if (this.motionlessTimer > 0) {
      this.motionlessTimer -= dt;
      isMotionless = true;
      moveSpeed = 0;
    } else if (this.doorPeekTimer > 0) {
      this.doorPeekTimer -= dt;
      isDoorPeeking = true;
      moveSpeed = 0;
      if (this.doorPeekTimer <= 0 && this.pendingOpenDoor) {
        onOpenDoor(this.pendingOpenDoor);
        this.pendingOpenDoor = null;
      }
    } else if (this.state === 'search' && this.inspectingHideSpot && this.hideInspectPhase === 'peeking') {
      // Advanced Hiding-Spot Investigation: linger menacingly, peek door ajar, listen for flashlight/heavy breathing
      moveSpeed = 0;
      isDoorPeeking = true;
      const dx = this.inspectingHideSpot.hidePos.x - this.position.x;
      const dz = this.inspectingHideSpot.hidePos.z - this.position.z;
      this.yaw = Math.atan2(dx, dz);
      hideInspectingWarning = distToPlayer < 5.5 && isPlayerHidden;

      this.hideInspectTimer -= dt;
      if (this.hideInspectTimer <= 0) {
        const playerNearSpot = distToPlayer < 2.85;
        const detectProb = THREE.MathUtils.clamp(
          effectiveHideCheck + (playerExhausted ? 0.35 : 0),
          0.08,
          0.98
        );
        if (
          isPlayerHidden &&
          playerNearSpot &&
          (flashlightOn || playerExhausted || Math.random() < detectProb)
        ) {
          this.state = 'chase';
          this.lastKnownPlayerPos = playerPos.clone();
          this.inspectingHideSpot = null;
          this.hideInspectPhase = 'none';
          this.stateTimer = effectiveSearchDur;
          onChaseStart();
        } else {
          this.checkedSpotId = this.inspectingHideSpot.id;
          this.inspectingHideSpot = null;
          this.hideInspectPhase = 'none';
          this.state = 'patrol';
          this.pickRandomPatrolPath(doors, secretWallOpen, bookshelfOpen, windows);
        }
      }
    } else if (this.state === 'chase') {
      moveSpeed = effectiveChase;
      const playerOutdoors = this.isPlayerOutdoors(playerPos);
      if (sees && !playerOutdoors) {
        if (Math.abs(playerPos.y - this.position.y) < 1.2) {
          targetPoint = playerPos;
        } else {
          this.buildPathTo(playerPos, doors, secretWallOpen, bookshelfOpen, windows);
        }
      } else if (sees && playerOutdoors) {
        if (this.path.length === 0 || this.pathIndex >= this.path.length) {
          this.buildPathTo(playerPos, doors, secretWallOpen, bookshelfOpen, windows);
        }
      } else if (this.lastKnownPlayerPos) {
        if (this.path.length === 0 || this.pathIndex >= this.path.length) {
          this.buildPathTo(this.lastKnownPlayerPos, doors, secretWallOpen, bookshelfOpen, windows);
        }
      }
    } else if (this.state === 'investigate' && this.investigatePos) {
      moveSpeed = effectiveWalk * 1.22;
      if (this.path.length === 0 || this.pathIndex >= this.path.length) {
        this.buildPathTo(this.investigatePos, doors, secretWallOpen, bookshelfOpen, windows);
      }
    } else if (this.state === 'search' && this.inspectingHideSpot) {
      moveSpeed = effectiveWalk * 0.98;
      targetPoint = this.inspectingHideSpot.exitPos;
    } else if (this.state === 'patrol') {
      if (this.path.length === 0 || this.pathIndex >= this.path.length) {
        this.pickRandomPatrolPath(doors, secretWallOpen, bookshelfOpen, windows);
      }
    }

    if (!isMotionless && !isDoorPeeking && !targetPoint && this.pathIndex < this.path.length) {
      const wp = this.path[this.pathIndex];
      const doorBlocked =
        (wp.doorId === 'secret_wall' && !secretWallOpen) ||
        (wp.doorId === 'bookshelf_door' && !bookshelfOpen) ||
        (wp.windowId && !this.isWindowPassable(wp.windowId, windows)) ||
        (wp.doorId && doors.some((dr) => dr.id === wp.doorId && dr.lockedBy !== null));
      if (doorBlocked) {
        this.pickRandomPatrolPath(doors, secretWallOpen, bookshelfOpen, windows);
      } else {
        targetPoint = _targetWpVec.set(wp.x, wp.y, wp.z);
        if (this.position.distanceTo(targetPoint) < 0.45) {
          this.pathIndex++;
          if (this.pathIndex >= this.path.length && this.state === 'investigate') {
            this.state = 'search';
            this.stateTimer = 4.2 * nightMod.searchAggressionMul;
            if (Math.random() < effectiveHideCheck) {
              this.inspectingHideSpot = this.findNearbyHideSpotOnFloor(hideSpots);
              this.hideInspectPhase = this.inspectingHideSpot ? 'approaching' : 'none';
            }
          }
        }
      }
    }

    let actualSpeed = 0;
    if (
      !isMotionless &&
      !isDoorPeeking &&
      targetPoint &&
      (this.state !== 'search' || this.inspectingHideSpot !== null)
    ) {
      _dir.subVectors(targetPoint, this.position);
      const dist = _dir.length();
      if (dist > 0.35) {
        _dir.normalize();
        const step = Math.min(dist, moveSpeed * dt);
        this.position.addScaledVector(_dir, step);
        actualSpeed = moveSpeed;

        const targetYaw = Math.atan2(_dir.x, _dir.z);
        let diffYaw = targetYaw - this.yaw;
        while (diffYaw > Math.PI) diffYaw -= Math.PI * 2;
        while (diffYaw < -Math.PI) diffYaw += Math.PI * 2;
        this.yaw += diffYaw * Math.min(1, dt * 8);
      } else if (this.inspectingHideSpot && this.checkedSpotId !== this.inspectingHideSpot.id) {
        // Reached the hiding spot -> begin tense peeking/listening phase
        this.hideInspectPhase = 'peeking';
        this.hideInspectTimer = 1.95;
      }
    }

    // Check unlocked interior doors in front of The Widow (never open exterior exit doors!)
    if (!this.pendingOpenDoor) {
      for (const d of doors) {
        if (d.id === 'courtyard_door' || d.id === 'door_balcony') continue;
        if (!d.isOpen && d.lockedBy === null) {
          _doorCenter.set(
            (d.collider.minX + d.collider.maxX) / 2,
            d.collider.minY,
            (d.collider.minZ + d.collider.maxZ) / 2
          );
          if (this.position.distanceTo(_doorCenter) < 1.35) {
            if (this.state === 'chase') {
              onOpenDoor(d);
            } else {
              this.pendingOpenDoor = d;
              this.doorPeekTimer = 0.75;
            }
            break;
          }
        }
      }
    }

    // Hard indoor boundary clamp so The Widow can never step outside the Wada walls
    if (this.position.y > -1.0) {
      this.position.z = THREE.MathUtils.clamp(this.position.z, -11.45, 11.45);
      const inStudyVaultBand = this.position.z >= -11.6 && this.position.z <= -5.4 && this.position.x > 11.45;
      const maxX = inStudyVaultBand ? 15.55 : 11.45;
      this.position.x = THREE.MathUtils.clamp(this.position.x, -11.45, maxX);
      if (this.isPlayerOutdoors(playerPos) && this.state === 'chase') {
        // Stare threateningly at the player outdoors from inside the nearest doorway/window
        this.yaw = Math.atan2(playerPos.x - this.position.x, playerPos.z - this.position.z);
      }
    }

    this.rig.root.position.copy(this.position);
    this.rig.root.rotation.y = this.yaw;
    this.rig.updateAnimation(dt, actualSpeed, this.state === 'chase', this.state === 'search', {
      motionless: isMotionless,
      doorPeek: isDoorPeeking,
    });

    if (actualSpeed > 0.2) {
      const dx = this.position.x - playerPos.x;
      const dz = this.position.z - playerPos.z;
      const rightX = Math.cos(playerYaw);
      const rightZ = -Math.sin(playerYaw);
      const pan = (dx * rightX + dz * rightZ) / Math.max(1, distToPlayer);
      onEnemyStep(distToPlayer, pan, this.state === 'chase');
    }

    const dangerLevel = sameFloor
      ? THREE.MathUtils.clamp(1 - (distToPlayer - 1.5) / 14, 0, 1)
      : THREE.MathUtils.clamp(1 - distToPlayer / 18, 0, 0.45);

    const exposedWhileHiding = isPlayerHidden && (sawPlayerEnterHide || this.state === 'chase');
    const caughtDist = isPlayerHidden && !exposedWhileHiding ? 0 : 1.18;
    const caughtPlayer = distToPlayer < caughtDist && Math.abs(this.position.y - playerPos.y) < 1.4;

    return { caughtPlayer, dangerLevel, hideInspectingWarning };
  }
}
