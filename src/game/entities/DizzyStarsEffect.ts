import * as THREE from 'three';

let sharedStarGeo: THREE.ExtrudeGeometry | null = null;
let sharedCoreGeo: THREE.OctahedronGeometry | null = null;
let sharedOrbitGeo: THREE.TorusGeometry | null = null;

function ensureStarGeometries() {
  if (!sharedStarGeo) {
    const shape = new THREE.Shape();
    const spikes = 5;
    const outerR = 0.044;
    const innerR = 0.019;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();

    sharedStarGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.010,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.0025,
      bevelSegments: 1,
      curveSegments: 4,
    });
    sharedStarGeo.center();
  }
  if (!sharedCoreGeo) {
    sharedCoreGeo = new THREE.OctahedronGeometry(0.018, 0);
  }
  if (!sharedOrbitGeo) {
    sharedOrbitGeo = new THREE.TorusGeometry(0.20, 0.0035, 5, 28);
  }
}

export class DizzyStarsEffect {
  public readonly root = new THREE.Group();
  private readonly ring = new THREE.Group();
  private readonly stars: THREE.Mesh[] = [];
  private readonly starMat: THREE.MeshStandardMaterial;
  private readonly coreMat: THREE.MeshBasicMaterial;
  private readonly orbitMat: THREE.MeshBasicMaterial;
  private active = false;
  private clock = 0;
  private currentScale = 0;

  constructor(y = 1.83) {
    ensureStarGeometries();
    this.root.position.set(0, y, 0.02);
    this.root.visible = false;

    this.starMat = new THREE.MeshStandardMaterial({
      color: 0xffe047,
      emissive: 0xffb703,
      emissiveIntensity: 1.85,
      roughness: 0.25,
      metalness: 0.15,
    });
    this.coreMat = new THREE.MeshBasicMaterial({
      color: 0xfffbeb,
      transparent: true,
      opacity: 0.9,
    });
    this.orbitMat = new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.34,
    });

    const orbitRing = new THREE.Mesh(sharedOrbitGeo!, this.orbitMat);
    orbitRing.rotation.x = Math.PI / 2;
    this.ring.add(orbitRing);

    const starCount = 4;
    const orbitR = 0.20;
    for (let i = 0; i < starCount; i++) {
      const ang = (i / starCount) * Math.PI * 2;
      const star = new THREE.Mesh(sharedStarGeo!, this.starMat);
      star.position.set(Math.cos(ang) * orbitR, 0, Math.sin(ang) * orbitR);
      star.rotation.y = -ang;
      const sparkle = new THREE.Mesh(sharedCoreGeo!, this.coreMat);
      sparkle.position.z = 0.007;
      star.add(sparkle);
      this.ring.add(star);
      this.stars.push(star);
    }

    this.root.add(this.ring);
  }

  public setActive(active: boolean) {
    if (this.active === active) return;
    this.active = active;
    if (active) {
      this.root.visible = true;
      this.clock = 0;
    }
  }

  public update(dt: number, headTiltX = 0, headTiltZ = 0) {
    const targetScale = this.active ? 1 : 0;
    this.currentScale = THREE.MathUtils.damp(this.currentScale, targetScale, 14, dt);
    if (!this.active && this.currentScale < 0.03) {
      this.root.visible = false;
      return;
    }
    this.root.visible = true;
    this.clock += dt;

    this.root.scale.setScalar(this.currentScale);
    this.root.rotation.x = THREE.MathUtils.clamp(headTiltX * 0.25, -0.18, 0.18) + Math.sin(this.clock * 4.2) * 0.09;
    this.root.rotation.z = THREE.MathUtils.clamp(headTiltZ * 0.35, -0.20, 0.20) + Math.cos(this.clock * 3.6) * 0.09;
    this.ring.rotation.y += dt * 4.8;

    for (let i = 0; i < this.stars.length; i++) {
      const star = this.stars[i];
      star.position.y = Math.sin(this.clock * 7.5 + i * 1.57) * 0.026;
      star.rotation.z = Math.sin(this.clock * 5.2 + i) * 0.35;
      const pulse = 0.92 + Math.sin(this.clock * 9.0 + i * 1.3) * 0.16;
      star.scale.setScalar(pulse);
    }
    this.orbitMat.opacity = 0.26 + Math.sin(this.clock * 8.0) * 0.10;
  }

  public dispose() {
    this.starMat.dispose();
    this.coreMat.dispose();
    this.orbitMat.dispose();
  }
}
