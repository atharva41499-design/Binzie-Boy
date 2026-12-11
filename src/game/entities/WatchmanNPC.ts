import * as THREE from 'three';
import {
  buildArticulatedArm,
  buildArticulatedLeg,
  buildHumanHead,
  buildHumanTorso,
} from './CharacterArt';
import { DizzyStarsEffect } from './DizzyStarsEffect';

export type WatchmanMode = 'patrol' | 'alert_chase' | 'shaken';

const _wDir = new THREE.Vector3();
const _wStep = new THREE.Vector3();
const _wLook = new THREE.Vector3();

export class WatchmanNPC {
  public readonly id = 'Watchman';
  public readonly root = new THREE.Group();
  public readonly shoulderAnchor = new THREE.Object3D();

  public mode: WatchmanMode = 'patrol';
  public shooCooldown = 0;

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

  private readonly patrolPoints = [
    new THREE.Vector3(-5.8, -11.5, 2.2),
    new THREE.Vector3(-9.2, -11.5, 1.4),
    new THREE.Vector3(-12.6, -11.5, 0.2),
    new THREE.Vector3(-11.4, -11.5, -2.5),
    new THREE.Vector3(-7.6, -11.5, -1.8),
  ];
  private wpIndex = 0;
  private waitTimer = 2.5;
  private targetYaw = -Math.PI / 2;
  private reactionTimer = 0;
  private walkPhase = 0;
  private readonly investigateTarget = new THREE.Vector3();
  private investigateTimer = 0;
  private investigateUrgent = false;
  private shakenPhase: 'panic' | 'dizzy' = 'panic';

  constructor(contactShadowTex?: THREE.Texture) {
    this.root.name = 'Watchman_Tiwari';
    this.root.position.copy(this.patrolPoints[0]);
    this.root.rotation.y = -Math.PI / 2;

    if (contactShadowTex) {
      const shMat = new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.55,
      });
      const shDisc = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), shMat);
      shDisc.rotation.x = -Math.PI / 2;
      shDisc.position.y = 0.009;
      this.root.add(shDisc);
    }

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xb97d58, roughness: 0.68 });
    const khakiMat = new THREE.MeshStandardMaterial({ color: 0x8d7b54, roughness: 0.82 });
    const khakiDarkMat = new THREE.MeshStandardMaterial({ color: 0x5c4f36, roughness: 0.86 });
    const beltMat = new THREE.MeshStandardMaterial({ color: 0x1e1a17, roughness: 0.45 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9b24a, metalness: 0.84, roughness: 0.22, envMapIntensity: 1.3 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x1c1d22, roughness: 0.54 });
    const soleMat = new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.84 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x262425, roughness: 0.82 });

    this.root.add(this.bodyGroup);

    // Articulated Legs & Laced Security Boots
    const lLeg = buildArticulatedLeg({
      x: -0.105,
      hipY: 0.80,
      pantsMat: khakiDarkMat,
      shoeMat: bootMat,
      soleMat,
      shoeStyle: 'boot',
    });
    const rLeg = buildArticulatedLeg({
      x: 0.105,
      hipY: 0.80,
      pantsMat: khakiDarkMat,
      shoeMat: bootMat,
      soleMat,
      shoeStyle: 'boot',
    });
    this.legL = lLeg.root;
    this.kneeL = lLeg.joint;
    this.legR = rLeg.root;
    this.kneeR = rLeg.joint;
    this.bodyGroup.add(this.legL, this.legR);

    // Contoured Khaki Uniform Torso + Epaulettes + Leather Belt + Brass Buckle & Badge
    const torsoGroup = buildHumanTorso({
      style: 'uniform',
      topMat: khakiMat,
      skinMat,
      collarMat: khakiDarkMat,
      pantsMat: khakiDarkMat,
      scaleX: 1.13,
      scaleZ: 0.76,
      y: 0.80,
    });
    this.bodyGroup.add(torsoGroup);

    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.024, 8, 18), beltMat);
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1.1, 0.78, 1.0);
    belt.position.y = 0.84;
    this.bodyGroup.add(belt);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.052, 0.026), brassMat);
    buckle.position.set(0, 0.84, 0.154);
    this.bodyGroup.add(buckle);

    const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 10), brassMat);
    badge.rotation.x = Math.PI / 2;
    badge.position.set(0.088, 1.24, 0.148);
    this.bodyGroup.add(badge);

    for (const sx of [-0.155, 0.155]) {
      const epaulette = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.068, 4, 8), khakiDarkMat);
      epaulette.rotation.z = Math.PI / 2 + (sx < 0 ? 0.18 : -0.18);
      epaulette.position.set(sx, 1.385, 0.005);
      this.bodyGroup.add(epaulette);
    }

    // Two sculpted uniform chest pockets + button flaps
    for (const px of [-0.088, 0.088]) {
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.072, 0.012), khakiDarkMat);
      pocket.position.set(px, 1.155, 0.140);
      this.bodyGroup.add(pocket);
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 6), brassMat);
      btn.position.set(px, 1.175, 0.148);
      this.bodyGroup.add(btn);
    }

    this.shoulderAnchor.position.set(0, 1.4, -0.17);
    this.bodyGroup.add(this.shoulderAnchor);

    const silverMat = new THREE.MeshStandardMaterial({ color: 0xd5dce4, metalness: 0.84, roughness: 0.24 });

    // Articulated Arms + Wristwatch + Handheld Security Torch on Forearm
    const lArm = buildArticulatedArm({
      x: -0.205,
      shoulderY: 1.325,
      upperMat: khakiMat,
      forearmMat: khakiMat,
      skinMat,
      wristAccessory: { mat: silverMat, type: 'watch' },
      isLeft: true,
    });
    const rArm = buildArticulatedArm({
      x: 0.205,
      shoulderY: 1.325,
      upperMat: khakiMat,
      forearmMat: khakiMat,
      skinMat,
      isLeft: false,
    });
    this.armL = lArm.root;
    this.elbowL = lArm.joint;
    this.armR = rArm.root;
    this.elbowR = rArm.joint;
    this.bodyGroup.add(this.armL, this.armR);

    // Security Torch held cleanly in right hand
    const torchBody = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.18, 10), bootMat);
    torchBody.rotation.x = Math.PI / 2;
    torchBody.position.set(0, -0.22, 0.075);
    this.elbowR.add(torchBody);
    const torchLens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.022, 0.03, 10),
      new THREE.MeshBasicMaterial({ color: 0xffe49c }),
    );
    torchLens.rotation.x = Math.PI / 2;
    torchLens.position.set(0, -0.22, 0.17);
    this.elbowR.add(torchLens);

    // Sculpted Head + Peaked Cap + Handlebar Mustache
    this.headGroup = buildHumanHead({
      skinMat,
      hairMat,
      accentMat: khakiDarkMat,
      goldMat: brassMat,
      hairStyle: 'peaked_cap',
      mustache: 'handlebar',
      lipColor: 0x91544a,
    });
    this.headGroup.position.set(0, 1.60, 0.015);
    this.bodyGroup.add(this.headGroup);

    this.dizzyStars = new DizzyStarsEffect(1.86);
    this.bodyGroup.add(this.dizzyStars.root);
  }

  public triggerShaken(duration = 2.6, phase: 'panic' | 'dizzy' = 'panic') {
    this.mode = 'shaken';
    this.shakenPhase = phase;
    this.reactionTimer = duration;
    this.shooCooldown = 4.6;
    this.investigateTimer = 0;
    this.dizzyStars.setActive(phase === 'dizzy');
  }

  public triggerDizzyStun(duration = 2.6) {
    this.triggerShaken(duration, 'dizzy');
  }

  public sendToInvestigate(target: THREE.Vector3, duration = 6.0, urgent = false) {
    this.investigateTarget.copy(target);
    this.investigateTarget.y = -11.5;
    this.investigateTimer = duration;
    this.investigateUrgent = urgent;
    if (this.mode !== 'shaken') {
      this.mode = 'alert_chase';
    }
  }

  public reset() {
    this.mode = 'patrol';
    this.wpIndex = 0;
    this.waitTimer = 2.5;
    this.shooCooldown = 0;
    this.reactionTimer = 0;
    this.shakenPhase = 'panic';
    this.dizzyStars.setActive(false);
    this.investigateTimer = 0;
    this.investigateUrgent = false;
    this.root.position.copy(this.patrolPoints[0]);
    this.root.rotation.y = -Math.PI / 2;
    this.bodyGroup.rotation.set(0, 0, 0);
  }

  public update(
    dt: number,
    browniePos: THREE.Vector3,
    brownieOnGroundFloor: boolean,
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
        // Left hand rubs dizzy cap/temple while right hand holding torch drops low for balance
        this.armL.rotation.set(-1.75 + Math.sin(t * 5.2) * 0.08, 0, -0.22);
        this.armR.rotation.set(-0.24 + Math.sin(t * 3.4) * 0.12, 0, 0.30);
        this.elbowL.rotation.x = -1.65;
        this.elbowR.rotation.x = -0.35;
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
        this.mode = brownieOnGroundFloor ? 'alert_chase' : 'patrol';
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

    if (this.investigateTimer > 0) {
      this.investigateTimer = Math.max(0, this.investigateTimer - dt);
    }

    const distToCat = this.root.position.distanceTo(browniePos);
    if (brownieOnGroundFloor && distToCat < 4.8 && browniePos.x < -7.5) {
      this.mode = 'alert_chase';
    } else if (this.investigateTimer > 0) {
      this.mode = 'alert_chase';
    } else if (this.mode === 'alert_chase' && (!brownieOnGroundFloor || distToCat > 6.5)) {
      this.mode = 'patrol';
    }

    const chasingCat = brownieOnGroundFloor && distToCat < 4.8 && browniePos.x < -7.5;
    const goal =
      this.mode === 'alert_chase'
        ? chasingCat
          ? _wLook.set(
              THREE.MathUtils.clamp(browniePos.x, -19.8, -5.2),
              -11.5,
              THREE.MathUtils.clamp(browniePos.z, -6.5, 6.5),
            )
          : this.investigateTarget
        : this.patrolPoints[this.wpIndex];

    let activeSpeed = 0;
    const dist = this.root.position.distanceTo(goal);
    const stopDist = this.mode === 'alert_chase' ? 0.78 : 0.22;

    if (dist > stopDist) {
      _wDir.copy(goal).sub(this.root.position);
      _wDir.y = 0;
      if (_wDir.lengthSq() > 1e-6) _wDir.normalize();
      const spd = this.mode === 'alert_chase' ? (this.investigateUrgent ? 1.8 : 1.52) : 1.08;
      _wStep.copy(this.root.position).addScaledVector(_wDir, spd * dt);
      const next = canPassThrough(this.root.position, _wStep);
      next.y = -11.5;
      this.root.position.copy(next);
      this.targetYaw = Math.atan2(_wDir.x, _wDir.z);
      activeSpeed = spd;
    } else if (this.mode === 'patrol') {
      this.waitTimer -= dt;
      if (this.waitTimer <= 0) {
        this.wpIndex = (this.wpIndex + 1) % this.patrolPoints.length;
        this.waitTimer = 2.8;
      }
    } else {
      _wLook.copy(browniePos).sub(this.root.position);
      if (_wLook.lengthSq() > 0.01) {
        this.targetYaw = Math.atan2(_wLook.x, _wLook.z);
      }
    }

    this.root.rotation.y = lerpAngle(this.root.rotation.y, this.targetYaw, 1 - Math.exp(-7 * dt));

    if (activeSpeed > 0.1) {
      this.walkPhase += dt * 7.2;
      const s = Math.sin(this.walkPhase);
      this.legL.rotation.x = s * 0.40;
      this.legR.rotation.x = -s * 0.40;
      this.kneeL.rotation.x = Math.max(0.05, -s * 0.42 + 0.1);
      this.kneeR.rotation.x = Math.max(0.05, s * 0.42 + 0.1);
      this.armL.rotation.x = -s * 0.32;
      this.armR.rotation.x = this.mode === 'alert_chase' ? -0.68 : -0.35 + s * 0.16;
      this.elbowL.rotation.x = THREE.MathUtils.damp(this.elbowL.rotation.x, -0.28, 10, dt);
      this.elbowR.rotation.x = THREE.MathUtils.damp(
        this.elbowR.rotation.x,
        this.mode === 'alert_chase' ? -0.78 : -0.62,
        10,
        dt,
      );
    } else {
      this.legL.rotation.x = THREE.MathUtils.damp(this.legL.rotation.x, 0, 10, dt);
      this.legR.rotation.x = THREE.MathUtils.damp(this.legR.rotation.x, 0, 10, dt);
      this.kneeL.rotation.x = THREE.MathUtils.damp(this.kneeL.rotation.x, 0.05, 10, dt);
      this.kneeR.rotation.x = THREE.MathUtils.damp(this.kneeR.rotation.x, 0.05, 10, dt);
      this.armL.rotation.x = THREE.MathUtils.damp(this.armL.rotation.x, -0.12, 10, dt);
      this.armR.rotation.x = THREE.MathUtils.damp(this.armR.rotation.x, -0.45, 10, dt);
      this.elbowL.rotation.x = THREE.MathUtils.damp(this.elbowL.rotation.x, -0.24, 10, dt);
      this.elbowR.rotation.x = THREE.MathUtils.damp(this.elbowR.rotation.x, -0.68, 10, dt);
    }
  }
}

function lerpAngle(a: number, b: number, t: number): number {
  const diff = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + diff * t;
}
