import * as THREE from 'three';
import {
  buildRivalCat,
  type RivalCatCoat,
  type SculptedRivalCatResult,
} from './AnimalBuilders';

export type RivalCatSpeaker = 'Shera' | 'Bhura' | 'Misty';

export interface RivalCatConfig {
  id: RivalCatSpeaker;
  title: string;
  coat: RivalCatCoat;
  homePos: THREE.Vector3;
  patrolBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  floorY: number;
}

export class RivalCatNPC {
  public readonly id: RivalCatSpeaker;
  public readonly title: string;
  public readonly coat: RivalCatCoat;
  public readonly root = new THREE.Group();
  public readonly homePos: THREE.Vector3;
  public readonly floorY: number;

  public state: 'patrol' | 'hissing' | 'fighting' | 'retreating' = 'patrol';
  public retreatTimer = 0;
  public fightsLost = 0;

  private readonly rig: SculptedRivalCatResult;
  private readonly patrolBounds: RivalCatConfig['patrolBounds'];
  private readonly targetPos = new THREE.Vector3();
  private patrolWait = 1.2;
  private gaitTime = 0;
  private fightClock = 0;
  private knockedOutTimer = 0;
  private hissCooldown = 0;

  constructor(
    config: RivalCatConfig,
    contactShadowTex?: THREE.Texture,
    furBumpTex?: THREE.Texture,
  ) {
    this.id = config.id;
    this.title = config.title;
    this.coat = config.coat;
    this.homePos = config.homePos.clone();
    this.patrolBounds = { ...config.patrolBounds };
    this.floorY = config.floorY;

    this.root.name = `RivalCat_${config.id}`;
    this.root.position.copy(this.homePos);
    this.targetPos.copy(this.homePos);

    this.rig = buildRivalCat(config.coat, furBumpTex);
    this.root.add(this.rig.group);

    if (contactShadowTex) {
      const shMat = new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.48,
      });
      const disc = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.60), shMat);
      disc.rotation.x = -Math.PI / 2;
      disc.position.y = 0.008;
      this.root.add(disc);
    }
  }

  public startFight() {
    this.state = 'fighting';
    this.fightClock = 0;
  }

  public finishFightRetreat() {
    this.state = 'retreating';
    this.retreatTimer = 11.0;
    this.knockedOutTimer = 0.45;
    this.fightsLost += 1;
    this.targetPos.set(
      this.homePos.x + (Math.random() > 0.5 ? 1.4 : -1.4),
      this.floorY,
      this.homePos.z + (Math.random() > 0.5 ? 1.4 : -1.4),
    );
    this.targetPos.x = THREE.MathUtils.clamp(this.targetPos.x, this.patrolBounds.minX, this.patrolBounds.maxX);
    this.targetPos.z = THREE.MathUtils.clamp(this.targetPos.z, this.patrolBounds.minZ, this.patrolBounds.maxZ);
  }

  public reset() {
    this.state = 'patrol';
    this.retreatTimer = 0;
    this.knockedOutTimer = 0;
    this.fightsLost = 0;
    this.hissCooldown = 0;
    this.root.position.copy(this.homePos);
    this.targetPos.copy(this.homePos);
  }

  public update(
    dt: number,
    browniePos: THREE.Vector3,
    onHiss?: (cat: RivalCatNPC) => void,
  ) {
    const t = performance.now() * 0.001;
    this.hissCooldown = Math.max(0, this.hissCooldown - dt);

    const sameLevel = Math.abs(browniePos.y - this.floorY) < 1.35;
    const distToCat = sameLevel ? this.root.position.distanceTo(browniePos) : 999;

    if (this.state === 'retreating') {
      this.retreatTimer -= dt;
      if (this.retreatTimer <= 0) {
        this.state = 'patrol';
      }
    } else if (this.state !== 'fighting') {
      if (sameLevel && distToCat < 3.1) {
        if (this.state !== 'hissing' && this.hissCooldown <= 0) {
          this.hissCooldown = 7.5;
          onHiss?.(this);
        }
        this.state = 'hissing';
      } else {
        this.state = 'patrol';
      }
    }

    let speed = 0;

    if (this.state === 'fighting') {
      this.fightClock += dt;
      // Scramble aggressively into center scuffle and spin/tumble
      const dx = browniePos.x - this.root.position.x;
      const dz = browniePos.z - this.root.position.z;
      const d = Math.hypot(dx, dz);
      const targetYaw = Math.atan2(dx, dz) + Math.sin(this.fightClock * 16) * 0.6;
      this.root.rotation.y += Math.atan2(
        Math.sin(targetYaw - this.root.rotation.y),
        Math.cos(targetYaw - this.root.rotation.y),
      ) * (1 - Math.exp(-20 * dt));

      if (d > 0.34) {
        this.root.position.x += (dx / d) * dt * 2.9;
        this.root.position.z += (dz / d) * dt * 2.9;
      } else {
        this.root.position.x += (-dz / Math.max(0.1, d)) * Math.sin(this.fightClock * 12) * dt * 1.4;
        this.root.position.z += (dx / Math.max(0.1, d)) * Math.sin(this.fightClock * 12) * dt * 1.4;
      }
      this.root.position.x = THREE.MathUtils.clamp(this.root.position.x, this.patrolBounds.minX, this.patrolBounds.maxX);
      this.root.position.z = THREE.MathUtils.clamp(this.root.position.z, this.patrolBounds.minZ, this.patrolBounds.maxZ);
      this.root.position.y = this.floorY + Math.abs(Math.sin(this.fightClock * 20)) * 0.10;

      this.rig.bodyRig.position.y = 0.168;
      this.rig.bodyRig.rotation.x = Math.sin(this.fightClock * 24) * 0.34;
      this.rig.bodyRig.rotation.z = Math.cos(this.fightClock * 30) * 0.44;
      this.rig.jawGroup.rotation.x = 0.48;
      this.rig.earL.rotation.z = 1.05;
      this.rig.earR.rotation.z = -1.05;
      this.rig.legs.forEach((leg, idx) => {
        const phase = this.fightClock * 32 + idx * (Math.PI * 0.5);
        leg.rotation.x = (idx < 2 ? -1.35 : 0.6) + Math.sin(phase) * 0.65;
      });
      this.rig.tailSegs.forEach((seg, idx) => {
        seg.rotation.x = idx === 0 ? 1.25 : 0.32;
        seg.rotation.y = Math.sin(this.fightClock * 22 + idx) * 0.28;
      });
      return;
    }

    // Brief cartoonish KO stagger after losing a fight before dashing away
    if (this.state === 'retreating' && this.knockedOutTimer > 0) {
      this.knockedOutTimer = Math.max(0, this.knockedOutTimer - dt);
      const u = 1 - this.knockedOutTimer / 0.45;
      this.root.position.y = this.floorY + Math.sin(u * Math.PI) * 0.16;
      this.root.rotation.y += dt * 12;
      this.rig.bodyRig.rotation.z = Math.sin(u * Math.PI * 4) * 0.36;
      this.rig.bodyRig.rotation.x = -0.22;
      this.rig.earL.rotation.z = 0.85;
      this.rig.earR.rotation.z = -0.85;
      return;
    }

    if (this.state === 'hissing') {
      const targetYaw = Math.atan2(
        browniePos.x - this.root.position.x,
        browniePos.z - this.root.position.z,
      );
      this.root.rotation.y += Math.atan2(
        Math.sin(targetYaw - this.root.rotation.y),
        Math.cos(targetYaw - this.root.rotation.y),
      ) * (1 - Math.exp(-10 * dt));

      // Classic Halloween arched back & puffed upright tail
      this.root.position.y = this.floorY;
      this.rig.bodyRig.position.y = THREE.MathUtils.damp(this.rig.bodyRig.position.y, 0.175, 10, dt);
      this.rig.bodyRig.rotation.x = THREE.MathUtils.damp(this.rig.bodyRig.rotation.x, -0.10, 10, dt);
      this.rig.bodyRig.rotation.z = THREE.MathUtils.damp(this.rig.bodyRig.rotation.z, 0, 10, dt);
      this.rig.jawGroup.rotation.x = 0.28 + Math.sin(t * 14) * 0.08;
      this.rig.earL.rotation.z = THREE.MathUtils.damp(this.rig.earL.rotation.z, 0.85, 12, dt);
      this.rig.earR.rotation.z = THREE.MathUtils.damp(this.rig.earR.rotation.z, -0.85, 12, dt);
      this.rig.legs.forEach((leg) => {
        leg.rotation.x = THREE.MathUtils.damp(leg.rotation.x, 0, 10, dt);
      });
      this.rig.tailSegs.forEach((seg, idx) => {
        seg.rotation.x = idx === 0 ? 1.25 : 0.18;
        seg.rotation.y = Math.sin(t * 6 + idx) * 0.12;
      });
      return;
    }

    // Patrol or Retreating walk
    const dx = this.targetPos.x - this.root.position.x;
    const dz = this.targetPos.z - this.root.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.08) {
      speed = this.state === 'retreating' ? 2.15 : 0.85;
      const step = Math.min(dist, speed * dt);
      this.root.position.x += (dx / dist) * step;
      this.root.position.z += (dz / dist) * step;
      const targetYaw = Math.atan2(dx, dz);
      this.root.rotation.y += Math.atan2(
        Math.sin(targetYaw - this.root.rotation.y),
        Math.cos(targetYaw - this.root.rotation.y),
      ) * (1 - Math.exp(-8 * dt));
    } else {
      this.patrolWait -= dt;
      if (this.patrolWait <= 0) {
        this.patrolWait = 2.0 + Math.random() * 2.4;
        this.targetPos.set(
          THREE.MathUtils.lerp(this.patrolBounds.minX, this.patrolBounds.maxX, Math.random()),
          this.floorY,
          THREE.MathUtils.lerp(this.patrolBounds.minZ, this.patrolBounds.maxZ, Math.random()),
        );
      }
    }

    this.root.position.y = this.floorY;
    this.rig.bodyRig.position.y = THREE.MathUtils.damp(this.rig.bodyRig.position.y, 0.145, 10, dt);
    this.rig.bodyRig.rotation.x = THREE.MathUtils.damp(this.rig.bodyRig.rotation.x, 0, 10, dt);
    this.rig.bodyRig.rotation.z = THREE.MathUtils.damp(this.rig.bodyRig.rotation.z, 0, 10, dt);
    this.rig.jawGroup.rotation.x = THREE.MathUtils.damp(this.rig.jawGroup.rotation.x, 0, 10, dt);
    this.rig.earL.rotation.z = THREE.MathUtils.damp(this.rig.earL.rotation.z, 0.24, 10, dt);
    this.rig.earR.rotation.z = THREE.MathUtils.damp(this.rig.earR.rotation.z, -0.24, 10, dt);

    if (speed > 0.05) {
      this.gaitTime += dt * (this.state === 'retreating' ? 14 : 7.5);
      this.rig.legs.forEach((leg, idx) => {
        const p = idx % 2 === 0 ? 0 : Math.PI;
        leg.rotation.x = Math.sin(this.gaitTime + p + (idx >= 2 ? 0.35 : 0)) * 0.48;
      });
    } else {
      this.rig.legs.forEach((leg) => {
        leg.rotation.x = THREE.MathUtils.damp(leg.rotation.x, 0, 10, dt);
      });
    }

    this.rig.tailSegs.forEach((seg, idx) => {
      seg.rotation.x = idx === 0 ? 0.45 : 0.2;
      seg.rotation.y = Math.sin(t * 2.8 - idx * 0.6) * 0.14;
    });
  }
}
