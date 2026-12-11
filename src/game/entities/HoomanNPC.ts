import * as THREE from 'three';
import {
  buildArticulatedArm,
  buildArticulatedLeg,
  buildHumanHead,
  buildHumanTorso,
} from './CharacterArt';
import { DizzyStarsEffect } from './DizzyStarsEffect';

export type HoomanId = 'Atharva' | 'Shruti';

export type HoomanMode =
  | 'sofa_laptop'
  | 'study_desk'
  | 'kitchen_counter'
  | 'washbasin'
  | 'balcony_plants'
  | 'walking'
  | 'reacting'
  | 'shaken'
  | 'answering_neighbor'
  | 'sleeping'
  | 'patrol_flashlight';

export interface HoomanWaypoint {
  mode: HoomanMode;
  pos: THREE.Vector3;
  lookYaw: number;
  duration: number;
}

const _hDir = new THREE.Vector3();
const _hPrev = new THREE.Vector3();
const _hStep = new THREE.Vector3();
const _hLook = new THREE.Vector3();

export class HoomanNPC {
  public readonly id: HoomanId;
  public readonly root = new THREE.Group();
  public readonly shoulderAnchor = new THREE.Object3D();
  public readonly flashlight: THREE.SpotLight;
  public readonly flashlightTarget = new THREE.Object3D();

  public mode: HoomanMode = 'sofa_laptop';
  public currentWaypointIdx = 0;
  public modeTimer = 8;
  public reactionTimer = 0;
  public targetPos = new THREE.Vector3();
  public targetYaw = 0;
  public investigateTarget: THREE.Vector3 | null = null;
  public investigateTimer = 0;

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
  private readonly shadowDisc: THREE.Mesh | null = null;
  private readonly waypoints: HoomanWaypoint[];
  private readonly sleepSpotPos = new THREE.Vector3(-1.6, 0, -9.04);
  private sleepYaw = 0;
  private walkingToBed = false;
  private distractionTimer = 0;
  private walkPhase = 0;
  private stuckTimer = 0;
  private shakenPhase: 'panic' | 'dizzy' = 'panic';

  constructor(id: HoomanId, waypoints: HoomanWaypoint[], contactShadowTex?: THREE.Texture) {
    this.id = id;
    this.waypoints = waypoints;
    this.root.name = `Hooman_${id}`;

    if (contactShadowTex) {
      const shMat = new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.55,
      });
      this.shadowDisc = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.68), shMat);
      this.shadowDisc.rotation.x = -Math.PI / 2;
      this.shadowDisc.position.y = 0.009;
      this.root.add(this.shadowDisc);
    }

    const isAtharva = id === 'Atharva';
    const skinMat = new THREE.MeshStandardMaterial({
      color: isAtharva ? 0xb8815c : 0xc18a66,
      roughness: 0.62,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: isAtharva ? 0x121114 : 0x141114,
      roughness: 0.76,
    });
    const topMat = new THREE.MeshStandardMaterial({
      color: isAtharva ? 0x1b1e23 : 0xb45232,
      roughness: 0.80,
    });
    const collarAccentMat = new THREE.MeshStandardMaterial({
      color: isAtharva ? 0x272b32 : 0x9c4327,
      roughness: 0.78,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: isAtharva ? 0x20242c : 0x1c1e26,
      roughness: 0.86,
    });
    const sneakerMat = new THREE.MeshStandardMaterial({ color: 0xebe4d8, roughness: 0.56 });
    const soleMat = new THREE.MeshStandardMaterial({ color: 0x282b33, roughness: 0.78 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xebc24b, metalness: 0.84, roughness: 0.22 });
    const silverMat = new THREE.MeshStandardMaterial({ color: 0xd5dce4, metalness: 0.86, roughness: 0.22 });

    this.root.add(this.bodyGroup);

    // Articulated Legs with Knees & Contoured Sneakers (feet flush at y=0)
    const lLeg = buildArticulatedLeg({
      x: -0.102,
      hipY: 0.81,
      pantsMat,
      shoeMat: sneakerMat,
      soleMat,
      shoeStyle: 'sneaker',
    });
    const rLeg = buildArticulatedLeg({
      x: 0.102,
      hipY: 0.81,
      pantsMat,
      shoeMat: sneakerMat,
      soleMat,
      shoeStyle: 'sneaker',
    });
    this.legL = lLeg.root;
    this.kneeL = lLeg.joint;
    this.legR = rLeg.root;
    this.kneeR = rLeg.joint;
    this.bodyGroup.add(this.legL, this.legR);

    // Sculpted Torso + Collar/Sleeveless Straps + Chain/Pendant + Neck + Pelvis
    const torsoGroup = buildHumanTorso({
      style: isAtharva ? 'athletic' : 'slender',
      topMat,
      skinMat,
      collarMat: collarAccentMat,
      pantsMat,
      necklace: isAtharva ? 'silver_chain' : 'gold_pendant',
      sleeveless: !isAtharva,
      scaleX: isAtharva ? 1.12 : 1.02,
      scaleZ: isAtharva ? 0.74 : 0.70,
      y: 0.81,
    });
    this.bodyGroup.add(torsoGroup);

    // Back-jump shoulder anchor
    this.shoulderAnchor.position.set(0, 1.38, -0.16);
    this.bodyGroup.add(this.shoulderAnchor);

    // Articulated Arms (bare forearms for Atharva's tee; sleeveless bare arms + bangle for Shruti)
    const armX = isAtharva ? 0.188 : 0.166;
    const shoulderY = isAtharva ? 1.325 : 1.315;
    const lArm = buildArticulatedArm({
      x: -armX,
      shoulderY,
      upperMat: isAtharva ? topMat : skinMat,
      forearmMat: skinMat,
      skinMat,
      shoulderCapMat: isAtharva ? topMat : skinMat,
      wristAccessory: isAtharva ? { mat: silverMat, type: 'watch' } : undefined,
      isLeft: true,
    });
    const rArm = buildArticulatedArm({
      x: armX,
      shoulderY,
      upperMat: isAtharva ? topMat : skinMat,
      forearmMat: skinMat,
      skinMat,
      shoulderCapMat: isAtharva ? topMat : skinMat,
      wristAccessory: isAtharva ? undefined : { mat: goldMat, type: 'bangle' },
      isLeft: false,
    });
    this.armL = lArm.root;
    this.elbowL = lArm.joint;
    this.armR = rArm.root;
    this.elbowR = rArm.joint;
    this.bodyGroup.add(this.armL, this.armR);

    // Sculpted Head matched to reference photos
    this.headGroup = buildHumanHead({
      skinMat,
      hairMat,
      goldMat,
      hairStyle: isAtharva ? 'messy_fade_spiky' : 'long_waves',
      beard: isAtharva ? 'full_groomed' : undefined,
      browScale: isAtharva ? 1.35 : 1.04,
      lipColor: isAtharva ? 0x945950 : 0xa84d56,
      earrings: !isAtharva,
    });
    this.headGroup.position.set(0, isAtharva ? 1.59 : 1.56, 0.015);
    this.bodyGroup.add(this.headGroup);

    this.dizzyStars = new DizzyStarsEffect(isAtharva ? 1.84 : 1.81);
    this.bodyGroup.add(this.dizzyStars.root);

    // Midnight Phone Flashlight (off during Evening)
    this.flashlight = new THREE.SpotLight(0xfff4dd, 0, 9.5, Math.PI / 5.2, 0.45, 1.5);
    this.flashlight.visible = false;
    this.flashlight.position.set(0.22, 1.15, 0.35);
    this.flashlightTarget.position.set(0, 0.15, 3.2);
    this.bodyGroup.add(this.flashlight);
    this.bodyGroup.add(this.flashlightTarget);
    this.flashlight.target = this.flashlightTarget;

    if (waypoints.length > 0) {
      this.root.position.copy(waypoints[0].pos);
      this.root.rotation.y = waypoints[0].lookYaw;
      this.targetPos.copy(waypoints[0].pos);
      this.targetYaw = waypoints[0].lookYaw;
      this.mode = waypoints[0].mode;
      this.modeTimer = waypoints[0].duration;
    }
  }

  public triggerShaken(duration = 2.6, phase: 'panic' | 'dizzy' = 'panic') {
    this.mode = 'shaken';
    this.shakenPhase = phase;
    this.reactionTimer = duration;
    this.dizzyStars.setActive(phase === 'dizzy');
  }

  public triggerDizzyStun(duration = 2.6) {
    this.triggerShaken(duration, 'dizzy');
  }

  public sendToInvestigate(pos: THREE.Vector3, duration = 4.5, isMidnightPatrol = false) {
    if (this.mode === 'shaken') return;
    this.investigateTarget = pos.clone();
    this.investigateTimer = duration;
    this.walkingToBed = false;
    this.mode = isMidnightPatrol ? 'patrol_flashlight' : 'reacting';
  }

  public sendToFrontDoorDistraction(duration = 16) {
    this.investigateTarget = null;
    this.walkingToBed = false;
    this.distractionTimer = duration;
    this.flashlight.intensity = 0;
    this.flashlight.visible = false;
    this.mode = 'answering_neighbor';
  }

  public setSleeping(bedPos: THREE.Vector3, bedYaw: number, instant = false) {
    this.investigateTarget = null;
    this.mode = 'sleeping';
    this.sleepSpotPos.copy(bedPos);
    this.sleepYaw = bedYaw;
    this.targetPos.copy(bedPos);
    this.targetYaw = bedYaw;
    this.flashlight.intensity = 0;
    this.flashlight.visible = false;
    if (instant) {
      this.walkingToBed = false;
      this.root.position.copy(bedPos);
      this.root.rotation.y = bedYaw;
      this.bodyGroup.position.y = 0.62;
      this.bodyGroup.rotation.x = -Math.PI / 2;
      this.headGroup.rotation.set(0, 0, 0);
      this.legL.rotation.x = 0;
      this.legR.rotation.x = 0;
      this.kneeL.rotation.x = 0.06;
      this.kneeR.rotation.x = 0.06;
      this.armL.rotation.x = -0.18;
      this.armR.rotation.x = -0.18;
      this.elbowL.rotation.x = -0.22;
      this.elbowR.rotation.x = -0.22;
    } else {
      // Walk naturally through doorways into Bedroom 1 before climbing onto the mattress
      const inBedroom = this.root.position.x < 1.45 && this.root.position.z < -6.9 && this.root.position.z > -11.0;
      this.walkingToBed = !inBedroom;
    }
  }

  private getNextDoorwayStepToBedroom(): THREE.Vector3 {
    const p = this.root.position;
    if (p.x > 3.25 && p.z > -2.6 && p.z < 1.9) {
      // On balcony -> head inside French door
      return _hStep.set(2.9, 0, -0.82);
    }
    if (p.z > -2.75) {
      // In living room -> head through Living-Kitchen archway
      return _hStep.set(2.5, 0, -2.85);
    }
    if (p.z > -6.1) {
      // In kitchen/dining -> head north to back hallway
      return _hStep.set(2.5, 0, -6.5);
    }
    if (p.z < -8.25 && p.x >= 1.8) {
      // In study/bathroom -> head out study door into back hallway
      return _hStep.set(2.5, 0, -7.45);
    }
    if (p.x >= 1.5) {
      // In hallway -> step through Bedroom 1 door
      return _hStep.set(1.25, 0, -7.45);
    }
    // Inside bedroom -> beside foot of bed
    return _hStep.set(0.05, 0, -8.55);
  }

  private getNextDoorwayStepToFrontDoor(): THREE.Vector3 {
    const p = this.root.position;
    if (p.x < 1.75 && p.z < -6.8) {
      return _hStep.set(2.2, 0, -7.45);
    }
    if (p.z < -8.25 && p.x >= 1.8) {
      return _hStep.set(2.5, 0, -7.55);
    }
    if (p.z < -5.85) {
      return _hStep.set(2.5, 0, -5.2);
    }
    if (p.z < -2.75) {
      return _hStep.set(2.5, 0, -2.1);
    }
    if (p.x > 3.25) {
      return _hStep.set(2.8, 0, -0.82);
    }
    return _hStep.set(-2.65, 0, 1.65);
  }

  public update(
    dt: number,
    browniePos: THREE.Vector3,
    isMidnight: boolean,
    canPassThrough: (from: THREE.Vector3, to: THREE.Vector3) => THREE.Vector3,
  ) {
    const t = performance.now() * 0.001;

    if (this.mode === 'sleeping' && !this.walkingToBed) {
      this.dizzyStars.setActive(false);
      this.dizzyStars.update(dt);
      this.flashlight.intensity = THREE.MathUtils.damp(this.flashlight.intensity, 0, 8, dt);
      this.flashlight.visible = this.flashlight.intensity > 0.01;
      if (this.shadowDisc) this.shadowDisc.visible = false;
      this.root.position.lerp(this.sleepSpotPos, 1 - Math.exp(-4.5 * dt));
      this.root.rotation.y = lerpAngle(this.root.rotation.y, this.sleepYaw, 1 - Math.exp(-5 * dt));
      this.bodyGroup.position.y = THREE.MathUtils.damp(this.bodyGroup.position.y, 0.62, 6, dt);
      this.bodyGroup.rotation.x = THREE.MathUtils.damp(this.bodyGroup.rotation.x, -Math.PI / 2, 6, dt);
      this.bodyGroup.rotation.z = THREE.MathUtils.damp(this.bodyGroup.rotation.z, 0, 8, dt);
      this.headGroup.rotation.set(0, 0, 0);
      this.legL.rotation.x = THREE.MathUtils.damp(this.legL.rotation.x, 0, 8, dt);
      this.legR.rotation.x = THREE.MathUtils.damp(this.legR.rotation.x, 0, 8, dt);
      this.kneeL.rotation.x = THREE.MathUtils.damp(this.kneeL.rotation.x, 0.06, 8, dt);
      this.kneeR.rotation.x = THREE.MathUtils.damp(this.kneeR.rotation.x, 0.06, 8, dt);
      this.armL.rotation.x = THREE.MathUtils.damp(this.armL.rotation.x, -0.18, 8, dt);
      this.armR.rotation.x = THREE.MathUtils.damp(this.armR.rotation.x, -0.18, 8, dt);
      this.elbowL.rotation.x = THREE.MathUtils.damp(this.elbowL.rotation.x, -0.22, 8, dt);
      this.elbowR.rotation.x = THREE.MathUtils.damp(this.elbowR.rotation.x, -0.22, 8, dt);
      return;
    }

    if (this.shadowDisc) this.shadowDisc.visible = true;
    this.bodyGroup.rotation.x = THREE.MathUtils.damp(this.bodyGroup.rotation.x, 0, 8, dt);

    if (this.mode === 'shaken') {
      this.reactionTimer -= dt;
      if (this.shakenPhase === 'dizzy') {
        this.dizzyStars.setActive(true);
        this.dizzyStars.update(dt, this.headGroup.rotation.x, this.headGroup.rotation.z);
        this.bodyGroup.position.y = THREE.MathUtils.damp(this.bodyGroup.position.y, -0.025, 10, dt);
        this.bodyGroup.rotation.x = 0.09 + Math.sin(t * 2.8) * 0.05;
        this.bodyGroup.rotation.y = Math.sin(t * 2.2) * 0.14;
        this.bodyGroup.rotation.z = Math.sin(t * 3.4) * 0.09;
        this.headGroup.rotation.set(
          0.16 + Math.sin(t * 4.6) * 0.12,
          Math.cos(t * 4.6) * 0.28,
          Math.sin(t * 4.6) * 0.16,
        );
        // Right hand up rubbing dizzy forehead/temple; left arm out for balance
        this.armL.rotation.set(-0.28 + Math.sin(t * 3.4) * 0.12, 0, -0.32);
        this.armR.rotation.set(-1.75 + Math.sin(t * 5.2) * 0.08, 0, 0.22);
        this.elbowL.rotation.x = -0.35;
        this.elbowR.rotation.x = -1.65;
        // Legs planted firmly with slight knee wobble (complete movement pause)
        this.legL.rotation.x = -0.10;
        this.legR.rotation.x = 0.08;
        this.kneeL.rotation.x = 0.22;
        this.kneeR.rotation.x = 0.18;
      } else {
        this.dizzyStars.setActive(false);
        this.dizzyStars.update(dt);
        this.bodyGroup.position.y = Math.abs(Math.sin(t * 16)) * 0.045;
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
        this.kneeL.rotation.x = 0.26;
        this.kneeR.rotation.x = 0.26;
      }
      if (this.reactionTimer <= 0) {
        this.dizzyStars.setActive(false);
        this.bodyGroup.position.y = 0;
        this.bodyGroup.rotation.set(0, 0, 0);
        this.headGroup.rotation.set(0, 0, 0);
        this.armL.rotation.z = 0;
        this.armR.rotation.z = 0;
        const wp = this.waypoints[this.currentWaypointIdx];
        this.mode = wp.mode;
        this.modeTimer = 4;
      }
      return;
    }
    this.dizzyStars.setActive(false);
    this.dizzyStars.update(dt);
    this.bodyGroup.rotation.y = THREE.MathUtils.damp(this.bodyGroup.rotation.y, 0, 10, dt);
    this.bodyGroup.rotation.z = THREE.MathUtils.damp(this.bodyGroup.rotation.z, 0, 10, dt);
    this.armL.rotation.z = THREE.MathUtils.damp(this.armL.rotation.z, 0, 10, dt);
    this.armR.rotation.z = THREE.MathUtils.damp(this.armR.rotation.z, 0, 10, dt);
    this.headGroup.rotation.z = THREE.MathUtils.damp(this.headGroup.rotation.z, 0, 10, dt);

    let activeSpeed = 0;
    if (this.mode === 'answering_neighbor') {
      this.distractionTimer -= dt;
      const distToDoor = Math.hypot(this.root.position.x - -2.65, this.root.position.z - 1.65);
      if (distToDoor > 0.32) {
        const navTarget = this.getNextDoorwayStepToFrontDoor();
        _hDir.copy(navTarget).sub(this.root.position);
        _hDir.y = 0;
        if (_hDir.lengthSq() > 1e-6) _hDir.normalize();
        _hPrev.copy(this.root.position);
        const stepPos = _hPrev.clone().addScaledVector(_hDir, 1.9 * dt);
        const next = canPassThrough(this.root.position, stepPos);
        this.root.position.copy(next);
        this.targetYaw = Math.atan2(_hDir.x, _hDir.z);
        activeSpeed = 1.9;
      } else {
        this.targetYaw = -Math.PI / 2;
      }
      if (this.distractionTimer <= 0) {
        if (isMidnight) {
          this.setSleeping(this.sleepSpotPos, this.sleepYaw, false);
        } else {
          const wp = this.waypoints[this.currentWaypointIdx];
          this.mode = wp.mode;
        }
      }
    } else if (this.mode === 'sleeping' && this.walkingToBed) {
      const inBedroom = this.root.position.x < 1.35 && this.root.position.z < -6.9 && this.root.position.z > -10.9;
      if (inBedroom && Math.hypot(this.root.position.x - 0.05, this.root.position.z - -8.55) < 0.75) {
        this.walkingToBed = false;
      } else {
        const navTarget = this.getNextDoorwayStepToBedroom();
        _hDir.copy(navTarget).sub(this.root.position);
        _hDir.y = 0;
        if (_hDir.lengthSq() > 1e-6) _hDir.normalize();
        _hPrev.copy(this.root.position);
        const stepPos = _hPrev.clone().addScaledVector(_hDir, 1.85 * dt);
        const next = canPassThrough(this.root.position, stepPos);
        this.root.position.copy(next);
        this.targetYaw = Math.atan2(_hDir.x, _hDir.z);
        activeSpeed = 1.85;
        if (next.distanceTo(_hPrev) < 0.12 * dt) {
          this.stuckTimer += dt;
          if (this.stuckTimer > 1.8) {
            this.stuckTimer = 0;
            this.walkingToBed = false;
          }
        } else {
          this.stuckTimer = 0;
        }
      }
    } else if (this.investigateTarget) {
      const dist = this.root.position.distanceTo(this.investigateTarget);
      if (dist > 0.75) {
        _hDir.copy(this.investigateTarget).sub(this.root.position);
        _hDir.y = 0;
        if (_hDir.lengthSq() > 1e-6) _hDir.normalize();
        _hPrev.copy(this.root.position);
        _hStep.copy(this.root.position).addScaledVector(_hDir, (isMidnight ? 1.55 : 1.75) * dt);
        const next = canPassThrough(this.root.position, _hStep);
        this.root.position.copy(next);
        this.targetYaw = Math.atan2(_hDir.x, _hDir.z);
        activeSpeed = 1.6;
        if (next.distanceTo(_hPrev) < 0.15 * dt) {
          this.stuckTimer += dt;
          if (this.stuckTimer > 2.2) {
            this.investigateTarget = null;
            this.stuckTimer = 0;
            if (isMidnight) {
              this.setSleeping(this.sleepSpotPos, this.sleepYaw, false);
            }
          }
        } else {
          this.stuckTimer = 0;
        }
      } else {
        this.stuckTimer = 0;
        this.investigateTimer -= dt;
        _hLook.copy(browniePos).sub(this.root.position);
        const baseYaw = Math.atan2(_hLook.x, _hLook.z);
        this.targetYaw = baseYaw + (isMidnight ? Math.sin(t * 1.9) * 0.65 : 0);
        if (this.investigateTimer <= 0) {
          this.investigateTarget = null;
          if (isMidnight) {
            this.setSleeping(this.sleepSpotPos, this.sleepYaw, false);
          } else {
            const wp = this.waypoints[this.currentWaypointIdx];
            this.mode = wp.mode;
          }
        }
      }
    } else if (!isMidnight && this.waypoints.length > 0) {
      const wp = this.waypoints[this.currentWaypointIdx];
      const dist = this.root.position.distanceTo(wp.pos);
      if (dist > 0.22) {
        _hDir.copy(wp.pos).sub(this.root.position);
        _hDir.y = 0;
        if (_hDir.lengthSq() > 1e-6) _hDir.normalize();
        _hPrev.copy(this.root.position);
        _hStep.copy(this.root.position).addScaledVector(_hDir, 1.35 * dt);
        const next = canPassThrough(this.root.position, _hStep);
        this.root.position.copy(next);
        this.targetYaw = Math.atan2(_hDir.x, _hDir.z);
        activeSpeed = 1.35;
        if (next.distanceTo(_hPrev) < 0.15 * dt) {
          this.stuckTimer += dt;
          if (this.stuckTimer > 2.4) {
            this.stuckTimer = 0;
            this.currentWaypointIdx = (this.currentWaypointIdx + 1) % this.waypoints.length;
            this.modeTimer = this.waypoints[this.currentWaypointIdx].duration;
          }
        } else {
          this.stuckTimer = 0;
        }
      } else {
        this.stuckTimer = 0;
        this.mode = wp.mode;
        this.targetYaw = wp.lookYaw;
        this.modeTimer -= dt;
        if (this.modeTimer <= 0) {
          this.currentWaypointIdx = (this.currentWaypointIdx + 1) % this.waypoints.length;
          this.modeTimer = this.waypoints[this.currentWaypointIdx].duration;
        }
      }
    }

    const wantLight = isMidnight && this.mode === 'patrol_flashlight' ? 5.5 : 0;
    this.flashlight.intensity = THREE.MathUtils.damp(this.flashlight.intensity, wantLight, 8, dt);
    this.flashlight.visible = this.flashlight.intensity > 0.01;

    this.root.rotation.y = lerpAngle(this.root.rotation.y, this.targetYaw, 1 - Math.exp(-7 * dt));

    let hipDrop = 0;
    let legSit = 0;
    let kneeBend = 0.05;
    let armTargetX = -0.08;
    let elbowBend = -0.24;

    if (activeSpeed > 0.1) {
      this.walkPhase += dt * 7.2;
      const s = Math.sin(this.walkPhase);
      this.legL.rotation.x = s * 0.42;
      this.legR.rotation.x = -s * 0.42;
      this.kneeL.rotation.x = Math.max(0.05, -s * 0.46 + 0.12);
      this.kneeR.rotation.x = Math.max(0.05, s * 0.46 + 0.12);
      this.armL.rotation.x = -s * 0.34;
      this.armR.rotation.x = isMidnight ? -0.65 : s * 0.34;
      this.elbowL.rotation.x = THREE.MathUtils.damp(this.elbowL.rotation.x, -0.32, 10, dt);
      this.elbowR.rotation.x = THREE.MathUtils.damp(
        this.elbowR.rotation.x,
        isMidnight ? -0.58 : -0.32,
        10,
        dt,
      );
    } else {
      if (this.mode === 'sofa_laptop' || this.mode === 'study_desk') {
        hipDrop = -0.34;
        legSit = -1.32;
        kneeBend = 1.28;
        armTargetX = -0.45 + Math.sin(t * 7) * 0.04;
        elbowBend = -0.82 + Math.sin(t * 8) * 0.06;
      } else if (this.mode === 'kitchen_counter' || this.mode === 'washbasin') {
        armTargetX = -0.38 + Math.sin(t * 3.5) * 0.08;
        elbowBend = -0.78 + Math.sin(t * 4.2) * 0.12;
      } else if (this.mode === 'patrol_flashlight') {
        armTargetX = -0.55;
        elbowBend = -0.68;
      } else if (this.mode === 'answering_neighbor') {
        armTargetX = -0.45 + Math.sin(t * 9.5) * 0.28;
        elbowBend = -0.72 + Math.cos(t * 9.5) * 0.18;
      }
      this.legL.rotation.x = THREE.MathUtils.damp(this.legL.rotation.x, legSit, 10, dt);
      this.legR.rotation.x = THREE.MathUtils.damp(this.legR.rotation.x, legSit, 10, dt);
      this.kneeL.rotation.x = THREE.MathUtils.damp(this.kneeL.rotation.x, kneeBend, 10, dt);
      this.kneeR.rotation.x = THREE.MathUtils.damp(this.kneeR.rotation.x, kneeBend, 10, dt);
      this.armL.rotation.x = THREE.MathUtils.damp(this.armL.rotation.x, armTargetX, 10, dt);
      this.armR.rotation.x = THREE.MathUtils.damp(
        this.armR.rotation.x,
        this.mode === 'patrol_flashlight' ? -0.62 : armTargetX,
        10,
        dt,
      );
      this.elbowL.rotation.x = THREE.MathUtils.damp(this.elbowL.rotation.x, elbowBend, 10, dt);
      this.elbowR.rotation.x = THREE.MathUtils.damp(
        this.elbowR.rotation.x,
        this.mode === 'patrol_flashlight' ? -0.72 : elbowBend,
        10,
        dt,
      );
    }

    this.bodyGroup.position.y = THREE.MathUtils.damp(this.bodyGroup.position.y, hipDrop, 10, dt);

    const distToCat = this.root.position.distanceTo(browniePos);
    if (distToCat < 2.6 && activeSpeed < 0.1 && this.mode !== 'sleeping') {
      _hLook.copy(browniePos).sub(this.root.position);
      const localAngle = Math.atan2(_hLook.x, _hLook.z) - this.root.rotation.y;
      const wrapped = Math.atan2(Math.sin(localAngle), Math.cos(localAngle));
      this.headGroup.rotation.y = THREE.MathUtils.damp(
        this.headGroup.rotation.y,
        THREE.MathUtils.clamp(wrapped, -0.65, 0.65),
        8,
        dt,
      );
      this.headGroup.rotation.x = THREE.MathUtils.damp(this.headGroup.rotation.x, 0.32, 8, dt);
    } else {
      this.headGroup.rotation.y = THREE.MathUtils.damp(this.headGroup.rotation.y, 0, 6, dt);
      this.headGroup.rotation.x = THREE.MathUtils.damp(this.headGroup.rotation.x, 0, 6, dt);
    }
  }
}

function lerpAngle(a: number, b: number, t: number): number {
  const diff = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + diff * t;
}
