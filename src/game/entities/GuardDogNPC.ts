import * as THREE from 'three';
import { buildChainedGuardDog, type SculptedGuardDogResult } from './AnimalBuilders';

const _toCat = new THREE.Vector3();
const _collarWorld = new THREE.Vector3();
const _stakeWorld = new THREE.Vector3();
const _linkPos = new THREE.Vector3();
const _linkDir = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _dummy = new THREE.Object3D();

export class GuardDogNPC {
  public readonly id = 'Kaalu';
  public readonly root = new THREE.Group();
  public readonly dogMeshGroup: THREE.Group;
  public readonly stakePos: THREE.Vector3;
  public readonly chainRadius = 1.95;

  public mode: 'resting' | 'growling' | 'furious_barking' = 'resting';
  public anger = 0;
  public pissedOffOnce = false;

  private readonly dogRig: SculptedGuardDogResult;
  private readonly chainInst: THREE.InstancedMesh;
  private readonly chainCount = 16;
  private readonly restPos: THREE.Vector3;
  private readonly currentPos = new THREE.Vector3();
  private barkCooldown = 0;
  private furiousTimer = 0;
  private lungePullPhase = 0;
  private gaitTime = 0;

  constructor(
    stakePos: THREE.Vector3,
    contactShadowTex?: THREE.Texture,
    furBumpTex?: THREE.Texture,
  ) {
    this.root.name = 'GuardDog_Kaalu';
    this.stakePos = stakePos.clone();
    this.restPos = stakePos.clone().add(new THREE.Vector3(0.32, 0, 0.35));
    this.currentPos.copy(this.restPos);

    this.dogRig = buildChainedGuardDog(furBumpTex);
    this.dogMeshGroup = this.dogRig.group;
    this.dogMeshGroup.position.copy(this.currentPos);
    this.dogMeshGroup.rotation.y = -Math.PI * 0.72;
    this.root.add(this.dogMeshGroup);

    if (contactShadowTex) {
      const shMat = new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.56,
      });
      const disc = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.08), shMat);
      disc.rotation.x = -Math.PI / 2;
      disc.position.y = 0.01;
      this.dogMeshGroup.add(disc);
    }

    // 1-draw-call iron tether chain links connecting stake ring to Kaalu's spiked collar
    const linkGeo = new THREE.TorusGeometry(0.028, 0.0075, 5, 10);
    const chainMat = new THREE.MeshStandardMaterial({
      color: 0x6b7280,
      metalness: 0.85,
      roughness: 0.32,
    });
    this.chainInst = new THREE.InstancedMesh(linkGeo, chainMat, this.chainCount);
    this.chainInst.castShadow = true;
    this.chainInst.frustumCulled = false;
    this.root.add(this.chainInst);

    this.updateChainMesh(0);
  }

  public getDogPosition(): THREE.Vector3 {
    return this.currentPos;
  }

  public pissOff(duration = 5.5) {
    this.anger = 100;
    this.furiousTimer = Math.max(this.furiousTimer, duration);
    this.mode = 'furious_barking';
    this.barkCooldown = Math.min(this.barkCooldown, 0.05);
  }

  public reset() {
    this.mode = 'resting';
    this.anger = 0;
    this.pissedOffOnce = false;
    this.barkCooldown = 0;
    this.furiousTimer = 0;
    this.currentPos.copy(this.restPos);
    this.dogMeshGroup.position.copy(this.currentPos);
    this.dogMeshGroup.rotation.y = -Math.PI * 0.72;
    this.updateChainMesh(0);
  }

  public update(
    dt: number,
    browniePos: THREE.Vector3,
    onBark: (isFirstPissOff: boolean, distToCat: number) => void,
  ) {
    const t = performance.now() * 0.001;
    this.barkCooldown = Math.max(0, this.barkCooldown - dt);
    this.furiousTimer = Math.max(0, this.furiousTimer - dt);

    const onGroundFloor = browniePos.y < -9.0 && browniePos.y > -12.6;
    const distToCat = onGroundFloor ? this.currentPos.distanceTo(browniePos) : 999;

    if (this.furiousTimer > 0 || (onGroundFloor && distToCat < 1.95)) {
      this.anger = Math.min(100, this.anger + dt * 55);
      this.mode = this.furiousTimer > 0 || distToCat < 1.95 ? 'furious_barking' : 'growling';
    } else if (onGroundFloor && distToCat < 2.75) {
      this.anger = Math.max(15, this.anger - dt * 28);
      this.mode = 'growling';
    } else {
      this.anger = Math.max(0, this.anger - dt * 45);
      if (this.anger <= 5) this.mode = 'resting';
    }

    // Target position along the tether toward Brownie (or resting spot by kennel)
    let targetX = this.restPos.x;
    let targetZ = this.restPos.z;
    let targetYaw = -Math.PI * 0.72;
    let moving = false;

    if (this.mode !== 'resting' && onGroundFloor) {
      _toCat.set(browniePos.x - this.stakePos.x, 0, browniePos.z - this.stakePos.z);
      const catDistFromStake = _toCat.length();
      if (catDistFromStake > 0.01) _toCat.divideScalar(catDistFromStake);

      const lungeDist =
        this.mode === 'furious_barking'
          ? Math.min(catDistFromStake - 0.45, this.chainRadius - 0.08)
          : Math.min(catDistFromStake - 0.85, this.chainRadius * 0.62);
      const clampedR = Math.max(0.28, lungeDist);

      targetX = this.stakePos.x + _toCat.x * clampedR;
      targetZ = this.stakePos.z + _toCat.z * clampedR;
      targetYaw = Math.atan2(browniePos.x - this.currentPos.x, browniePos.z - this.currentPos.z);
    }

    const dx = targetX - this.currentPos.x;
    const dz = targetZ - this.currentPos.z;
    const stepDist = Math.hypot(dx, dz);
    if (stepDist > 0.04) {
      moving = true;
      const moveSpeed = this.mode === 'furious_barking' ? 4.4 : 1.9;
      const step = Math.min(stepDist, moveSpeed * dt);
      this.currentPos.x += (dx / stepDist) * step;
      this.currentPos.z += (dz / stepDist) * step;
    }

    this.dogMeshGroup.position.copy(this.currentPos);
    const yawDiff = Math.atan2(
      Math.sin(targetYaw - this.dogMeshGroup.rotation.y),
      Math.cos(targetYaw - this.dogMeshGroup.rotation.y),
    );
    this.dogMeshGroup.rotation.y += yawDiff * (1 - Math.exp(-9 * dt));

    // Animation: sleeping curl vs growling vs furious chain-pulling bark!
    const distFromStake = Math.hypot(
      this.currentPos.x - this.stakePos.x,
      this.currentPos.z - this.stakePos.z,
    );
    const chainTension = THREE.MathUtils.clamp(distFromStake / this.chainRadius, 0, 1);

    if (this.mode === 'furious_barking') {
      this.lungePullPhase += dt * 11;
      const surge = Math.max(0, Math.sin(this.lungePullPhase));
      this.dogRig.bodyGroup.position.y = surge * 0.055;
      this.dogRig.bodyGroup.rotation.x = -0.06 + surge * 0.14;
      this.dogRig.jawGroup.rotation.x = 0.25 + surge * 0.34;
      this.dogRig.headGroup.rotation.x = -0.10 - surge * 0.12;
      this.dogRig.tailGroup.rotation.y = Math.sin(t * 14) * 0.25;
      this.dogRig.tailGroup.rotation.x = -0.35;

      if (this.barkCooldown <= 0 && onGroundFloor) {
        this.barkCooldown = 5.2;
        const first = !this.pissedOffOnce;
        this.pissedOffOnce = true;
        onBark(first, distToCat);
      }
    } else if (this.mode === 'growling') {
      this.dogRig.bodyGroup.position.y = Math.sin(t * 4) * 0.01;
      this.dogRig.bodyGroup.rotation.x = 0.05;
      this.dogRig.jawGroup.rotation.x = 0.14 + Math.sin(t * 16) * 0.04;
      this.dogRig.headGroup.rotation.x = 0.08;
      this.dogRig.tailGroup.rotation.y = Math.sin(t * 5) * 0.12;
      this.dogRig.tailGroup.rotation.x = -0.15;
    } else {
      // Resting guard crouch
      this.dogRig.bodyGroup.position.y = -0.11 + Math.sin(t * 1.6) * 0.008;
      this.dogRig.bodyGroup.rotation.x = 0.04;
      this.dogRig.jawGroup.rotation.x = 0.02;
      this.dogRig.headGroup.rotation.x = 0.24 + Math.sin(t * 1.6) * 0.03;
      this.dogRig.tailGroup.rotation.y = Math.sin(t * 1.5) * 0.05;
      this.dogRig.tailGroup.rotation.x = 0.2;
    }

    // Leg walk / brace animation
    this.dogRig.legs.forEach((leg, idx) => {
      if (this.mode === 'resting') {
        leg.rotation.x = idx < 2 ? -0.95 : 0.85;
      } else if (moving) {
        this.gaitTime += dt * 4.5;
        const p = idx % 2 === 0 ? 0 : Math.PI;
        leg.rotation.x = Math.sin(this.gaitTime + p + (idx >= 2 ? 0.5 : 0)) * 0.52;
      } else if (this.mode === 'furious_barking') {
        leg.rotation.x = idx < 2 ? -0.25 + Math.sin(this.lungePullPhase + idx) * 0.24 : 0.25;
      } else {
        leg.rotation.x = THREE.MathUtils.damp(leg.rotation.x, 0, 10, dt);
      }
    });

    this.dogMeshGroup.updateMatrixWorld(true);
    this.updateChainMesh(chainTension);
  }

  private updateChainMesh(tension: number) {
    _stakeWorld.set(this.stakePos.x, this.stakePos.y + 0.16, this.stakePos.z);
    this.dogRig.collarAnchor.getWorldPosition(_collarWorld);
    const sagAmount = (1 - tension * 0.88) * 0.18;

    _linkDir.subVectors(_collarWorld, _stakeWorld);
    if (_linkDir.lengthSq() > 1e-5) {
      _linkDir.normalize();
    } else {
      _linkDir.set(0, 0, 1);
    }

    for (let i = 0; i < this.chainCount; i++) {
      const u = (i + 0.5) / this.chainCount;
      _linkPos.lerpVectors(_stakeWorld, _collarWorld, u);
      _linkPos.y -= Math.sin(u * Math.PI) * sagAmount;
      _linkPos.y = Math.max(this.stakePos.y + 0.025, _linkPos.y);

      _dummy.position.copy(_linkPos);
      _dummy.quaternion.setFromUnitVectors(_up, _linkDir);
      _dummy.rotateY(i % 2 === 0 ? 0 : Math.PI / 2);
      _dummy.rotateX(Math.PI / 2);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      this.chainInst.setMatrixAt(i, _dummy.matrix);
    }
    this.chainInst.instanceMatrix.needsUpdate = true;
  }
}
