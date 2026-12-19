import * as THREE from 'three';
import { MaterialLibrary } from './materials';
import { createItemMesh, createStunGunMesh } from './props';
import { ItemId } from './types';

export type HandActionType = 'grab' | 'door' | 'use' | 'stun_fire';

export function createWorldFlashlightMesh(mats: MaterialLibrary): THREE.Group {
  const torch = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.02, 0.17, 12), mats.rustedIron);
  body.rotation.x = Math.PI / 2;
  body.castShadow = true;
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.024, 0.045, 12), mats.tarnishedBrass);
  head.rotation.x = Math.PI / 2;
  head.position.z = -0.095;
  head.castShadow = true;
  const lens = new THREE.Mesh(
    new THREE.CircleGeometry(0.028, 12),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: 1.6 })
  );
  lens.rotation.y = Math.PI;
  lens.position.z = -0.119;
  torch.add(body, head, lens);
  return torch;
}

export class PlayerHandsRig {
  public root = new THREE.Group();
  private leftArm = new THREE.Group();
  private rightArm = new THREE.Group();
  private rightFingers: THREE.Mesh[] = [];
  private torchGroup!: THREE.Group;
  private torchDropped = false;
  private heldItemHolder = new THREE.Group();
  private currentHeldId: ItemId | null = null;
  private heldItemCache = new Map<ItemId, THREE.Group>();

  private actionType: HandActionType | null = null;
  private actionTimer = 0;
  private actionDuration = 0.42;
  private walkPhase = 0;
  private landDip = 0;

  private skinMat: THREE.MeshStandardMaterial;
  private sleeveMat: THREE.MeshStandardMaterial;

  constructor(mats: MaterialLibrary) {
    this.skinMat = new THREE.MeshStandardMaterial({
      color: 0xa67c5e,
      roughness: 0.72,
      metalness: 0.03,
    });
    this.sleeveMat = new THREE.MeshStandardMaterial({
      color: 0x1e2024,
      roughness: 0.9,
      metalness: 0.04,
    });

    this.buildLeftArm(mats);
    this.buildRightArm();

    this.root.add(this.leftArm, this.rightArm);
  }

  private buildArmBase(side: -1 | 1): { arm: THREE.Group; handPivot: THREE.Group; fingers: THREE.Mesh[] } {
    const arm = new THREE.Group();
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.046, 0.34, 10), this.sleeveMat);
    forearm.rotation.x = Math.PI / 2;
    forearm.position.set(0, 0, 0.14);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.04, 10), this.sleeveMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, 0, -0.02);

    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.033, 0.06, 10), this.skinMat);
    wrist.rotation.x = Math.PI / 2;
    wrist.position.set(0, 0, -0.055);

    const handPivot = new THREE.Group();
    handPivot.position.set(0, 0, -0.09);

    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.026, 0.085), this.skinMat);
    palm.position.set(0, 0, -0.042);
    handPivot.add(palm);

    const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.01, 0.048, 7), this.skinMat);
    thumb.rotation.x = Math.PI / 2.6;
    thumb.rotation.z = side * -0.55;
    thumb.position.set(side * -0.036, 0.008, -0.032);
    handPivot.add(thumb);

    const fingers: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.0068, 0.008, 0.052, 7), this.skinMat);
      f.rotation.x = Math.PI / 2.3;
      f.position.set(-0.022 + i * 0.015, -0.006, -0.098);
      handPivot.add(f);
      fingers.push(f);
    }

    arm.add(forearm, cuff, wrist, handPivot);
    return { arm, handPivot, fingers };
  }

  private buildLeftArm(mats: MaterialLibrary) {
    const { arm, handPivot, fingers } = this.buildArmBase(-1);
    this.leftArm = arm;
    this.leftArm.position.set(-0.26, -0.22, -0.26);

    fingers.forEach((f) => {
      f.rotation.x = Math.PI * 0.82;
      f.position.y = 0.01;
      f.position.z = -0.075;
    });

    const torch = createWorldFlashlightMesh(mats);
    torch.position.set(0.008, 0.018, -0.065);
    this.torchGroup = torch;
    handPivot.add(torch);
  }

  public setTorchDropped(dropped: boolean) {
    this.torchDropped = dropped;
    if (this.torchGroup) {
      this.torchGroup.visible = !dropped;
    }
  }

  private buildRightArm() {
    const { arm, handPivot, fingers } = this.buildArmBase(1);
    this.rightArm = arm;
    this.rightFingers = fingers;
    this.rightArm.position.set(0.28, -0.25, -0.24);

    this.heldItemHolder.position.set(-0.01, 0.025, -0.07);
    this.heldItemHolder.scale.setScalar(0.55);
    handPivot.add(this.heldItemHolder);
  }

  public setHeldItem(itemId: ItemId | null, mats: MaterialLibrary) {
    if (this.currentHeldId === itemId) return;
    this.currentHeldId = itemId;

    while (this.heldItemHolder.children.length > 0) {
      this.heldItemHolder.remove(this.heldItemHolder.children[0]);
    }
    if (!itemId) return;

    if (itemId === 'stun_gun') {
      this.heldItemHolder.position.set(-0.008, 0.01, -0.06);
      this.heldItemHolder.scale.setScalar(0.95);
    } else {
      this.heldItemHolder.position.set(-0.01, 0.025, -0.07);
      this.heldItemHolder.scale.setScalar(0.55);
    }

    let preview = this.heldItemCache.get(itemId);
    if (!preview) {
      preview = itemId === 'stun_gun' ? createStunGunMesh(mats) : createItemMesh(itemId, mats);
      preview.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) o.castShadow = false;
      });
      this.heldItemCache.set(itemId, preview);
    }
    this.heldItemHolder.add(preview);
  }

  public triggerAction(kind: HandActionType) {
    this.actionType = kind;
    this.actionTimer = 0;
    this.actionDuration = kind === 'door' ? 0.46 : kind === 'stun_fire' ? 0.28 : 0.36;
  }

  public triggerLandingImpact(strength = 1) {
    this.landDip = Math.min(0.14, strength * 0.09);
  }

  public update(
    dt: number,
    elapsed: number,
    moveSpeed: number,
    crouching: boolean,
    running: boolean,
    flashlightOn: boolean,
    hiding: boolean,
    injured: boolean,
    aimingStunGun = false,
    ridingMotorcycle = false
  ) {
    this.root.visible = !hiding && !ridingMotorcycle;
    if (hiding || ridingMotorcycle) return;

    this.landDip = THREE.MathUtils.damp(this.landDip, 0, 10, dt);

    if (moveSpeed > 0.2) {
      this.walkPhase += dt * (running ? 13 : crouching ? 5.5 : 8.5);
    }

    const swingAmp = moveSpeed > 0.2 ? (running ? 0.032 : crouching ? 0.01 : 0.018) : 0.003;
    const bobX = Math.cos(this.walkPhase * 0.5) * swingAmp * (aimingStunGun ? 0.3 : 1);
    const bobY = Math.sin(this.walkPhase) * swingAmp * (aimingStunGun ? 0.3 : 1);
    const breathY = Math.sin(elapsed * (injured ? 4.4 : 2.1)) * (injured ? 0.008 : 0.004);

    // Left Arm (Flashlight hand)
    const targetLeftY = (this.torchDropped ? -0.38 : flashlightOn ? -0.21 : -0.3) - this.landDip + bobY + breathY;
    const targetLeftPitch = this.torchDropped ? -0.45 : flashlightOn ? 0.04 : -0.28;
    this.leftArm.position.x = THREE.MathUtils.damp(this.leftArm.position.x, -0.26 + bobX, 12, dt);
    this.leftArm.position.y = THREE.MathUtils.damp(this.leftArm.position.y, targetLeftY, 12, dt);
    this.leftArm.rotation.x = THREE.MathUtils.damp(this.leftArm.rotation.x, targetLeftPitch, 12, dt);

    // Right Arm (Interaction, Held Item, or Stun Gun Aim)
    let actionZ = 0;
    let actionY = 0;
    let actionPitch = 0;
    let fingerCurl = this.currentHeldId ? 0.78 : 0.35;

    if (this.actionType) {
      this.actionTimer += dt;
      const t = Math.min(1, this.actionTimer / this.actionDuration);
      const wave = Math.sin(t * Math.PI);
      if (this.actionType === 'stun_fire') {
        actionZ = 0.065 * wave; // sharp electrical recoil kickback
        actionY = 0.025 * wave;
        actionPitch = 0.14 * wave;
      } else {
        actionZ = -0.18 * wave;
        actionY = 0.08 * wave;
        actionPitch = this.actionType === 'door' ? -0.35 * wave : -0.22 * wave;
        fingerCurl = 0.35 + 0.55 * wave;
      }
      if (t >= 1) {
        this.actionType = null;
      }
    }

    const stunEquipped = this.currentHeldId === 'stun_gun';
    const targetRightX = aimingStunGun && stunEquipped ? 0.14 - bobX : 0.28 - bobX;
    const targetRightY =
      (aimingStunGun && stunEquipped ? -0.145 : stunEquipped ? -0.2 : this.currentHeldId ? -0.22 : -0.27) -
      this.landDip -
      bobY +
      breathY +
      actionY;
    const targetRightZ = (aimingStunGun && stunEquipped ? -0.3 : -0.24) + actionZ;

    this.rightArm.position.x = THREE.MathUtils.damp(this.rightArm.position.x, targetRightX, 16, dt);
    this.rightArm.position.y = THREE.MathUtils.damp(this.rightArm.position.y, targetRightY, 16, dt);
    this.rightArm.position.z = THREE.MathUtils.damp(this.rightArm.position.z, targetRightZ, 18, dt);
    this.rightArm.rotation.x = THREE.MathUtils.damp(
      this.rightArm.rotation.x,
      (running && !aimingStunGun ? 0.14 : 0) + actionPitch,
      16,
      dt
    );
    this.rightArm.rotation.y = THREE.MathUtils.damp(
      this.rightArm.rotation.y,
      aimingStunGun && stunEquipped ? 0.08 : 0,
      16,
      dt
    );

    this.rightFingers.forEach((f) => {
      f.rotation.x = Math.PI * (0.35 + fingerCurl * 0.5);
    });
  }

  public dispose() {
    this.skinMat.dispose();
    this.sleeveMat.dispose();
  }
}
