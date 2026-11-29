import * as THREE from 'three';
import {
  buildArticulatedArm,
  buildArticulatedLeg,
  buildHumanHead,
  buildHumanTorso,
} from './CharacterArt';

const _mLook = new THREE.Vector3();

function buildHeartGeometry(size = 0.045): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -0.7 * size);
  s.bezierCurveTo(0.8 * size, -0.2 * size, 1.15 * size, 0.55 * size, 0.55 * size, 0.9 * size);
  s.bezierCurveTo(0.2 * size, 1.1 * size, 0, 0.78 * size, 0, 0.55 * size);
  s.bezierCurveTo(0, 0.78 * size, -0.2 * size, 1.1 * size, -0.55 * size, 0.9 * size);
  s.bezierCurveTo(-1.15 * size, 0.55 * size, -0.8 * size, -0.2 * size, 0, -0.7 * size);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.015 * (size / 0.045),
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

export class MinuNPC {
  public readonly id = 'Minu';
  public readonly root = new THREE.Group();
  public crushEarned = false;

  private readonly bodyGroup = new THREE.Group();
  private readonly headGroup: THREE.Group;
  private readonly armL: THREE.Group;
  private readonly armR: THREE.Group;
  private readonly elbowL: THREE.Group;
  private readonly elbowR: THREE.Group;
  private readonly hearts: Array<{ mesh: THREE.Mesh; age: number; velY: number; sway: number }> = [];
  private crushPulse = 0;

  constructor(pos: THREE.Vector3, contactShadowTex?: THREE.Texture) {
    this.root.name = 'Minu_Local_Gangster';
    this.root.position.copy(pos);
    this.root.rotation.y = Math.PI * 0.35;

    if (contactShadowTex) {
      const shMat = new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.56,
      });
      const disc = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.66), shMat);
      disc.rotation.x = -Math.PI / 2;
      disc.position.y = 0.008;
      this.root.add(disc);
    }

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xc48b69, roughness: 0.64 });
    const leatherMat = new THREE.MeshStandardMaterial({
      color: 0x691826,
      roughness: 0.36,
      metalness: 0.16,
      envMapIntensity: 1.1,
    });
    const innerTopMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1f, roughness: 0.78 });
    const cargoMat = new THREE.MeshStandardMaterial({ color: 0x242933, roughness: 0.85 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x151518, roughness: 0.50 });
    const soleMat = new THREE.MeshStandardMaterial({ color: 0x0d0d10, roughness: 0.82 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x191519, roughness: 0.72 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xebc24b,
      metalness: 0.86,
      roughness: 0.2,
      envMapIntensity: 1.35,
    });

    this.root.add(this.bodyGroup);

    // Articulated Legs & Combat Boots (confident slight wide biker stance)
    const lLeg = buildArticulatedLeg({
      x: -0.098,
      hipY: 0.80,
      pantsMat: cargoMat,
      shoeMat: bootMat,
      soleMat,
      shoeStyle: 'boot',
    });
    lLeg.root.rotation.z = -0.04;
    lLeg.joint.rotation.x = 0.06;
    const rLeg = buildArticulatedLeg({
      x: 0.098,
      hipY: 0.80,
      pantsMat: cargoMat,
      shoeMat: bootMat,
      soleMat,
      shoeStyle: 'boot',
    });
    rLeg.root.rotation.z = 0.04;
    rLeg.joint.rotation.x = 0.06;
    this.bodyGroup.add(lLeg.root, rLeg.root);

    // Inner Cropped Top + Sculpted Leather Biker Jacket + Lapels & Gold Chain
    const torsoGroup = buildHumanTorso({
      style: 'biker',
      topMat: leatherMat,
      skinMat,
      collarMat: leatherMat,
      pantsMat: cargoMat,
      scaleX: 1.08,
      scaleZ: 0.74,
      y: 0.86,
      hipY: 0.80,
    });
    this.bodyGroup.add(torsoGroup);

    const innerWaist = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.144, 0.18, 14), innerTopMat);
    innerWaist.scale.set(1.06, 1.0, 0.74);
    innerWaist.position.y = 0.84;
    this.bodyGroup.add(innerWaist);

    // Sculpted flared biker lapels + silver zip detail
    const lapelShape = new THREE.Shape();
    lapelShape.moveTo(0, 0);
    lapelShape.lineTo(0.052, 0.035);
    lapelShape.lineTo(0.018, 0.18);
    lapelShape.lineTo(-0.012, 0.14);
    lapelShape.closePath();
    const lapelGeo = new THREE.ExtrudeGeometry(lapelShape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.002,
      bevelSegments: 1,
    });
    for (const sx of [-1, 1]) {
      const lapel = new THREE.Mesh(lapelGeo, leatherMat);
      lapel.scale.x = sx;
      lapel.position.set(sx * 0.032, 1.18, 0.105);
      lapel.rotation.x = -0.18;
      this.bodyGroup.add(lapel);
    }

    const silverMat = new THREE.MeshStandardMaterial({ color: 0xd5dce4, metalness: 0.86, roughness: 0.22 });
    const zipLine = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.26, 6), silverMat);
    zipLine.position.set(0.028, 1.07, 0.118);
    this.bodyGroup.add(zipLine);

    const goldChain = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.01, 6, 16), goldMat);
    goldChain.rotation.x = Math.PI / 2 - 0.35;
    goldChain.position.set(0, 1.33, 0.072);
    this.bodyGroup.add(goldChain);

    const medallion = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.008, 10), goldMat);
    medallion.rotation.x = Math.PI / 2;
    medallion.position.set(0, 1.26, 0.142);
    this.bodyGroup.add(medallion);

    // Articulated Arms (swagger pose -> waves fondly when Brownie visits)
    const lArm = buildArticulatedArm({
      x: -0.20,
      shoulderY: 1.35,
      upperMat: leatherMat,
      forearmMat: leatherMat,
      skinMat,
      wristAccessory: { mat: goldMat, type: 'watch' },
      isLeft: true,
    });
    lArm.root.rotation.set(-0.18, 0, -0.16);
    lArm.joint.rotation.x = -0.35;
    const rArm = buildArticulatedArm({
      x: 0.20,
      shoulderY: 1.35,
      upperMat: leatherMat,
      forearmMat: leatherMat,
      skinMat,
      wristAccessory: { mat: goldMat, type: 'bangle' },
      isLeft: false,
    });
    rArm.root.rotation.set(0.08, 0, 0.16);
    rArm.joint.rotation.x = -0.28;
    this.armL = lArm.root;
    this.elbowL = lArm.joint;
    this.armR = rArm.root;
    this.elbowR = rArm.joint;
    this.bodyGroup.add(this.armL, this.armR);

    // Sculpted Head + Bob Hair + Street Cap + Aviators + Gold Hoops
    this.headGroup = buildHumanHead({
      skinMat,
      hairMat,
      accentMat: leatherMat,
      goldMat,
      hairStyle: 'street_cap_bob',
      glasses: 'aviator',
      lipColor: 0x9e2a3b,
      earrings: true,
    });
    this.headGroup.position.set(0, 1.59, 0.015);
    this.bodyGroup.add(this.headGroup);

    // Pool 4 floating 3D pink crush hearts
    const heartGeo = buildHeartGeometry(0.045);
    const heartMat = new THREE.MeshStandardMaterial({
      color: 0xff4d88,
      emissive: 0xd91c5c,
      emissiveIntensity: 0.65,
      roughness: 0.35,
    });
    for (let i = 0; i < 4; i++) {
      const hm = new THREE.Mesh(heartGeo, heartMat);
      hm.visible = false;
      this.root.add(hm);
      this.hearts.push({ mesh: hm, age: -1, velY: 0.42 + i * 0.06, sway: i * 1.4 });
    }
  }

  public triggerCrushReact() {
    this.crushPulse = 2.4;
    for (let i = 0; i < this.hearts.length; i++) {
      const h = this.hearts[i];
      h.age = -i * 0.18;
      h.mesh.position.set((Math.random() - 0.5) * 0.35, 1.72, 0.15);
      h.mesh.visible = true;
    }
  }

  public reset() {
    this.crushEarned = false;
    this.crushPulse = 0;
    this.bodyGroup.rotation.set(0, 0, 0);
    for (const h of this.hearts) {
      h.age = -1;
      h.mesh.visible = false;
    }
  }

  public update(dt: number, browniePos: THREE.Vector3) {
    const t = performance.now() * 0.001;
    this.crushPulse = Math.max(0, this.crushPulse - dt);

    const dist = this.root.position.distanceTo(browniePos);
    const charmed = dist < 2.8 || this.crushPulse > 0;

    if (dist < 5.5) {
      _mLook.copy(browniePos).sub(this.root.position);
      const localYaw = Math.atan2(_mLook.x, _mLook.z) - this.root.rotation.y;
      const wrapped = Math.atan2(Math.sin(localYaw), Math.cos(localYaw));
      this.headGroup.rotation.y = THREE.MathUtils.damp(
        this.headGroup.rotation.y,
        THREE.MathUtils.clamp(wrapped, -0.85, 0.85),
        7,
        dt,
      );
      this.headGroup.rotation.x = THREE.MathUtils.damp(
        this.headGroup.rotation.x,
        charmed ? 0.24 : 0.08,
        7,
        dt,
      );
    } else {
      this.headGroup.rotation.y = THREE.MathUtils.damp(this.headGroup.rotation.y, 0, 5, dt);
      this.headGroup.rotation.x = THREE.MathUtils.damp(this.headGroup.rotation.x, 0, 5, dt);
    }

    // Swooning lean & wave when Brownie is nearby or reacting
    this.bodyGroup.rotation.x = THREE.MathUtils.damp(
      this.bodyGroup.rotation.x,
      this.crushPulse > 0 ? 0.16 : charmed ? 0.07 : 0,
      8,
      dt,
    );
    this.armR.rotation.x = THREE.MathUtils.damp(
      this.armR.rotation.x,
      this.crushPulse > 0 ? -0.78 + Math.sin(t * 10) * 0.22 : charmed ? -0.45 : 0.08,
      9,
      dt,
    );
    this.elbowR.rotation.x = THREE.MathUtils.damp(
      this.elbowR.rotation.x,
      this.crushPulse > 0 ? -0.82 + Math.cos(t * 10) * 0.18 : charmed ? -0.58 : -0.28,
      9,
      dt,
    );
    this.elbowL.rotation.x = THREE.MathUtils.damp(this.elbowL.rotation.x, -0.35, 9, dt);

    // Floating 3D crush hearts animation
    for (const h of this.hearts) {
      if (h.mesh.visible) {
        h.age += dt;
        if (h.age >= 0) {
          h.mesh.position.y += h.velY * dt;
          h.mesh.position.x += Math.sin(t * 4.5 + h.sway) * 0.12 * dt;
          h.mesh.rotation.y += dt * 2.2;
          const sc = Math.max(0.01, 1.0 - h.age / 1.5);
          h.mesh.scale.setScalar(sc);
          if (h.age > 1.5) {
            h.mesh.visible = false;
            h.age = -1;
          }
        } else {
          h.mesh.scale.setScalar(0.01);
        }
      }
    }
  }
}
