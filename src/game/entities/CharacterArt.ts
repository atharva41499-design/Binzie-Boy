import * as THREE from 'three';

export interface ArticulatedLimb {
  root: THREE.Group;
  joint: THREE.Group;
}

export type HumanTorsoStyle = 'athletic' | 'slender' | 'kurta' | 'uniform' | 'biker';
export type HumanShoeStyle = 'sneaker' | 'slipper' | 'boot';
export type HumanHairStyle =
  | 'short_layered'
  | 'messy_fade_spiky'
  | 'long_waves'
  | 'bun_side_sweeps'
  | 'elder_crop'
  | 'peaked_cap'
  | 'street_cap_bob';

export interface HumanHeadOptions {
  skinMat: THREE.Material;
  hairMat: THREE.Material;
  accentMat?: THREE.Material;
  goldMat?: THREE.Material;
  hairStyle: HumanHairStyle;
  glasses?: 'rectangular' | 'round' | 'aviator';
  mustache?: 'trimmed' | 'handlebar';
  beard?: 'full_groomed' | 'stubble';
  bindiColor?: number;
  browScale?: number;
  lipColor?: number;
  eyeColor?: number;
  earrings?: boolean;
}

// Cached shared geometries for zero per-NPC geometry churn
let cached = false;
let thighGeo: THREE.LatheGeometry;
let calfGeo: THREE.LatheGeometry;
let upperArmGeo: THREE.LatheGeometry;
let forearmGeo: THREE.LatheGeometry;
let headProfileGeo: THREE.LatheGeometry;
let neckGeo: THREE.LatheGeometry;
let shoeSoleGeo: THREE.ExtrudeGeometry;
let shoeUpperGeo: THREE.LatheGeometry;
let handPalmGeo: THREE.SphereGeometry;
let handFingersGeo: THREE.CapsuleGeometry;
let thumbGeo: THREE.CapsuleGeometry;
let earOuterGeo: THREE.TorusGeometry;
let earLobeGeo: THREE.SphereGeometry;
let browGeo: THREE.TubeGeometry;
let smileGeo: THREE.TubeGeometry;
let mustacheHandlebarGeo: THREE.TubeGeometry;
let mustacheTrimmedGeo: THREE.TubeGeometry;
let fullBeardGeo: THREE.LatheGeometry;
let peakedBrimGeo: THREE.ExtrudeGeometry;
let aviatorLensGeo: THREE.ExtrudeGeometry;
let torsoGeos: Record<HumanTorsoStyle, THREE.LatheGeometry>;

function ensureHumanGeometries() {
  if (cached) return;
  cached = true;

  // Thigh (hip y=0 down to knee y=-0.40)
  thighGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.053, -0.40),
      new THREE.Vector2(0.058, -0.28),
      new THREE.Vector2(0.068, -0.14),
      new THREE.Vector2(0.075, -0.02),
      new THREE.Vector2(0.066, 0.02),
    ],
    14,
  );

  // Calf (knee y=0 down to ankle y=-0.36)
  calfGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.041, -0.36),
      new THREE.Vector2(0.046, -0.27),
      new THREE.Vector2(0.058, -0.15),
      new THREE.Vector2(0.055, -0.04),
      new THREE.Vector2(0.049, 0.01),
    ],
    14,
  );

  // Upper arm (shoulder y=0 down to elbow y=-0.23)
  upperArmGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.039, -0.23),
      new THREE.Vector2(0.043, -0.12),
      new THREE.Vector2(0.049, -0.02),
      new THREE.Vector2(0.045, 0.01),
    ],
    12,
  );

  // Forearm (elbow y=0 down to wrist y=-0.21)
  forearmGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.029, -0.21),
      new THREE.Vector2(0.035, -0.11),
      new THREE.Vector2(0.040, -0.02),
      new THREE.Vector2(0.036, 0.01),
    ],
    12,
  );

  // Sculpted human head (chin at y=-0.125 -> cheekbone y=0 -> crown y=+0.122)
  headProfileGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.002, -0.128),
      new THREE.Vector2(0.048, -0.116),
      new THREE.Vector2(0.084, -0.084),
      new THREE.Vector2(0.106, -0.036),
      new THREE.Vector2(0.114, 0.014),
      new THREE.Vector2(0.112, 0.064),
      new THREE.Vector2(0.092, 0.102),
      new THREE.Vector2(0.048, 0.122),
      new THREE.Vector2(0.002, 0.126),
    ],
    20,
  );

  neckGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.060, -0.06),
      new THREE.Vector2(0.048, -0.02),
      new THREE.Vector2(0.044, 0.03),
      new THREE.Vector2(0.042, 0.06),
    ],
    14,
  );

  // Contoured shoe footprint sole (ExtrudeGeometry)
  const soleShape = new THREE.Shape();
  soleShape.moveTo(-0.044, -0.065);
  soleShape.quadraticCurveTo(-0.048, 0.02, -0.045, 0.085);
  soleShape.quadraticCurveTo(-0.036, 0.138, 0.0, 0.145);
  soleShape.quadraticCurveTo(0.036, 0.138, 0.045, 0.085);
  soleShape.quadraticCurveTo(0.048, 0.02, 0.044, -0.065);
  soleShape.quadraticCurveTo(0.0, -0.082, -0.044, -0.065);
  shoeSoleGeo = new THREE.ExtrudeGeometry(soleShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 10,
  });
  shoeSoleGeo.rotateX(Math.PI / 2);

  shoeUpperGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.004, 0.0),
      new THREE.Vector2(0.046, 0.01),
      new THREE.Vector2(0.049, 0.04),
      new THREE.Vector2(0.044, 0.08),
      new THREE.Vector2(0.028, 0.115),
      new THREE.Vector2(0.002, 0.124),
    ],
    12,
  );
  shoeUpperGeo.rotateX(Math.PI / 2);

  handPalmGeo = new THREE.SphereGeometry(0.031, 10, 8);
  handFingersGeo = new THREE.CapsuleGeometry(0.017, 0.032, 4, 8);
  thumbGeo = new THREE.CapsuleGeometry(0.0085, 0.022, 4, 6);

  earOuterGeo = new THREE.TorusGeometry(0.018, 0.006, 6, 12, Math.PI * 1.25);
  earLobeGeo = new THREE.SphereGeometry(0.013, 8, 8);

  browGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.016, -0.002, 0.0),
      new THREE.Vector3(0.0, 0.004, 0.004),
      new THREE.Vector3(0.016, -0.002, -0.002),
    ]),
    8,
    0.0035,
    6,
    false,
  );

  smileGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.019, 0.003, -0.005),
      new THREE.Vector3(0.0, -0.003, 0.004),
      new THREE.Vector3(0.019, 0.003, -0.005),
    ]),
    8,
    0.0042,
    6,
    false,
  );

  mustacheHandlebarGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.052, 0.006, -0.012),
      new THREE.Vector3(-0.028, -0.006, 0.005),
      new THREE.Vector3(0.0, 0.003, 0.010),
      new THREE.Vector3(0.028, -0.006, 0.005),
      new THREE.Vector3(0.052, 0.006, -0.012),
    ]),
    14,
    0.0078,
    7,
    false,
  );

  mustacheTrimmedGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.036, -0.004, -0.004),
      new THREE.Vector3(0.0, 0.003, 0.007),
      new THREE.Vector3(0.036, -0.004, -0.004),
    ]),
    10,
    0.0068,
    6,
    false,
  );

  // Light, neatly trimmed jawline & chin beard (keeps cheeks, smile, and lower face clearly visible)
  fullBeardGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.002, -0.130),
      new THREE.Vector2(0.050, -0.117),
      new THREE.Vector2(0.084, -0.086),
      new THREE.Vector2(0.095, -0.066),
    ],
    16,
    -Math.PI * 0.34,
    Math.PI * 0.68,
  );

  const brimShape = new THREE.Shape();
  brimShape.moveTo(-0.088, 0);
  brimShape.quadraticCurveTo(-0.075, 0.095, 0, 0.115);
  brimShape.quadraticCurveTo(0.075, 0.095, 0.088, 0);
  brimShape.quadraticCurveTo(0, 0.025, -0.088, 0);
  peakedBrimGeo = new THREE.ExtrudeGeometry(brimShape, {
    depth: 0.009,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 2,
    curveSegments: 12,
  });
  peakedBrimGeo.rotateX(Math.PI / 2);

  const avShape = new THREE.Shape();
  avShape.moveTo(-0.024, 0.012);
  avShape.quadraticCurveTo(0, 0.017, 0.024, 0.012);
  avShape.quadraticCurveTo(0.027, -0.008, 0.014, -0.020);
  avShape.quadraticCurveTo(0, -0.024, -0.018, -0.016);
  avShape.quadraticCurveTo(-0.026, -0.004, -0.024, 0.012);
  aviatorLensGeo = new THREE.ExtrudeGeometry(avShape, {
    depth: 0.006,
    bevelEnabled: true,
    bevelThickness: 0.0015,
    bevelSize: 0.0015,
    bevelSegments: 2,
    curveSegments: 10,
  });

  torsoGeos = {
    athletic: new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.004, -0.025),
        new THREE.Vector2(0.146, -0.02),
        new THREE.Vector2(0.144, 0.14),
        new THREE.Vector2(0.156, 0.28),
        new THREE.Vector2(0.188, 0.45),
        new THREE.Vector2(0.166, 0.54),
        new THREE.Vector2(0.074, 0.59),
      ],
      18,
    ),
    slender: new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.004, -0.025),
        new THREE.Vector2(0.136, -0.02),
        new THREE.Vector2(0.118, 0.18),
        new THREE.Vector2(0.128, 0.30),
        new THREE.Vector2(0.154, 0.44),
        new THREE.Vector2(0.142, 0.52),
        new THREE.Vector2(0.062, 0.57),
      ],
      18,
    ),
    kurta: new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.205, -0.14),
        new THREE.Vector2(0.182, 0.02),
        new THREE.Vector2(0.168, 0.22),
        new THREE.Vector2(0.184, 0.44),
        new THREE.Vector2(0.166, 0.54),
        new THREE.Vector2(0.072, 0.59),
      ],
      18,
    ),
    uniform: new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.004, -0.025),
        new THREE.Vector2(0.158, -0.02),
        new THREE.Vector2(0.164, 0.16),
        new THREE.Vector2(0.172, 0.30),
        new THREE.Vector2(0.194, 0.45),
        new THREE.Vector2(0.174, 0.54),
        new THREE.Vector2(0.074, 0.59),
      ],
      18,
    ),
    biker: new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.004, -0.015),
        new THREE.Vector2(0.138, -0.01),
        new THREE.Vector2(0.132, 0.14),
        new THREE.Vector2(0.154, 0.32),
        new THREE.Vector2(0.168, 0.45),
        new THREE.Vector2(0.152, 0.53),
        new THREE.Vector2(0.064, 0.57),
      ],
      18,
    ),
  };
}

export function buildArticulatedLeg(params: {
  x: number;
  hipY?: number;
  pantsMat: THREE.Material;
  shoeMat: THREE.Material;
  soleMat?: THREE.Material;
  shoeStyle?: HumanShoeStyle;
}): ArticulatedLimb {
  ensureHumanGeometries();
  const { x, hipY = 0.81, pantsMat, shoeMat, soleMat, shoeStyle = 'sneaker' } = params;

  const root = new THREE.Group();
  root.position.set(x, hipY, 0);

  const thigh = new THREE.Mesh(thighGeo, pantsMat);
  thigh.castShadow = true;
  root.add(thigh);

  const knee = new THREE.Group();
  knee.position.set(0, -0.40, 0);
  root.add(knee);

  const kneeJointCap = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), pantsMat);
  knee.add(kneeJointCap);

  const calf = new THREE.Mesh(calfGeo, pantsMat);
  calf.castShadow = true;
  knee.add(calf);

  const footGroup = new THREE.Group();
  footGroup.position.set(0, -0.375, 0.025);
  const sole = new THREE.Mesh(shoeSoleGeo, soleMat ?? shoeMat);
  sole.position.set(0, -0.01, -0.015);
  footGroup.add(sole);

  const upper = new THREE.Mesh(shoeUpperGeo, shoeMat);
  upper.scale.set(
    shoeStyle === 'boot' ? 1.05 : 0.98,
    shoeStyle === 'boot' ? 1.28 : shoeStyle === 'slipper' ? 0.62 : 0.96,
    shoeStyle === 'slipper' ? 0.94 : 1.0,
  );
  upper.position.set(0, -0.012, -0.045);
  upper.castShadow = true;
  footGroup.add(upper);

  if (shoeStyle === 'boot') {
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.049, 0.046, 0.09, 12), shoeMat);
    cuff.position.set(0, 0.048, -0.025);
    footGroup.add(cuff);
  }
  knee.add(footGroup);

  return { root, joint: knee };
}

export function buildArticulatedArm(params: {
  x: number;
  shoulderY?: number;
  upperMat: THREE.Material;
  forearmMat: THREE.Material;
  skinMat: THREE.Material;
  shoulderCapMat?: THREE.Material;
  wristAccessory?: { mat: THREE.Material; type: 'watch' | 'bangle' };
  isLeft: boolean;
}): ArticulatedLimb {
  ensureHumanGeometries();
  const {
    x,
    shoulderY = 1.35,
    upperMat,
    forearmMat,
    skinMat,
    shoulderCapMat,
    wristAccessory,
    isLeft,
  } = params;

  const root = new THREE.Group();
  root.position.set(x, shoulderY, 0);

  const shoulderCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.056, 10, 8),
    shoulderCapMat ?? upperMat,
  );
  shoulderCap.scale.set(0.95, 0.96, 0.92);
  root.add(shoulderCap);

  const upper = new THREE.Mesh(upperArmGeo, upperMat);
  upper.castShadow = true;
  root.add(upper);

  const elbow = new THREE.Group();
  elbow.position.set(0, -0.23, 0);
  root.add(elbow);

  const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(0.037, 8, 8), forearmMat);
  elbow.add(elbowCap);

  const forearm = new THREE.Mesh(forearmGeo, forearmMat);
  forearm.castShadow = true;
  elbow.add(forearm);

  if (wristAccessory) {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.031, wristAccessory.type === 'watch' ? 0.0055 : 0.0036, 6, 14),
      wristAccessory.mat,
    );
    band.rotation.x = Math.PI / 2;
    band.position.set(0, -0.185, 0);
    elbow.add(band);
    if (wristAccessory.type === 'watch') {
      const dial = new THREE.Mesh(
        new THREE.CylinderGeometry(0.015, 0.015, 0.007, 10),
        wristAccessory.mat,
      );
      dial.rotation.z = Math.PI / 2;
      dial.position.set(isLeft ? -0.033 : 0.033, -0.185, 0.004);
      elbow.add(dial);
    }
  }

  // Sculpted human hand (flattened palm + finger cluster + thumb)
  const hand = new THREE.Group();
  hand.position.set(0, -0.22, 0.004);
  const palm = new THREE.Mesh(handPalmGeo, skinMat);
  palm.scale.set(0.62, 1.05, 0.92);
  hand.add(palm);

  const fingers = new THREE.Mesh(handFingersGeo, skinMat);
  fingers.scale.set(0.64, 1.0, 1.15);
  fingers.position.set(0, -0.032, 0.006);
  hand.add(fingers);

  const thumb = new THREE.Mesh(thumbGeo, skinMat);
  thumb.position.set(isLeft ? 0.016 : -0.016, -0.012, 0.022);
  thumb.rotation.x = 0.45;
  thumb.rotation.z = isLeft ? -0.45 : 0.45;
  hand.add(thumb);

  elbow.add(hand);
  return { root, joint: elbow };
}

export function buildHumanTorso(params: {
  style: HumanTorsoStyle;
  topMat: THREE.Material;
  skinMat: THREE.Material;
  collarMat?: THREE.Material;
  pantsMat?: THREE.Material;
  necklace?: 'silver_chain' | 'gold_pendant';
  sleeveless?: boolean;
  scaleX?: number;
  scaleZ?: number;
  y?: number;
  hipY?: number;
}): THREE.Group {
  ensureHumanGeometries();
  const {
    style,
    topMat,
    skinMat,
    collarMat,
    pantsMat,
    necklace,
    sleeveless = false,
    scaleX = 1.1,
    scaleZ = 0.74,
    y = 0.81,
    hipY = y,
  } = params;

  const torsoGroup = new THREE.Group();
  if (pantsMat) {
    const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.142, 12, 10), pantsMat);
    pelvis.scale.set(scaleX * 0.94, 0.56, scaleZ * 0.94);
    pelvis.position.y = hipY - 0.01;
    torsoGroup.add(pelvis);
  }

  const torso = new THREE.Mesh(torsoGeos[style], topMat);
  torso.scale.set(scaleX, 1.0, scaleZ);
  torso.position.y = y;
  torso.castShadow = true;
  torsoGroup.add(torso);

  if (sleeveless) {
    // Open collarbone scoop + ribbed tank straps so sleeveless top reads naturally
    const chestSkin = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), skinMat);
    chestSkin.scale.set(scaleX * 0.92, 0.58, scaleZ * 0.94);
    chestSkin.position.set(0, y + 0.525, 0.024);
    torsoGroup.add(chestSkin);
    for (const sx of [-0.095, 0.095]) {
      const strap = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.09, 4, 8), topMat);
      strap.position.set(sx, y + 0.51, 0.02);
      strap.rotation.x = 0.32;
      strap.rotation.z = sx < 0 ? 0.16 : -0.16;
      torsoGroup.add(strap);
    }
  } else {
    // Soft collar ring around clavicle
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.072, 0.013, 8, 16),
      collarMat ?? topMat,
    );
    collar.rotation.x = Math.PI / 2 + 0.14;
    collar.scale.set(scaleX * 0.95, scaleZ * 1.15, 1.0);
    collar.position.set(0, y + 0.565, 0.012);
    torsoGroup.add(collar);
  }

  const neck = new THREE.Mesh(neckGeo, skinMat);
  neck.position.y = y + 0.62;
  torsoGroup.add(neck);

  if (necklace === 'silver_chain') {
    const chainMat = new THREE.MeshStandardMaterial({ color: 0xd5dce4, metalness: 0.88, roughness: 0.22 });
    const chain = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.0038, 6, 18), chainMat);
    chain.rotation.x = Math.PI / 2 + 0.36;
    chain.position.set(0, y + 0.555, 0.026);
    torsoGroup.add(chain);
  } else if (necklace === 'gold_pendant') {
    const gMat = new THREE.MeshStandardMaterial({ color: 0xe6be53, metalness: 0.88, roughness: 0.22 });
    const chain = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.0028, 6, 18), gMat);
    chain.rotation.x = Math.PI / 2 + 0.42;
    chain.position.set(0, y + 0.55, 0.028);
    torsoGroup.add(chain);
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 6), gMat);
    drop.position.set(0, y + 0.515, 0.088);
    torsoGroup.add(drop);
  }

  return torsoGroup;
}

export function buildHumanHead(opts: HumanHeadOptions): THREE.Group {
  ensureHumanGeometries();
  const headGroup = new THREE.Group();

  // Contoured cranium + jawline
  const headMesh = new THREE.Mesh(headProfileGeo, opts.skinMat);
  headMesh.scale.set(0.95, 1.02, 0.98);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Sculpted ears
  for (const sx of [-1, 1]) {
    const earOuter = new THREE.Mesh(earOuterGeo, opts.skinMat);
    earOuter.position.set(sx * 0.104, 0.002, -0.006);
    earOuter.rotation.y = sx * (Math.PI / 2 - 0.18);
    earOuter.rotation.z = sx * -0.45;
    headGroup.add(earOuter);

    const earInner = new THREE.Mesh(earLobeGeo, opts.skinMat);
    earInner.scale.set(0.55, 1.15, 0.72);
    earInner.position.set(sx * 0.102, -0.006, -0.004);
    headGroup.add(earInner);

    if (opts.earrings && opts.goldMat) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.0032, 6, 14), opts.goldMat);
      hoop.rotation.y = Math.PI / 2;
      hoop.position.set(sx * 0.112, -0.032, -0.004);
      headGroup.add(hoop);
    }
  }

  // Contoured nose bridge + rounded tip + subtle nostril wings
  const noseBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.028, 4, 8), opts.skinMat);
  noseBridge.position.set(0, 0.002, 0.107);
  noseBridge.rotation.x = -0.24;
  headGroup.add(noseBridge);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 10, 8), opts.skinMat);
  noseTip.scale.set(1.16, 0.85, 0.98);
  noseTip.position.set(0, -0.014, 0.115);
  headGroup.add(noseTip);

  for (const nx of [-0.010, 0.010]) {
    const ala = new THREE.Mesh(new THREE.SphereGeometry(0.0068, 8, 6), opts.skinMat);
    ala.scale.set(0.95, 0.78, 0.85);
    ala.position.set(nx, -0.016, 0.109);
    headGroup.add(ala);
  }

  // Expressive eyes (sclera + iris + pupil + catchlight + upper eyelid lash crease)
  const scleraMat = new THREE.MeshBasicMaterial({ color: 0xfbfaf7 });
  const irisMat = new THREE.MeshBasicMaterial({ color: opts.eyeColor ?? 0x2c1b12 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0b0807 });
  const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lashMat = new THREE.MeshStandardMaterial({ color: 0x151112, roughness: 0.55 });

  for (const sx of [-0.036, 0.036]) {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(sx, 0.018, 0.097);
    eyePivot.rotation.y = sx < 0 ? -0.18 : 0.18;

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.0155, 10, 8), scleraMat);
    sclera.scale.set(1.22, 0.82, 0.52);
    eyePivot.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0094, 10, 8), irisMat);
    iris.scale.set(1.0, 1.0, 0.5);
    iris.position.set(0, 0, 0.0056);
    eyePivot.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0054, 8, 8), pupilMat);
    pupil.scale.set(1.0, 1.0, 0.5);
    pupil.position.set(0, 0, 0.0086);
    eyePivot.add(pupil);

    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.0025, 6, 6), catchMat);
    catchlight.position.set(-0.0032, 0.0032, 0.0106);
    eyePivot.add(catchlight);

    const upperLash = new THREE.Mesh(
      new THREE.TorusGeometry(0.0165, 0.0014, 5, 12, Math.PI * 0.92),
      lashMat,
    );
    upperLash.scale.set(1.18, 0.72, 1.0);
    upperLash.position.set(0, 0.002, 0.0068);
    upperLash.rotation.z = sx < 0 ? 0.08 : -0.08;
    eyePivot.add(upperLash);

    headGroup.add(eyePivot);

    // Curved brow (thicker when browScale > 1)
    const brow = new THREE.Mesh(browGeo, opts.hairMat);
    const bScale = opts.browScale ?? 1.0;
    brow.scale.set(bScale * 1.04, bScale * 1.15, bScale);
    brow.position.set(sx, 0.042, 0.103);
    brow.rotation.z = sx < 0 ? 0.06 : -0.06;
    brow.rotation.y = sx < 0 ? -0.14 : 0.14;
    headGroup.add(brow);
  }

  // Optional Forehead Bindi
  if (opts.bindiColor !== undefined) {
    const bindi = new THREE.Mesh(
      new THREE.SphereGeometry(0.0052, 8, 6),
      new THREE.MeshStandardMaterial({ color: opts.bindiColor, roughness: 0.25 }),
    );
    bindi.scale.set(1.0, 1.15, 0.45);
    bindi.position.set(0, 0.044, 0.111);
    headGroup.add(bindi);
  }

  // Subtle curved mouth / lips
  const lipMat = new THREE.MeshStandardMaterial({
    color: opts.lipColor ?? 0xa56256,
    roughness: 0.42,
  });
  const mouth = new THREE.Mesh(smileGeo, lipMat);
  mouth.position.set(0, -0.052, 0.098);
  headGroup.add(mouth);

  // Light Trimmed Jawline Beard + Subtle Mustache
  if (opts.beard === 'full_groomed') {
    const beardShell = new THREE.Mesh(fullBeardGeo, opts.hairMat);
    beardShell.scale.set(0.95, 1.0, 0.98);
    headGroup.add(beardShell);

    for (const sx of [-0.088, 0.088]) {
      const sb = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.036, 4, 8), opts.hairMat);
      sb.position.set(sx, -0.022, 0.028);
      sb.rotation.x = 0.32;
      headGroup.add(sb);
    }

    const stache = new THREE.Mesh(mustacheTrimmedGeo, opts.hairMat);
    stache.scale.set(0.92, 0.72, 0.85);
    stache.position.set(0, -0.033, 0.103);
    headGroup.add(stache);
  } else if (opts.mustache === 'handlebar') {
    const m = new THREE.Mesh(mustacheHandlebarGeo, opts.hairMat);
    m.position.set(0, -0.032, 0.102);
    headGroup.add(m);
  } else if (opts.mustache === 'trimmed') {
    const m = new THREE.Mesh(mustacheTrimmedGeo, opts.hairMat);
    m.position.set(0, -0.031, 0.104);
    headGroup.add(m);
  }

  // Hairstyles (zero BoxGeometry hair blocks!)
  if (opts.hairStyle === 'messy_fade_spiky') {
    // Clean tapered back & sides + natural full hairline + textured messy spiky top
    const fadeBack = new THREE.Mesh(
      new THREE.SphereGeometry(0.111, 16, 12, Math.PI * 0.52, Math.PI * 0.96, Math.PI * 0.28, Math.PI * 0.56),
      opts.hairMat,
    );
    fadeBack.scale.set(0.95, 0.94, 0.98);
    fadeBack.position.set(0, -0.006, -0.006);
    headGroup.add(fadeBack);

    const fadeCap = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), opts.hairMat);
    fadeCap.scale.set(0.99, 0.88, 1.02);
    fadeCap.position.set(0, 0.058, -0.022);
    headGroup.add(fadeCap);

    // Full front hairline dome above eyebrows (y >= 0.073) so forehead looks natural & full
    const frontHairline = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.092, 6, 12), opts.hairMat);
    frontHairline.rotation.z = Math.PI / 2;
    frontHairline.scale.set(0.68, 1.0, 0.92);
    frontHairline.position.set(0, 0.102, 0.056);
    headGroup.add(frontHairline);

    const topCrown = new THREE.Mesh(new THREE.CapsuleGeometry(0.070, 0.098, 6, 12), opts.hairMat);
    topCrown.rotation.x = Math.PI / 2 - 0.14;
    topCrown.scale.set(1.20, 0.96, 0.72);
    topCrown.position.set(0, 0.114, 0.014);
    headGroup.add(topCrown);

    // Sculpted messy spiky hair locks starting cleanly from the front hairline
    const spikeSpecs: Array<[number, number, number, number, number, number]> = [
      [-0.052, 0.125, 0.056, 0.44, 0.26, 0.034],
      [-0.018, 0.138, 0.064, 0.38, 0.06, 0.038],
      [0.022, 0.136, 0.060, 0.36, -0.18, 0.038],
      [0.054, 0.122, 0.050, 0.40, -0.30, 0.032],
      [-0.036, 0.138, 0.012, -0.18, 0.24, 0.036],
      [0.010, 0.144, 0.014, -0.12, -0.08, 0.040],
      [0.046, 0.130, 0.004, -0.20, -0.30, 0.034],
    ];
    for (const [hx, hy, hz, rx, rz, r] of spikeSpecs) {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(r, r * 2.15, 7), opts.hairMat);
      tuft.position.set(hx, hy, hz);
      tuft.rotation.set(rx, 0, rz);
      headGroup.add(tuft);
    }
  } else if (opts.hairStyle === 'short_layered') {
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.118, 16, 14), opts.hairMat);
    crown.scale.set(0.98, 0.88, 1.04);
    crown.position.set(0, 0.042, -0.014);
    headGroup.add(crown);
    const wave = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.09, 6, 10), opts.hairMat);
    wave.rotation.z = 1.25;
    wave.rotation.y = 0.25;
    wave.position.set(0.01, 0.098, 0.042);
    headGroup.add(wave);
  } else if (opts.hairStyle === 'elder_crop') {
    const backCap = new THREE.Mesh(new THREE.SphereGeometry(0.116, 16, 14), opts.hairMat);
    backCap.scale.set(0.98, 0.78, 1.02);
    backCap.position.set(0, 0.044, -0.024);
    headGroup.add(backCap);
    for (const sx of [-0.088, 0.088]) {
      const sideburn = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.045, 4, 8), opts.hairMat);
      sideburn.position.set(sx, 0.018, 0.014);
      headGroup.add(sideburn);
    }
  } else if (opts.hairStyle === 'long_waves') {
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.120, 16, 14), opts.hairMat);
    crown.scale.set(1.02, 0.92, 1.04);
    crown.position.set(0, 0.056, -0.020);
    headGroup.add(crown);

    // Full upper crown dome so top forehead stays richly covered from above & sleeping angles
    const topCrownPad = new THREE.Mesh(new THREE.SphereGeometry(0.106, 14, 12), opts.hairMat);
    topCrownPad.scale.set(1.02, 0.62, 1.06);
    topCrownPad.position.set(0, 0.094, -0.008);
    headGroup.add(topCrownPad);

    const backCascade = new THREE.Mesh(new THREE.CapsuleGeometry(0.098, 0.28, 8, 12), opts.hairMat);
    backCascade.scale.set(1.12, 1.0, 0.64);
    backCascade.position.set(0, -0.118, -0.072);
    headGroup.add(backCascade);
    for (const sx of [-1, 1]) {
      // Soft center-parted front hairline waves framing the forehead & temples (clear of eyebrows)
      const frontSweep = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.080, 6, 10), opts.hairMat);
      frontSweep.rotation.z = sx < 0 ? 0.68 : -0.68;
      frontSweep.rotation.y = sx < 0 ? -0.32 : 0.32;
      frontSweep.position.set(sx * 0.044, 0.098, 0.060);
      headGroup.add(frontSweep);

      const sideWave = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.22, 6, 10), opts.hairMat);
      sideWave.rotation.z = sx < 0 ? 0.12 : -0.12;
      sideWave.position.set(sx * 0.088, -0.082, 0.016);
      headGroup.add(sideWave);

      const frontLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.17, 5, 8), opts.hairMat);
      frontLock.rotation.z = sx < 0 ? 0.14 : -0.14;
      frontLock.position.set(sx * 0.082, -0.038, 0.058);
      headGroup.add(frontLock);
    }
  } else if (opts.hairStyle === 'bun_side_sweeps') {
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.118, 16, 14), opts.hairMat);
    crown.scale.set(1.01, 0.90, 1.04);
    crown.position.set(0, 0.034, -0.016);
    headGroup.add(crown);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), opts.hairMat);
    bun.position.set(0, 0.056, -0.118);
    headGroup.add(bun);
    const bunPin = new THREE.Mesh(
      new THREE.TorusGeometry(0.048, 0.006, 6, 12),
      opts.accentMat ?? opts.hairMat,
    );
    bunPin.position.set(0, 0.056, -0.108);
    headGroup.add(bunPin);
    for (const sx of [-0.084, 0.084]) {
      const sweep = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.09, 6, 10), opts.hairMat);
      sweep.rotation.z = sx < 0 ? 0.18 : -0.18;
      sweep.position.set(sx, -0.028, 0.016);
      headGroup.add(sweep);
    }
  } else if (opts.hairStyle === 'peaked_cap') {
    const darkHair = new THREE.Mesh(new THREE.SphereGeometry(0.114, 14, 12), opts.hairMat);
    darkHair.scale.set(0.98, 0.72, 1.0);
    darkHair.position.set(0, 0.03, -0.02);
    headGroup.add(darkHair);

    const capMat = opts.accentMat ?? opts.hairMat;
    const bandMat = new THREE.MeshStandardMaterial({ color: 0x1e1a17, roughness: 0.45 });
    const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.112, 0.078, 16), capMat);
    capCrown.position.set(0, 0.095, -0.005);
    headGroup.add(capCrown);

    const capBand = new THREE.Mesh(new THREE.CylinderGeometry(0.116, 0.116, 0.024, 16), bandMat);
    capBand.position.set(0, 0.064, -0.004);
    headGroup.add(capBand);

    const brim = new THREE.Mesh(peakedBrimGeo, bandMat);
    brim.position.set(0, 0.055, 0.068);
    brim.rotation.x = 0.18;
    headGroup.add(brim);

    if (opts.goldMat) {
      const emblem = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), opts.goldMat);
      emblem.scale.set(1.0, 1.2, 0.55);
      emblem.position.set(0, 0.098, 0.118);
      headGroup.add(emblem);
    }
  } else if (opts.hairStyle === 'street_cap_bob') {
    const bob = new THREE.Mesh(new THREE.SphereGeometry(0.118, 14, 12), opts.hairMat);
    bob.scale.set(1.04, 0.94, 1.05);
    bob.position.set(0, 0.024, -0.02);
    headGroup.add(bob);
    for (const sx of [-0.082, 0.082]) {
      const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.105, 6, 10), opts.hairMat);
      lock.rotation.z = sx < 0 ? 0.1 : -0.1;
      lock.position.set(sx, -0.044, 0.022);
      headGroup.add(lock);
    }
    const capMat = opts.accentMat ?? opts.hairMat;
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.118, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48),
      capMat,
    );
    capDome.position.set(0, 0.036, -0.004);
    capDome.rotation.x = -0.14;
    capDome.rotation.z = 0.11;
    headGroup.add(capDome);

    const visor = new THREE.Mesh(peakedBrimGeo, capMat);
    visor.scale.set(0.88, 1.0, 0.85);
    visor.position.set(-0.008, 0.056, 0.062);
    visor.rotation.z = 0.11;
    visor.rotation.x = 0.15;
    headGroup.add(visor);
  }

  // Sculpted Eyewear
  if (opts.glasses === 'rectangular') {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e222b, metalness: 0.55, roughness: 0.25 });
    const lensMat = new THREE.MeshBasicMaterial({ color: 0x9fc4e8, transparent: true, opacity: 0.22 });
    for (const sx of [-0.036, 0.036]) {
      const frame = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0026, 6, 14), frameMat);
      frame.scale.set(1.16, 0.72, 1.0);
      frame.position.set(sx, 0.018, 0.112);
      headGroup.add(frame);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.018, 12), lensMat);
      lens.scale.set(1.14, 0.7, 1.0);
      lens.position.set(sx, 0.018, 0.113);
      headGroup.add(lens);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.10, 6), frameMat);
      stem.rotation.x = Math.PI / 2;
      stem.position.set(sx + (sx < 0 ? -0.022 : 0.022), 0.022, 0.062);
      headGroup.add(stem);
    }
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.024, 6), frameMat);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.022, 0.113);
    headGroup.add(bridge);
  } else if (opts.glasses === 'round') {
    const rimMat = opts.goldMat ?? new THREE.MeshStandardMaterial({ color: 0xc8a452, metalness: 0.78, roughness: 0.24 });
    for (const sx of [-0.036, 0.036]) {
      const frame = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0028, 6, 16), rimMat);
      frame.position.set(sx, 0.018, 0.112);
      headGroup.add(frame);
    }
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.028, 6), rimMat);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.020, 0.113);
    headGroup.add(bridge);
  } else if (opts.glasses === 'aviator') {
    const shadesMat = new THREE.MeshStandardMaterial({
      color: 0x0d1018,
      metalness: 0.72,
      roughness: 0.14,
      envMapIntensity: 1.5,
    });
    const frameMat = opts.goldMat ?? shadesMat;
    for (const sx of [-0.034, 0.034]) {
      const lens = new THREE.Mesh(aviatorLensGeo, shadesMat);
      lens.position.set(sx, 0.014, 0.106);
      if (sx > 0) lens.scale.x = -1;
      headGroup.add(lens);
    }
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.0026, 0.0026, 0.032, 6), frameMat);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.024, 0.112);
    headGroup.add(bridge);
  }

  return headGroup;
}
