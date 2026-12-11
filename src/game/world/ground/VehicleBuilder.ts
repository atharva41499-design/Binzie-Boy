import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ApartmentTextures } from '../textures';
import type { BoxCollider, InteractiveZone, PlatformSurface } from '../ApartmentBuilder';

export interface BuiltTrafficFleet {
  cars: Array<{
    group: THREE.Group;
    laneX: number;
    speed: number;
    zMin: number;
    zMax: number;
  }>;
}

export interface BuiltParkedVehicles {
  carHazardLights: THREE.Mesh[];
  sedanRoot: THREE.Group;
  carAlarmRing: THREE.Mesh;
  carHeadlightMat: THREE.MeshStandardMaterial;
}

function mergeNormalized(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized = parts.map((g) => {
    const nonIdx = g.index ? g.toNonIndexed() : g.clone();
    if (!nonIdx.getAttribute('uv')) {
      const count = nonIdx.getAttribute('position').count;
      nonIdx.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    return nonIdx;
  });
  const merged = mergeGeometries(normalized, false);
  for (const g of normalized) g.dispose();
  for (const g of parts) g.dispose();
  return merged ?? new THREE.BoxGeometry(0.01, 0.01, 0.01);
}

function createSedanLowerBodyGeometry(
  length: number,
  width: number,
  wheelBaseHalf: number,
  wheelCutoutR: number,
): THREE.BufferGeometry {
  const halfL = length * 0.5;
  const frontX = -halfL;
  const rearX = halfL;

  const s = new THREE.Shape();
  s.moveTo(frontX + 0.08, 0.21);
  s.lineTo(-wheelBaseHalf - wheelCutoutR, 0.18);
  s.absarc(-wheelBaseHalf, 0.26, wheelCutoutR, Math.PI * 0.96, 0.04, true);
  s.lineTo(wheelBaseHalf - wheelCutoutR, 0.18);
  s.absarc(wheelBaseHalf, 0.26, wheelCutoutR, Math.PI * 0.96, 0.04, true);
  s.lineTo(rearX - 0.12, 0.21);
  s.quadraticCurveTo(rearX + 0.02, 0.25, rearX + 0.02, 0.42);
  s.lineTo(rearX - 0.02, 0.64);
  s.quadraticCurveTo(rearX - 0.05, 0.80, rearX - 0.14, 0.82);
  // Beltline across trunk, cabin waist, and sloped bonnet
  s.lineTo(0.84, 0.84);
  s.lineTo(-0.88, 0.80);
  s.quadraticCurveTo(-1.42, 0.76, frontX + 0.14, 0.69);
  s.quadraticCurveTo(frontX, 0.65, frontX - 0.01, 0.45);
  s.quadraticCurveTo(frontX - 0.01, 0.25, frontX + 0.08, 0.21);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.032,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -width * 0.5);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createSedanRoofGeometry(width: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.40, 1.19);
  s.quadraticCurveTo(-0.28, 1.27, -0.06, 1.28);
  s.quadraticCurveTo(0.24, 1.28, 0.46, 1.23);
  s.lineTo(0.49, 1.18);
  s.lineTo(-0.42, 1.18);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -width * 0.5);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createCabinGlassGeometry(width: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.86, 0.79);
  s.lineTo(-0.39, 1.21);
  s.quadraticCurveTo(0.05, 1.24, 0.45, 1.20);
  s.lineTo(0.84, 0.82);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 1,
    curveSegments: 8,
  });
  geo.translate(0, 0, -width * 0.5);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

export function buildParkedVehicles(params: {
  group: THREE.Group;
  tex: ApartmentTextures;
  colliders: BoxCollider[];
  platforms: PlatformSurface[];
  interactiveZones: InteractiveZone[];
  chromeMat: THREE.Material;
  blackGraniteMat: THREE.Material;
}): BuiltParkedVehicles {
  const { group, tex, colliders, platforms, interactiveZones, chromeMat } = params;
  const groundY = -11.5;

  const tyreMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.86, metalness: 0.06 });
  const alloyMat = new THREE.MeshStandardMaterial({
    color: 0xd6dbe2,
    roughness: 0.18,
    metalness: 0.88,
    envMapIntensity: 1.5,
  });
  const caliperMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.36, metalness: 0.35 });
  const trimBlackMat = new THREE.MeshStandardMaterial({ color: 0x1e2128, roughness: 0.62, metalness: 0.14 });
  const glassTintMat = new THREE.MeshStandardMaterial({
    color: 0x101a26,
    roughness: 0.05,
    metalness: 0.48,
    envMapIntensity: 1.85,
    transparent: true,
    opacity: 0.9,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: 0xffdf9a,
    emissiveIntensity: 0.55,
    roughness: 0.12,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0xdc2626,
    emissiveIntensity: 0.42,
    roughness: 0.22,
  });

  // ==========================================================
  // 1. SCULPTED PARKED SEDAN AT (-19.8, -11.5, 4.0)
  // ==========================================================
  const sedanRoot = new THREE.Group();
  sedanRoot.position.set(-19.8, groundY, 4.0);
  group.add(sedanRoot);

  const shadowDecalMat = new THREE.MeshBasicMaterial({
    map: tex.contactShadow,
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
  });
  const sedanShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 4.28), shadowDecalMat);
  sedanShadow.rotation.x = -Math.PI / 2;
  sedanShadow.position.set(0, 0.008, 0);
  sedanRoot.add(sedanShadow);

  const sedanPaintMat = new THREE.MeshStandardMaterial({
    color: 0x9e1c1c,
    roughness: 0.16,
    metalness: 0.52,
    envMapIntensity: 1.6,
  });
  const wheelWellMat = new THREE.MeshStandardMaterial({ color: 0x101216, roughness: 0.94 });

  // Merge painted lower body + roof cap + A/C pillars + wing mirror caps into 1 draw call
  const paintParts: THREE.BufferGeometry[] = [
    createSedanLowerBodyGeometry(3.84, 1.44, 1.17, 0.325),
    createSedanRoofGeometry(1.30),
  ];
  for (const sx of [-0.655, 0.655]) {
    const aPillar = new THREE.BoxGeometry(0.05, 0.63, 0.065);
    aPillar.rotateX(0.84);
    aPillar.translate(sx, 1.01, -0.625);
    paintParts.push(aPillar);

    const cPillar = new THREE.BoxGeometry(0.055, 0.56, 0.085);
    cPillar.rotateX(-0.80);
    cPillar.translate(sx, 1.02, 0.645);
    paintParts.push(cPillar);

    const cap = new THREE.BoxGeometry(0.11, 0.075, 0.07);
    cap.translate(sx + Math.sign(sx) * 0.15, 0.84, -0.56);
    paintParts.push(cap);
  }
  const sedanBody = new THREE.Mesh(mergeNormalized(paintParts), sedanPaintMat);
  sedanBody.castShadow = true;
  sedanBody.receiveShadow = true;
  sedanRoot.add(sedanBody);

  // Tinted greenhouse glass (protrudes cleanly above the beltline between A/B/C pillars)
  sedanRoot.add(new THREE.Mesh(createCabinGlassGeometry(1.28), glassTintMat));

  // Merge dark trim + bumpers + grille recess + B-pillars + wheel wells + interior dash + 4 tyres
  const darkTrimParts: THREE.BufferGeometry[] = [];
  for (const wz of [-1.17, 1.17]) {
    const well = new THREE.CylinderGeometry(0.315, 0.315, 1.38, 16);
    well.rotateZ(Math.PI / 2);
    well.translate(0, 0.27, wz);
    darkTrimParts.push(well);
  }
  for (const sx of [-0.665, 0.665]) {
    const bPillar = new THREE.BoxGeometry(0.035, 0.42, 0.08);
    bPillar.translate(sx, 1.01, 0.04);
    darkTrimParts.push(bPillar);
    const rub = new THREE.BoxGeometry(0.025, 0.045, 1.88);
    rub.translate(sx + Math.sign(sx) * 0.08, 0.45, 0.02);
    darkTrimParts.push(rub);
    const stalk = new THREE.BoxGeometry(0.09, 0.035, 0.045);
    stalk.translate(sx + Math.sign(sx) * 0.1, 0.82, -0.58);
    darkTrimParts.push(stalk);
  }
  const dash = new THREE.BoxGeometry(1.16, 0.14, 0.3);
  dash.translate(0, 0.76, -0.55);
  darkTrimParts.push(dash);
  for (const sx of [-0.3, 0.3]) {
    const hr = new THREE.BoxGeometry(0.22, 0.18, 0.1);
    hr.translate(sx, 0.96, 0.16);
    darkTrimParts.push(hr);
  }
  const fb = new THREE.BoxGeometry(1.48, 0.22, 0.12);
  fb.translate(0, 0.30, -1.91);
  darkTrimParts.push(fb);
  const gr = new THREE.BoxGeometry(0.76, 0.17, 0.06);
  gr.translate(0, 0.50, -1.92);
  darkTrimParts.push(gr);
  const rb = new THREE.BoxGeometry(1.48, 0.22, 0.12);
  rb.translate(0, 0.30, 1.91);
  darkTrimParts.push(rb);
  sedanRoot.add(new THREE.Mesh(mergeNormalized(darkTrimParts), trimBlackMat));

  // Chrome details (grille slats, door handles, exhaust)
  const chromeParts: THREE.BufferGeometry[] = [];
  for (let g = -1; g <= 1; g++) {
    const slat = new THREE.BoxGeometry(0.72, 0.018, 0.075);
    slat.translate(0, 0.50 + g * 0.05, -1.925);
    chromeParts.push(slat);
  }
  for (const sx of [-0.66, 0.66]) {
    for (const hz of [-0.28, 0.48]) {
      const hdl = new THREE.BoxGeometry(0.032, 0.028, 0.14);
      hdl.translate(sx + Math.sign(sx) * 0.09, 0.72, hz);
      chromeParts.push(hdl);
    }
  }
  const exh = new THREE.CylinderGeometry(0.032, 0.032, 0.14, 10);
  exh.rotateX(Math.PI / 2);
  exh.translate(0.46, 0.19, 1.94);
  chromeParts.push(exh);
  sedanRoot.add(new THREE.Mesh(mergeNormalized(chromeParts), chromeMat));

  // Lamps (Headlamps + Taillights)
  const headParts: THREE.BufferGeometry[] = [];
  const tailParts: THREE.BufferGeometry[] = [];
  for (const hx of [-0.54, 0.54]) {
    const hl = new THREE.BoxGeometry(0.26, 0.11, 0.08);
    hl.translate(hx, 0.55, -1.90);
    headParts.push(hl);
    const tl = new THREE.BoxGeometry(0.28, 0.12, 0.08);
    tl.translate(hx, 0.65, 1.90);
    tailParts.push(tl);
  }
  sedanRoot.add(new THREE.Mesh(mergeNormalized(headParts), headlightMat));
  sedanRoot.add(new THREE.Mesh(mergeNormalized(tailParts), taillightMat));

  // MH Number Plates (Front & Rear)
  const sedanPlateMat = new THREE.MeshStandardMaterial({ map: tex.mhPlateSedan, roughness: 0.4 });
  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.105), sedanPlateMat);
  frontPlate.rotation.y = Math.PI;
  frontPlate.position.set(0, 0.33, -1.975);
  sedanRoot.add(frontPlate);
  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.105), sedanPlateMat);
  rearPlate.position.set(0, 0.52, 1.955);
  sedanRoot.add(rearPlate);

  // Merge all 4 tyres, all 4 alloy spoke/rim assemblies, and all 4 brake calipers cleanly!
  const wheelCoords: Array<[number, number]> = [
    [-0.70, -1.17],
    [0.70, -1.17],
    [-0.70, 1.17],
    [0.70, 1.17],
  ];
  const tyreGeos: THREE.BufferGeometry[] = [];
  const rimParts: THREE.BufferGeometry[] = [];
  const dishParts: THREE.BufferGeometry[] = [];
  const caliperParts: THREE.BufferGeometry[] = [];
  const R = 0.275;
  const W = 0.19;
  const rimR = R * 0.65;
  for (const [wx, wz] of wheelCoords) {
    const outSign = wx < 0 ? -1 : 1;
    const tyre = new THREE.CylinderGeometry(R, R, W, 20);
    tyre.rotateZ(Math.PI / 2);
    tyre.translate(wx, R, wz);
    tyreGeos.push(tyre);

    const dish = new THREE.CylinderGeometry(rimR * 0.84, rimR * 0.84, W + 0.008, 14);
    dish.rotateZ(Math.PI / 2);
    dish.translate(wx, R, wz);
    dishParts.push(dish);

    const outerRim = new THREE.CylinderGeometry(rimR, rimR, W + 0.004, 16);
    outerRim.rotateZ(Math.PI / 2);
    outerRim.translate(wx, R, wz);
    rimParts.push(outerRim);

    for (let i = 0; i < 5; i++) {
      const sp = new THREE.BoxGeometry(0.016, rimR * 1.56, 0.032);
      sp.rotateX((i * Math.PI) / 2.5);
      sp.translate(wx + outSign * (W * 0.51), R, wz);
      rimParts.push(sp);
    }
    const hub = new THREE.CylinderGeometry(0.042, 0.042, 0.024, 10);
    hub.rotateZ(Math.PI / 2);
    hub.translate(wx + outSign * (W * 0.515), R, wz);
    rimParts.push(hub);

    const cal = new THREE.BoxGeometry(0.02, 0.075, 0.055);
    cal.translate(wx + outSign * (W * 0.41), R + 0.03, wz - 0.055);
    caliperParts.push(cal);
  }
  const tyresMesh = new THREE.Mesh(mergeNormalized(tyreGeos), tyreMat);
  tyresMesh.castShadow = true;
  sedanRoot.add(tyresMesh);
  sedanRoot.add(new THREE.Mesh(mergeNormalized(dishParts), wheelWellMat));
  sedanRoot.add(new THREE.Mesh(mergeNormalized(rimParts), alloyMat));
  sedanRoot.add(new THREE.Mesh(mergeNormalized(caliperParts), caliperMat));

  // 4 Corner Hazard Blinker Meshes (synced to trigger_car_alarm)
  const carHazardLights: THREE.Mesh[] = [];
  const hazardMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const hazardGeo = new THREE.BoxGeometry(0.14, 0.08, 0.09);
  for (const [lx, ly, lz] of [
    [-0.66, 0.56, -1.91],
    [0.66, 0.56, -1.91],
    [-0.66, 0.65, 1.91],
    [0.66, 0.65, 1.91],
  ]) {
    const blink = new THREE.Mesh(hazardGeo, hazardMat);
    blink.position.set(lx, ly, lz);
    blink.visible = false;
    sedanRoot.add(blink);
    carHazardLights.push(blink);
  }

  const carAlarmRing = new THREE.Mesh(
    new THREE.RingGeometry(1.4, 1.58, 32),
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  carAlarmRing.rotation.x = -Math.PI / 2;
  carAlarmRing.position.set(0, 0.035, 0);
  carAlarmRing.visible = false;
  sedanRoot.add(carAlarmRing);

  // Aligned Sedan Colliders & Jump Platforms (preserve Warm Car Bonnet & Parked Car Roof)
  colliders.push({ minX: -20.56, maxX: -19.04, minZ: 2.05, maxZ: 3.30, minY: groundY, maxY: groundY + 0.77 });
  platforms.push({
    id: 'warm_car_bonnet',
    label: 'Warm Car Bonnet',
    minX: -20.52,
    maxX: -19.08,
    minZ: 2.15,
    maxZ: 3.25,
    y: groundY + 0.77,
    isCozy: true,
  });
  colliders.push({ minX: -20.52, maxX: -19.08, minZ: 3.30, maxZ: 4.92, minY: groundY, maxY: groundY + 1.28 });
  platforms.push({
    id: 'parked_car_roof',
    label: 'Parked Car Roof',
    minX: -20.44,
    maxX: -19.16,
    minZ: 3.55,
    maxZ: 4.65,
    y: groundY + 1.28,
    isHighPerch: true,
  });
  colliders.push({ minX: -20.56, maxX: -19.04, minZ: 4.92, maxZ: 5.95, minY: groundY, maxY: groundY + 0.85 });
  platforms.push({
    id: 'parked_car_boot',
    label: 'Parked Car Boot',
    minX: -20.50,
    maxX: -19.10,
    minZ: 4.96,
    maxZ: 5.88,
    y: groundY + 0.85,
  });

  interactiveZones.push({
    id: 'trigger_car_alarm',
    label: 'Set Off Car Alarm & Wake Tiwari!',
    pos: new THREE.Vector3(-19.1, -11.2, 3.2),
    radius: 1.35,
  });

  // ==========================================================
  // 2. BAJAJ CHETAK-STYLE SCOOTER AT (-17.5, -11.5, 5.2)
  // ==========================================================
  const scooterRoot = new THREE.Group();
  scooterRoot.position.set(-17.5, groundY, 5.2);
  group.add(scooterRoot);

  const scooterShadow = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.48), shadowDecalMat);
  scooterShadow.rotation.x = -Math.PI / 2;
  scooterShadow.position.set(0, 0.008, 0.02);
  scooterRoot.add(scooterShadow);

  const scooterBlueMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    roughness: 0.18,
    metalness: 0.44,
    envMapIntensity: 1.5,
  });
  const saddleBrownMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.72 });

  // Merge scooter blue body parts (apron, mudguard, horn nose, rear core, twin cowls, stem, cowl)
  const scBlueParts: THREE.BufferGeometry[] = [];
  const apronShape = new THREE.Shape();
  apronShape.moveTo(-0.48, 0.22);
  apronShape.quadraticCurveTo(-0.50, 0.56, -0.38, 0.86);
  apronShape.lineTo(-0.30, 0.86);
  apronShape.quadraticCurveTo(-0.39, 0.54, -0.35, 0.22);
  apronShape.lineTo(0.25, 0.19);
  apronShape.lineTo(0.32, 0.28);
  apronShape.lineTo(0.32, 0.18);
  apronShape.lineTo(-0.36, 0.18);
  apronShape.closePath();
  const apronGeo = new THREE.ExtrudeGeometry(apronShape, {
    depth: 0.38,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  apronGeo.translate(0, 0, -0.19);
  apronGeo.rotateY(-Math.PI / 2);
  scBlueParts.push(apronGeo);

  const mud = new THREE.SphereGeometry(0.24, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.42);
  mud.scale(0.65, 0.85, 1.05);
  mud.rotateX(-0.2);
  mud.translate(0, 0.24, -0.52);
  scBlueParts.push(mud);

  const hornNose = new THREE.BoxGeometry(0.11, 0.36, 0.06);
  hornNose.rotateX(-0.24);
  hornNose.translate(0, 0.58, -0.45);
  scBlueParts.push(hornNose);

  const rearCore = new THREE.BoxGeometry(0.28, 0.38, 0.62);
  rearCore.translate(0, 0.46, 0.42);
  scBlueParts.push(rearCore);

  for (const side of [-1, 1]) {
    const cowl = new THREE.SphereGeometry(0.20, 14, 12);
    cowl.scale(0.55, 0.85, 1.85);
    cowl.translate(side * 0.14, 0.42, 0.44);
    scBlueParts.push(cowl);
  }

  const stem = new THREE.CylinderGeometry(0.032, 0.038, 0.14, 10);
  stem.translate(0, 0.90, -0.34);
  scBlueParts.push(stem);
  const hCowl = new THREE.BoxGeometry(0.32, 0.12, 0.16);
  hCowl.translate(0, 0.98, -0.34);
  scBlueParts.push(hCowl);

  const scBodyMesh = new THREE.Mesh(mergeNormalized(scBlueParts), scooterBlueMat);
  scBodyMesh.castShadow = true;
  scBodyMesh.receiveShadow = true;
  scooterRoot.add(scBodyMesh);

  // Merge scooter dark rubber/tyre parts (2 tyres, floorboard + ribs, handgrips)
  const scWheelR = 0.20;
  const scDarkParts: THREE.BufferGeometry[] = [];
  for (const wz of [-0.52, 0.50]) {
    const t = new THREE.CylinderGeometry(scWheelR, scWheelR, 0.095, 16);
    t.rotateZ(Math.PI / 2);
    t.translate(0, scWheelR, wz);
    scDarkParts.push(t);
  }
  const fbMesh = new THREE.BoxGeometry(0.38, 0.03, 0.50);
  fbMesh.translate(0, 0.23, -0.06);
  scDarkParts.push(fbMesh);
  for (let rx = -0.14; rx <= 0.14; rx += 0.07) {
    const rib = new THREE.BoxGeometry(0.014, 0.012, 0.46);
    rib.translate(rx, 0.248, -0.06);
    scDarkParts.push(rib);
  }
  for (const side of [-1, 1]) {
    const grip = new THREE.CylinderGeometry(0.024, 0.024, 0.12, 8);
    grip.rotateZ(Math.PI / 2);
    grip.translate(side * 0.24, 0.98, -0.34);
    scDarkParts.push(grip);
  }
  scooterRoot.add(new THREE.Mesh(mergeNormalized(scDarkParts), tyreMat));

  // Merge scooter chrome/alloy parts (rims, fork, kickstand, muffler, grab rail, headlamp ring, bar, mirror stalks & heads)
  const scChromeParts: THREE.BufferGeometry[] = [];
  for (const wz of [-0.52, 0.50]) {
    const r = new THREE.CylinderGeometry(0.115, 0.115, 0.105, 12);
    r.rotateZ(Math.PI / 2);
    r.translate(0, scWheelR, wz);
    scChromeParts.push(r);
  }
  const fork = new THREE.CylinderGeometry(0.028, 0.028, 0.56, 8);
  fork.rotateX(0.26);
  fork.translate(0, 0.45, -0.45);
  scChromeParts.push(fork);
  const kick = new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6);
  kick.rotateZ(0.38);
  kick.translate(-0.14, 0.10, 0.12);
  scChromeParts.push(kick);
  const muf = new THREE.CylinderGeometry(0.036, 0.042, 0.48, 10);
  muf.rotateX(Math.PI / 2 - 0.08);
  muf.translate(0.19, 0.24, 0.46);
  scChromeParts.push(muf);
  const grab = new THREE.TorusGeometry(0.13, 0.016, 6, 14, Math.PI);
  grab.rotateX(Math.PI / 2);
  grab.translate(0, 0.72, 0.66);
  scChromeParts.push(grab);
  const hRing = new THREE.TorusGeometry(0.064, 0.009, 6, 16);
  hRing.translate(0, 0.98, -0.45);
  scChromeParts.push(hRing);
  const hBar = new THREE.CylinderGeometry(0.018, 0.018, 0.56, 8);
  hBar.rotateZ(Math.PI / 2);
  hBar.translate(0, 0.98, -0.34);
  scChromeParts.push(hBar);
  for (const side of [-1, 1]) {
    const stalk = new THREE.CylinderGeometry(0.006, 0.006, 0.18, 6);
    stalk.rotateZ(-side * 0.26);
    stalk.translate(side * 0.21, 1.11, -0.34);
    scChromeParts.push(stalk);
    const mir = new THREE.CylinderGeometry(0.048, 0.048, 0.018, 12);
    mir.rotateX(Math.PI / 2);
    mir.translate(side * 0.25, 1.20, -0.34);
    scChromeParts.push(mir);
  }
  scooterRoot.add(new THREE.Mesh(mergeNormalized(scChromeParts), chromeMat));

  // Stitched Saddle + Headlamp + Taillight + Speedo + MH Plate
  const saddleParts: THREE.BufferGeometry[] = [];
  const sad = new THREE.BoxGeometry(0.32, 0.11, 0.62);
  sad.translate(0, 0.70, 0.36);
  saddleParts.push(sad);
  const sNose = new THREE.SphereGeometry(0.15, 12, 10);
  sNose.scale(0.9, 0.36, 1.0);
  sNose.translate(0, 0.70, 0.08);
  saddleParts.push(sNose);
  const sadMesh = new THREE.Mesh(mergeNormalized(saddleParts), saddleBrownMat);
  sadMesh.castShadow = true;
  scooterRoot.add(sadMesh);

  const scHeadlamp = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.05, 14), headlightMat);
  scHeadlamp.rotation.x = Math.PI / 2;
  scHeadlamp.position.set(0, 0.98, -0.43);
  scooterRoot.add(scHeadlamp);
  const scTail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.05), taillightMat);
  scTail.position.set(0, 0.50, 0.74);
  scooterRoot.add(scTail);
  const speedoDial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, 0.02, 12),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0x38bdf8, emissiveIntensity: 0.25 }),
  );
  speedoDial.position.set(0, 1.04, -0.32);
  speedoDial.rotation.x = 0.3;
  scooterRoot.add(speedoDial);

  const scooterPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.19, 0.06),
    new THREE.MeshStandardMaterial({ map: tex.mhPlateScooter, roughness: 0.4 }),
  );
  scooterPlate.rotation.y = Math.PI;
  scooterPlate.rotation.x = 0.22;
  scooterPlate.position.set(0, 0.42, -0.465);
  scooterRoot.add(scooterPlate);

  colliders.push({ minX: -17.75, maxX: -17.25, minZ: 4.55, maxZ: 5.95, minY: groundY, maxY: groundY + 0.76 });
  platforms.push({
    id: 'parked_scooter_seat',
    label: 'Parked Scooter Seat',
    minX: -17.74,
    maxX: -17.26,
    minZ: 4.82,
    maxZ: 5.88,
    y: groundY + 0.76,
  });

  // ==========================================================
  // 3. BLACK & YELLOW MUMBAI AUTO-RICKSHAW AT (-19.95, -11.5, -1.0)
  // ==========================================================
  const rickRoot = new THREE.Group();
  rickRoot.position.set(-19.95, groundY, -1.0);
  group.add(rickRoot);

  const rickShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 2.32), shadowDecalMat);
  rickShadow.rotation.x = -Math.PI / 2;
  rickShadow.position.set(0, 0.008, 0);
  rickRoot.add(rickShadow);

  const rickBlackMat = new THREE.MeshStandardMaterial({
    color: 0x15171c,
    roughness: 0.24,
    metalness: 0.36,
    envMapIntensity: 1.35,
  });
  const rickYellowMat = new THREE.MeshStandardMaterial({
    color: 0xf4b41a,
    roughness: 0.32,
    metalness: 0.18,
    envMapIntensity: 1.2,
  });
  const rickWindshieldMat = new THREE.MeshStandardMaterial({
    color: 0xbfe2f5,
    roughness: 0.08,
    metalness: 0.24,
    transparent: true,
    opacity: 0.42,
  });

  // Merge Auto-Rickshaw black chassis parts (nose apron, floorboard, side sills, rear cab & engine cowl)
  const rickBlackParts: THREE.BufferGeometry[] = [];
  const rkNose = new THREE.BoxGeometry(0.56, 0.62, 0.28);
  rkNose.rotateX(-0.18);
  rkNose.translate(0, 0.56, -0.78);
  rickBlackParts.push(rkNose);

  const rkFloor = new THREE.BoxGeometry(0.96, 0.08, 1.44);
  rkFloor.translate(0, 0.24, -0.02);
  rickBlackParts.push(rkFloor);

  for (const side of [-1, 1]) {
    const sill = new THREE.BoxGeometry(0.08, 0.36, 0.88);
    sill.translate(side * 0.46, 0.46, 0.42);
    rickBlackParts.push(sill);

    const mudRear = new THREE.CylinderGeometry(0.24, 0.24, 0.16, 12, 1, false, 0, Math.PI);
    mudRear.rotateZ(Math.PI / 2);
    mudRear.rotateY(Math.PI / 2);
    mudRear.translate(side * 0.47, 0.23, 0.68);
    rickBlackParts.push(mudRear);
  }
  const rkBackPanel = new THREE.BoxGeometry(0.98, 0.56, 0.18);
  rkBackPanel.translate(0, 0.54, 0.88);
  rickBlackParts.push(rkBackPanel);

  const rkEngine = new THREE.BoxGeometry(0.68, 0.34, 0.24);
  rkEngine.translate(0, 0.34, 0.96);
  rickBlackParts.push(rkEngine);

  const rkDash = new THREE.BoxGeometry(0.52, 0.14, 0.16);
  rkDash.translate(0, 0.82, -0.66);
  rickBlackParts.push(rkDash);

  const rkBlackMesh = new THREE.Mesh(mergeNormalized(rickBlackParts), rickBlackMat);
  rkBlackMesh.castShadow = true;
  rkBlackMesh.receiveShadow = true;
  rickRoot.add(rkBlackMesh);

  // Merge Auto-Rickshaw bright yellow roof canopy, rear hood curtain, front mudguard & yellow bumper
  const rickYellowParts: THREE.BufferGeometry[] = [];
  const rkRoof = new THREE.BoxGeometry(0.98, 0.08, 1.54);
  rkRoof.translate(0, 1.46, 0.12);
  rickYellowParts.push(rkRoof);

  const rkRoofCrown = new THREE.CylinderGeometry(0.46, 0.49, 1.48, 10, 1, false, 0, Math.PI);
  rkRoofCrown.rotateZ(Math.PI / 2);
  rkRoofCrown.rotateY(Math.PI / 2);
  rkRoofCrown.scale(1, 0.22, 1);
  rkRoofCrown.translate(0, 1.48, 0.12);
  rickYellowParts.push(rkRoofCrown);

  const rkHoodBack = new THREE.BoxGeometry(0.96, 0.66, 0.08);
  rkHoodBack.rotateX(0.10);
  rkHoodBack.translate(0, 1.12, 0.88);
  rickYellowParts.push(rkHoodBack);

  for (const side of [-1, 1]) {
    const qtr = new THREE.BoxGeometry(0.06, 0.64, 0.44);
    qtr.translate(side * 0.47, 1.12, 0.68);
    rickYellowParts.push(qtr);
  }

  const rkFrontMud = new THREE.CylinderGeometry(0.24, 0.24, 0.18, 12, 1, false, 0, Math.PI);
  rkFrontMud.rotateZ(Math.PI / 2);
  rkFrontMud.rotateY(Math.PI / 2);
  rkFrontMud.translate(0, 0.23, -0.82);
  rickYellowParts.push(rkFrontMud);

  const rkFrontBumper = new THREE.BoxGeometry(0.58, 0.07, 0.08);
  rkFrontBumper.translate(0, 0.28, -0.94);
  rickYellowParts.push(rkFrontBumper);

  const rkYellowMesh = new THREE.Mesh(mergeNormalized(rickYellowParts), rickYellowMat);
  rkYellowMesh.castShadow = true;
  rkYellowMesh.receiveShadow = true;
  rickRoot.add(rkYellowMesh);

  // Merge Auto-Rickshaw frame tubes, windshield frame, handlebar & passenger grab rails
  const rickChromeParts: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    const aPost = new THREE.CylinderGeometry(0.018, 0.018, 0.64, 8);
    aPost.rotateX(-0.22);
    aPost.translate(side * 0.30, 1.14, -0.60);
    rickChromeParts.push(aPost);

    const mPost = new THREE.CylinderGeometry(0.018, 0.018, 0.82, 8);
    mPost.translate(side * 0.45, 1.04, 0.04);
    rickChromeParts.push(mPost);

    const rim = new THREE.CylinderGeometry(0.11, 0.11, 0.13, 12);
    rim.rotateZ(Math.PI / 2);
    rim.translate(side * 0.47, 0.21, 0.68);
    rickChromeParts.push(rim);
  }
  const fRim = new THREE.CylinderGeometry(0.11, 0.11, 0.13, 12);
  fRim.rotateZ(Math.PI / 2);
  fRim.translate(0, 0.21, -0.82);
  rickChromeParts.push(fRim);

  const rkHandle = new THREE.CylinderGeometry(0.016, 0.016, 0.48, 8);
  rkHandle.rotateZ(Math.PI / 2);
  rkHandle.translate(0, 0.90, -0.56);
  rickChromeParts.push(rkHandle);

  const rkHeadRing = new THREE.TorusGeometry(0.068, 0.01, 6, 14);
  rkHeadRing.translate(0, 0.56, -0.92);
  rickChromeParts.push(rkHeadRing);

  rickRoot.add(new THREE.Mesh(mergeNormalized(rickChromeParts), chromeMat));

  // Merge Auto-Rickshaw 3 rubber tyres + driver saddle + plush rear passenger bench + grips
  const rickDarkParts: THREE.BufferGeometry[] = [];
  for (const [wx, wz] of [
    [0, -0.82],
    [-0.47, 0.68],
    [0.47, 0.68],
  ] as Array<[number, number]>) {
    const wt = new THREE.CylinderGeometry(0.21, 0.21, 0.12, 16);
    wt.rotateZ(Math.PI / 2);
    wt.translate(wx, 0.21, wz);
    rickDarkParts.push(wt);
  }
  const rkDriverSeat = new THREE.BoxGeometry(0.32, 0.10, 0.28);
  rkDriverSeat.translate(0, 0.58, -0.24);
  rickDarkParts.push(rkDriverSeat);
  const rkPassSeat = new THREE.BoxGeometry(0.84, 0.14, 0.46);
  rkPassSeat.translate(0, 0.58, 0.48);
  rickDarkParts.push(rkPassSeat);
  const rkPassBack = new THREE.BoxGeometry(0.84, 0.34, 0.12);
  rkPassBack.translate(0, 0.78, 0.72);
  rickDarkParts.push(rkPassBack);
  rickRoot.add(new THREE.Mesh(mergeNormalized(rickDarkParts), tyreMat));

  // Angled Windshield + Headlamp + Twin Taillights + Digital Fare Meter + Plate
  const rkGlass = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 0.025), rickWindshieldMat);
  rkGlass.position.set(0, 1.14, -0.60);
  rkGlass.rotation.x = -0.22;
  rickRoot.add(rkGlass);

  const rkHead = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.04, 14), headlightMat);
  rkHead.rotation.x = Math.PI / 2;
  rkHead.position.set(0, 0.56, -0.90);
  rickRoot.add(rkHead);

  for (const tx of [-0.34, 0.34]) {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.04), taillightMat);
    tail.position.set(tx, 0.50, 0.98);
    rickRoot.add(tail);
  }
  const fareMeter = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.08, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x16181c, emissive: 0x22c55e, emissiveIntensity: 0.45 }),
  );
  fareMeter.position.set(0.24, 0.92, -0.58);
  rickRoot.add(fareMeter);

  const rickPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.08),
    new THREE.MeshStandardMaterial({ map: tex.mhPlateSedan, roughness: 0.4 }),
  );
  rickPlate.position.set(0, 0.38, 1.085);
  rickRoot.add(rickPlate);

  colliders.push({ minX: -20.47, maxX: -19.43, minZ: -2.02, maxZ: 0.06, minY: groundY, maxY: groundY + 1.54 });
  platforms.push({
    id: 'auto_rickshaw_seat',
    label: 'Auto-Rickshaw Passenger Seat',
    minX: -20.38,
    maxX: -19.52,
    minZ: -0.78,
    maxZ: -0.26,
    y: groundY + 0.65,
    isCozy: true,
  });
  platforms.push({
    id: 'auto_rickshaw_roof',
    label: 'Auto-Rickshaw Canopy Roof',
    minX: -20.44,
    maxX: -19.46,
    minZ: -1.68,
    maxZ: -0.10,
    y: groundY + 1.50,
    isHighPerch: true,
  });

  return { carHazardLights, sedanRoot, carAlarmRing, carHeadlightMat: headlightMat };
}

export function createTrafficFleet(group: THREE.Group): BuiltTrafficFleet {
  const groundY = -11.5;

  // Merge shared geometries per car layer (5 draw calls total per traffic car!)
  const trafficPaintParts: THREE.BufferGeometry[] = [
    createSedanLowerBodyGeometry(3.84, 1.56, 1.16, 0.30),
    createSedanRoofGeometry(1.40),
  ];
  for (const sx of [-0.705, 0.705]) {
    const aP = new THREE.BoxGeometry(0.05, 0.63, 0.065);
    aP.rotateX(0.84);
    aP.translate(sx, 1.01, -0.625);
    trafficPaintParts.push(aP);

    const cP = new THREE.BoxGeometry(0.055, 0.56, 0.085);
    cP.rotateX(-0.80);
    cP.translate(sx, 1.02, 0.645);
    trafficPaintParts.push(cP);
  }
  const sedanProfileGeo = mergeNormalized(trafficPaintParts);
  const glassGeo = createCabinGlassGeometry(1.38);

  const darkTrimParts: THREE.BufferGeometry[] = [];
  const hubParts: THREE.BufferGeometry[] = [];
  for (const sx of [-0.715, 0.715]) {
    const bp = new THREE.BoxGeometry(0.035, 0.42, 0.08);
    bp.translate(sx, 1.01, 0.04);
    darkTrimParts.push(bp);
  }
  for (const [wx, wz] of [
    [-0.73, -1.16],
    [0.73, -1.16],
    [-0.73, 1.16],
    [0.73, 1.16],
  ] as Array<[number, number]>) {
    const w = new THREE.CylinderGeometry(0.27, 0.27, 0.18, 12);
    w.rotateZ(Math.PI / 2);
    w.translate(wx, 0.27, wz);
    darkTrimParts.push(w);

    const h = new THREE.CylinderGeometry(0.15, 0.15, 0.19, 10);
    h.rotateZ(Math.PI / 2);
    h.translate(wx, 0.27, wz);
    hubParts.push(h);
  }
  const fb = new THREE.BoxGeometry(1.58, 0.20, 0.10);
  fb.translate(0, 0.29, -1.91);
  darkTrimParts.push(fb);
  const rb = new THREE.BoxGeometry(1.58, 0.20, 0.10);
  rb.translate(0, 0.29, 1.91);
  darkTrimParts.push(rb);

  const mergedDarkTrimGeo = mergeNormalized(darkTrimParts);
  const mergedHubGeo = mergeNormalized(hubParts);

  const headParts: THREE.BufferGeometry[] = [];
  const tailParts: THREE.BufferGeometry[] = [];
  for (const hx of [-0.55, 0.55]) {
    const fl = new THREE.BoxGeometry(0.28, 0.12, 0.08);
    fl.translate(hx, 0.54, -1.92);
    headParts.push(fl);
    const rl = new THREE.BoxGeometry(0.28, 0.12, 0.08);
    rl.translate(hx, 0.64, 1.92);
    tailParts.push(rl);
  }
  const mergedHeadGeo = mergeNormalized(headParts);
  const mergedTailGeo = mergeNormalized(tailParts);

  const taxiCapGeo = new THREE.BoxGeometry(1.44, 0.10, 0.96);
  const taxiLightGeo = new THREE.BoxGeometry(0.32, 0.10, 0.14);

  const tyreMat = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.22,
    metalness: 0.82,
    envMapIntensity: 1.35,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x162230,
    roughness: 0.08,
    metalness: 0.48,
    envMapIntensity: 1.5,
  });
  const headMat = new THREE.MeshBasicMaterial({ color: 0xffe9b5 });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
  const taxiYellowMat = new THREE.MeshStandardMaterial({
    color: 0xf5b800,
    roughness: 0.28,
    metalness: 0.24,
    envMapIntensity: 1.25,
  });
  const taxiSignMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

  const specs: Array<{ color: number; isTaxi: boolean }> = [
    { color: 0x181a20, isTaxi: true },
    { color: 0x223047, isTaxi: false },
    { color: 0xc2c8d1, isTaxi: false },
    { color: 0x4b1f27, isTaxi: false },
    { color: 0x181a20, isTaxi: true },
    { color: 0x1f4538, isTaxi: false },
  ];

  const cars: BuiltTrafficFleet['cars'] = [];

  for (let c = 0; c < specs.length; c++) {
    const northBound = c % 2 === 0;
    const spec = specs[c];
    const carG = new THREE.Group();
    const paintMat = new THREE.MeshStandardMaterial({
      color: spec.color,
      roughness: 0.22,
      metalness: 0.46,
      envMapIntensity: 1.4,
    });

    carG.add(new THREE.Mesh(sedanProfileGeo, paintMat));
    carG.add(new THREE.Mesh(glassGeo, glassMat));
    carG.add(new THREE.Mesh(mergedDarkTrimGeo, tyreMat));
    carG.add(new THREE.Mesh(mergedHubGeo, rimMat));
    carG.add(new THREE.Mesh(mergedHeadGeo, headMat));
    carG.add(new THREE.Mesh(mergedTailGeo, tailMat));

    if (spec.isTaxi) {
      const yellowRoof = new THREE.Mesh(taxiCapGeo, taxiYellowMat);
      yellowRoof.position.set(0, 1.26, 0.04);
      carG.add(yellowRoof);
      const taxiSign = new THREE.Mesh(taxiLightGeo, taxiSignMat);
      taxiSign.position.set(0, 1.35, -0.10);
      carG.add(taxiSign);
    }

    const laneX = northBound ? -24.8 : -30.2;
    carG.rotation.y = northBound ? Math.PI : 0;
    carG.position.set(laneX, groundY, -30 + c * 11.5);
    group.add(carG);

    cars.push({
      group: carG,
      laneX,
      speed: northBound ? 9.5 : -11.2,
      zMin: -38,
      zMax: 38,
    });
  }

  return { cars };
}
