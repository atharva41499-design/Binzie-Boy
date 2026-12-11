import * as THREE from 'three';
import {
  buildArticulatedArm,
  buildArticulatedLeg,
  buildHumanHead,
  buildHumanTorso,
} from './CharacterArt';
import { DizzyStarsEffect } from './DizzyStarsEffect';

export type NeighborMode = 'inside_idle' | 'answering_door' | 'annoyed_chase' | 'shaken' | 'complaining_at_404';

export interface NeighborConfig {
  id: 'Neighbor 402' | 'Neighbor 401';
  homePos: THREE.Vector3;
  thresholdPos: THREE.Vector3;
  corridorWayPos: THREE.Vector3;
  returnDoorPos: THREE.Vector3;
  door404ComplaintPos?: THREE.Vector3;
  chaseBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  doorIsSouthSide: boolean; // true = inside is +Z (402 at z > 4.4); false = inside is -Z (401 at z < -2.6)
  idleYaw: number;
  shirtColor: number;
  sashColor: number;
  pantsColor: number;
  hairColor: number;
  femaleHair?: boolean;
  hasMustache?: boolean;
  hasGlasses?: boolean;
}

const DEFAULT_402_CONFIG: NeighborConfig = {
  id: 'Neighbor 402',
  homePos: new THREE.Vector3(-5.35, 0, 6.2),
  thresholdPos: new THREE.Vector3(-5.4, 0, 5.15),
  corridorWayPos: new THREE.Vector3(-5.4, 0, 3.85),
  returnDoorPos: new THREE.Vector3(-5.4, 0, 4.95),
  door404ComplaintPos: new THREE.Vector3(-3.72, 0, 1.65),
  chaseBounds: { minX: -8.2, maxX: 0.85, minZ: 4.9, maxZ: 11.0 },
  doorIsSouthSide: true,
  idleYaw: Math.PI,
  shirtColor: 0x73262e,
  sashColor: 0x451419,
  pantsColor: 0xd9d2c5,
  hairColor: 0xd4d2cf,
  femaleHair: false,
  hasMustache: true,
  hasGlasses: true,
};

const _nDir = new THREE.Vector3();
const _nPrev = new THREE.Vector3();
const _nStep = new THREE.Vector3();
const _nLook = new THREE.Vector3();

export class NeighborNPC {
  public readonly id: 'Neighbor 402' | 'Neighbor 401';
  public readonly root = new THREE.Group();
  public readonly shoulderAnchor = new THREE.Object3D();

  public mode: NeighborMode = 'inside_idle';
  public doorOpenTimer = 0;
  public shooCooldown = 0;

  private readonly cfg: NeighborConfig;
  private readonly bodyGroup = new THREE.Group();
  private readonly headGroup: THREE.Group;
  private readonly dizzyStars: DizzyStarsEffect;
  private readonly armL: THREE.Group;
  private readonly armR: THREE.Group;
  private readonly elbowL: THREE.Group;
  private readonly elbowR: THREE.Group;
  private readonly legL: THREE.Group;
  private readonly legR: THREE.Group;
  private readonly kneeL: THREE.Group;
  private readonly kneeR: THREE.Group;

  private readonly homePos: THREE.Vector3;
  private readonly thresholdPos: THREE.Vector3;
  private readonly corridorWayPos: THREE.Vector3;
  private readonly returnDoorPos: THREE.Vector3;
  private readonly door404ComplaintPos: THREE.Vector3;
  private targetPos = new THREE.Vector3();
  private targetYaw: number;
  private reactionTimer = 0;
  private complaintTimer = 0;
  private walkPhase = 0;
  private returningFromComplaint = false;
  private shakenPhase: 'panic' | 'dizzy' = 'panic';

  constructor(contactShadowTex?: THREE.Texture, config?: Partial<NeighborConfig>) {
    this.cfg = {
      ...DEFAULT_402_CONFIG,
      ...config,
      chaseBounds: config?.chaseBounds ?? DEFAULT_402_CONFIG.chaseBounds,
    };
    this.id = this.cfg.id;
    this.homePos = this.cfg.homePos.clone();
    this.thresholdPos = this.cfg.thresholdPos.clone();
    this.corridorWayPos = this.cfg.corridorWayPos.clone();
    this.returnDoorPos = this.cfg.returnDoorPos.clone();
    this.door404ComplaintPos = (this.cfg.door404ComplaintPos ?? new THREE.Vector3(-3.72, 0, 1.65)).clone();
    this.targetPos.copy(this.homePos);
    this.targetYaw = this.cfg.idleYaw;

    this.root.name = this.id.replace(/\s+/g, '_');
    this.root.position.copy(this.homePos);
    this.root.rotation.y = this.cfg.idleYaw;

    if (contactShadowTex) {
      const shMat = new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.55,
      });
      const shDisc = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.68), shMat);
      shDisc.rotation.x = -Math.PI / 2;
      shDisc.position.y = 0.009;
      this.root.add(shDisc);
    }

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xc28a66, roughness: 0.66 });
    const hairMat = new THREE.MeshStandardMaterial({ color: this.cfg.hairColor, roughness: 0.8 });
    const kurtaMat = new THREE.MeshStandardMaterial({ color: this.cfg.shirtColor, roughness: 0.82 });
    const sashMat = new THREE.MeshStandardMaterial({ color: this.cfg.sashColor, roughness: 0.84 });
    const pajamaMat = new THREE.MeshStandardMaterial({ color: this.cfg.pantsColor, roughness: 0.88 });
    const slipperMat = new THREE.MeshStandardMaterial({ color: 0x2c3645, roughness: 0.65 });
    const soleMat = new THREE.MeshStandardMaterial({ color: 0x1b2029, roughness: 0.82 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xc8a452, metalness: 0.78, roughness: 0.24 });

    this.root.add(this.bodyGroup);

    // Articulated Legs & Sculpted House Slippers
    const lLeg = buildArticulatedLeg({
      x: -0.102,
      hipY: 0.80,
      pantsMat: pajamaMat,
      shoeMat: slipperMat,
      soleMat,
      shoeStyle: 'slipper',
    });
    const rLeg = buildArticulatedLeg({
      x: 0.102,
      hipY: 0.80,
      pantsMat: pajamaMat,
      shoeMat: slipperMat,
      soleMat,
      shoeStyle: 'slipper',
    });
    this.legL = lLeg.root;
    this.kneeL = lLeg.joint;
    this.legR = rLeg.root;
    this.kneeR = rLeg.joint;
    this.bodyGroup.add(this.legL, this.legR);

    // Contoured Kurta Torso + Waist Sash / Draped Dupatta
    const torsoScaleX = this.cfg.femaleHair ? 1.03 : 1.13;
    const torsoGroup = buildHumanTorso({
      style: 'kurta',
      topMat: kurtaMat,
      skinMat,
      collarMat: sashMat,
      pantsMat: pajamaMat,
      scaleX: torsoScaleX,
      scaleZ: 0.76,
      y: 0.80,
    });
    this.bodyGroup.add(torsoGroup);

    const robeSash = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.022, 8, 18), sashMat);
    robeSash.rotation.x = Math.PI / 2;
    robeSash.scale.set(torsoScaleX * 0.94, 0.76, 1.0);
    robeSash.position.set(0, 0.96, 0);
    this.bodyGroup.add(robeSash);

    if (this.cfg.femaleHair) {
      // Draped saree/dupatta scarf across shoulder hugging the kurta silhouette
      const drapeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.115, 1.36, -0.04),
        new THREE.Vector3(-0.11, 1.37, 0.06),
        new THREE.Vector3(-0.02, 1.24, 0.145),
        new THREE.Vector3(0.09, 1.04, 0.135),
        new THREE.Vector3(0.145, 0.90, 0.05),
      ]);
      const drape = new THREE.Mesh(new THREE.TubeGeometry(drapeCurve, 16, 0.024, 8, false), sashMat);
      this.bodyGroup.add(drape);
    } else {
      // Tailored kurta placket + gold buttons
      const placket = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.20, 4, 8), sashMat);
      placket.scale.set(1.4, 1.0, 0.45);
      placket.position.set(0, 1.25, 0.132);
      this.bodyGroup.add(placket);
      for (let bi = 0; bi < 3; bi++) {
        const btn = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), rimMat);
        btn.position.set(0, 1.31 - bi * 0.052, 0.138);
        this.bodyGroup.add(btn);
      }
    }

    this.shoulderAnchor.position.set(0, 1.4, -0.17);
    this.bodyGroup.add(this.shoulderAnchor);

    const silverMat = new THREE.MeshStandardMaterial({ color: 0xd5dce4, metalness: 0.84, roughness: 0.22 });

    // Articulated Arms & Sculpted Hands
    const armX = this.cfg.femaleHair ? 0.198 : 0.218;
    const lArm = buildArticulatedArm({
      x: -armX,
      shoulderY: 1.34,
      upperMat: kurtaMat,
      forearmMat: kurtaMat,
      skinMat,
      wristAccessory: !this.cfg.femaleHair ? { mat: silverMat, type: 'watch' } : undefined,
      isLeft: true,
    });
    const rArm = buildArticulatedArm({
      x: armX,
      shoulderY: 1.34,
      upperMat: kurtaMat,
      forearmMat: kurtaMat,
      skinMat,
      wristAccessory: this.cfg.femaleHair ? { mat: rimMat, type: 'bangle' } : undefined,
      isLeft: false,
    });
    this.armL = lArm.root;
    this.elbowL = lArm.joint;
    this.armR = rArm.root;
    this.elbowR = rArm.joint;
    this.bodyGroup.add(this.armL, this.armR);

    // Sculpted Head + Ears + Hair Bun/Elder Crop + Curved Mustache & Gold-Rim Spectacles
    this.headGroup = buildHumanHead({
      skinMat,
      hairMat,
      accentMat: sashMat,
      goldMat: rimMat,
      hairStyle: this.cfg.femaleHair ? 'bun_side_sweeps' : 'elder_crop',
      glasses: this.cfg.hasGlasses ? 'round' : undefined,
      mustache: this.cfg.hasMustache ? 'handlebar' : undefined,
      bindiColor: this.cfg.femaleHair ? 0x9e1c2b : undefined,
      lipColor: this.cfg.femaleHair ? 0xb85b62 : 0x9c5c52,
      earrings: Boolean(this.cfg.femaleHair),
    });
    this.headGroup.position.set(0, 1.59, 0.015);
    this.bodyGroup.add(this.headGroup);

    this.dizzyStars = new DizzyStarsEffect(1.84);
    this.bodyGroup.add(this.dizzyStars.root);
  }

  public onDoorbellRung() {
    if (this.mode === 'complaining_at_404' || this.mode === 'shaken') return;
    this.mode = 'answering_door';
    this.doorOpenTimer = 20;
    this.targetPos.copy(this.thresholdPos);
    this.targetYaw = this.cfg.idleYaw;
  }

  public startComplainAt404(duration = 16) {
    this.mode = 'complaining_at_404';
    this.complaintTimer = duration;
    this.doorOpenTimer = duration + 6;
    this.returningFromComplaint = false;
  }

  public triggerShaken(duration = 2.8, phase: 'panic' | 'dizzy' = 'panic') {
    this.mode = 'shaken';
    this.shakenPhase = phase;
    this.reactionTimer = duration;
    this.shooCooldown = 4.5;
    this.dizzyStars.setActive(phase === 'dizzy');
  }

  public triggerDizzyStun(duration = 2.6) {
    this.triggerShaken(duration, 'dizzy');
  }

  public reset() {
    this.mode = 'inside_idle';
    this.doorOpenTimer = 0;
    this.shooCooldown = 0;
    this.reactionTimer = 0;
    this.shakenPhase = 'panic';
    this.dizzyStars.setActive(false);
    this.complaintTimer = 0;
    this.returningFromComplaint = false;
    this.root.position.copy(this.homePos);
    this.root.rotation.y = this.cfg.idleYaw;
    this.bodyGroup.rotation.set(0, 0, 0);
  }

  public update(
    dt: number,
    browniePos: THREE.Vector3,
    brownieInsideFlat: boolean,
    canPassThrough: (from: THREE.Vector3, to: THREE.Vector3) => THREE.Vector3,
  ) {
    const t = performance.now() * 0.001;
    this.shooCooldown = Math.max(0, this.shooCooldown - dt);

    if (this.mode === 'shaken') {
      this.reactionTimer -= dt;
      if (this.shakenPhase === 'dizzy') {
        this.dizzyStars.setActive(true);
        this.dizzyStars.update(dt, this.headGroup.rotation.x, this.headGroup.rotation.z);
        this.bodyGroup.position.y = THREE.MathUtils.damp(this.bodyGroup.position.y, -0.024, 10, dt);
        this.bodyGroup.rotation.x = 0.09 + Math.sin(t * 2.8) * 0.05;
        this.bodyGroup.rotation.y = Math.sin(t * 2.2) * 0.14;
        this.bodyGroup.rotation.z = Math.sin(t * 3.4) * 0.09;
        this.headGroup.rotation.set(
          0.16 + Math.sin(t * 4.6) * 0.12,
          Math.cos(t * 4.6) * 0.28,
          Math.sin(t * 4.6) * 0.16,
        );
        this.armL.rotation.set(-0.28 + Math.sin(t * 3.4) * 0.12, 0, -0.32);
        this.armR.rotation.set(-1.75 + Math.sin(t * 5.2) * 0.08, 0, 0.22);
        this.elbowL.rotation.x = -0.35;
        this.elbowR.rotation.x = -1.65;
        this.legL.rotation.x = -0.10;
        this.legR.rotation.x = 0.08;
        this.kneeL.rotation.x = 0.22;
        this.kneeR.rotation.x = 0.18;
      } else {
        this.dizzyStars.setActive(false);
        this.dizzyStars.update(dt);
        this.bodyGroup.position.y = Math.abs(Math.sin(t * 16)) * 0.042;
        this.bodyGroup.rotation.x = 0.24 + Math.sin(t * 18) * 0.10;
        this.bodyGroup.rotation.y = Math.sin(t * 16) * 0.20;
        this.bodyGroup.rotation.z = Math.sin(t * 20) * 0.14;
        this.headGroup.rotation.set(
          0.32 + Math.sin(t * 20) * 0.15,
          Math.sin(t * 22) * 0.36,
          Math.cos(t * 18) * 0.16,
        );
        this.armL.rotation.set(-2.35 + Math.sin(t * 22) * 0.45, 0, -0.34 + Math.cos(t * 18) * 0.20);
        this.armR.rotation.set(-2.35 - Math.sin(t * 22) * 0.45, 0, 0.34 - Math.cos(t * 18) * 0.20);
        this.elbowL.rotation.x = -1.75 + Math.sin(t * 22) * 0.28;
        this.elbowR.rotation.x = -1.75 - Math.sin(t * 22) * 0.28;
        this.legL.rotation.x = -0.14;
        this.legR.rotation.x = 0.14;
        this.kneeL.rotation.x = 0.24;
        this.kneeR.rotation.x = 0.24;
      }
      if (this.reactionTimer <= 0) {
        this.dizzyStars.setActive(false);
        this.bodyGroup.position.y = 0;
        this.bodyGroup.rotation.set(0, 0, 0);
        this.headGroup.rotation.set(0, 0, 0);
        this.armL.rotation.z = 0;
        this.armR.rotation.z = 0;
        this.mode = brownieInsideFlat ? 'annoyed_chase' : 'answering_door';
      }
      return;
    }
    this.dizzyStars.setActive(false);
    this.dizzyStars.update(dt);
    this.bodyGroup.position.y = THREE.MathUtils.damp(this.bodyGroup.position.y, 0, 10, dt);
    this.bodyGroup.rotation.x = THREE.MathUtils.damp(this.bodyGroup.rotation.x, 0, 10, dt);
    this.bodyGroup.rotation.y = THREE.MathUtils.damp(this.bodyGroup.rotation.y, 0, 10, dt);
    this.bodyGroup.rotation.z = THREE.MathUtils.damp(this.bodyGroup.rotation.z, 0, 10, dt);
    this.armL.rotation.z = THREE.MathUtils.damp(this.armL.rotation.z, 0, 10, dt);
    this.armR.rotation.z = THREE.MathUtils.damp(this.armR.rotation.z, 0, 10, dt);
    this.headGroup.rotation.x = THREE.MathUtils.damp(this.headGroup.rotation.x, 0, 10, dt);
    this.headGroup.rotation.y = THREE.MathUtils.damp(this.headGroup.rotation.y, 0, 10, dt);
    this.headGroup.rotation.z = THREE.MathUtils.damp(this.headGroup.rotation.z, 0, 10, dt);

    if (this.mode === 'complaining_at_404') {
      this.doorOpenTimer = 4;
      if (!this.returningFromComplaint) {
        const stillInside = this.cfg.doorIsSouthSide ? this.root.position.z > 4.2 : this.root.position.z < -2.4;
        if (stillInside) {
          this.targetPos.copy(this.corridorWayPos);
        } else {
          this.targetPos.copy(this.door404ComplaintPos);
        }
        const dDoor = this.root.position.distanceTo(this.door404ComplaintPos);
        if (dDoor < 0.28) {
          this.complaintTimer -= dt;
          if (this.complaintTimer <= 0) {
            this.returningFromComplaint = true;
          }
        }
      } else {
        const stillInCorridor = this.cfg.doorIsSouthSide ? this.root.position.z < 4.55 : this.root.position.z > -2.85;
        if (stillInCorridor) {
          this.targetPos.copy(this.returnDoorPos);
        } else {
          this.targetPos.copy(this.homePos);
          if (this.root.position.distanceTo(this.homePos) < 0.28) {
            this.returningFromComplaint = false;
            this.mode = 'inside_idle';
            this.doorOpenTimer = 0;
          }
        }
      }
    } else if (brownieInsideFlat) {
      this.mode = 'annoyed_chase';
      this.doorOpenTimer = Math.max(this.doorOpenTimer, 14);
    } else if (this.mode === 'annoyed_chase') {
      this.mode = 'answering_door';
      this.doorOpenTimer = 10;
    }

    if (this.mode === 'answering_door') {
      this.doorOpenTimer -= dt;
      this.targetPos.copy(this.thresholdPos);
      if (this.doorOpenTimer <= 0) {
        this.mode = 'inside_idle';
      }
    } else if (this.mode === 'annoyed_chase') {
      this.targetPos.set(
        THREE.MathUtils.clamp(browniePos.x, this.cfg.chaseBounds.minX, this.cfg.chaseBounds.maxX),
        0,
        THREE.MathUtils.clamp(browniePos.z, this.cfg.chaseBounds.minZ, this.cfg.chaseBounds.maxZ),
      );
    } else if (this.mode === 'inside_idle') {
      this.targetPos.copy(this.homePos);
    }

    let activeSpeed = 0;
    const dist = this.root.position.distanceTo(this.targetPos);
    const stopDist = this.mode === 'annoyed_chase' ? 0.72 : 0.18;
    if (dist > stopDist) {
      _nDir.copy(this.targetPos).sub(this.root.position);
      _nDir.y = 0;
      if (_nDir.lengthSq() > 1e-6) _nDir.normalize();
      _nPrev.copy(this.root.position);
      const spd = this.mode === 'annoyed_chase' ? 1.55 : this.mode === 'complaining_at_404' ? 1.65 : 1.35;
      _nStep.copy(this.root.position).addScaledVector(_nDir, spd * dt);
      const next = canPassThrough(this.root.position, _nStep);
      if (this.mode !== 'complaining_at_404') {
        if (this.cfg.doorIsSouthSide) {
          next.z = Math.max(4.78, next.z);
        } else {
          next.z = Math.min(-2.98, next.z);
        }
      }
      this.root.position.copy(next);
      this.targetYaw = Math.atan2(_nDir.x, _nDir.z);
      activeSpeed = spd;
    } else if (this.mode === 'complaining_at_404' && !this.returningFromComplaint) {
      // Face East toward 404 Front Door while arguing
      this.targetYaw = Math.PI / 2;
    } else {
      _nLook.copy(browniePos).sub(this.root.position);
      if (this.mode !== 'inside_idle' && _nLook.lengthSq() > 0.01) {
        this.targetYaw = Math.atan2(_nLook.x, _nLook.z);
      } else {
        this.targetYaw = this.cfg.idleYaw;
      }
    }

    this.root.rotation.y = lerpAngle(this.root.rotation.y, this.targetYaw, 1 - Math.exp(-8 * dt));

    if (activeSpeed > 0.1) {
      this.walkPhase += dt * 7.8;
      const s = Math.sin(this.walkPhase);
      this.legL.rotation.x = s * 0.42;
      this.legR.rotation.x = -s * 0.42;
      this.kneeL.rotation.x = Math.max(0.05, -s * 0.44 + 0.1);
      this.kneeR.rotation.x = Math.max(0.05, s * 0.44 + 0.1);
      this.armL.rotation.x = this.mode === 'annoyed_chase' ? -0.95 + s * 0.25 : -s * 0.34;
      this.armR.rotation.x = this.mode === 'annoyed_chase' ? -0.95 - s * 0.25 : s * 0.34;
      this.elbowL.rotation.x = THREE.MathUtils.damp(
        this.elbowL.rotation.x,
        this.mode === 'annoyed_chase' ? -0.78 : -0.3,
        10,
        dt,
      );
      this.elbowR.rotation.x = THREE.MathUtils.damp(
        this.elbowR.rotation.x,
        this.mode === 'annoyed_chase' ? -0.78 : -0.3,
        10,
        dt,
      );
    } else {
      const wave =
        this.mode === 'complaining_at_404'
          ? -1.25 + Math.sin(t * 11) * 0.42
          : this.mode !== 'inside_idle'
            ? -1.1 + Math.sin(t * 9) * 0.35
            : -0.1;
      const elbowTarget = this.mode !== 'inside_idle' ? -0.68 + Math.cos(t * 9) * 0.22 : -0.22;
      this.legL.rotation.x = THREE.MathUtils.damp(this.legL.rotation.x, 0, 10, dt);
      this.legR.rotation.x = THREE.MathUtils.damp(this.legR.rotation.x, 0, 10, dt);
      this.kneeL.rotation.x = THREE.MathUtils.damp(this.kneeL.rotation.x, 0.05, 10, dt);
      this.kneeR.rotation.x = THREE.MathUtils.damp(this.kneeR.rotation.x, 0.05, 10, dt);
      this.armL.rotation.x = THREE.MathUtils.damp(this.armL.rotation.x, wave, 10, dt);
      this.armR.rotation.x = THREE.MathUtils.damp(
        this.armR.rotation.x,
        this.mode !== 'inside_idle' ? -wave - 1.35 : -0.1,
        10,
        dt,
      );
      this.elbowL.rotation.x = THREE.MathUtils.damp(this.elbowL.rotation.x, elbowTarget, 10, dt);
      this.elbowR.rotation.x = THREE.MathUtils.damp(this.elbowR.rotation.x, elbowTarget, 10, dt);
    }
  }
}

function lerpAngle(a: number, b: number, t: number): number {
  const diff = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + diff * t;
}
