import * as THREE from 'three';

export interface SculptedPigeonResult {
  group: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
}

let pigeonCached = false;
let pigeonBodyGeo: THREE.LatheGeometry;
let pigeonNeckGeo: THREE.LatheGeometry;
let pigeonHeadGeo: THREE.SphereGeometry;
let pigeonBeakGeo: THREE.ConeGeometry;
let pigeonWingGeo: THREE.ExtrudeGeometry;
let pigeonWingBarGeo: THREE.BoxGeometry;
let pigeonTailGeo: THREE.ExtrudeGeometry;
let pigeonLegGeo: THREE.CylinderGeometry;
let pigeonToeGeo: THREE.CapsuleGeometry;

function ensurePigeonGeometries() {
  if (pigeonCached) return;
  pigeonCached = true;

  // Plump breast -> tapered rump (rotated onto Z axis)
  pigeonBodyGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.004, -0.135),
      new THREE.Vector2(0.036, -0.105),
      new THREE.Vector2(0.068, -0.045),
      new THREE.Vector2(0.078, 0.025),
      new THREE.Vector2(0.066, 0.085),
      new THREE.Vector2(0.038, 0.118),
      new THREE.Vector2(0.004, 0.125),
    ],
    16,
  );
  pigeonBodyGeo.rotateX(Math.PI / 2);

  pigeonNeckGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.045, 0.0),
      new THREE.Vector2(0.039, 0.04),
      new THREE.Vector2(0.033, 0.078),
    ],
    14,
  );

  pigeonHeadGeo = new THREE.SphereGeometry(0.038, 12, 10);
  pigeonBeakGeo = new THREE.ConeGeometry(0.011, 0.038, 8);
  pigeonBeakGeo.rotateX(Math.PI / 2);

  // Folded airfoil wing silhouette (XY shape -> rotateY(-PI/2) puts shape X along +Z front-to-back, shape Y along Y, depth along X)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0.048, 0.018);
  wingShape.quadraticCurveTo(0.056, -0.015, 0.032, -0.052);
  wingShape.quadraticCurveTo(-0.045, -0.068, -0.145, -0.022);
  wingShape.quadraticCurveTo(-0.155, -0.004, -0.105, 0.014);
  wingShape.quadraticCurveTo(-0.025, 0.028, 0.048, 0.018);
  pigeonWingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.0025,
    bevelSegments: 2,
    curveSegments: 10,
  });
  pigeonWingGeo.rotateY(-Math.PI / 2);

  pigeonWingBarGeo = new THREE.BoxGeometry(0.016, 0.052, 0.012);

  // Fanned tail feathers
  const tailShape = new THREE.Shape();
  tailShape.moveTo(-0.022, 0.0);
  tailShape.lineTo(-0.048, -0.115);
  tailShape.quadraticCurveTo(0.0, -0.132, 0.048, -0.115);
  tailShape.lineTo(0.022, 0.0);
  tailShape.closePath();
  pigeonTailGeo = new THREE.ExtrudeGeometry(tailShape, {
    depth: 0.009,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 1,
    curveSegments: 8,
  });
  pigeonTailGeo.rotateX(Math.PI / 2);

  pigeonLegGeo = new THREE.CylinderGeometry(0.006, 0.005, 0.065, 6);
  pigeonToeGeo = new THREE.CapsuleGeometry(0.0035, 0.022, 3, 5);
  pigeonToeGeo.rotateX(Math.PI / 2);
}

export function buildSculptedPigeon(mats: {
  bodyMat: THREE.Material;
  headMat: THREE.Material;
  wingMat: THREE.Material;
  neckIridescentMat: THREE.Material;
  beakMat: THREE.Material;
  cereMat: THREE.Material;
  footMat: THREE.Material;
  barMat: THREE.Material;
}): SculptedPigeonResult {
  ensurePigeonGeometries();
  const pGroup = new THREE.Group();

  // Coral-pink tarsus legs + 3-toed feet gripping perch at y=0
  for (const sx of [-0.026, 0.026]) {
    const leg = new THREE.Mesh(pigeonLegGeo, mats.footMat);
    leg.position.set(sx, 0.035, -0.01);
    leg.rotation.x = -0.12;
    pGroup.add(leg);

    for (const ang of [-0.38, 0, 0.38]) {
      const toe = new THREE.Mesh(pigeonToeGeo, mats.footMat);
      toe.position.set(sx + Math.sin(ang) * 0.012, 0.004, 0.004 + Math.cos(ang) * 0.01);
      toe.rotation.y = ang;
      pGroup.add(toe);
    }
    const hindToe = new THREE.Mesh(pigeonToeGeo, mats.footMat);
    hindToe.scale.set(0.9, 0.9, 0.65);
    hindToe.position.set(sx, 0.004, -0.022);
    pGroup.add(hindToe);
  }

  // Plump sculpted chest + tapered body
  const body = new THREE.Mesh(pigeonBodyGeo, mats.bodyMat);
  body.position.set(0, 0.115, 0.0);
  body.rotation.x = -0.22;
  body.castShadow = true;
  pGroup.add(body);

  // Curved neck with iridescent teal/violet sheen collar
  const neck = new THREE.Mesh(pigeonNeckGeo, mats.neckIridescentMat);
  neck.position.set(0, 0.135, 0.075);
  neck.rotation.x = 0.28;
  pGroup.add(neck);

  // Sculpted pigeon head + bright orange iris ring + pupil + white cere + tapered beak
  const head = new THREE.Mesh(pigeonHeadGeo, mats.headMat);
  head.scale.set(0.94, 0.98, 1.12);
  head.position.set(0, 0.212, 0.095);
  pGroup.add(head);

  const eyeIrisMat = new THREE.MeshBasicMaterial({ color: 0xf08c1a });
  const eyePupilMat = new THREE.MeshBasicMaterial({ color: 0x0d0c0c });
  for (const sx of [-0.029, 0.029]) {
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), eyeIrisMat);
    iris.scale.set(0.55, 1.0, 1.0);
    iris.position.set(sx, 0.218, 0.11);
    pGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 6, 6), eyePupilMat);
    pupil.scale.set(0.55, 1.0, 1.0);
    pupil.position.set(sx * 1.06, 0.218, 0.111);
    pGroup.add(pupil);
  }

  const cere = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), mats.cereMat);
  cere.scale.set(1.05, 0.72, 1.1);
  cere.position.set(0, 0.209, 0.134);
  pGroup.add(cere);

  const beak = new THREE.Mesh(pigeonBeakGeo, mats.beakMat);
  beak.position.set(0, 0.204, 0.151);
  beak.rotation.x = 0.15;
  pGroup.add(beak);

  // Folded / flapping sculpted airfoil wings with rock-pigeon twin wing-bars
  const wingL = new THREE.Mesh(pigeonWingGeo, mats.wingMat);
  wingL.position.set(-0.064, 0.132, 0.012);
  wingL.rotation.set(0.14, 0.04, 0.15);
  const barL1 = new THREE.Mesh(pigeonWingBarGeo, mats.barMat);
  barL1.position.set(-0.008, -0.02, -0.048);
  barL1.rotation.x = 0.15;
  wingL.add(barL1);
  const barL2 = new THREE.Mesh(pigeonWingBarGeo, mats.barMat);
  barL2.position.set(-0.008, -0.022, -0.076);
  barL2.rotation.x = 0.15;
  wingL.add(barL2);
  pGroup.add(wingL);

  const wingR = new THREE.Mesh(pigeonWingGeo, mats.wingMat);
  wingR.scale.x = -1;
  wingR.position.set(0.064, 0.132, 0.012);
  wingR.rotation.set(0.14, -0.04, -0.15);
  const barR1 = new THREE.Mesh(pigeonWingBarGeo, mats.barMat);
  barR1.position.set(-0.008, -0.02, -0.048);
  barR1.rotation.x = 0.15;
  wingR.add(barR1);
  const barR2 = new THREE.Mesh(pigeonWingBarGeo, mats.barMat);
  barR2.position.set(-0.008, -0.022, -0.076);
  barR2.rotation.x = 0.15;
  wingR.add(barR2);
  pGroup.add(wingR);

  // Fanned sculpted tail feathers
  const tail = new THREE.Mesh(pigeonTailGeo, mats.headMat);
  tail.position.set(0, 0.086, -0.095);
  tail.rotation.x = 0.26;
  pGroup.add(tail);

  return { group: pGroup, wingL, wingR };
}

export function buildSheruPomeranian(
  pomFurTex: THREE.Texture,
  furBumpTex: THREE.Texture,
): THREE.Group {
  const sheruGroup = new THREE.Group();

  const pomCoatMat = new THREE.MeshStandardMaterial({
    map: pomFurTex,
    bumpMap: furBumpTex,
    bumpScale: 0.005,
    color: 0xfff5e4,
    roughness: 0.92,
  });
  const pomRuffMat = new THREE.MeshStandardMaterial({
    map: pomFurTex,
    color: 0xfffaf0,
    roughness: 0.94,
  });
  const pomEarTipMat = new THREE.MeshStandardMaterial({ color: 0xe2b47c, roughness: 0.88 });
  const pomInnerEarMat = new THREE.MeshStandardMaterial({ color: 0xe69f98, roughness: 0.8 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x181310, roughness: 0.24 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0xd93848, roughness: 0.45 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf4c443, metalness: 0.82, roughness: 0.22 });
  const tongueMat = new THREE.MeshStandardMaterial({ color: 0xf0788c, roughness: 0.35 });

  // Grounded 4 feathered Pomeranian legs + rounded paws (paw bottoms sit at y=0)
  const legGeo = new THREE.CapsuleGeometry(0.025, 0.068, 6, 10);
  const pawGeo = new THREE.SphereGeometry(0.026, 10, 8);
  const legCoords: Array<[number, number]> = [
    [-0.064, 0.095],
    [0.064, 0.095],
    [-0.068, -0.095],
    [0.068, -0.095],
  ];
  for (const [lx, lz] of legCoords) {
    const leg = new THREE.Mesh(legGeo, pomCoatMat);
    leg.position.set(lx, 0.068, lz);
    leg.castShadow = true;
    sheruGroup.add(leg);

    const paw = new THREE.Mesh(pawGeo, pomRuffMat);
    paw.scale.set(0.95, 0.62, 1.24);
    paw.position.set(lx, 0.016, lz + 0.014);
    sheruGroup.add(paw);
  }

  // Fluffy rounded double-coated torso
  const bodyGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.004, -0.145),
      new THREE.Vector2(0.092, -0.115),
      new THREE.Vector2(0.116, -0.04),
      new THREE.Vector2(0.122, 0.04),
      new THREE.Vector2(0.104, 0.115),
      new THREE.Vector2(0.004, 0.14),
    ],
    18,
  );
  bodyGeo.rotateX(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, pomCoatMat);
  body.scale.set(1.0, 0.94, 1.0);
  body.position.set(0, 0.185, 0.0);
  body.castShadow = true;
  sheruGroup.add(body);

  // Signature fluffy Pomeranian neck/chest mane ruff + red collar & gold tag
  const ruffGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.04, -0.04),
      new THREE.Vector2(0.116, 0.0),
      new THREE.Vector2(0.124, 0.05),
      new THREE.Vector2(0.088, 0.09),
      new THREE.Vector2(0.04, 0.105),
    ],
    16,
  );
  const ruff = new THREE.Mesh(ruffGeo, pomRuffMat);
  ruff.scale.set(1.02, 1.0, 0.96);
  ruff.position.set(0, 0.215, 0.105);
  ruff.rotation.x = 0.25;
  ruff.castShadow = true;
  sheruGroup.add(ruff);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.011, 6, 16), collarMat);
  collar.rotation.x = Math.PI / 2 + 0.35;
  collar.position.set(0, 0.265, 0.118);
  sheruGroup.add(collar);

  const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.006, 10), goldMat);
  tag.rotation.x = Math.PI / 2;
  tag.position.set(0, 0.228, 0.205);
  sheruGroup.add(tag);

  // Fox-like Pomeranian head + distinct muzzle + happy tongue + pointed furry ears
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.345, 0.135);
  sheruGroup.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.096, 16, 14), pomCoatMat);
  cranium.scale.set(1.06, 0.94, 0.98);
  cranium.castShadow = true;
  headGroup.add(cranium);

  for (const sx of [-0.056, 0.056]) {
    const cheekFluff = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), pomRuffMat);
    cheekFluff.scale.set(1.05, 0.88, 0.85);
    cheekFluff.position.set(sx, -0.022, 0.024);
    headGroup.add(cheekFluff);
  }

  const muzzle = new THREE.Mesh(new THREE.CapsuleGeometry(0.029, 0.036, 6, 10), pomRuffMat);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.scale.set(1.05, 0.88, 1.0);
  muzzle.position.set(0, -0.022, 0.088);
  headGroup.add(muzzle);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), darkMat);
  nose.scale.set(1.15, 0.86, 0.86);
  nose.position.set(0, -0.012, 0.121);
  headGroup.add(nose);

  const tongue = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.016, 4, 8), tongueMat);
  tongue.rotation.x = 0.65;
  tongue.scale.set(1.15, 1.0, 0.45);
  tongue.position.set(0, -0.044, 0.105);
  headGroup.add(tongue);

  const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const sx of [-0.036, 0.036]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), darkMat);
    eye.position.set(sx, 0.016, 0.084);
    headGroup.add(eye);
    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 6, 6), catchMat);
    catchlight.position.set(sx - 0.004, 0.021, 0.097);
    headGroup.add(catchlight);
  }

  // Rounded triangular Pomeranian ears
  const earShape = new THREE.Shape();
  earShape.moveTo(-0.026, 0);
  earShape.quadraticCurveTo(-0.02, 0.038, 0, 0.058);
  earShape.quadraticCurveTo(0.02, 0.038, 0.026, 0);
  earShape.closePath();
  const earGeo = new THREE.ExtrudeGeometry(earShape, {
    depth: 0.01,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 8,
  });
  earGeo.center();

  for (const sx of [-1, 1]) {
    const earG = new THREE.Group();
    earG.position.set(sx * 0.056, 0.088, -0.006);
    earG.rotation.z = -sx * 0.22;
    earG.rotation.y = sx * 0.16;
    const outer = new THREE.Mesh(earGeo, pomEarTipMat);
    outer.position.y = 0.022;
    earG.add(outer);
    const inner = new THREE.Mesh(earGeo, pomInnerEarMat);
    inner.scale.set(0.62, 0.65, 0.7);
    inner.position.set(0, 0.018, 0.005);
    earG.add(inner);
    headGroup.add(earG);
  }

  // Signature curled Pomeranian plume tail sweeping gracefully over back
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.21, -0.125),
    new THREE.Vector3(0, 0.30, -0.155),
    new THREE.Vector3(0, 0.365, -0.095),
    new THREE.Vector3(0.012, 0.355, -0.025),
  ]);
  const tailPlume = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.034, 8, false), pomRuffMat);
  tailPlume.castShadow = true;
  sheruGroup.add(tailPlume);

  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), pomRuffMat);
  tailTip.position.set(0.012, 0.355, -0.02);
  sheruGroup.add(tailTip);

  return sheruGroup;
}

export function buildGoldfishActor(): THREE.Group {
  const fishGroup = new THREE.Group();

  const fishMat = new THREE.MeshPhysicalMaterial({
    color: 0xff741c,
    emissive: 0xd9480f,
    emissiveIntensity: 0.32,
    roughness: 0.18,
    metalness: 0.15,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1,
  });
  const finMat = new THREE.MeshStandardMaterial({
    color: 0xffb26b,
    emissive: 0xe66a22,
    emissiveIntensity: 0.2,
    roughness: 0.28,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
  });

  // Sculpted teardrop goldfish body along Z
  const bodyGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.002, -0.042),
      new THREE.Vector2(0.012, -0.028),
      new THREE.Vector2(0.023, -0.005),
      new THREE.Vector2(0.024, 0.016),
      new THREE.Vector2(0.016, 0.032),
      new THREE.Vector2(0.002, 0.040),
    ],
    14,
  );
  bodyGeo.rotateX(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, fishMat);
  body.scale.set(0.76, 1.06, 1.0);
  fishGroup.add(body);

  // Flowing forked veil-tail fin
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0);
  tailShape.quadraticCurveTo(-0.022, 0.028, -0.042, 0.026);
  tailShape.quadraticCurveTo(-0.024, 0.0, -0.042, -0.026);
  tailShape.quadraticCurveTo(-0.022, -0.028, 0, 0);
  const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
    depth: 0.002,
    bevelEnabled: false,
    curveSegments: 8,
  });
  tailGeo.rotateY(Math.PI / 2);
  const tail = new THREE.Mesh(tailGeo, finMat);
  tail.position.set(0, 0, -0.036);
  fishGroup.add(tail);

  // Dorsal fin
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0.016, 0);
  dorsalShape.quadraticCurveTo(0.0, 0.022, -0.022, 0.016);
  dorsalShape.lineTo(-0.018, 0);
  dorsalShape.closePath();
  const dorsalGeo = new THREE.ExtrudeGeometry(dorsalShape, { depth: 0.002, bevelEnabled: false });
  dorsalGeo.rotateY(Math.PI / 2);
  const dorsal = new THREE.Mesh(dorsalGeo, finMat);
  dorsal.position.set(0, 0.021, 0.002);
  fishGroup.add(dorsal);

  // Side pectoral fins
  const pecGeo = new THREE.CircleGeometry(0.012, 8);
  for (const sx of [-1, 1]) {
    const pec = new THREE.Mesh(pecGeo, finMat);
    pec.scale.set(1.3, 0.65, 1.0);
    pec.position.set(sx * 0.017, -0.008, 0.012);
    pec.rotation.y = sx * 0.65;
    pec.rotation.z = sx * 0.35;
    fishGroup.add(pec);
  }

  // Glossy goldfish eyes
  const goldEyeMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0b0908 });
  for (const sx of [-0.013, 0.013]) {
    const rim = new THREE.Mesh(new THREE.SphereGeometry(0.0052, 8, 6), goldEyeMat);
    rim.position.set(sx, 0.007, 0.026);
    fishGroup.add(rim);
    const pup = new THREE.Mesh(new THREE.SphereGeometry(0.0034, 6, 6), pupilMat);
    pup.position.set(sx * 1.12, 0.007, 0.028);
    fishGroup.add(pup);
  }

  return fishGroup;
}

export interface SculptedGuardDogResult {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  jawGroup: THREE.Group;
  tailGroup: THREE.Group;
  legs: THREE.Group[];
  collarAnchor: THREE.Object3D;
}

export function buildChainedGuardDog(furBumpTex?: THREE.Texture): SculptedGuardDogResult {
  const dogGroup = new THREE.Group();
  const bodyGroup = new THREE.Group();
  dogGroup.add(bodyGroup);

  const coatMat = new THREE.MeshStandardMaterial({
    color: 0xc28a4b,
    bumpMap: furBumpTex ?? null,
    bumpScale: 0.004,
    roughness: 0.84,
  });
  const saddleMat = new THREE.MeshStandardMaterial({
    color: 0x261d17,
    bumpMap: furBumpTex ?? null,
    bumpScale: 0.004,
    roughness: 0.88,
  });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xe6c79c, roughness: 0.88 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x161210, roughness: 0.25 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.86, roughness: 0.24 });
  const fangMat = new THREE.MeshStandardMaterial({ color: 0xf8f6f0, roughness: 0.28 });
  const tongueMat = new THREE.MeshStandardMaterial({ color: 0xe15f76, roughness: 0.36 });

  // Muscular torso along Z (ground up to ~0.50m shoulder height)
  const torsoGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.005, -0.34),
      new THREE.Vector2(0.115, -0.28),
      new THREE.Vector2(0.128, -0.10),
      new THREE.Vector2(0.150, 0.12),
      new THREE.Vector2(0.145, 0.26),
      new THREE.Vector2(0.092, 0.34),
      new THREE.Vector2(0.005, 0.36),
    ],
    18,
  );
  torsoGeo.rotateX(Math.PI / 2);
  const torso = new THREE.Mesh(torsoGeo, coatMat);
  torso.scale.set(0.95, 1.04, 1.0);
  torso.position.set(0, 0.38, 0.0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Dark Shepherd-mix back saddle + cream chest blaze
  const saddle = new THREE.Mesh(new THREE.SphereGeometry(0.138, 14, 10), saddleMat);
  saddle.scale.set(0.92, 0.72, 1.75);
  saddle.position.set(0, 0.43, -0.02);
  bodyGroup.add(saddle);

  const chestBlaze = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), bellyMat);
  chestBlaze.scale.set(0.84, 1.05, 0.72);
  chestBlaze.position.set(0, 0.36, 0.26);
  bodyGroup.add(chestBlaze);

  // 4 Articulated sturdy legs
  const legGeo = new THREE.CapsuleGeometry(0.042, 0.20, 5, 10);
  const pawGeo = new THREE.SphereGeometry(0.046, 10, 8);
  const legSpecs: Array<[number, number, boolean]> = [
    [-0.10, 0.22, true],
    [0.10, 0.22, true],
    [-0.105, -0.22, false],
    [0.105, -0.22, false],
  ];
  const legs: THREE.Group[] = [];
  for (const [lx, lz] of legSpecs) {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, 0.30, lz);
    const limb = new THREE.Mesh(legGeo, coatMat);
    limb.position.y = -0.14;
    limb.castShadow = true;
    legPivot.add(limb);

    const paw = new THREE.Mesh(pawGeo, bellyMat);
    paw.scale.set(0.95, 0.58, 1.25);
    paw.position.set(0, -0.275, 0.02);
    legPivot.add(paw);

    bodyGroup.add(legPivot);
    legs.push(legPivot);
  }

  // Thick neck + Red Spiked Guard Collar + Heavy Ring Anchor
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.125, 0.20, 14), coatMat);
  neck.position.set(0, 0.49, 0.28);
  neck.rotation.x = 0.48;
  neck.castShadow = true;
  bodyGroup.add(neck);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.022, 8, 18), collarMat);
  collar.rotation.x = Math.PI / 2 + 0.45;
  collar.position.set(0, 0.51, 0.30);
  bodyGroup.add(collar);

  // Brass/steel collar spikes
  const spikeGeo = new THREE.ConeGeometry(0.012, 0.032, 6);
  for (let si = 0; si < 8; si++) {
    const ang = (si / 8) * Math.PI * 2;
    if (Math.sin(ang) < -0.5) continue;
    const sp = new THREE.Mesh(spikeGeo, steelMat);
    sp.position.set(Math.cos(ang) * 0.128, 0.51 + Math.sin(ang) * 0.04, 0.30 + Math.sin(ang) * 0.11);
    sp.rotation.z = -Math.cos(ang) * 1.1;
    sp.rotation.x = Math.sin(ang) * 0.9;
    bodyGroup.add(sp);
  }

  const collarAnchor = new THREE.Object3D();
  collarAnchor.position.set(0, 0.44, 0.39);
  bodyGroup.add(collarAnchor);

  const dRing = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 6, 12), steelMat);
  dRing.position.copy(collarAnchor.position);
  bodyGroup.add(dRing);

  // Expressive Head + Dark Snout + Hinged Snarling Jaw + Fangs + Pointed Ears
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.61, 0.36);
  bodyGroup.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.122, 16, 14), coatMat);
  cranium.scale.set(0.98, 0.96, 1.06);
  cranium.castShadow = true;
  headGroup.add(cranium);

  const browRidge = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.11, 4, 8), saddleMat);
  browRidge.rotation.z = Math.PI / 2;
  browRidge.position.set(0, 0.046, 0.094);
  headGroup.add(browRidge);

  const snout = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.088, 6, 10), saddleMat);
  snout.rotation.x = Math.PI / 2;
  snout.scale.set(1.06, 0.88, 1.0);
  snout.position.set(0, -0.012, 0.128);
  headGroup.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), darkMat);
  nose.scale.set(1.2, 0.85, 0.9);
  nose.position.set(0, 0.004, 0.194);
  headGroup.add(nose);

  // Hinged Lower Jaw with fangs + tongue
  const jawGroup = new THREE.Group();
  jawGroup.position.set(0, -0.048, 0.072);
  headGroup.add(jawGroup);

  const lowerJaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.072, 5, 8), saddleMat);
  lowerJaw.rotation.x = Math.PI / 2;
  lowerJaw.scale.set(1.0, 0.65, 1.0);
  lowerJaw.position.set(0, -0.008, 0.056);
  jawGroup.add(lowerJaw);

  const tongue = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.035, 4, 8), tongueMat);
  tongue.rotation.x = Math.PI / 2 + 0.18;
  tongue.scale.set(1.1, 0.4, 1.0);
  tongue.position.set(0, 0.004, 0.072);
  jawGroup.add(tongue);

  for (const fx of [-0.022, 0.022]) {
    const upperFang = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.022, 6), fangMat);
    upperFang.rotation.x = Math.PI;
    upperFang.position.set(fx, -0.042, 0.165);
    headGroup.add(upperFang);

    const lowerFang = new THREE.Mesh(new THREE.ConeGeometry(0.0055, 0.018, 6), fangMat);
    lowerFang.position.set(fx * 0.9, 0.008, 0.092);
    jawGroup.add(lowerFang);
  }

  // Intense dark eyes with amber rim & catchlight
  const irisMat = new THREE.MeshBasicMaterial({ color: 0xc26c1d });
  const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const sx of [-0.050, 0.050]) {
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.020, 10, 8), irisMat);
    iris.position.set(sx, 0.028, 0.098);
    headGroup.add(iris);
    const pup = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), darkMat);
    pup.position.set(sx * 1.03, 0.028, 0.109);
    headGroup.add(pup);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 6, 6), catchMat);
    glint.position.set(sx - 0.004, 0.034, 0.119);
    headGroup.add(glint);
  }

  // Pointed Upright Shepherd-mix Ears
  const earShape = new THREE.Shape();
  earShape.moveTo(-0.038, 0);
  earShape.quadraticCurveTo(-0.028, 0.072, 0, 0.112);
  earShape.quadraticCurveTo(0.028, 0.072, 0.038, 0);
  earShape.closePath();
  const earGeo = new THREE.ExtrudeGeometry(earShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 2,
  });
  earGeo.center();
  for (const sx of [-1, 1]) {
    const earG = new THREE.Group();
    earG.position.set(sx * 0.076, 0.118, -0.014);
    earG.rotation.z = -sx * 0.18;
    earG.rotation.y = sx * 0.22;
    const outer = new THREE.Mesh(earGeo, saddleMat);
    outer.position.y = 0.042;
    earG.add(outer);
    const inner = new THREE.Mesh(earGeo, bellyMat);
    inner.scale.set(0.62, 0.65, 0.72);
    inner.position.set(0, 0.034, 0.006);
    earG.add(inner);
    headGroup.add(earG);
  }

  // Articulated Bushy Curved Tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.44, -0.32);
  bodyGroup.add(tailGroup);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.08, -0.10),
    new THREE.Vector3(0, 0.19, -0.14),
    new THREE.Vector3(0, 0.28, -0.09),
  ]);
  const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 12, 0.030, 8, false), saddleMat);
  tailMesh.castShadow = true;
  tailGroup.add(tailMesh);

  return {
    group: dogGroup,
    bodyGroup,
    headGroup,
    jawGroup,
    tailGroup,
    legs,
    collarAnchor,
  };
}

export type RivalCatCoat = 'tuxedo' | 'tabby' | 'calico_roof';

export interface SculptedRivalCatResult {
  group: THREE.Group;
  bodyRig: THREE.Group;
  headGroup: THREE.Group;
  jawGroup: THREE.Group;
  earL: THREE.Group;
  earR: THREE.Group;
  tailSegs: THREE.Group[];
  legs: THREE.Group[];
}

export function buildRivalCat(coat: RivalCatCoat, furBumpTex?: THREE.Texture): SculptedRivalCatResult {
  const root = new THREE.Group();
  const bodyRig = new THREE.Group();
  bodyRig.position.set(0, 0.145, 0);
  root.add(bodyRig);

  const primaryHex = coat === 'tuxedo' ? 0x1a1c22 : coat === 'tabby' ? 0x6b6054 : 0x3b2c25;
  const secondaryHex = coat === 'tuxedo' ? 0xf3f1ec : coat === 'tabby' ? 0xc2b29b : 0xd98038;
  const collarHex = coat === 'tuxedo' ? 0x2563eb : coat === 'tabby' ? 0x16a34a : 0xd97706;
  const eyeHex = coat === 'tuxedo' ? 0x6ee7b7 : coat === 'tabby' ? 0xfacc15 : 0xf59e0b;

  const coatMat = new THREE.MeshStandardMaterial({
    color: primaryHex,
    bumpMap: furBumpTex ?? null,
    bumpScale: 0.004,
    roughness: 0.85,
  });
  const patchMat = new THREE.MeshStandardMaterial({
    color: secondaryHex,
    bumpMap: furBumpTex ?? null,
    bumpScale: 0.004,
    roughness: 0.86,
  });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.9 });
  const innerEarMat = new THREE.MeshStandardMaterial({ color: 0xe69f98, roughness: 0.82 });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0x3b282b, roughness: 0.45 });
  const collarMat = new THREE.MeshStandardMaterial({ color: collarHex, roughness: 0.45 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: eyeHex });
  const darkMat = new THREE.MeshBasicMaterial({ color: 0x100c0b });

  // Sleek alley cat torso
  const torsoGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.004, -0.195),
      new THREE.Vector2(0.056, -0.160),
      new THREE.Vector2(0.072, -0.075),
      new THREE.Vector2(0.064, 0.015),
      new THREE.Vector2(0.072, 0.095),
      new THREE.Vector2(0.054, 0.155),
      new THREE.Vector2(0.004, 0.180),
    ],
    16,
  );
  torsoGeo.rotateX(Math.PI / 2);
  const torso = new THREE.Mesh(torsoGeo, coatMat);
  torso.castShadow = true;
  bodyRig.add(torso);

  // Coat markings (tuxedo bib, tabby stripes, or calico saddle)
  if (coat === 'tuxedo') {
    const bib = new THREE.Mesh(new THREE.SphereGeometry(0.054, 12, 10), patchMat);
    bib.scale.set(0.88, 1.08, 0.72);
    bib.position.set(0, -0.01, 0.125);
    bodyRig.add(bib);
  } else if (coat === 'tabby') {
    for (const sz of [-0.09, -0.01, 0.07]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.009, 6, 14, Math.PI * 1.15), stripeMat);
      band.rotation.z = -Math.PI * 0.075;
      band.position.set(0, 0.008, sz);
      bodyRig.add(band);
    }
  } else {
    const cal = new THREE.Mesh(new THREE.SphereGeometry(0.060, 12, 10), patchMat);
    cal.scale.set(0.85, 0.72, 1.4);
    cal.position.set(0.022, 0.032, -0.02);
    bodyRig.add(cal);
  }

  // Collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.008, 6, 14), collarMat);
  collar.rotation.x = Math.PI / 2 + 0.3;
  collar.position.set(0, 0.046, 0.152);
  bodyRig.add(collar);

  // 4 Articulated feline legs with white/tan mittens
  const legs: THREE.Group[] = [];
  const legGeo = new THREE.CapsuleGeometry(0.022, 0.092, 5, 8);
  const pawGeo = new THREE.SphereGeometry(0.023, 8, 8);
  const legPos: Array<[number, number]> = [
    [-0.048, 0.105],
    [0.048, 0.105],
    [-0.052, -0.115],
    [0.052, -0.115],
  ];
  for (const [lx, lz] of legPos) {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, -0.015, lz);
    const limb = new THREE.Mesh(legGeo, coatMat);
    limb.position.y = -0.062;
    limb.castShadow = true;
    legPivot.add(limb);

    const paw = new THREE.Mesh(pawGeo, coat === 'tuxedo' || coat === 'calico_roof' ? patchMat : coatMat);
    paw.scale.set(0.95, 0.62, 1.2);
    paw.position.set(0, -0.118, 0.012);
    legPivot.add(paw);

    bodyRig.add(legPivot);
    legs.push(legPivot);
  }

  // Feline Head + Ears + Hissing Jaw
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.105, 0.178);
  bodyRig.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 14), coatMat);
  cranium.scale.set(1.06, 0.94, 0.98);
  cranium.castShadow = true;
  headGroup.add(cranium);

  const muzzle = new THREE.Mesh(
    new THREE.SphereGeometry(0.030, 10, 8),
    coat === 'tuxedo' ? patchMat : coatMat,
  );
  muzzle.scale.set(1.12, 0.78, 0.92);
  muzzle.position.set(0, -0.022, 0.058);
  headGroup.add(muzzle);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 6), noseMat);
  nose.position.set(0, -0.010, 0.084);
  headGroup.add(nose);

  const jawGroup = new THREE.Group();
  jawGroup.position.set(0, -0.036, 0.032);
  headGroup.add(jawGroup);
  const lowerJaw = new THREE.Mesh(
    new THREE.SphereGeometry(0.018, 8, 6),
    coat === 'tuxedo' ? patchMat : coatMat,
  );
  lowerJaw.scale.set(1.0, 0.55, 1.15);
  lowerJaw.position.set(0, -0.004, 0.026);
  jawGroup.add(lowerJaw);

  for (const sx of [-0.030, 0.030]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), eyeMat);
    eye.position.set(sx, 0.012, 0.062);
    headGroup.add(eye);
    const pup = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), darkMat);
    pup.scale.set(0.42, 1.0, 0.8);
    pup.position.set(sx * 1.03, 0.012, 0.071);
    headGroup.add(pup);
  }

  // Pointed Cat Ears (left & right groups for flattening when hissing)
  const earShape = new THREE.Shape();
  earShape.moveTo(-0.024, 0);
  earShape.quadraticCurveTo(-0.018, 0.034, 0, 0.054);
  earShape.quadraticCurveTo(0.018, 0.034, 0.024, 0);
  earShape.closePath();
  const earGeo = new THREE.ExtrudeGeometry(earShape, {
    depth: 0.010,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
  });
  earGeo.center();

  const makeEar = (sx: number) => {
    const g = new THREE.Group();
    g.position.set(sx * 0.048, 0.064, -0.006);
    g.rotation.z = -sx * 0.24;
    g.rotation.y = sx * 0.14;
    const outer = new THREE.Mesh(earGeo, coatMat);
    outer.position.y = 0.020;
    g.add(outer);
    const inner = new THREE.Mesh(earGeo, innerEarMat);
    inner.scale.set(0.62, 0.65, 0.72);
    inner.position.set(0, 0.016, 0.005);
    g.add(inner);
    headGroup.add(g);
    return g;
  };
  const earL = makeEar(-1);
  const earR = makeEar(1);

  // Segmented Tail (3 segments so it curves or puffs upright like a bottlebrush)
  const tailSegs: THREE.Group[] = [];
  let parentTail: THREE.Object3D = bodyRig;
  for (let i = 0; i < 3; i++) {
    const seg = new THREE.Group();
    if (i === 0) seg.position.set(0, 0.028, -0.175);
    else seg.position.set(0, 0, -0.078);
    const segMesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(i === 2 ? 0.019 : 0.022, 0.068, 4, 8),
      coat === 'tuxedo' && i === 2 ? patchMat : coatMat,
    );
    segMesh.rotation.x = Math.PI / 2;
    segMesh.position.z = -0.038;
    seg.add(segMesh);
    parentTail.add(seg);
    tailSegs.push(seg);
    parentTail = seg;
  }

  return {
    group: root,
    bodyRig,
    headGroup,
    jawGroup,
    earL,
    earR,
    tailSegs,
    legs,
  };
}

export interface PerchedCrowResult {
  group: THREE.Group;
  headGroup: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
}

export function buildPerchedCrow(): PerchedCrowResult {
  ensurePigeonGeometries();
  const group = new THREE.Group();

  const crowBlackMat = new THREE.MeshStandardMaterial({ color: 0x16181e, roughness: 0.42, metalness: 0.25 });
  const crowNapeMat = new THREE.MeshStandardMaterial({ color: 0x4b535e, roughness: 0.62 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0x1f2228, roughness: 0.35 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0b0b0c });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  for (const sx of [-0.025, 0.025]) {
    const leg = new THREE.Mesh(pigeonLegGeo, beakMat);
    leg.position.set(sx, 0.036, -0.01);
    group.add(leg);
  }

  const body = new THREE.Mesh(pigeonBodyGeo, crowBlackMat);
  body.scale.set(0.95, 0.96, 1.12);
  body.position.set(0, 0.118, 0);
  body.rotation.x = -0.26;
  body.castShadow = true;
  group.add(body);

  // Indian House Crow signature smoky grey neck collar
  const neck = new THREE.Mesh(pigeonNeckGeo, crowNapeMat);
  neck.position.set(0, 0.138, 0.072);
  neck.rotation.x = 0.28;
  group.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.214, 0.095);
  group.add(headGroup);

  const head = new THREE.Mesh(pigeonHeadGeo, crowBlackMat);
  head.scale.set(0.92, 0.96, 1.15);
  headGroup.add(head);

  for (const sx of [-0.028, 0.028]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), eyeMat);
    eye.position.set(sx, 0.005, 0.014);
    headGroup.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 5, 5), glintMat);
    glint.position.set(sx * 1.08, 0.007, 0.019);
    headGroup.add(glint);
  }

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.058, 8), beakMat);
  beak.rotation.x = Math.PI / 2 + 0.08;
  beak.position.set(0, -0.006, 0.056);
  headGroup.add(beak);

  const wingL = new THREE.Mesh(pigeonWingGeo, crowBlackMat);
  wingL.position.set(-0.062, 0.132, 0.01);
  wingL.rotation.set(0.14, 0.04, 0.15);
  group.add(wingL);

  const wingR = new THREE.Mesh(pigeonWingGeo, crowBlackMat);
  wingR.scale.x = -1;
  wingR.position.set(0.062, 0.132, 0.01);
  wingR.rotation.set(0.14, -0.04, -0.15);
  group.add(wingR);

  const tail = new THREE.Mesh(pigeonTailGeo, crowBlackMat);
  tail.position.set(0, 0.084, -0.105);
  tail.rotation.x = 0.24;
  group.add(tail);

  return { group, headGroup, wingL, wingR };
}

export interface CourtyardSquirrelResult {
  group: THREE.Group;
  tailGroup: THREE.Group;
}

export function buildCourtyardSquirrel(): CourtyardSquirrelResult {
  const sqGroup = new THREE.Group();

  const furMat = new THREE.MeshStandardMaterial({ color: 0x8a6443, roughness: 0.85 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xefe3c8, roughness: 0.88 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xdfc9a6, roughness: 0.88 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0e0b0a });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.075, 5, 10), furMat);
  body.rotation.x = Math.PI / 2 - 0.35;
  body.position.set(0, 0.058, 0);
  body.castShadow = true;
  sqGroup.add(body);

  // Three Indian Palm Squirrel dorsal cream stripes
  for (const sx of [-0.016, 0, 0.016]) {
    const stripe = new THREE.Mesh(new THREE.CapsuleGeometry(0.005, 0.062, 3, 6), stripeMat);
    stripe.rotation.x = Math.PI / 2 - 0.35;
    stripe.position.set(sx, 0.082, -0.006);
    sqGroup.add(stripe);
  }

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), furMat);
  head.scale.set(0.95, 0.92, 1.15);
  head.position.set(0, 0.095, 0.058);
  sqGroup.add(head);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 6), eyeMat);
  nose.position.set(0, 0.090, 0.090);
  sqGroup.add(nose);

  for (const sx of [-0.020, 0.020]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.020, 6), furMat);
    ear.position.set(sx * 0.8, 0.124, 0.044);
    sqGroup.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 6), eyeMat);
    eye.position.set(sx, 0.100, 0.072);
    sqGroup.add(eye);
  }

  for (const [lx, lz] of [
    [-0.024, 0.04],
    [0.024, 0.04],
    [-0.028, -0.035],
    [0.028, -0.035],
  ]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.024, 3, 6), bellyMat);
    leg.position.set(lx, 0.018, lz);
    sqGroup.add(leg);
  }

  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.056, -0.052);
  sqGroup.add(tailGroup);
  const tCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.055, -0.045),
    new THREE.Vector3(0, 0.125, -0.028),
    new THREE.Vector3(0, 0.150, 0.020),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tCurve, 12, 0.022, 8, false), furMat);
  tail.castShadow = true;
  tailGroup.add(tail);

  return { group: sqGroup, tailGroup };
}

