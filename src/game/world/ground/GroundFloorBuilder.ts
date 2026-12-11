import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ApartmentTextures } from '../textures';
import type { BoxCollider, InteractiveZone, PhysicsProp, PlatformSurface, WallMeshRecord } from '../ApartmentBuilder';
import { buildParkedVehicles, createTrafficFleet } from './VehicleBuilder';
import { buildCourtyardSquirrel, type CourtyardSquirrelResult } from '../../entities/AnimalBuilders';

export interface GroundLampEmitter {
  pos: THREE.Vector3;
  color: number;
  distance: number;
  decay: number;
  intensity: number;
}

export interface BuiltGroundFloor {
  carHazardLights: THREE.Mesh[];
  sedanRoot: THREE.Group;
  carAlarmRing: THREE.Mesh;
  carHeadlightMat: THREE.MeshStandardMaterial;
  milkLiquid: THREE.Mesh;
  milkRippleRing: THREE.Mesh;
  trafficCars: Array<{
    group: THREE.Group;
    laneX: number;
    speed: number;
    zMin: number;
    zMax: number;
  }>;
  lampEmitters: GroundLampEmitter[];
  wetMaterials: Array<{
    mat: THREE.MeshStandardMaterial;
    dryRoughness: number;
    wetRoughness: number;
  }>;
  glowPools: THREE.MeshBasicMaterial[];
  guardDogStakePos: THREE.Vector3;
  squirrel: CourtyardSquirrelResult & { basePos: THREE.Vector3 };
}

function mergeStatic(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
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

export function buildGroundFloor(params: {
  group: THREE.Group;
  tex: ApartmentTextures;
  colliders: BoxCollider[];
  wallMeshes: WallMeshRecord[];
  platforms: PlatformSurface[];
  props: PhysicsProp[];
  interactiveZones: InteractiveZone[];
  ceilingFans: THREE.Group[];
  addWall: (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    height: number,
    thickness: number,
    mat: THREE.Material,
    baseY?: number,
    collide?: boolean,
  ) => THREE.Mesh;
  addBox: (
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    opts?: { collide?: boolean; platformLabel?: string; isCozy?: boolean; isHighPerch?: boolean },
  ) => THREE.Mesh;
  addFloorZone: (minX: number, maxX: number, minZ: number, maxZ: number, mat: THREE.Material, y?: number) => void;
  addPlant: (x: number, y: number, z: number, scale?: number, redFlowers?: boolean, stumpPot?: boolean) => THREE.Group;
  addPhysicsProp: (
    id: string,
    label: string,
    mesh: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    radius: number,
    loudness?: number,
    isPaperBall?: boolean,
    canCarry?: boolean,
  ) => void;
  sharedMats: {
    wallCreamMat: THREE.MeshStandardMaterial;
    ceilingMat: THREE.MeshStandardMaterial;
    walnutMat: THREE.MeshStandardMaterial;
    blackGraniteMat: THREE.MeshStandardMaterial;
    mustardMat: THREE.MeshStandardMaterial;
    burgundyMat: THREE.MeshStandardMaterial;
    chromeMat: THREE.MeshStandardMaterial;
    goldMat: THREE.MeshStandardMaterial;
    ceramicWhiteMat: THREE.MeshStandardMaterial;
    bulbGlowMat: THREE.MeshStandardMaterial;
    cityMat: THREE.MeshStandardMaterial;
    plantLeafMat: THREE.MeshStandardMaterial;
    terracottaMat: THREE.MeshStandardMaterial;
  };
}): BuiltGroundFloor {
  const {
    group,
    tex,
    colliders,
    platforms,
    interactiveZones,
    ceilingFans,
    addWall,
    addBox,
    addFloorZone,
    addPlant,
    addPhysicsProp,
    sharedMats,
  } = params;

  const {
    wallCreamMat,
    ceilingMat,
    walnutMat,
    blackGraniteMat,
    mustardMat,
    burgundyMat,
    chromeMat,
    goldMat,
    ceramicWhiteMat,
    bulbGlowMat,
    cityMat,
    plantLeafMat,
    terracottaMat,
  } = sharedMats;

  const gY = -11.5;
  const T = 0.14;
  const wetMaterials: BuiltGroundFloor['wetMaterials'] = [];
  const glowPools: THREE.MeshBasicMaterial[] = [];

  const addGroundGlowPool = (x: number, y: number, z: number, size: number, colorHex: number, opacity: number) => {
    const mat = new THREE.MeshBasicMaterial({
      map: tex.glowHalo,
      color: colorHex,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    group.add(m);
    glowPools.push(mat);
    return mat;
  };

  // Batched static geometry collectors per material to keep draw calls low
  const alumParts: THREE.BufferGeometry[] = [];
  const walnutParts: THREE.BufferGeometry[] = [];
  const blackIronParts: THREE.BufferGeometry[] = [];
  const chromeParts: THREE.BufferGeometry[] = [];
  const goldParts: THREE.BufferGeometry[] = [];
  const brickParts: THREE.BufferGeometry[] = [];
  const sandstoneParts: THREE.BufferGeometry[] = [];

  const pushBox = (
    list: THREE.BufferGeometry[],
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number,
  ) => {
    const b = new THREE.BoxGeometry(w, h, d);
    b.translate(cx, cy, cz);
    list.push(b);
  };

  // ==========================================================
  // 1. GROUND-FLOOR RESIDENTIAL LOBBY (x: -10.5..-3.2, z: -4.6..4.4)
  // ==========================================================
  const lobbyFloorMat = new THREE.MeshStandardMaterial({
    map: tex.corridorTile,
    roughness: 0.18,
    metalness: 0.14,
  });
  addFloorZone(-10.5, -3.2, -4.6, 4.4, lobbyFloorMat, gY);

  const lobbyCeiling = new THREE.Mesh(new THREE.PlaneGeometry(7.3, 9.0), ceilingMat);
  lobbyCeiling.rotation.x = Math.PI / 2;
  lobbyCeiling.position.set(-6.85, -8.35, -0.1);
  group.add(lobbyCeiling);

  // Coffered dark-walnut ceiling beams & warm recessed lobby downlight pucks
  for (const bx of [-9.4, -6.85, -4.3]) {
    pushBox(walnutParts, bx, -8.40, -0.1, 0.14, 0.11, 8.85);
  }
  for (const bz of [-3.4, -1.1, 1.3, 3.5]) {
    pushBox(walnutParts, -6.85, -8.40, bz, 7.15, 0.11, 0.14);
  }
  const lobbyDownlightParts: THREE.BufferGeometry[] = [];
  for (const lx of [-8.8, -5.0]) {
    for (const lz of [-1.8, 0.2, 2.4]) {
      const bezel = new THREE.CylinderGeometry(0.11, 0.11, 0.025, 14);
      bezel.translate(lx, -8.36, lz);
      goldParts.push(bezel);
      const lens = new THREE.CylinderGeometry(0.085, 0.085, 0.03, 12);
      lens.translate(lx, -8.365, lz);
      lobbyDownlightParts.push(lens);
    }
  }
  group.add(new THREE.Mesh(mergeStatic(lobbyDownlightParts), bulbGlowMat));

  // Perimeter & Elevator Flanking Walls
  addWall(-3.2, -4.6, -3.2, 4.4, 3.15, T, wallCreamMat, gY);
  addWall(-10.5, -4.6, -7.5, -4.6, 3.15, T, wallCreamMat, gY);
  addWall(-5.7, -4.6, -3.2, -4.6, 3.15, T, wallCreamMat, gY);
  addWall(-10.5, 4.4, -3.2, 4.4, 3.15, T, wallCreamMat, gY);
  addWall(-10.5, -2.6, -7.5, -2.6, 3.15, T, wallCreamMat, gY);
  addWall(-5.7, -2.6, -3.2, -2.6, 3.15, T, wallCreamMat, gY);
  addWall(-7.5, -2.6, -5.7, -2.6, 0.95, T, wallCreamMat, -9.3);

  // Polished black-granite & brushed-brass Ground Floor Elevator Portal Surround
  pushBox(blackIronParts, -7.52, gY + 1.12, -2.51, 0.11, 2.24, 0.14);
  pushBox(blackIronParts, -5.68, gY + 1.12, -2.51, 0.11, 2.24, 0.14);
  pushBox(blackIronParts, -6.60, gY + 2.26, -2.51, 1.96, 0.12, 0.14);
  pushBox(goldParts, -6.60, gY + 2.20, -2.43, 1.84, 0.025, 0.02);

  // Aluminium-and-Glass Residential Entrance Portal at x = -10.5 (wide open doorway z = -1.7..1.9)
  const alumMat = new THREE.MeshStandardMaterial({ color: 0x2c333d, roughness: 0.28, metalness: 0.78 });
  const portalGlassMat = new THREE.MeshStandardMaterial({
    color: 0xa7d4e6,
    roughness: 0.08,
    metalness: 0.18,
    transparent: true,
    opacity: 0.32,
  });
  addWall(-10.5, -4.6, -10.5, -1.7, 0.85, T, wallCreamMat, gY);
  addWall(-10.5, 1.9, -10.5, 4.4, 0.85, T, wallCreamMat, gY);
  addWall(-10.5, -1.7, -10.5, 1.9, 0.85, T, wallCreamMat, -9.2);

  const portalGlassParts: THREE.BufferGeometry[] = [];
  for (const [zMin, zMax] of [
    [-4.52, -1.74],
    [1.94, 4.32],
  ] as Array<[number, number]>) {
    const zSpan = zMax - zMin;
    const zMid = (zMin + zMax) * 0.5;
    pushBox(portalGlassParts, -10.5, gY + 1.57, zMid, 0.03, 1.44, zSpan - 0.08);
    colliders.push({
      minX: -10.58,
      maxX: -10.42,
      minZ: zMin,
      maxZ: zMax,
      minY: gY + 0.85,
      maxY: gY + 2.35,
      isWall: true,
    });
    pushBox(alumParts, -10.5, gY + 0.88, zMid, 0.14, 0.06, zSpan);
    pushBox(alumParts, -10.5, gY + 2.30, zMid, 0.14, 0.06, zSpan);
    pushBox(alumParts, -10.5, gY + 1.58, zMin + 0.03, 0.14, 1.46, 0.06);
    pushBox(alumParts, -10.5, gY + 1.58, zMax - 0.03, 0.14, 1.46, 0.06);
    pushBox(alumParts, -10.5, gY + 1.58, zMid, 0.12, 1.42, 0.04);
  }
  pushBox(alumParts, -10.5, gY + 2.30, 0.1, 0.16, 0.07, 3.68);
  pushBox(alumParts, -10.5, gY + 1.15, -1.72, 0.14, 2.30, 0.07);
  pushBox(alumParts, -10.5, gY + 1.15, 1.92, 0.14, 2.30, 0.07);
  pushBox(alumParts, -10.88, gY + 2.38, 0.1, 0.78, 0.12, 3.85);
  addBox(-10.85, gY + 2.30, 0.1, 0.48, 0.02, 2.4, bulbGlowMat);

  for (const [hingeZ, dir] of [
    [-1.66, 1],
    [1.86, -1],
  ]) {
    const rot = dir * 0.16;
    const f = new THREE.BoxGeometry(0.92, 2.22, 0.045);
    f.translate(0.46, 1.11, 0);
    f.rotateY(rot);
    f.translate(-10.42, gY, hingeZ);
    alumParts.push(f);

    const g = new THREE.BoxGeometry(0.76, 1.92, 0.055);
    g.translate(0.46, 1.12, 0);
    g.rotateY(rot);
    g.translate(-10.42, gY, hingeZ);
    portalGlassParts.push(g);

    const bar = new THREE.CylinderGeometry(0.015, 0.015, 0.65, 8);
    bar.translate(0.78, 1.08, dir * 0.05);
    bar.rotateY(rot);
    bar.translate(-10.42, gY, hingeZ);
    chromeParts.push(bar);
  }
  group.add(new THREE.Mesh(mergeStatic(portalGlassParts), portalGlassMat));
  addBox(-10.12, gY + 0.01, 0.1, 0.68, 0.02, 1.85, new THREE.MeshStandardMaterial({ color: 0x7a5030, roughness: 0.96 }));

  // Numbered Brass Mailboxes (401-404) & Society Noticeboard
  pushBox(walnutParts, -4.45, -10.22, -2.51, 1.38, 0.74, 0.08);
  const mailboxFront = new THREE.Mesh(
    new THREE.BoxGeometry(1.28, 0.64, 0.14),
    new THREE.MeshStandardMaterial({ map: tex.mailboxPlates, roughness: 0.34, metalness: 0.58 }),
  );
  mailboxFront.position.set(-4.45, -10.22, -2.44);
  group.add(mailboxFront);

  pushBox(walnutParts, -9.05, -10.15, -2.51, 1.46, 0.92, 0.06);
  const noticeFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.34, 0.80),
    new THREE.MeshStandardMaterial({ map: tex.societySignboard, roughness: 0.52 }),
  );
  noticeFace.position.set(-9.05, -10.15, -2.475);
  group.add(noticeFace);

  // Multi-Cushion Walnut-Frame Lobby Sofa (East wall x = -3.9, z = 0.2)
  pushBox(walnutParts, -3.9, -11.30, 0.2, 0.78, 0.14, 1.84);
  for (const [lx, lz] of [
    [-4.22, -0.66],
    [-3.58, -0.66],
    [-4.22, 1.06],
    [-3.58, 1.06],
  ]) {
    pushBox(walnutParts, lx, -11.43, lz, 0.06, 0.14, 0.06);
  }
  pushBox(walnutParts, -3.9, -11.02, -0.68, 0.78, 0.42, 0.09);
  pushBox(walnutParts, -3.9, -11.02, 1.08, 0.78, 0.42, 0.09);
  pushBox(walnutParts, -3.55, -10.92, 0.2, 0.08, 0.62, 1.84);

  const sofaCushionParts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 3; i++) {
    const cz = -0.36 + i * 0.56;
    pushBox(sofaCushionParts, -3.94, -11.12, cz, 0.68, 0.20, 0.53);
    const bc = new THREE.BoxGeometry(0.18, 0.44, 0.52);
    bc.rotateZ(0.14);
    bc.translate(-3.66, -10.86, cz);
    sofaCushionParts.push(bc);
  }
  const sofaCushMesh = new THREE.Mesh(mergeStatic(sofaCushionParts), mustardMat);
  sofaCushMesh.castShadow = true;
  sofaCushMesh.receiveShadow = true;
  group.add(sofaCushMesh);

  const pillowParts: THREE.BufferGeometry[] = [];
  for (const pz of [-0.45, 0.85]) {
    const pil = new THREE.BoxGeometry(0.14, 0.24, 0.24);
    pil.rotateX(0.18);
    pil.rotateY(pz < 0 ? 0.35 : -0.35);
    pil.rotateZ(0.2);
    pil.translate(-3.82, -10.92, pz);
    pillowParts.push(pil);
  }
  group.add(new THREE.Mesh(mergeStatic(pillowParts), burgundyMat));

  // East Lobby Wall Walnut Dado Rail & Framed Lobby Art above Sofa (x = -3.28)
  pushBox(walnutParts, -3.28, -10.36, 0.1, 0.04, 0.07, 3.6);
  for (const az of [-0.42, 0.20, 0.82]) {
    pushBox(walnutParts, -3.28, -9.68, az, 0.04, 0.64, 0.48);
    addBox(-3.30, -9.68, az, 0.015, 0.54, 0.38, ceramicWhiteMat);
    addBox(-3.31, -9.68, az, 0.012, 0.38, 0.24, az === 0.20 ? terracottaMat : plantLeafMat);
  }

  colliders.push({ minX: -4.31, maxX: -3.49, minZ: -0.72, maxZ: 1.12, minY: gY, maxY: -11.02 });
  platforms.push({
    id: 'ground_lobby_sofa',
    label: 'Ground Lobby Sofa',
    minX: -4.29,
    maxX: -3.51,
    minZ: -0.68,
    maxZ: 1.08,
    y: -11.02,
    isCozy: true,
  });

  // Watchman Security Desk (-4.65, -11.02, 2.8)
  addBox(-4.65, -11.05, 2.8, 1.12, 0.90, 0.76, walnutMat, {
    collide: true,
    platformLabel: 'Watchman Security Desk',
    isHighPerch: true,
  });
  addBox(-4.65, -10.57, 2.8, 1.18, 0.06, 0.82, blackGraniteMat, {
    collide: true,
    platformLabel: 'Watchman Security Desk',
    isHighPerch: true,
  });
  pushBox(goldParts, -5.22, -10.76, 2.8, 0.02, 0.05, 0.76);

  const acrylicMat = new THREE.MeshStandardMaterial({
    color: 0xdcf4ff,
    roughness: 0.06,
    metalness: 0.1,
    transparent: true,
    opacity: 0.34,
  });
  addBox(-4.22, -10.22, 2.8, 0.02, 0.64, 0.76, acrylicMat);
  for (const kz of [2.44, 3.16]) {
    pushBox(chromeParts, -4.22, -10.22, kz, 0.03, 0.64, 0.03);
  }

  // Open Visitor Register Book, Banker's Lamp, Key Rack & Brass Whistle
  addBox(-4.72, -10.525, 3.02, 0.28, 0.024, 0.22, ceramicWhiteMat);
  addBox(-4.72, -10.535, 3.02, 0.30, 0.012, 0.24, burgundyMat);
  pushBox(goldParts, -4.30, -10.52, 2.95, 0.16, 0.03, 0.16);
  const stem = new THREE.CylinderGeometry(0.014, 0.018, 0.28, 8);
  stem.translate(-4.30, -10.37, 2.95);
  goldParts.push(stem);
  const watchmanLampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.14, 12),
    new THREE.MeshStandardMaterial({ color: 0x2f7d4d, emissive: 0xffc864, emissiveIntensity: 1.25 }),
  );
  watchmanLampShade.position.set(-4.30, -10.22, 2.95);
  group.add(watchmanLampShade);

  pushBox(walnutParts, -3.29, -10.05, 2.8, 0.03, 0.42, 0.56);
  for (let k = 0; k < 5; k++) {
    const kz = 2.58 + k * 0.11;
    const keyTag = new THREE.CylinderGeometry(0.018, 0.018, 0.008, 8);
    keyTag.rotateZ(Math.PI / 2);
    keyTag.translate(-3.32, -10.02 - (k % 2) * 0.08, kz);
    (k % 2 === 0 ? goldParts : chromeParts).push(keyTag);
  }

  const whistleMesh = new THREE.Group();
  const whBody = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.08, 10), goldMat);
  whBody.rotation.z = Math.PI / 2;
  whistleMesh.add(whBody);
  const whRing = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.006, 6, 12), goldMat);
  whRing.position.set(-0.045, 0, 0);
  whistleMesh.add(whRing);
  addPhysicsProp('g_whistle', 'Watchman Brass Whistle', whistleMesh, -4.85, -10.5, 2.65, 0.055, 1.7, false, true);

  // Stainless Steel Tea Tray & Black Rotary Desk Phone on Watchman Desk
  pushBox(chromeParts, -4.98, -10.525, 3.04, 0.22, 0.014, 0.16);
  const deskPhone = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.15), blackGraniteMat);
  deskPhone.position.set(-4.50, -10.51, 2.55);
  group.add(deskPhone);
  const phoneHandset = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.17, 8), blackGraniteMat);
  phoneHandset.rotation.x = Math.PI / 2;
  phoneHandset.position.set(-4.50, -10.465, 2.55);
  group.add(phoneHandset);

  // Rotating Brass & Walnut Lobby Ceiling Fan
  const lobbyFan = new THREE.Group();
  lobbyFan.position.set(-6.85, -8.50, 0.1);
  const lfRod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 8), chromeMat);
  lfRod.position.y = 0.08;
  lobbyFan.add(lfRod);
  const lfHub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.1, 14), walnutMat);
  lobbyFan.add(lfHub);
  const lfRing = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.01, 6, 16), goldMat);
  lfRing.rotation.x = Math.PI / 2;
  lfRing.position.y = -0.04;
  lobbyFan.add(lfRing);
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.014, 0.13), walnutMat);
    const ang = (i * Math.PI * 2) / 3;
    blade.position.set(Math.cos(ang) * 0.37, -0.015, Math.sin(ang) * 0.37);
    blade.rotation.y = -ang;
    lobbyFan.add(blade);
  }
  group.add(lobbyFan);
  ceilingFans.push(lobbyFan);

  // CCTV Dome Camera, Society Intercom & Red Fire Extinguisher beside Ground Elevator
  const cctvDome = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), blackGraniteMat);
  cctvDome.position.set(-10.18, -8.58, -1.72);
  group.add(cctvDome);
  pushBox(alumParts, -10.36, -10.12, 2.15, 0.04, 0.24, 0.15);
  const fireExt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 0.52, 12),
    new THREE.MeshStandardMaterial({ color: 0xc92a2a, roughness: 0.32 }),
  );
  fireExt.position.set(-5.02, gY + 0.28, -2.42);
  fireExt.castShadow = true;
  group.add(fireExt);

  addPlant(-9.9, gY, -2.1, 1.2);
  addPlant(-9.9, gY, 2.3, 1.2);
  addPlant(-3.72, gY, -2.05, 1.05);
  addPlant(-3.72, gY, 3.85, 1.1);
  for (const sz of [-1.2, 2.8]) {
    pushBox(goldParts, -3.30, -9.46, sz, 0.08, 0.04, 0.14);
    const ls = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 0.18, 10), bulbGlowMat);
    ls.position.set(-3.33, -9.36, sz);
    group.add(ls);
  }
  addBox(-9.5, -11.32, 3.5, 0.54, 0.36, 0.54, new THREE.MeshStandardMaterial({ map: tex.cardboardBox, roughness: 0.88 }), {
    collide: true,
    platformLabel: 'Lobby Mail Parcel',
  });
  const keychain = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.01, 6, 12), goldMat);
  keychain.rotation.x = Math.PI / 2;
  addPhysicsProp('g_keychain', 'Shiny Brass Keychain', keychain, -9.5, -11.12, 3.5, 0.055, 1.3, false, true);

  // ==========================================================
  // 2. COURTYARD & SOCIETY GATE (x: -15.5..-10.5, z: -5.4..5.4)
  // ==========================================================
  const courtyardPaversMat = new THREE.MeshStandardMaterial({
    map: tex.courtyardPavers,
    bumpMap: tex.paversBump,
    bumpScale: 0.014,
    roughness: 0.72,
    metalness: 0.04,
  });
  wetMaterials.push({ mat: courtyardPaversMat, dryRoughness: 0.72, wetRoughness: 0.16 });
  addFloorZone(-15.5, -10.5, -5.4, 5.4, courtyardPaversMat, gY);

  const sandstoneMat = new THREE.MeshStandardMaterial({ color: 0xc2b096, roughness: 0.8 });
  const brickMat = new THREE.MeshStandardMaterial({ color: 0x8b442d, roughness: 0.88 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x2c1d13, roughness: 0.96 });
  const hibiscusMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.55 });

  pushBox(sandstoneParts, -13.0, gY + 0.006, -1.35, 5.0, 0.012, 0.18);
  pushBox(sandstoneParts, -13.0, gY + 0.006, 1.35, 5.0, 0.012, 0.18);

  const soilParts: THREE.BufferGeometry[] = [];
  for (const [pz, label] of [
    [-4.5, 'North Courtyard Lawn'],
    [4.5, 'South Courtyard Lawn'],
  ] as Array<[number, string]>) {
    pushBox(brickParts, -13.0, -11.34, pz, 3.8, 0.32, 1.24);
    colliders.push({ minX: -14.9, maxX: -11.1, minZ: pz - 0.62, maxZ: pz + 0.62, minY: -11.5, maxY: -11.18 });
    platforms.push({
      id: label.toLowerCase().replace(/\s+/g, '_'),
      label,
      minX: -14.9,
      maxX: -11.1,
      minZ: pz - 0.62,
      maxZ: pz + 0.62,
      y: -11.18,
    });
    pushBox(sandstoneParts, -13.0, -11.17, pz, 3.9, 0.05, 1.32);
    pushBox(soilParts, -13.0, -11.14, pz, 3.56, 0.04, 1.02);
  }
  group.add(new THREE.Mesh(mergeStatic(soilParts), soilMat));

  addPlant(-11.8, -11.12, -4.5, 1.35, true);
  addPlant(-14.3, -11.12, -4.5, 1.45, false, true);
  addPlant(-11.8, -11.12, 4.5, 1.35, false);
  addPlant(-14.3, -11.12, 4.5, 1.45, true, true);

  const shrubCount = 28;
  const shrubInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.24, 1), plantLeafMat, shrubCount);
  const bloomCount = 24;
  const bloomInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 8, 6), hibiscusMat, bloomCount);
  const dummy = new THREE.Object3D();
  let sIdx = 0;
  let bIdx = 0;
  for (const pz of [-4.5, 4.5]) {
    for (let i = 0; i < 14; i++) {
      const sx = -14.6 + i * 0.25 + (i % 2) * 0.06;
      const sz = pz + ((i % 3) - 1) * 0.24;
      dummy.position.set(sx, gY + 0.48 + (i % 2) * 0.08, sz);
      dummy.rotation.set(i * 0.4, i * 0.9, 0);
      dummy.scale.set(0.85 + (i % 3) * 0.16, 0.72 + (i % 2) * 0.2, 0.85);
      dummy.updateMatrix();
      shrubInst.setMatrixAt(sIdx++, dummy.matrix);

      if (bIdx < bloomCount && i % 2 === 0) {
        dummy.position.set(sx + 0.05, gY + 0.65, sz + (i % 2 === 0 ? 0.08 : -0.08));
        dummy.scale.set(1.2, 0.55, 1.2);
        dummy.updateMatrix();
        bloomInst.setMatrixAt(bIdx++, dummy.matrix);
      }
    }
  }
  shrubInst.instanceMatrix.needsUpdate = true;
  bloomInst.instanceMatrix.needsUpdate = true;
  shrubInst.computeBoundingSphere();
  bloomInst.computeBoundingSphere();
  group.add(shrubInst, bloomInst);

  // Two Courtyard Corner Ashoka / Palm Trees framing the Wrought-Iron Gate
  for (const tz of [-3.55, 3.55]) {
    const trunk = new THREE.CylinderGeometry(0.09, 0.13, 2.8, 8);
    trunk.translate(-14.65, gY + 1.4, tz);
    walnutParts.push(trunk);
    for (let tier = 0; tier < 3; tier++) {
      const crown = new THREE.Mesh(
        new THREE.ConeGeometry(0.68 - tier * 0.14, 1.15, 9),
        plantLeafMat,
      );
      crown.position.set(-14.65, gY + 2.45 + tier * 0.65, tz);
      group.add(crown);
    }
  }

  // Courtyard Teak & Cast-Iron Bench (-12.3, -11.26, -3.25)
  pushBox(walnutParts, -12.3, -11.20, -3.25, 1.34, 0.05, 0.48);
  pushBox(walnutParts, -12.3, -10.88, -3.48, 1.34, 0.34, 0.05);
  for (const bx of [-12.92, -11.68]) {
    pushBox(blackIronParts, bx, -11.34, -3.25, 0.06, 0.32, 0.50);
    pushBox(blackIronParts, bx, -11.08, -3.25, 0.05, 0.18, 0.48);
  }
  colliders.push({ minX: -12.98, maxX: -11.62, minZ: -3.52, maxZ: -2.98, minY: gY, maxY: -11.02 });
  platforms.push({
    id: 'courtyard_garden_bench',
    label: 'Courtyard Garden Bench',
    minX: -12.96,
    maxX: -11.64,
    minZ: -3.50,
    maxZ: -3.00,
    y: -11.02,
  });

  const milkPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.03, 14), ceramicWhiteMat);
  milkPlate.position.set(-11.4, -11.48, -3.15);
  group.add(milkPlate);
  const milkLiquid = new THREE.Mesh(
    new THREE.CircleGeometry(0.11, 12),
    new THREE.MeshStandardMaterial({ color: 0xfefcf6, roughness: 0.16 }),
  );
  milkLiquid.rotation.x = -Math.PI / 2;
  milkLiquid.position.set(-11.4, -11.462, -3.15);
  group.add(milkLiquid);
  const milkRippleRing = new THREE.Mesh(
    new THREE.RingGeometry(0.032, 0.048, 18),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  milkRippleRing.rotation.x = -Math.PI / 2;
  milkRippleRing.position.set(-11.4, -11.458, -3.15);
  milkRippleRing.visible = false;
  group.add(milkRippleRing);
  interactiveZones.push({
    id: 'courtyard_milk',
    label: 'Lap Courtyard Stray Milk Saucer',
    pos: new THREE.Vector3(-11.4, -11.38, -3.15),
    radius: 0.85,
  });

  // Courtyard Guard Dog "Kaalu" Wooden Kennel, Iron Chain Stake, Bowl & Stealable Bone (South Courtyard)
  const guardDogStakePos = new THREE.Vector3(-13.45, gY, 2.55);
  addBox(-12.95, gY + 0.28, 3.42, 0.72, 0.56, 0.68, walnutMat, {
    collide: true,
    platformLabel: 'Guard Dog Kennel Roof',
  });
  // Kennel dark arched entry cutout on North (-Z) face + pitched terracotta roof
  addBox(-12.95, gY + 0.21, 3.07, 0.34, 0.42, 0.03, blackGraniteMat);
  for (const [rx, rz] of [
    [-0.19, 0.42],
    [0.19, -0.42],
  ]) {
    const roofSlope = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.78), terracottaMat);
    roofSlope.position.set(-12.95 + rx, gY + 0.64, 3.42);
    roofSlope.rotation.z = rz;
    roofSlope.castShadow = true;
    group.add(roofSlope);
  }
  // Iron Stake Post & Base Ring
  const stakePin = new THREE.CylinderGeometry(0.025, 0.032, 0.24, 8);
  stakePin.translate(guardDogStakePos.x, gY + 0.12, guardDogStakePos.z);
  blackIronParts.push(stakePin);
  const stakeCollar = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 6, 12), chromeMat);
  stakeCollar.rotation.x = Math.PI / 2;
  stakeCollar.position.set(guardDogStakePos.x, gY + 0.18, guardDogStakePos.z);
  group.add(stakeCollar);

  // Red Metal Dog Food Bowl beside Kennel
  const dogBowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.15, 0.065, 14),
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.38 }),
  );
  dogBowl.position.set(-12.42, gY + 0.032, 2.95);
  group.add(dogBowl);

  // Stealable / Knockable White Dog Bone right in Kaalu's guard radius!
  const boneGroup = new THREE.Group();
  const boneShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 8), ceramicWhiteMat);
  boneShaft.rotation.z = Math.PI / 2;
  boneGroup.add(boneShaft);
  for (const bx of [-0.072, 0.072]) {
    for (const bz of [-0.014, 0.014]) {
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), ceramicWhiteMat);
      knob.position.set(bx, 0, bz);
      boneGroup.add(knob);
    }
  }
  addPhysicsProp('g_dog_bone', 'Kaalu Guard Dog Bone', boneGroup, -13.15, gY + 0.04, 2.75, 0.065, 1.5, false, true);

  // Indian Palm Squirrel foraging near North Courtyard Ashoka Tree
  const sqBasePos = new THREE.Vector3(-14.32, gY, -3.15);
  const squirrelBuilt = buildCourtyardSquirrel();
  squirrelBuilt.group.position.copy(sqBasePos);
  squirrelBuilt.group.rotation.y = 0.75;
  group.add(squirrelBuilt.group);

  // Brick Gate Piers with Globe Lanterns & Wrought-Iron Gates (x = -15.5)
  const globeLanternMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d1,
    emissive: 0xffb84d,
    emissiveIntensity: 1.85,
    roughness: 0.25,
  });
  const globeParts: THREE.BufferGeometry[] = [];
  for (const pz of [-1.52, 1.52]) {
    pushBox(brickParts, -15.5, gY + 0.98, pz, 0.48, 1.96, 0.48);
    colliders.push({ minX: -15.74, maxX: -15.26, minZ: pz - 0.24, maxZ: pz + 0.24, minY: gY, maxY: gY + 1.96 });
    pushBox(sandstoneParts, -15.5, gY + 1.98, pz, 0.56, 0.09, 0.56);
    const neck = new THREE.CylinderGeometry(0.05, 0.07, 0.16, 8);
    neck.translate(-15.5, gY + 2.10, pz);
    blackIronParts.push(neck);
    const glb = new THREE.SphereGeometry(0.17, 14, 12);
    glb.translate(-15.5, gY + 2.28, pz);
    globeParts.push(glb);
  }
  group.add(new THREE.Mesh(mergeStatic(globeParts), globeLanternMat));
  pushBox(goldParts, -15.75, gY + 1.28, -1.52, 0.02, 0.28, 0.36);

  for (const [fzMin, fzMax] of [
    [-5.4, -1.76],
    [1.76, 5.4],
  ] as Array<[number, number]>) {
    const fMid = (fzMin + fzMax) * 0.5;
    const fLen = fzMax - fzMin;
    pushBox(brickParts, -15.5, gY + 0.20, fMid, 0.22, 0.40, fLen);
    colliders.push({ minX: -15.61, maxX: -15.39, minZ: fzMin, maxZ: fzMax, minY: gY, maxY: gY + 1.36 });
    pushBox(sandstoneParts, -15.5, gY + 0.42, fMid, 0.26, 0.05, fLen);
    pushBox(blackIronParts, -15.5, gY + 1.34, fMid, 0.06, 0.05, fLen);
    pushBox(blackIronParts, -15.5, gY + 0.60, fMid, 0.06, 0.04, fLen);
  }

  const fenceBarPositions: number[] = [];
  for (let fz = -5.25; fz <= 5.25; fz += 0.34) {
    if (Math.abs(fz) < 1.72) continue;
    fenceBarPositions.push(fz);
  }
  const picketInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.02, 0.02, 1.04, 6),
    blackGraniteMat,
    fenceBarPositions.length,
  );
  const finialInst = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.036, 0.11, 6),
    goldMat,
    fenceBarPositions.length,
  );
  fenceBarPositions.forEach((fz, idx) => {
    dummy.position.set(-15.5, gY + 0.94, fz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    picketInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(-15.5, gY + 1.48, fz);
    dummy.updateMatrix();
    finialInst.setMatrixAt(idx, dummy.matrix);
  });
  picketInst.instanceMatrix.needsUpdate = true;
  finialInst.instanceMatrix.needsUpdate = true;
  picketInst.computeBoundingSphere();
  finialInst.computeBoundingSphere();
  group.add(picketInst, finialInst);

  // Open Wrought-Iron & Teak Double Gates swung wide open eastward into courtyard (leaves z = -1.28..+1.28 clear)
  for (const [hingeZ, swingDir] of [
    [-1.28, -1],
    [1.28, 1],
  ]) {
    const rot = -swingDir * 0.14;
    const gTop = new THREE.BoxGeometry(1.18, 0.05, 0.05);
    gTop.translate(0.59, 1.38, 0);
    gTop.rotateY(rot);
    gTop.translate(-15.26, gY, hingeZ);
    blackIronParts.push(gTop);

    const gMid = new THREE.BoxGeometry(1.18, 0.04, 0.045);
    gMid.translate(0.59, 0.66, 0);
    gMid.rotateY(rot);
    gMid.translate(-15.26, gY, hingeZ);
    blackIronParts.push(gMid);

    const teak = new THREE.BoxGeometry(1.16, 0.56, 0.04);
    teak.translate(0.59, 0.36, 0);
    teak.rotateY(rot);
    teak.translate(-15.26, gY, hingeZ);
    walnutParts.push(teak);

    for (let bi = 0; bi < 5; bi++) {
      const bar = new THREE.CylinderGeometry(0.018, 0.018, 0.80, 6);
      bar.translate(0.14 + bi * 0.22, 1.00, 0);
      bar.rotateY(rot);
      bar.translate(-15.26, gY, hingeZ);
      blackIronParts.push(bar);

      const spear = new THREE.ConeGeometry(0.032, 0.095, 6);
      spear.translate(0.14 + bi * 0.22, 1.46, 0);
      spear.rotateY(rot);
      spear.translate(-15.26, gY, hingeZ);
      goldParts.push(spear);
    }
  }

  // ==========================================================
  // 3. STREET GALI, RAJU CHAI TAPRI & BOULEVARD (x: -33.5..-15.4)
  // ==========================================================
  const streetSidewalkMat = new THREE.MeshStandardMaterial({
    map: tex.courtyardPavers,
    bumpMap: tex.paversBump,
    bumpScale: 0.01,
    color: 0xa6a09a,
    roughness: 0.82,
  });
  wetMaterials.push({ mat: streetSidewalkMat, dryRoughness: 0.82, wetRoughness: 0.14 });
  const sidewalkFloor = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 17.5), streetSidewalkMat);
  sidewalkFloor.rotation.x = -Math.PI / 2;
  sidewalkFloor.position.set(-18.4, gY, 0);
  sidewalkFloor.receiveShadow = true;
  group.add(sidewalkFloor);

  // Black-and-Yellow Safety Kerb (InstancedMesh)
  const kerbYellowMat = new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.72 });
  const kerbDarkMat = new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.78 });
  const kerbCount = 24;
  const kerbLen = 17.5 / kerbCount;
  const kerbGeo = new THREE.BoxGeometry(0.32, 0.13, kerbLen - 0.02);
  const kerbYInst = new THREE.InstancedMesh(kerbGeo, kerbYellowMat, Math.ceil(kerbCount / 2));
  const kerbDInst = new THREE.InstancedMesh(kerbGeo, kerbDarkMat, Math.floor(kerbCount / 2));
  let ky = 0;
  let kd = 0;
  for (let i = 0; i < kerbCount; i++) {
    dummy.position.set(-21.34, gY + 0.055, -8.75 + (i + 0.5) * kerbLen);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    if (i % 2 === 0) kerbYInst.setMatrixAt(ky++, dummy.matrix);
    else kerbDInst.setMatrixAt(kd++, dummy.matrix);
  }
  kerbYInst.instanceMatrix.needsUpdate = true;
  kerbDInst.instanceMatrix.needsUpdate = true;
  kerbYInst.computeBoundingSphere();
  kerbDInst.computeBoundingSphere();
  group.add(kerbYInst, kerbDInst);

  // Stormwater Drainage Grate
  pushBox(blackIronParts, -21.62, gY + 0.008, -1.9, 0.36, 0.016, 0.78);
  for (let gz = -2.2; gz <= -1.6; gz += 0.1) {
    pushBox(chromeParts, -21.62, gY + 0.018, gz, 0.30, 0.01, 0.025);
  }

  // Raju Chai Tapri (-18.4, -11.5, -5.2)
  const tapriTealMat = new THREE.MeshStandardMaterial({ color: 0x0f5c6e, roughness: 0.74 });
  const tapriRoofMat = new THREE.MeshStandardMaterial({
    color: 0x5c6672,
    bumpMap: tex.corrugatedMetalBump,
    bumpScale: 0.028,
    roughness: 0.44,
    metalness: 0.48,
  });
  wetMaterials.push({ mat: tapriRoofMat, dryRoughness: 0.44, wetRoughness: 0.14 });

  addBox(-18.4, -11.08, -5.2, 1.56, 0.84, 0.88, tapriTealMat, {
    collide: true,
    platformLabel: 'Chai Tapri Counter',
  });
  addBox(-18.4, -10.64, -5.2, 1.66, 0.05, 0.96, walnutMat, {
    platformLabel: 'Chai Tapri Countertop',
  });
  for (const [px, pz] of [
    [-19.14, -5.62],
    [-17.66, -5.62],
    [-19.14, -4.78],
    [-17.66, -4.78],
  ]) {
    const post = new THREE.CylinderGeometry(0.028, 0.028, 2.08, 8);
    post.translate(px, -10.46, pz);
    walnutParts.push(post);
  }
  const tapriRoof = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.05, 1.48), tapriRoofMat);
  tapriRoof.position.set(-18.4, -9.42, -5.2);
  tapriRoof.rotation.x = 0.14;
  tapriRoof.castShadow = true;
  group.add(tapriRoof);

  const tapriSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 0.34, 0.04),
    new THREE.MeshStandardMaterial({ map: tex.tapriBanner, roughness: 0.5 }),
  );
  tapriSign.position.set(-18.4, -9.68, -4.64);
  group.add(tapriSign);

  const tapriBulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), bulbGlowMat);
  tapriBulb.position.set(-18.4, -9.65, -4.96);
  group.add(tapriBulb);

  // Gas Stove + Blue Flame + Brass Samovar + Chrome Kettle + Glasses + Kulhads + Biscuit Jar
  pushBox(chromeParts, -18.88, -10.58, -5.24, 0.34, 0.06, 0.30);
  const ket = new THREE.CylinderGeometry(0.08, 0.105, 0.18, 12);
  ket.translate(-18.88, -10.44, -5.24);
  chromeParts.push(ket);

  const burnerFlame = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.012, 6, 14),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  );
  burnerFlame.rotation.x = Math.PI / 2;
  burnerFlame.position.set(-18.88, -10.54, -5.24);
  group.add(burnerFlame);

  const samBody = new THREE.CylinderGeometry(0.10, 0.11, 0.28, 14);
  samBody.translate(-18.50, -10.47, -5.30);
  goldParts.push(samBody);
  const samDome = new THREE.SphereGeometry(0.10, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
  samDome.translate(-18.50, -10.33, -5.30);
  goldParts.push(samDome);

  const glassChaiMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.55,
    roughness: 0.12,
  });
  const chaiAmberMat = new THREE.MeshStandardMaterial({ color: 0xc27a38, roughness: 0.3 });
  const glassParts: THREE.BufferGeometry[] = [];
  const teaParts: THREE.BufferGeometry[] = [];
  for (let gi = 0; gi < 4; gi++) {
    const gx = -18.28 + (gi % 2) * 0.09;
    const gz = -5.06 - Math.floor(gi / 2) * 0.09;
    const gl = new THREE.CylinderGeometry(0.028, 0.022, 0.075, 8);
    gl.translate(gx, -10.57, gz);
    glassParts.push(gl);
    const tea = new THREE.CylinderGeometry(0.024, 0.019, 0.045, 8);
    tea.translate(gx, -10.58, gz);
    teaParts.push(tea);
  }
  const bJar = new THREE.CylinderGeometry(0.075, 0.075, 0.19, 12);
  bJar.translate(-17.78, -10.51, -4.96);
  glassParts.push(bJar);
  // Glass Bun-Maska Display Box on Chai Counter
  const bunBox = new THREE.BoxGeometry(0.24, 0.16, 0.18);
  bunBox.translate(-18.14, -10.53, -5.36);
  glassParts.push(bunBox);
  group.add(new THREE.Mesh(mergeStatic(glassParts), glassChaiMat));
  group.add(new THREE.Mesh(mergeStatic(teaParts), chaiAmberMat));

  // Hanging Colorful Snack / Chips Sachets under Tapri Eave + Beverage Crates + Newspaper Stack
  const sachetColors = [0xef4444, 0xf59e0b, 0x22c55e, 0x3b82f6];
  for (const sx of [-19.05, -17.75]) {
    for (let si = 0; si < 4; si++) {
      const pack = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.13, 0.03),
        new THREE.MeshStandardMaterial({ color: sachetColors[si], roughness: 0.45 }),
      );
      pack.position.set(sx, -9.96 - si * 0.14, -4.76);
      group.add(pack);
    }
  }
  addBox(-17.32, gY + 0.16, -5.18, 0.42, 0.32, 0.34, new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.62 }), {
    collide: true,
    platformLabel: 'Tapri Beverage Crate',
  });
  addBox(-17.32, gY + 0.36, -5.18, 0.32, 0.08, 0.24, ceramicWhiteMat);

  const kulhadParts: THREE.BufferGeometry[] = [];
  for (let ki = 0; ki < 4; ki++) {
    const kul = new THREE.CylinderGeometry(0.036, 0.026, 0.07, 10);
    kul.translate(-17.80 + (ki % 2) * 0.08, -10.58 + Math.floor(ki / 2) * 0.055, -5.32);
    kulhadParts.push(kul);
  }
  group.add(new THREE.Mesh(mergeStatic(kulhadParts), terracottaMat));

  const jarCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.078, 0.078, 0.025, 12),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 }),
  );
  jarCap.position.set(-17.78, -10.41, -4.96);
  group.add(jarCap);

  // Tapri Wooden Customer Bench & Stools
  addBox(-19.65, gY + 0.21, -4.25, 1.05, 0.05, 0.36, walnutMat, { collide: true, platformLabel: 'Tapri Bench' });
  pushBox(blackIronParts, -20.06, gY + 0.10, -4.25, 0.06, 0.20, 0.30);
  pushBox(blackIronParts, -19.24, gY + 0.10, -4.25, 0.06, 0.20, 0.30);
  const stoolParts: THREE.BufferGeometry[] = [];
  for (const sx of [-18.72, -18.12]) {
    const st = new THREE.CylinderGeometry(0.15, 0.18, 0.38, 10);
    st.translate(sx, gY + 0.19, -4.18);
    stoolParts.push(st);
  }
  group.add(new THREE.Mesh(mergeStatic(stoolParts), tapriTealMat));

  // Stealable Golden Fried Fish on Chai Tapri Counter
  const fishGroup = new THREE.Group();
  const tapriFishBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xe68a2e, roughness: 0.65 }),
  );
  tapriFishBody.scale.set(1.5, 0.55, 0.75);
  fishGroup.add(tapriFishBody);
  const fishTail = new THREE.Mesh(
    new THREE.ConeGeometry(0.035, 0.05, 6),
    new THREE.MeshStandardMaterial({ color: 0xc96818, roughness: 0.7 }),
  );
  fishTail.rotation.z = -Math.PI / 2;
  fishTail.position.x = -0.09;
  fishGroup.add(fishTail);
  addPhysicsProp('g_fried_fish', 'Tapri Fried Fish', fishGroup, -18.05, -10.58, -5.1, 0.06, 1.5, false, true);

  // Build Sculpted Parked Sedan & Bajaj Chetak-style Scooter via VehicleBuilder
  const { carHazardLights, sedanRoot, carAlarmRing, carHeadlightMat } = buildParkedVehicles({
    group,
    tex,
    colliders,
    platforms,
    interactiveZones,
    chromeMat,
    blackGraniteMat,
  });

  // Weathered Asphalt Boulevard West of Street Gali (x: -33.5..-21.4)
  const streetAsphaltMat = new THREE.MeshStandardMaterial({
    map: tex.streetAsphalt,
    bumpMap: tex.asphaltBump,
    bumpScale: 0.014,
    roughness: 0.56,
    metalness: 0.06,
  });
  wetMaterials.push({ mat: streetAsphaltMat, dryRoughness: 0.56, wetRoughness: 0.09 });
  const streetAsphalt = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 90), streetAsphaltMat);
  streetAsphalt.rotation.x = -Math.PI / 2;
  streetAsphalt.position.set(-27.5, gY, 0);
  streetAsphalt.receiveShadow = true;
  group.add(streetAsphalt);

  // Road Markings (Instanced dashed center line + pedestrian zebra crossing at z = 0)
  const laneDashGeo = new THREE.PlaneGeometry(0.22, 2.2);
  laneDashGeo.rotateX(-Math.PI / 2);
  const dashZList: number[] = [];
  for (let sz = -34; sz <= 34; sz += 6.5) {
    if (Math.abs(sz) < 2.5) continue;
    dashZList.push(sz);
  }
  const dashInst = new THREE.InstancedMesh(
    laneDashGeo,
    new THREE.MeshBasicMaterial({ color: 0xc9963b }),
    dashZList.length,
  );
  dashZList.forEach((sz, i) => {
    dummy.position.set(-27.5, gY + 0.015, sz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    dashInst.setMatrixAt(i, dummy.matrix);
  });
  dashInst.instanceMatrix.needsUpdate = true;
  dashInst.computeBoundingSphere();
  group.add(dashInst);

  const zebraGeo = new THREE.PlaneGeometry(9.6, 0.42);
  zebraGeo.rotateX(-Math.PI / 2);
  const zebraInst = new THREE.InstancedMesh(zebraGeo, new THREE.MeshBasicMaterial({ color: 0xd6d1c7 }), 5);
  for (let zi = 0; zi < 5; zi++) {
    dummy.position.set(-27.5, gY + 0.014, -1.6 + zi * 0.8);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    zebraInst.setMatrixAt(zi, dummy.matrix);
  }
  zebraInst.instanceMatrix.needsUpdate = true;
  zebraInst.computeBoundingSphere();
  group.add(zebraInst);

  // Society Green Street Dustbin & Yellow-Black Boulevard Speed-Breaker
  const streetBin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.20, 0.17, 0.54, 12),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.58 }),
  );
  streetBin.position.set(-16.15, gY + 0.27, 2.15);
  streetBin.castShadow = true;
  group.add(streetBin);
  colliders.push({ minX: -16.37, maxX: -15.93, minZ: 1.93, maxZ: 2.37, minY: gY, maxY: gY + 0.56 });
  platforms.push({
    id: 'street_dustbin',
    label: 'Street Society Bin',
    minX: -16.34,
    maxX: -15.96,
    minZ: 1.96,
    maxZ: 2.34,
    y: gY + 0.56,
  });

  for (let sb = 0; sb < 8; sb++) {
    const seg = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.045, 0.36),
      sb % 2 === 0 ? kerbYellowMat : kerbDarkMat,
    );
    seg.position.set(-32.2 + sb * 1.32, gY + 0.022, -9.5);
    group.add(seg);
  }

  // Cantilevered Sodium Streetlamps along Boulevard (merged into blackIronParts + 1 sodiumHeadMesh)
  const sodiumHeadMat = new THREE.MeshBasicMaterial({ color: 0xffae42 });
  const sodiumHeadParts: THREE.BufferGeometry[] = [];
  for (let sz = -26; sz <= 26; sz += 13) {
    const pole = new THREE.CylinderGeometry(0.08, 0.12, 4.9, 8);
    pole.translate(-21.25, gY + 2.45, sz);
    blackIronParts.push(pole);

    const arm = new THREE.CylinderGeometry(0.045, 0.055, 1.35, 6);
    arm.rotateZ(Math.PI / 2 - 0.22);
    arm.translate(-21.82, gY + 4.95, sz);
    blackIronParts.push(arm);

    pushBox(blackIronParts, -22.42, gY + 5.08, sz, 0.42, 0.10, 0.22);
    pushBox(sodiumHeadParts, -22.42, gY + 5.02, sz, 0.32, 0.05, 0.16);
  }
  group.add(new THREE.Mesh(mergeStatic(sodiumHeadParts), sodiumHeadMat));

  // Upgraded Boulevard Traffic (6 sculpted cars including Mumbai Kaali-Peeli taxis)
  const { cars: trafficCars } = createTrafficFleet(group);

  // Surrounding Indian Residential Society Buildings Backdrop West of Boulevard (merged!)
  const westSocietyBuildings: Array<[number, number, number, number, number]> = [
    [-39.5, -14, 4.8, 22, 5.2],
    [-43.5, 0, 5.4, 28, 5.8],
    [-38.8, 13, 4.6, 20, 4.8],
    [-49.0, -8, 6.0, 32, 6.2],
    [-47.5, 10, 5.2, 26, 5.4],
  ];
  const westTowerParts: THREE.BufferGeometry[] = [];
  const westAwningParts: THREE.BufferGeometry[] = [];
  for (const [tx, tz, tw, th, td] of westSocietyBuildings) {
    pushBox(westTowerParts, tx, th / 2 + gY, tz, tw, th, td);
    pushBox(sandstoneParts, tx, th + gY + 0.2, tz, tw + 0.18, 0.45, td + 0.18);
    const aw = new THREE.BoxGeometry(0.75, 0.16, td - 0.6);
    aw.rotateZ(-0.22);
    aw.translate(tx + tw * 0.5 + 0.35, gY + 3.2, tz);
    westAwningParts.push(aw);
  }
  group.add(new THREE.Mesh(mergeStatic(westTowerParts), cityMat));
  group.add(new THREE.Mesh(mergeStatic(westAwningParts), tapriTealMat));

  // Flush merged architectural meshes cleanly!
  group.add(new THREE.Mesh(mergeStatic(alumParts), alumMat));
  const mergedWalnut = new THREE.Mesh(mergeStatic(walnutParts), walnutMat);
  mergedWalnut.castShadow = true;
  mergedWalnut.receiveShadow = true;
  group.add(mergedWalnut);
  group.add(new THREE.Mesh(mergeStatic(blackIronParts), blackGraniteMat));
  group.add(new THREE.Mesh(mergeStatic(chromeParts), chromeMat));
  group.add(new THREE.Mesh(mergeStatic(goldParts), goldMat));
  const mergedBrick = new THREE.Mesh(mergeStatic(brickParts), brickMat);
  mergedBrick.castShadow = true;
  mergedBrick.receiveShadow = true;
  group.add(mergedBrick);
  group.add(new THREE.Mesh(mergeStatic(sandstoneParts), sandstoneMat));

  // Soft warm floor glow pools for Ground Floor landmarks & boulevard sodium streetlamps
  addGroundGlowPool(-4.4, gY + 0.02, 2.75, 2.4, 0xffbe5c, 0.48);
  addGroundGlowPool(-10.5, gY + 0.02, 0.1, 3.0, 0xffb85c, 0.44);
  addGroundGlowPool(-15.5, gY + 0.02, 0.0, 3.6, 0xffb34d, 0.46);
  addGroundGlowPool(-18.4, gY + 0.02, -4.9, 2.8, 0xffa43c, 0.52);
  for (let sz = -26; sz <= 26; sz += 13) {
    addGroundGlowPool(-22.4, gY + 0.025, sz, 4.8, 0xffa83c, 0.34);
  }

  // Dedicated Ground-Floor Light Emitters (routed dynamically into the 4-slot PointLight pool)
  const lampEmitters: GroundLampEmitter[] = [
    { pos: new THREE.Vector3(-4.6, -9.2, 2.4), color: 0xffb852, distance: 11.5, decay: 1.28, intensity: 6.2 },
    { pos: new THREE.Vector3(-10.4, -9.0, 0.1), color: 0xffbd5c, distance: 12.0, decay: 1.25, intensity: 6.0 },
    { pos: new THREE.Vector3(-15.5, -9.0, 0.0), color: 0xffb44c, distance: 12.5, decay: 1.25, intensity: 6.4 },
    { pos: new THREE.Vector3(-18.4, -9.2, -3.5), color: 0xffa642, distance: 13.5, decay: 1.22, intensity: 6.8 },
  ];

  return {
    carHazardLights,
    sedanRoot,
    carAlarmRing,
    carHeadlightMat,
    milkLiquid,
    milkRippleRing,
    trafficCars,
    lampEmitters,
    wetMaterials,
    glowPools,
    guardDogStakePos,
    squirrel: {
      ...squirrelBuilt,
      basePos: sqBasePos,
    },
  };
}
