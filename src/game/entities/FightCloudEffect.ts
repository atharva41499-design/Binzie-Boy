import * as THREE from 'three';
import type { RivalCatCoat } from './AnimalBuilders';

const _fcDir = new THREE.Vector3();
const _fcUp = new THREE.Vector3(0, 1, 0);

interface CloudPuff {
  mesh: THREE.Mesh;
  angle: number;
  elev: number;
  radius: number;
  speed: number;
  baseScale: number;
  phase: number;
}

interface PopPart {
  group: THREE.Group;
  azim: number;
  elev: number;
  tiltZ: number;
  isRival: boolean;
}

/**
 * Tom & Jerry style cartoon scuffle dust cloud:
 * billowing luminous puffs, glowing comic core + aura sprite, flashing impact stars,
 * and 2-3 frame quantized popping paws, tails, and furious cat heads.
 */
export class FightCloudEffect {
  public readonly root = new THREE.Group();

  private readonly puffs: CloudPuff[] = [];
  private readonly stars: Array<{ group: THREE.Group; phase: number; radius: number }> = [];
  private readonly popParts: PopPart[] = [];
  private readonly coreGlowMesh: THREE.Mesh;
  private readonly coreGlowMat: THREE.MeshBasicMaterial;
  private readonly auraSprite: THREE.Sprite;
  private readonly auraSpriteMat: THREE.SpriteMaterial;

  private readonly cloudMat: THREE.MeshStandardMaterial;
  private readonly cloudWarmMat: THREE.MeshStandardMaterial;
  private readonly starYellowMat: THREE.MeshBasicMaterial;
  private readonly starOrangeMat: THREE.MeshBasicMaterial;
  private readonly rivalCoatMat: THREE.MeshStandardMaterial;
  private readonly rivalAccentMat: THREE.MeshStandardMaterial;
  private readonly rivalPawMat: THREE.MeshStandardMaterial;

  private readonly disposables: Array<{ dispose: () => void }> = [];
  private clock = 0;

  constructor(glowHaloTex: THREE.Texture) {
    this.root.name = 'TomJerryFightCloud';
    this.root.visible = false;

    this.cloudMat = new THREE.MeshStandardMaterial({
      color: 0xfff5e4,
      emissive: 0xffc668,
      emissiveIntensity: 0.72,
      roughness: 0.85,
      transparent: true,
      opacity: 0.94,
    });
    this.cloudWarmMat = new THREE.MeshStandardMaterial({
      color: 0xffe4b8,
      emissive: 0xff9d3b,
      emissiveIntensity: 0.65,
      roughness: 0.85,
      transparent: true,
      opacity: 0.9,
    });
    this.starYellowMat = new THREE.MeshBasicMaterial({ color: 0xffea70 });
    this.starOrangeMat = new THREE.MeshBasicMaterial({ color: 0xff6b2b });

    // Brownie pop-part materials (orange-ginger tabby + cream paws/fangs)
    const brownieOrangeMat = new THREE.MeshStandardMaterial({
      color: 0xdf7b2a,
      emissive: 0x552205,
      emissiveIntensity: 0.35,
      roughness: 0.78,
    });
    const brownieStripeMat = new THREE.MeshStandardMaterial({
      color: 0x9b4510,
      roughness: 0.8,
    });
    const creamPawMat = new THREE.MeshStandardMaterial({
      color: 0xfff3de,
      roughness: 0.75,
    });
    const clawMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const eyeScleraMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    const mouthMat = new THREE.MeshBasicMaterial({ color: 0xb91c1c });

    // Rival pop-part materials (tinted cleanly on start(coat))
    this.rivalCoatMat = new THREE.MeshStandardMaterial({
      color: 0x24262b,
      emissive: 0x18181f,
      emissiveIntensity: 0.25,
      roughness: 0.78,
    });
    this.rivalAccentMat = new THREE.MeshStandardMaterial({
      color: 0xf4efe6,
      roughness: 0.78,
    });
    this.rivalPawMat = new THREE.MeshStandardMaterial({
      color: 0xf4efe6,
      roughness: 0.75,
    });

    this.disposables.push(
      this.cloudMat,
      this.cloudWarmMat,
      this.starYellowMat,
      this.starOrangeMat,
      brownieOrangeMat,
      brownieStripeMat,
      creamPawMat,
      clawMat,
      eyeScleraMat,
      pupilMat,
      mouthMat,
      this.rivalCoatMat,
      this.rivalAccentMat,
      this.rivalPawMat,
    );

    // 1. Central radiant comic scuffle core & outer billboard glow halo
    const coreGeo = new THREE.SphereGeometry(0.42, 12, 10);
    this.coreGlowMat = new THREE.MeshBasicMaterial({
      color: 0xffd26a,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.coreGlowMesh = new THREE.Mesh(coreGeo, this.coreGlowMat);
    this.root.add(this.coreGlowMesh);
    this.disposables.push(coreGeo, this.coreGlowMat);

    this.auraSpriteMat = new THREE.SpriteMaterial({
      map: glowHaloTex,
      color: 0xffbd4d,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.auraSprite = new THREE.Sprite(this.auraSpriteMat);
    this.auraSprite.scale.set(1.65, 1.65, 1);
    this.root.add(this.auraSprite);
    this.disposables.push(this.auraSpriteMat);

    // 2. 14 billowing, orbiting scuffle cloud puffs
    const puffGeo = new THREE.SphereGeometry(0.22, 10, 8);
    this.disposables.push(puffGeo);
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(puffGeo, i % 3 === 0 ? this.cloudWarmMat : this.cloudMat);
      this.root.add(m);
      this.puffs.push({
        mesh: m,
        angle: (i / 14) * Math.PI * 2,
        elev: ((i % 5) - 2) * 0.24,
        radius: 0.16 + (i % 3) * 0.08,
        speed: (i % 2 === 0 ? 1 : -1) * (3.8 + (i % 4) * 1.1),
        baseScale: 0.82 + (i % 3) * 0.26,
        phase: i * 0.9,
      });
    }

    // 3. 6 flashing comic 4-point star bursts
    const spikeGeo = new THREE.ConeGeometry(0.055, 0.22, 4);
    this.disposables.push(spikeGeo);
    for (let i = 0; i < 6; i++) {
      const sg = new THREE.Group();
      const sMat = i % 2 === 0 ? this.starYellowMat : this.starOrangeMat;
      const a = new THREE.Mesh(spikeGeo, sMat);
      const b = new THREE.Mesh(spikeGeo, sMat);
      b.rotation.z = Math.PI / 2;
      const c = new THREE.Mesh(spikeGeo, sMat);
      c.rotation.z = Math.PI;
      const d = new THREE.Mesh(spikeGeo, sMat);
      d.rotation.z = -Math.PI / 2;
      sg.add(a, b, c, d);
      this.root.add(sg);
      this.stars.push({
        group: sg,
        phase: i * 1.15,
        radius: 0.42 + (i % 2) * 0.14,
      });
    }

    // Shared geometries for popped cartoon limbs, tails & angry cat heads
    const armGeo = new THREE.CapsuleGeometry(0.036, 0.16, 4, 8);
    const pawGeo = new THREE.SphereGeometry(0.048, 8, 8);
    const clawGeo = new THREE.ConeGeometry(0.009, 0.042, 5);
    const headGeo = new THREE.SphereGeometry(0.095, 10, 8);
    const earGeo = new THREE.ConeGeometry(0.036, 0.075, 4);
    const eyeGeo = new THREE.SphereGeometry(0.022, 8, 6);
    const pupilGeo = new THREE.SphereGeometry(0.011, 6, 6);
    const fangGeo = new THREE.ConeGeometry(0.008, 0.024, 4);
    const mouthGeo = new THREE.BoxGeometry(0.052, 0.032, 0.02);
    const tailSegGeo = new THREE.CapsuleGeometry(0.032, 0.11, 4, 8);
    this.disposables.push(
      armGeo,
      pawGeo,
      clawGeo,
      headGeo,
      earGeo,
      eyeGeo,
      pupilGeo,
      fangGeo,
      mouthGeo,
      tailSegGeo,
    );

    const buildPawLimb = (coatMat: THREE.Material, pawMat: THREE.Material) => {
      const g = new THREE.Group();
      const arm = new THREE.Mesh(armGeo, coatMat);
      arm.position.y = 0.08;
      g.add(arm);
      const paw = new THREE.Mesh(pawGeo, pawMat);
      paw.scale.set(1.05, 0.85, 1.15);
      paw.position.y = 0.19;
      g.add(paw);
      for (const cx of [-0.024, -0.008, 0.008, 0.024]) {
        const cl = new THREE.Mesh(clawGeo, clawMat);
        cl.position.set(cx, 0.23, 0.028);
        cl.rotation.x = 0.32;
        g.add(cl);
      }
      return g;
    };

    const buildAngryHead = (coatMat: THREE.Material, accentMat: THREE.Material) => {
      const g = new THREE.Group();
      const skull = new THREE.Mesh(headGeo, coatMat);
      skull.position.y = 0.08;
      g.add(skull);
      const muzzle = new THREE.Mesh(pawGeo, accentMat);
      muzzle.scale.set(1.15, 0.78, 0.88);
      muzzle.position.set(0, 0.058, 0.075);
      g.add(muzzle);
      for (const sx of [-1, 1]) {
        const ear = new THREE.Mesh(earGeo, coatMat);
        ear.position.set(sx * 0.072, 0.142, -0.01);
        ear.rotation.z = -sx * 0.72; // pinned back angrily!
        g.add(ear);

        const eye = new THREE.Mesh(eyeGeo, eyeScleraMat);
        eye.position.set(sx * 0.036, 0.098, 0.076);
        g.add(eye);
        const pupil = new THREE.Mesh(pupilGeo, pupilMat);
        pupil.scale.set(0.55, 1.2, 1.0);
        pupil.position.set(sx * 0.036, 0.098, 0.094);
        g.add(pupil);
      }
      const mouth = new THREE.Mesh(mouthGeo, mouthMat);
      mouth.position.set(0, 0.045, 0.094);
      g.add(mouth);
      for (const fx of [-0.016, 0.016]) {
        const fang = new THREE.Mesh(fangGeo, clawMat);
        fang.rotation.x = Math.PI;
        fang.position.set(fx, 0.054, 0.102);
        g.add(fang);
      }
      return g;
    };

    const buildTailWhip = (coatMat: THREE.Material, tipMat: THREE.Material) => {
      const g = new THREE.Group();
      const seg1 = new THREE.Mesh(tailSegGeo, coatMat);
      seg1.position.y = 0.07;
      seg1.rotation.z = 0.22;
      g.add(seg1);
      const seg2 = new THREE.Mesh(tailSegGeo, tipMat);
      seg2.position.set(-0.04, 0.18, 0);
      seg2.rotation.z = -0.35;
      g.add(seg2);
      return g;
    };

    const specs: Array<{
      build: () => THREE.Group;
      azim: number;
      elev: number;
      tiltZ: number;
      isRival: boolean;
    }> = [
      { build: () => buildAngryHead(brownieOrangeMat, creamPawMat), azim: 0.4, elev: 0.65, tiltZ: 0.18, isRival: false },
      { build: () => buildPawLimb(brownieOrangeMat, creamPawMat), azim: 1.45, elev: 0.35, tiltZ: -0.22, isRival: false },
      { build: () => buildTailWhip(brownieOrangeMat, brownieStripeMat), azim: 2.35, elev: 0.55, tiltZ: 0.25, isRival: false },
      { build: () => buildPawLimb(brownieOrangeMat, creamPawMat), azim: 3.1, elev: 0.12, tiltZ: 0.16, isRival: false },
      { build: () => buildAngryHead(this.rivalCoatMat, this.rivalAccentMat), azim: -0.95, elev: 0.58, tiltZ: -0.2, isRival: true },
      { build: () => buildPawLimb(this.rivalCoatMat, this.rivalPawMat), azim: -1.85, elev: 0.3, tiltZ: 0.2, isRival: true },
      { build: () => buildTailWhip(this.rivalCoatMat, this.rivalAccentMat), azim: -2.65, elev: 0.48, tiltZ: -0.25, isRival: true },
      { build: () => buildPawLimb(brownieOrangeMat, creamPawMat), azim: 0.9, elev: -0.05, tiltZ: -0.15, isRival: false },
    ];

    for (const sp of specs) {
      const g = sp.build();
      g.visible = false;
      this.root.add(g);
      this.popParts.push({
        group: g,
        azim: sp.azim,
        elev: sp.elev,
        tiltZ: sp.tiltZ,
        isRival: sp.isRival,
      });
    }
  }

  public start(coat: RivalCatCoat) {
    if (coat === 'tuxedo') {
      this.rivalCoatMat.color.setHex(0x202228);
      this.rivalAccentMat.color.setHex(0xf4f1ea);
      this.rivalPawMat.color.setHex(0xf4f1ea);
    } else if (coat === 'tabby') {
      this.rivalCoatMat.color.setHex(0x7c5a3c);
      this.rivalAccentMat.color.setHex(0x332419);
      this.rivalPawMat.color.setHex(0xdccbb4);
    } else {
      // calico_roof (Misty)
      this.rivalCoatMat.color.setHex(0xf5efe6);
      this.rivalAccentMat.color.setHex(0xd96b27);
      this.rivalPawMat.color.setHex(0x262428);
    }
    this.clock = 0;
    this.root.visible = true;
  }

  public stop() {
    this.root.visible = false;
    for (const p of this.popParts) {
      p.group.visible = false;
    }
  }

  public update(dt: number, centerPos: THREE.Vector3, cameraPos: THREE.Vector3, progress: number) {
    if (!this.root.visible) return;
    this.clock += dt;

    // Fade in sharply, hold big cartoon energy, shrink slightly right at KO
    const envelope =
      progress < 0.08
        ? progress / 0.08
        : progress > 0.9
          ? Math.max(0.2, 1 - (progress - 0.9) / 0.1)
          : 1.0;

    this.root.position.set(centerPos.x, centerPos.y + 0.28, centerPos.z);
    this.root.scale.setScalar(0.95 + Math.sin(this.clock * 22) * 0.09);

    // Core glow pulse
    this.coreGlowMesh.scale.setScalar((0.92 + Math.sin(this.clock * 28) * 0.16) * envelope);
    this.coreGlowMat.opacity = (0.44 + Math.sin(this.clock * 32) * 0.14) * envelope;
    this.auraSpriteMat.opacity = (0.68 + Math.cos(this.clock * 24) * 0.14) * envelope;
    const auraScale = (1.55 + Math.sin(this.clock * 18) * 0.22) * envelope;
    this.auraSprite.scale.set(auraScale, auraScale, 1);

    // Billowing boiling dust cloud spheres
    for (let i = 0; i < this.puffs.length; i++) {
      const p = this.puffs[i];
      const ang = p.angle + this.clock * p.speed;
      const r = p.radius * (0.9 + Math.sin(this.clock * 16 + p.phase) * 0.24) * envelope;
      p.mesh.position.set(
        Math.cos(ang) * r,
        p.elev + Math.sin(this.clock * 14 + p.phase) * 0.08,
        Math.sin(ang) * r,
      );
      const s = p.baseScale * (0.86 + Math.abs(Math.sin(this.clock * 18 + p.phase)) * 0.34) * envelope;
      p.mesh.scale.setScalar(s);
    }

    // Comic impact star spikes popping on impact frames
    const steppedFrame = Math.floor(this.clock * 24);
    for (let i = 0; i < this.stars.length; i++) {
      const st = this.stars[i];
      const burstCycle = (steppedFrame + i * 3) % 7;
      const showStar = burstCycle < 2 && envelope > 0.4;
      st.group.visible = showStar;
      if (showStar) {
        const ang = st.phase + steppedFrame * 0.55;
        st.group.position.set(
          Math.cos(ang) * st.radius,
          0.16 + Math.sin(st.phase * 2) * 0.22,
          Math.sin(ang) * st.radius,
        );
        st.group.lookAt(cameraPos);
        const starS = burstCycle === 0 ? 1.15 : 0.85;
        st.group.scale.setScalar(starS * envelope);
      }
    }

    // Base yaw facing camera slightly so silhouettes pop clearly toward the player
    const camYaw = Math.atan2(cameraPos.x - centerPos.x, cameraPos.z - centerPos.z);

    // Quantized 24fps cartoon limb/head pop-outs (active for 2-3 frames, then ducking back in!)
    for (let i = 0; i < this.popParts.length; i++) {
      const part = this.popParts[i];
      const cycle = (steppedFrame + i * 5) % 9;
      const active = cycle < 3 && progress > 0.06 && progress < 0.92;
      part.group.visible = active;
      if (!active) continue;

      const frameU = cycle / 2; // 0, 0.5, 1.0 over 3 frames
      const worldAng = camYaw + part.azim + Math.floor(steppedFrame / 9) * 1.15;
      _fcDir.set(
        Math.sin(worldAng) * Math.cos(part.elev),
        Math.sin(part.elev),
        Math.cos(worldAng) * Math.cos(part.elev),
      ).normalize();

      const popRadius = 0.24 + (cycle === 1 ? 0.16 : 0.09);
      part.group.position.copy(_fcDir).multiplyScalar(popRadius);
      part.group.quaternion.setFromUnitVectors(_fcUp, _fcDir);
      part.group.rotateY(part.isRival ? -0.4 : 0.4);
      part.group.rotateZ(part.tiltZ * (frameU - 0.5));

      const popScale = cycle === 0 ? 1.22 : cycle === 1 ? 1.08 : 0.86;
      part.group.scale.setScalar(popScale * envelope);
    }
  }

  public dispose() {
    for (const d of this.disposables) {
      d.dispose();
    }
  }
}
