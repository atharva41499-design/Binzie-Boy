import * as THREE from 'three';
import type { BrownieActionState } from '../types';

export interface BrownieAnimInput {
  action: BrownieActionState;
  speed: number;
  isMidnight: boolean;
  isPurring: boolean;
  isCatnip?: boolean;
  meowPulse: number;
  pounceCharge: number;
  lookPitch: number;
  bloodyPaws?: number;
}

interface LegRig {
  hip: THREE.Group;
  lower: THREE.Group;
  paw: THREE.Group;
  front: boolean;
  baseX: number;
  baseY: number;
  baseZ: number;
  restHipX: number;
  restLowerX: number;
}

const BASE_BODY_Y = 0.155;
const BASE_HEAD_Y = 0.102;
const BASE_HEAD_Z = 0.174;

/**
 * Reference B: Full, plush, naturally rounded domestic ginger cat torso with outward-facing CCW winding
 * and C-curve morph target for curled sleep.
 */
function buildFluffyTorsoGeometry(): THREE.BufferGeometry {
  // [z, centerY, halfWidth, topH, bottomD]
  const stations: Array<[number, number, number, number, number]> = [
    [-0.205, 0.015, 0.004, 0.004, 0.004],
    [-0.180, 0.014, 0.062, 0.056, 0.044],
    [-0.122, 0.006, 0.088, 0.078, 0.064], // plush rounded haunches
    [-0.040, 0.004, 0.078, 0.074, 0.056], // natural feline waist
    [0.042, 0.003, 0.090, 0.080, 0.072],  // soft fluffy chest
    [0.112, 0.018, 0.080, 0.072, 0.064],  // full shoulders
    [0.160, 0.044, 0.056, 0.052, 0.048],  // natural cat neck
    [0.186, 0.062, 0.004, 0.004, 0.004],
  ];

  const radialSegs = 28;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let s = 0; s < stations.length; s++) {
    const [z, cy, hw, topH, botD] = stations[s];
    const v = s / (stations.length - 1);
    const endFade = Math.sin(v * Math.PI);
    for (let r = 0; r <= radialSegs; r++) {
      const u = r / radialSegs;
      const theta = u * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      // Gentle soft longhair fur fullness
      const lockWave =
        (Math.sin(theta * 8 + v * 4.0) * 0.0030 + Math.cos(theta * 5 - v * 5.0) * 0.0020) *
        endFade *
        (sinT < 0.2 ? 1.15 : 0.7);

      const x = cosT * (hw + lockWave) * (sinT < 0 ? 0.94 : 1.0);
      const y =
        sinT >= 0
          ? cy + Math.pow(sinT, 0.92) * (topH + lockWave * 0.45)
          : cy - Math.pow(-sinT, 0.88) * (botD + lockWave * 0.75);

      positions.push(x, y, z);
      uvs.push(v, 0.5 + sinT * 0.5);
    }
  }

  // CCW outward normals: (b - a) x (c - a) = (+Y) x (+Z) = +X at theta = 0
  const stride = radialSegs + 1;
  for (let s = 0; s < stations.length - 1; s++) {
    for (let r = 0; r < radialSegs; r++) {
      const a = s * stride + r;
      const b = a + 1;
      const c = (s + 1) * stride + r;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Mathematical C-curve morph target for curled-up croissant sleep
  const curlPositions = new Float32Array(positions.length);
  for (let i = 0; i < positions.length; i += 3) {
    const px = positions[i];
    const py = positions[i + 1];
    const pz = positions[i + 2];
    const tSpine = THREE.MathUtils.clamp(pz / 0.195, -1, 1);
    const bendX = (tSpine * tSpine - 0.36) * 0.105;
    const pullZ = -tSpine * 0.052;
    const dropY = -Math.abs(tSpine) * 0.008;
    curlPositions[i] = px * 1.02 + bendX;
    curlPositions[i + 1] = py * 0.90 + dropY;
    curlPositions[i + 2] = pz + pullZ;
  }
  geo.morphAttributes.position = [new THREE.Float32BufferAttribute(curlPositions, 3)];
  return geo;
}

/**
 * Reference B head proportions & cheek contour with Reference A's deeper recessed orbital sockets
 * so Reference A's wide-open amber eyes sit naturally flush without protruding eyelid shells.
 */
function buildPersianHeadGeometry(): THREE.BufferGeometry {
  const latSegs = 30;
  const lonSegs = 42;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= latSegs; i++) {
    const phi = (i / latSegs) * Math.PI; // 0 = crown (+Y), PI = chin (-Y)
    const sinP = Math.sin(phi);
    const cosP = Math.cos(phi);

    for (let j = 0; j <= lonSegs; j++) {
      const u = j / lonSegs;
      const theta = -Math.PI + u * Math.PI * 2; // 0 at u=0.5 (+Z front), +-PI at back (-Z)
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      const nx = sinP * sinT;
      const ny = cosP;
      const nz = sinP * cosT;

      // Reference B cranium proportions
      let rx = 0.080;
      let ry = 0.068;
      let rz = 0.076;

      // Soft lower cheek fluff
      const cheekBand = Math.exp(-Math.pow((ny + 0.14) / 0.34, 2));
      const cheekSide = Math.pow(Math.max(0, Math.abs(nx) - 0.30), 1.2);
      rx += 0.011 * cheekSide * cheekBand;

      // Gentle front facial plane, Reference A recessed orbital sockets & smooth feline muzzle
      if (nz > 0.24) {
        const frontFace = THREE.MathUtils.smoothstep(nz, 0.24, 0.92);

        // Recessed orbital sockets matching Reference A so open amber eyes nest flush
        const socketL = Math.exp(-((nx + 0.38) ** 2 + (ny - 0.10) ** 2) / 0.048);
        const socketR = Math.exp(-((nx - 0.38) ** 2 + (ny - 0.10) ** 2) / 0.048);
        rz -= 0.013 * (socketL + socketR) * frontFace;

        // Smooth nose bridge & snout cushion
        const bridge = Math.exp(-((nx / 0.15) ** 2 + ((ny - 0.0) / 0.25) ** 2));
        const snoutBox = Math.exp(-((nx / 0.26) ** 2 + ((ny + 0.24) / 0.26) ** 2));
        rz += (0.006 * bridge + 0.011 * snoutBox) * frontFace;
      }

      // Soft subtle fur fluff around sides/back of head
      const outerMask = 1.0 - THREE.MathUtils.smoothstep(nz, 0.15, 0.65);
      const furRelief =
        (Math.sin(theta * 9 + phi * 4) * 0.0024 + Math.cos(theta * 6 - phi * 7) * 0.0016) *
        outerMask *
        sinP;

      const x = nx * (rx + furRelief);
      const y = ny * (ry + furRelief * 0.6);
      const z = nz * (rz + furRelief * 0.7);

      positions.push(x, y, z);
      uvs.push(u, 1.0 - i / latSegs);
    }
  }

  // CCW outward normals: (c - a) x (b - a) = (-Y) x (+X) = +Z at theta = 0
  const stride = lonSegs + 1;
  for (let i = 0; i < latSegs; i++) {
    for (let j = 0; j < lonSegs; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = (i + 1) * stride + j;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Reference B: Soft plush Persian chest fluff bib tapering cleanly between the front legs.
 */
function buildShaggyManeGeometry(): THREE.BufferGeometry {
  const latSegs = 20;
  const lonSegs = 32;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= latSegs; i++) {
    const t = i / latSegs;
    const phi = t * Math.PI;
    const sinP = Math.sin(phi);
    const cosP = Math.cos(phi);

    for (let j = 0; j <= lonSegs; j++) {
      const u = j / lonSegs;
      const theta = -Math.PI + u * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      const lockRipple =
        (Math.sin(theta * 9) * 0.0048 + Math.cos(theta * 15 + t * 2.5) * 0.0024) *
        Math.sin(t * Math.PI);

      const frontBias = Math.max(0, cosT);
      const bibDrop = frontBias * 0.032 * Math.sin(t * Math.PI * 0.9);
      const rx = 0.084 * (0.58 + 0.42 * sinP) + lockRipple;
      const rz = 0.058 * (0.58 + 0.42 * sinP) + frontBias * 0.018 * sinP + lockRipple * 0.6;

      const x = sinT * rx;
      const y = cosP * 0.044 - bibDrop - t * 0.018;
      const z = cosT * rz;

      positions.push(x, y, z);
      uvs.push(u, 1.0 - t);
    }
  }

  const stride = lonSegs + 1;
  for (let i = 0; i < latSegs; i++) {
    for (let j = 0; j < lonSegs; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = (i + 1) * stride + j;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Handsome broad feline triangular ear with subtle lynx tip (Reference B) */
function buildCatEarGeometry(scale = 1.0): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.032 * scale, 0);
  s.quadraticCurveTo(-0.025 * scale, 0.034 * scale, -0.005 * scale, 0.060 * scale);
  s.quadraticCurveTo(0, 0.066 * scale, 0.005 * scale, 0.060 * scale);
  s.quadraticCurveTo(0.025 * scale, 0.034 * scale, 0.032 * scale, 0);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.014 * scale,
    bevelEnabled: true,
    bevelThickness: 0.005 * scale,
    bevelSize: 0.004 * scale,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.center();
  return geo;
}

/** Cute rounded inverted-triangle cat nose (Reference B) */
function buildCatNoseGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.010, 0.0048);
  s.quadraticCurveTo(0, 0.0068, 0.010, 0.0048);
  s.quadraticCurveTo(0.009, -0.0022, 0.0022, -0.0068);
  s.quadraticCurveTo(0, -0.0085, -0.0022, -0.0068);
  s.quadraticCurveTo(-0.009, -0.0022, -0.010, 0.0048);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.0055,
    bevelEnabled: true,
    bevelThickness: 0.0025,
    bevelSize: 0.002,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.center();
  return geo;
}

export class BrownieCat {
  public readonly root = new THREE.Group();
  public readonly mouthAnchor = new THREE.Object3D();

  private readonly bodyRig = new THREE.Group();
  private readonly torsoVisualGroup = new THREE.Group();
  private readonly torsoMesh: THREE.Mesh;
  private readonly headGroup = new THREE.Group();
  private readonly pelvisGroup = new THREE.Group();
  private readonly legs: LegRig[] = [];
  private readonly tailSegments: THREE.Group[] = [];
  private readonly earL = new THREE.Group();
  private readonly earR = new THREE.Group();
  private readonly eyeHolderL = new THREE.Group();
  private readonly eyeHolderR = new THREE.Group();
  private readonly upperLidL = new THREE.Group();
  private readonly upperLidR = new THREE.Group();
  private readonly openEyeLashes: THREE.Mesh[] = [];
  private readonly jawGroup = new THREE.Group();
  private readonly ruffGroup = new THREE.Group();
  private readonly shadowDisc: THREE.Mesh | null = null;
  private readonly pupilUniform = { value: 0.62 };
  private readonly bloodPawMeshes: THREE.Mesh[] = [];
  private readonly bloodPawMat = new THREE.MeshStandardMaterial({
    color: 0x8f0b14,
    roughness: 0.34,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  private gaitTime = 0;
  private idleBlinkTimer = 2.8;
  private blinkAmount = 0;
  private stretchYawnClock = 0;
  private pounceClock = 0;
  private goblinVaultClock = 0;
  private fightClock = 0;
  private groomClock = 0;
  private pawInteractClock = 0;

  constructor(
    bodyFurTex: THREE.Texture,
    faceFurTex: THREE.Texture,
    _furAlphaTuft: THREE.Texture,
    _eyeTex: THREE.Texture,
    contactShadowTex?: THREE.Texture,
    ruffFurTex?: THREE.Texture,
    furBumpTex?: THREE.Texture,
    _limbFurTex?: THREE.Texture,
  ) {
    this.root.name = 'BrownieCat';
    this.root.scale.setScalar(0.86);

    if (contactShadowTex) {
      const sMat = new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.56,
      });
      this.shadowDisc = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.54), sMat);
      this.shadowDisc.rotation.x = -Math.PI / 2;
      this.shadowDisc.position.set(0, 0.008, -0.01);
      this.root.add(this.shadowDisc);
    }

    // Reference B rich, plush orange-ginger coat materials
    const bodyCoatMat = new THREE.MeshStandardMaterial({
      map: bodyFurTex,
      bumpMap: furBumpTex ?? null,
      bumpScale: 0.009,
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.0,
    });

    const faceCoatMat = new THREE.MeshStandardMaterial({
      map: faceFurTex,
      bumpMap: furBumpTex ?? null,
      bumpScale: 0.008,
      color: 0xffffff,
      roughness: 0.86,
      metalness: 0.0,
    });

    const shaggyManeMat = new THREE.MeshStandardMaterial({
      map: ruffFurTex ?? null,
      bumpMap: furBumpTex ?? null,
      bumpScale: 0.010,
      color: ruffFurTex ? 0xffffff : 0xebb268,
      roughness: 0.90,
    });

    const richGingerMat = new THREE.MeshStandardMaterial({
      color: 0xd98032,
      bumpMap: furBumpTex ?? null,
      bumpScale: 0.008,
      roughness: 0.88,
    });

    const warmOrangeAmberMat = new THREE.MeshStandardMaterial({
      color: 0xf4c586,
      bumpMap: furBumpTex ?? null,
      bumpScale: 0.008,
      roughness: 0.89,
    });

    const earOuterMat = new THREE.MeshStandardMaterial({
      color: 0xc96e22,
      bumpMap: furBumpTex ?? null,
      bumpScale: 0.008,
      roughness: 0.88,
    });

    const innerEarMat = new THREE.MeshStandardMaterial({
      color: 0xeba9a0,
      roughness: 0.82,
    });

    const earWispMat = new THREE.MeshStandardMaterial({
      color: 0xfae0b2,
      roughness: 0.92,
    });

    const noseMat = new THREE.MeshStandardMaterial({
      color: 0xeb8a8e,
      roughness: 0.38,
    });

    const eyeLinerMat = new THREE.MeshStandardMaterial({
      color: 0x1a0d05,
      roughness: 0.32,
    });

    // Fur-matched lid shell strictly hidden when eyes are open (only used on blinks & sleep_side / sleep_curl)
    const sleepLidMat = new THREE.MeshStandardMaterial({
      map: ruffFurTex ?? null,
      color: 0xe8ad66,
      roughness: 0.90,
    });

    // Reference A Eyes: Large, round, open honey-amber eyes with crisp dark pupils & catchlights
    const eyeballMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.04,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.025,
    });
    eyeballMat.onBeforeCompile = (shader) => {
      shader.uniforms.uPupilWidth = this.pupilUniform;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vEyeLocal;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
vEyeLocal = position;`,
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vEyeLocal;
uniform float uPupilWidth;`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
{
  vec2 ep = vEyeLocal.xy / 0.0175;
  float er = length(ep);
  float frontMask = smoothstep(-0.001, 0.002, vEyeLocal.z);

  float eAngle = atan(ep.y, ep.x);
  float fibers = 0.91 + 0.09 * sin(eAngle * 26.0 + sin(er * 11.0) * 1.15);
  vec3 innerHoney = vec3(0.98, 0.62, 0.14);
  vec3 midAmber = vec3(0.68, 0.30, 0.05);
  vec3 outerLimbal = vec3(0.10, 0.045, 0.02);

  vec3 irisCol = mix(innerHoney, midAmber, smoothstep(0.30, 0.72, er));
  irisCol *= fibers;
  irisCol = mix(irisCol, outerLimbal, smoothstep(0.76, 0.92, er));

  // Clearly defined, naturally dark rounded-oval feline pupil
  float pyNorm = ep.y / 0.78;
  float ay = clamp(abs(pyNorm), 0.0, 1.0);
  float halfW = uPupilWidth * sqrt(max(0.02, 1.0 - ay * ay * 0.60));
  float pupilDist = length(vec2(ep.x / max(0.10, halfW), pyNorm));
  float pupilMask = (1.0 - smoothstep(0.84, 0.99, pupilDist)) * frontMask;

  vec3 rimDark = vec3(0.07, 0.03, 0.012);
  vec3 eyeCol = mix(irisCol, rimDark, smoothstep(0.86, 0.96, er));
  eyeCol = mix(eyeCol, rimDark, 1.0 - frontMask);
  eyeCol = mix(eyeCol, vec3(0.010, 0.008, 0.010), pupilMask);

  // Crisp realistic corneal catchlights
  float catchMain = (1.0 - smoothstep(0.06, 0.16, length(ep - vec2(-0.28, 0.30)))) * frontMask;
  float catchSub = (1.0 - smoothstep(0.03, 0.09, length(ep - vec2(0.24, -0.22)))) * frontMask;
  eyeCol = mix(eyeCol, vec3(1.0, 0.99, 0.95), max(catchMain * 0.95, catchSub * 0.58));

  diffuseColor.rgb = eyeCol;
}`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
{
  vec2 ep = vEyeLocal.xy / 0.0175;
  float er = length(ep);
  float frontMask = smoothstep(-0.001, 0.002, vEyeLocal.z);
  float pyNorm = ep.y / 0.78;
  float ay = clamp(abs(pyNorm), 0.0, 1.0);
  float halfW = uPupilWidth * sqrt(max(0.02, 1.0 - ay * ay * 0.60));
  float pupilDist = length(vec2(ep.x / max(0.10, halfW), pyNorm));
  float pupilMask = (1.0 - smoothstep(0.84, 0.99, pupilDist)) * frontMask;
  float irisGlowMask = (1.0 - smoothstep(0.62, 0.88, er)) * (1.0 - pupilMask) * frontMask;
  totalEmissiveRadiance += vec3(0.78, 0.42, 0.08) * irisGlowMask * 0.22;
}`,
        );
    };

    const whiskerMat = new THREE.MeshStandardMaterial({ color: 0xfcf4e8, roughness: 0.42 });

    // Pivot sits at Reference B natural standing height (0.155m)
    this.bodyRig.position.set(0, BASE_BODY_Y, 0);
    this.root.add(this.bodyRig);
    this.bodyRig.add(this.torsoVisualGroup);

    // 1. Reference B: Plush Ginger Cat Torso
    const torsoGeo = buildFluffyTorsoGeometry();
    this.torsoMesh = new THREE.Mesh(torsoGeo, bodyCoatMat);
    this.torsoMesh.castShadow = true;
    this.torsoMesh.receiveShadow = true;
    this.torsoVisualGroup.add(this.torsoMesh);

    this.pelvisGroup.position.set(0, 0.022, -0.172);
    this.bodyRig.add(this.pelvisGroup);

    // 2. Reference B: Soft Plush Persian Chest Fluff Bib
    this.ruffGroup.position.set(0, 0.048, 0.134);
    this.bodyRig.add(this.ruffGroup);

    const chestManeMesh = new THREE.Mesh(buildShaggyManeGeometry(), shaggyManeMat);
    chestManeMesh.position.set(0, -0.014, 0.004);
    chestManeMesh.rotation.x = 0.22;
    chestManeMesh.castShadow = true;
    chestManeMesh.receiveShadow = true;
    this.ruffGroup.add(chestManeMesh);

    // 3. Reference B: Smooth Persian Cat Head + Reference A Open Amber Eyes
    this.headGroup.position.set(0, BASE_HEAD_Y, BASE_HEAD_Z);
    this.bodyRig.add(this.headGroup);

    const headMesh = new THREE.Mesh(buildPersianHeadGeometry(), faceCoatMat);
    headMesh.castShadow = true;
    this.headGroup.add(headMesh);

    // Cute tucked whisker pads blending softly into the muzzle (Reference B)
    for (const side of [-1, 1]) {
      const pad = new THREE.Mesh(new THREE.SphereGeometry(0.0165, 14, 10), warmOrangeAmberMat);
      pad.position.set(side * 0.0135, -0.019, 0.070);
      pad.scale.set(1.02, 0.78, 0.72);
      pad.rotation.y = side * 0.24;
      this.headGroup.add(pad);
    }

    // Soft cute chin tucked cleanly beneath the whisker pads (Reference B)
    this.jawGroup.position.set(0, -0.032, 0.062);
    this.headGroup.add(this.jawGroup);
    const chin = new THREE.Mesh(new THREE.SphereGeometry(0.0145, 12, 10), warmOrangeAmberMat);
    chin.scale.set(1.06, 0.56, 0.80);
    this.jawGroup.add(chin);

    this.mouthAnchor.position.set(0, -0.025, 0.098);
    this.headGroup.add(this.mouthAnchor);

    // Cute tiny dusty-pink triangle nose (Reference B)
    const nose = new THREE.Mesh(buildCatNoseGeometry(), noseMat);
    nose.scale.setScalar(0.88);
    nose.position.set(0, -0.009, 0.090);
    this.headGroup.add(nose);

    // Reference A Eyes: Wide-open, alert honey-amber eyes recessed cleanly into Reference B's head sockets
    const buildCatEye = (side: number, eyeHolder: THREE.Group, upperLid: THREE.Group) => {
      eyeHolder.position.set(side * 0.0305, 0.0085, 0.0575);
      eyeHolder.rotation.y = side * 0.17;
      eyeHolder.scale.set(1.03, 1.03, 0.80);

      const eyeSphere = new THREE.Mesh(new THREE.SphereGeometry(0.0175, 30, 24), eyeballMat);
      eyeHolder.add(eyeSphere);

      const upperLash = new THREE.Mesh(
        new THREE.TorusGeometry(0.0177, 0.00072, 6, 24, Math.PI * 1.06),
        eyeLinerMat,
      );
      upperLash.rotation.x = Math.PI * 0.12;
      upperLash.rotation.z = side * 0.10;
      upperLash.position.z = 0.0012;
      eyeHolder.add(upperLash);
      this.openEyeLashes.push(upperLash);

      const lowerLash = new THREE.Mesh(
        new THREE.TorusGeometry(0.0176, 0.00052, 6, 18, Math.PI * 0.84),
        eyeLinerMat,
      );
      lowerLash.rotation.x = -Math.PI * 0.08;
      lowerLash.rotation.z = Math.PI + side * 0.08;
      lowerLash.position.z = 0.0010;
      eyeHolder.add(lowerLash);
      this.openEyeLashes.push(lowerLash);

      const sleepShell = new THREE.Mesh(
        new THREE.SphereGeometry(0.0182, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.74),
        sleepLidMat,
      );
      upperLid.add(sleepShell);
      const sleepCrease = new THREE.Mesh(
        new THREE.TorusGeometry(0.0184, 0.00070, 6, 22, Math.PI * 0.86),
        eyeLinerMat,
      );
      sleepCrease.rotation.x = Math.PI * 0.42;
      sleepCrease.position.z = 0.0006;
      upperLid.add(sleepCrease);
      upperLid.visible = false;
      upperLid.rotation.x = -1.48;
      upperLid.rotation.z = side * 0.04;
      eyeHolder.add(upperLid);

      this.headGroup.add(eyeHolder);
    };

    buildCatEye(-1, this.eyeHolderL, this.upperLidL);
    buildCatEye(1, this.eyeHolderR, this.upperLidR);

    // Reference B Pointed Triangular Ears with Golden-Cream Furnishings & Ear Tip Tufts
    const earOuterGeo = buildCatEarGeometry(0.95);
    const earInnerGeo = buildCatEarGeometry(0.58);
    const lynxTipGeo = new THREE.ConeGeometry(0.0036, 0.016, 6);
    const earWispGeo = new THREE.ConeGeometry(0.0045, 0.024, 6);
    const buildEar = (side: number, earGroup: THREE.Group) => {
      earGroup.position.set(side * 0.052, 0.050, -0.004);
      earGroup.rotation.z = -side * 0.30;
      earGroup.rotation.y = side * 0.16;
      earGroup.rotation.x = 0.08;

      const outer = new THREE.Mesh(earOuterGeo, earOuterMat);
      outer.position.y = 0.024;
      outer.castShadow = true;
      earGroup.add(outer);

      const inner = new THREE.Mesh(earInnerGeo, innerEarMat);
      inner.position.set(0, 0.020, 0.007);
      earGroup.add(inner);

      const tipTuft = new THREE.Mesh(lynxTipGeo, earWispMat);
      tipTuft.position.set(side * 0.001, 0.056, 0.0);
      tipTuft.rotation.z = -side * 0.14;
      earGroup.add(tipTuft);

      for (let f = 0; f < 2; f++) {
        const wisp = new THREE.Mesh(earWispGeo, earWispMat);
        wisp.position.set(-side * (0.008 + f * 0.005), 0.016 + f * 0.011, 0.007);
        wisp.rotation.z = side * (1.05 + f * 0.24);
        earGroup.add(wisp);
      }

      this.headGroup.add(earGroup);
    };
    buildEar(-1, this.earL);
    buildEar(1, this.earR);

    // Long Softly Curving White Whiskers rooted cleanly in whisker pads (Reference B)
    const whiskerGeo = new THREE.CylinderGeometry(0.00022, 0.00065, 0.088, 4);
    whiskerGeo.translate(0, 0.044, 0);
    for (const side of [-1, 1]) {
      for (let w = 0; w < 4; w++) {
        const whisker = new THREE.Mesh(whiskerGeo, whiskerMat);
        whisker.position.set(side * 0.017, -0.019 + (w - 1.5) * 0.0028, 0.075);
        whisker.rotation.z = -side * (Math.PI / 2 + 0.10 + w * 0.07);
        whisker.rotation.y = -side * (0.04 + w * 0.03);
        this.headGroup.add(whisker);
      }
    }

    // 4. Reference B: Clean Proportional Cat Legs & Soft Paws
    const legSpecs: Array<[number, number, number, boolean]> = [
      [-0.052, -0.010, 0.098, true],
      [0.052, -0.010, 0.098, true],
      [-0.056, -0.002, -0.118, false],
      [0.056, -0.002, -0.118, false],
    ];
    for (const [lx, ly, lz, isFront] of legSpecs) {
      const hip = new THREE.Group();
      hip.position.set(lx, ly, lz);

      const restHipX = isFront ? 0.08 : -0.34;
      const restLowerX = isFront ? -0.08 : 0.52;
      hip.rotation.x = restHipX;

      const upper = new THREE.Mesh(
        new THREE.CapsuleGeometry(isFront ? 0.030 : 0.039, isFront ? 0.052 : 0.056, 8, 12),
        isFront ? shaggyManeMat : richGingerMat,
      );
      upper.scale.set(isFront ? 1.0 : 0.92, 1.0, isFront ? 1.04 : 1.18);
      upper.position.y = -0.034;
      upper.castShadow = true;
      hip.add(upper);

      const lower = new THREE.Group();
      lower.position.set(0, -0.068, 0);
      lower.rotation.x = restLowerX;
      hip.add(lower);

      const ankle = new THREE.Mesh(
        new THREE.CapsuleGeometry(isFront ? 0.024 : 0.023, isFront ? 0.044 : 0.048, 8, 12),
        warmOrangeAmberMat,
      );
      ankle.position.y = -0.030;
      ankle.castShadow = true;
      lower.add(ankle);

      const pawGroup = new THREE.Group();
      pawGroup.position.set(0, -0.058, 0);
      lower.add(pawGroup);

      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.027, 12, 10), warmOrangeAmberMat);
      paw.position.set(0, 0, 0.012);
      paw.scale.set(1.06, 0.62, 1.24);
      paw.castShadow = true;
      pawGroup.add(paw);

      if (isFront) {
        const bloodPawOverlay = new THREE.Mesh(
          new THREE.SphereGeometry(0.0276, 10, 8),
          this.bloodPawMat,
        );
        bloodPawOverlay.position.set(0, -0.001, 0.014);
        bloodPawOverlay.scale.set(1.08, 0.64, 1.27);
        bloodPawOverlay.visible = false;
        pawGroup.add(bloodPawOverlay);
        this.bloodPawMeshes.push(bloodPawOverlay);

        const bloodAnkleCuff = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.0246, 0.016, 6, 10),
          this.bloodPawMat,
        );
        bloodAnkleCuff.position.set(0, -0.044, 0.002);
        bloodAnkleCuff.visible = false;
        lower.add(bloodAnkleCuff);
        this.bloodPawMeshes.push(bloodAnkleCuff);
      }

      this.bodyRig.add(hip);
      this.legs.push({
        hip,
        lower,
        paw: pawGroup,
        front: isFront,
        baseX: lx,
        baseY: ly,
        baseZ: lz,
        restHipX,
        restLowerX,
      });
    }

    // 5. Reference B: Lush Continuous Bottlebrush Ginger Plume Tail
    let parentObj: THREE.Object3D = this.pelvisGroup;
    for (let i = 0; i < 10; i++) {
      const seg = new THREE.Group();
      seg.position.set(0, i === 0 ? 0.020 : 0, i === 0 ? -0.022 : -0.028);

      const bell = Math.sin(((i + 1) / 10) * Math.PI * 0.88);
      const r = 0.025 + bell * 0.018 - i * 0.0010;
      const mat = i >= 8 ? warmOrangeAmberMat : i <= 2 ? richGingerMat : bodyCoatMat;
      const plume = new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.018, r), 12, 10), mat);
      plume.scale.set(1.04, 1.02, 1.62);
      plume.position.set(0, 0, -0.014);
      plume.castShadow = true;
      seg.add(plume);

      parentObj.add(seg);
      this.tailSegments.push(seg);
      parentObj = seg;
    }
  }

  public update(dt: number, input: BrownieAnimInput) {
    const t = performance.now() * 0.001;
    const {
      action,
      speed,
      isMidnight,
      isPurring,
      isCatnip,
      meowPulse,
      pounceCharge,
      lookPitch,
      bloodyPaws = 0,
    } = input;

    if (action === 'stretch_yawn') {
      this.stretchYawnClock += dt;
    } else {
      this.stretchYawnClock = 0;
    }
    if (action === 'pounce_attack') {
      this.pounceClock += dt;
    } else {
      this.pounceClock = 0;
    }
    if (action === 'goblin_vault') {
      this.goblinVaultClock += dt;
    } else {
      this.goblinVaultClock = 0;
    }
    if (action === 'cat_fight') {
      this.fightClock += dt;
    } else {
      this.fightClock = 0;
    }
    if (action === 'groom') {
      this.groomClock += dt;
    } else {
      this.groomClock = 0;
    }
    if (action === 'paw_interact') {
      this.pawInteractClock += dt;
    } else {
      this.pawInteractClock = 0;
    }

    const showBlood = bloodyPaws > 0.01;
    this.bloodPawMat.opacity = showBlood ? Math.min(0.86, 0.35 + bloodyPaws * 0.55) : 0;
    for (let i = 0; i < this.bloodPawMeshes.length; i++) {
      this.bloodPawMeshes[i].visible = showBlood;
    }

    if (this.shadowDisc) {
      this.shadowDisc.visible =
        action !== 'curtain_climb' &&
        action !== 'shoulder_goblin' &&
        action !== 'goblin_vault' &&
        action !== 'sit_in';
      const sScale =
        action === 'jump' || action === 'goblin_leap'
          ? 0.68
          : action === 'loaf' || action === 'sprawl' || action === 'sleep_side' || action === 'sleep_curl'
            ? 1.14
            : 1.0;
      this.shadowDisc.scale.setScalar(sScale);
    }

    // Two-phase grooming cycle: 0..2.1s = Paw-Lick, 2.1..3.6s = Ear/Cheek Wash
    const groomCycle = this.groomClock % 3.6;
    const isGroomEarWash = action === 'groom' && groomCycle >= 2.1;

    // Reference A eye behavior: wide open and alert unless blinking briefly, happy-squinting during ear wash, or sleeping
    this.idleBlinkTimer -= dt;
    if (this.idleBlinkTimer <= 0) {
      this.blinkAmount = 1;
      this.idleBlinkTimer = 2.8 + Math.random() * 3.6;
    }
    this.blinkAmount = Math.max(0, this.blinkAmount - dt * 7.2);

    const sleepingEyesClosed = action === 'sleep_side' || action === 'sleep_curl';
    const lidClosedAmount = sleepingEyesClosed ? 1.0 : isGroomEarWash ? Math.max(0.56, this.blinkAmount) : this.blinkAmount;
    const showLids = lidClosedAmount > 0.06;
    this.upperLidL.visible = showLids;
    this.upperLidR.visible = showLids;
    for (const lash of this.openEyeLashes) {
      lash.visible = lidClosedAmount < 0.35;
    }
    const targetLidRotX = showLids ? THREE.MathUtils.lerp(-1.35, 0.38, lidClosedAmount) : -1.48;
    this.upperLidL.rotation.x = THREE.MathUtils.damp(this.upperLidL.rotation.x, targetLidRotX, 16, dt);
    this.upperLidR.rotation.x = this.upperLidL.rotation.x;

    const extraDilated =
      isMidnight ||
      isCatnip ||
      meowPulse > 0.1 ||
      action === 'peek' ||
      action === 'pounce_charge' ||
      action === 'pounce_attack' ||
      action === 'shoulder_goblin' ||
      action === 'goblin_leap' ||
      action === 'goblin_vault' ||
      action === 'cat_fight' ||
      action === 'scratch' ||
      action === 'paw_interact' ||
      action === 'zoomies' ||
      action === 'wall_stare' ||
      action === 'curtain_climb';
    const targetPupilW = extraDilated ? 0.74 : 0.62;
    this.pupilUniform.value = THREE.MathUtils.damp(this.pupilUniform.value, targetPupilW, 7.5, dt);

    const yawnArc =
      action === 'stretch_yawn'
        ? Math.sin(THREE.MathUtils.clamp((this.stretchYawnClock - 0.35) / 1.15, 0, 1) * Math.PI) * 0.56
        : 0;
    const groomLickWave = Math.sin(this.groomClock * 7.8);
    const jawOpen =
      action === 'drink'
        ? Math.max(0, Math.sin(t * 11.5)) * 0.32
        : action === 'groom'
          ? isGroomEarWash
            ? 0.04
            : Math.max(0, groomLickWave) * 0.25
          : action === 'pounce_attack' || action === 'goblin_leap'
            ? 0.48
            : action === 'cat_fight'
              ? 0.54
              : action === 'shoulder_goblin'
                ? 0.32 + Math.max(0, Math.sin(t * 20)) * 0.24
                : Math.max(meowPulse * 0.45, yawnArc);
    this.jawGroup.rotation.x = THREE.MathUtils.damp(this.jawGroup.rotation.x, jawOpen, 18, dt);

    let bodyY = BASE_BODY_Y;
    let bodyPitch = 0;
    let bodyRoll = 0;
    let torsoScaleX = 1.0;
    let torsoScaleY = 1.0;
    let torsoScaleZ = 1.0;
    let headY = BASE_HEAD_Y;
    let headZ = BASE_HEAD_Z;
    let headPitch = THREE.MathUtils.clamp(-lookPitch * 0.42, -0.42, 0.38);
    let headYaw = 0;
    let headRoll = 0;
    let ruffScale = 1.0;
    let curlAmount = 0;

    if (action === 'loaf') {
      bodyY = 0.068;
      torsoScaleX = 1.12;
      torsoScaleY = 0.86;
      torsoScaleZ = 0.94;
      headY = 0.084;
      headZ = 0.164;
      headPitch = 0.05;
    } else if (action === 'knead') {
      bodyY = 0.120 + Math.abs(Math.sin(t * 5.4)) * 0.008;
      bodyPitch = 0.14;
      bodyRoll = Math.sin(t * 5.4) * 0.06;
      headY = 0.088;
      headZ = 0.162;
      headPitch = 0.18;
    } else if (action === 'groom') {
      // Seated upright on full haunches, synchronized same-side (+X left/camera-right) paw-lick & ear-wash
      const washWave = Math.sin(this.groomClock * 5.4);
      bodyY = 0.114;
      bodyPitch = -0.44;
      bodyRoll = isGroomEarWash ? -0.09 + washWave * 0.05 : -0.05 + groomLickWave * 0.03;
      torsoScaleZ = 0.95;
      if (isGroomEarWash) {
        headY = 0.098 + washWave * 0.008;
        headZ = 0.150;
        headPitch = 0.34 + washWave * 0.12;
        headYaw = 0.34;
        headRoll = -0.24 + washWave * 0.06;
      } else {
        headY = 0.092 + groomLickWave * 0.010;
        headZ = 0.156;
        headPitch = 0.44 + groomLickWave * 0.14;
        headYaw = 0.26;
        headRoll = 0.08;
      }
    } else if (action === 'paw_interact') {
      // Alert bipedal reach & paw bat (opening doors, flipping switches, ringing doorbells, swatting taps)
      const pawU = THREE.MathUtils.clamp(this.pawInteractClock / 0.48, 0, 1);
      const swat = Math.sin(pawU * Math.PI * 2.4);
      bodyY = 0.164 + Math.max(0, swat) * 0.012;
      bodyPitch = -0.48 + swat * 0.07;
      bodyRoll = -0.08 + swat * 0.06;
      headY = 0.106;
      headZ = 0.162;
      headPitch = 0.14 - swat * 0.08;
      headYaw = 0.08;
      ruffScale = 1.04;
    } else if (action === 'scratch') {
      bodyY = 0.175 + Math.abs(Math.sin(t * 14.0)) * 0.018;
      bodyPitch = -0.52;
      bodyRoll = Math.sin(t * 14.0) * 0.08;
      headY = 0.116;
      headZ = 0.156;
      headPitch = 0.24;
      ruffScale = 1.06;
    } else if (action === 'drink') {
      bodyY = 0.128;
      bodyPitch = 0.28;
      headY = 0.028 + Math.sin(t * 11.5) * 0.012;
      headZ = 0.172;
      headPitch = 0.42 + Math.sin(t * 11.5) * 0.12;
    } else if (action === 'pounce_attack') {
      const swipeCycle = Math.sin(this.pounceClock * 26);
      bodyY = 0.195 + Math.max(0, Math.sin(this.pounceClock * 16)) * 0.035;
      bodyPitch = -0.34 + swipeCycle * 0.08;
      bodyRoll = swipeCycle * 0.14;
      torsoScaleZ = 1.08;
      headY = 0.096;
      headZ = 0.178;
      headPitch = -0.18;
      ruffScale = 1.10;
    } else if (action === 'sit_in') {
      bodyY = 0.084;
      bodyPitch = -0.64;
      torsoScaleX = 0.96;
      torsoScaleY = 0.94;
      torsoScaleZ = 0.88;
      headY = 0.124;
      headZ = 0.146;
      headPitch = 0.52;
    } else if (action === 'crouch' || action === 'peek') {
      bodyY = 0.102;
      headY = action === 'peek' ? 0.106 : 0.074;
      headZ = 0.170;
      bodyPitch = 0.06;
    } else if (action === 'pounce_charge') {
      bodyY = 0.098;
      bodyPitch = 0.16;
      bodyRoll = Math.sin(t * 28) * 0.13 * Math.max(0.25, pounceCharge);
      headY = 0.070;
      headPitch = -0.18;
    } else if (action === 'jump') {
      bodyY = 0.195;
      bodyPitch = -0.18;
    } else if (action === 'curtain_climb') {
      bodyY = 0.165;
      bodyPitch = -1.12;
      headPitch = 0.50;
    } else if (action === 'goblin_leap') {
      bodyY = 0.205;
      bodyPitch = -0.34;
      torsoScaleZ = 1.12;
      headY = 0.104;
      headZ = 0.184;
      headPitch = -0.22;
      ruffScale = 1.12;
    } else if (action === 'shoulder_goblin') {
      bodyY = 0.108 + Math.abs(Math.sin(t * 20)) * 0.022;
      bodyPitch = 0.38 + Math.sin(t * 24) * 0.14;
      bodyRoll = Math.sin(t * 26) * 0.22;
      headY = 0.112;
      headZ = 0.178;
      headPitch = -0.26 + Math.sin(t * 20) * 0.12;
      headYaw = Math.sin(t * 16) * 0.34;
      ruffScale = 1.14;
    } else if (action === 'goblin_vault') {
      bodyY = 0.19;
      torsoScaleZ = 0.94;
      headPitch = 0.24;
      ruffScale = 1.10;
    } else if (action === 'cat_fight') {
      bodyY = 0.165 + Math.abs(Math.sin(this.fightClock * 26)) * 0.045;
      bodyPitch = Math.sin(this.fightClock * 22) * 0.42;
      bodyRoll = Math.cos(this.fightClock * 28) * 0.55;
      torsoScaleZ = 1.04;
      headY = 0.098;
      headZ = 0.178;
      headPitch = -0.18 + Math.sin(this.fightClock * 26) * 0.18;
      headYaw = Math.sin(this.fightClock * 20) * 0.32;
      ruffScale = 1.20;
    } else if (action === 'wall_stare') {
      bodyY = 0.152;
      bodyPitch = -0.24;
      headPitch = -0.32;
    } else if (action === 'rest_chin') {
      const breath = Math.sin(t * 1.65) * 0.022;
      bodyY = 0.064;
      bodyPitch = 0.02;
      torsoScaleX = 1.05 + breath * 0.5;
      torsoScaleY = 0.88 - breath;
      torsoScaleZ = 1.02;
      headY = 0.032;
      headZ = 0.178;
      headPitch = 0.12;
    } else if (action === 'sleep_side') {
      const deepBreath = Math.sin(t * 1.15) * 0.032;
      bodyY = 0.072;
      bodyRoll = 1.48;
      torsoScaleX = 1.02 + deepBreath;
      torsoScaleY = 0.94 - deepBreath * 0.6;
      torsoScaleZ = 1.02;
      headY = 0.066;
      headZ = 0.166;
      headPitch = 0.12;
      headYaw = -0.20;
      headRoll = -0.34;
    } else if (action === 'sprawl') {
      const breath = Math.sin(t * 1.45) * 0.026;
      bodyY = 0.064;
      torsoScaleX = 1.09 + breath * 0.4;
      torsoScaleY = 0.84 - breath;
      torsoScaleZ = 1.05;
      headY = 0.034;
      headZ = 0.190;
      headPitch = 0.12;
      headRoll = 0.10;
    } else if (action === 'sleep_curl') {
      const deepBreath = Math.sin(t * 1.05) * 0.028;
      bodyY = 0.064;
      bodyRoll = 0.16;
      curlAmount = 0.94;
      torsoScaleX = 1.03 + deepBreath;
      torsoScaleY = 0.90 - deepBreath * 0.5;
      torsoScaleZ = 0.96;
      headY = 0.058;
      headZ = 0.126;
      headPitch = 0.28;
      headYaw = 0.88;
      headRoll = 0.24;
    } else if (action === 'stretch_yawn') {
      const bowProgress = Math.sin(THREE.MathUtils.clamp(this.stretchYawnClock / 1.85, 0, 1) * Math.PI);
      bodyY = 0.138 - bowProgress * 0.024;
      bodyPitch = 0.28 * bowProgress;
      torsoScaleZ = 1.0 + bowProgress * 0.10;
      headY = 0.084 - bowProgress * 0.018;
      headZ = 0.182 + bowProgress * 0.012;
      headPitch = -0.24 * bowProgress;
      ruffScale = 1.04;
    }

    if (action === 'zoomies' || isCatnip) ruffScale = 1.1;

    const moving =
      speed > 0.12 &&
      (action === 'walk' || action === 'trot' || action === 'zoomies' || action === 'crouch' || action === 'peek');
    if (moving) {
      const rate = action === 'zoomies' ? 16.5 : action === 'trot' ? 11.5 : 7.5;
      this.gaitTime += dt * rate;
      if (action === 'zoomies') {
        bodyY += Math.abs(Math.sin(this.gaitTime)) * 0.034;
        bodyPitch += Math.cos(this.gaitTime) * 0.1;
      } else {
        bodyY += Math.abs(Math.sin(this.gaitTime)) * 0.014;
      }
    } else {
      bodyY += Math.sin(t * 2.2) * 0.004;
    }

    this.bodyRig.position.y = THREE.MathUtils.damp(this.bodyRig.position.y, bodyY, 14, dt);
    if (action === 'goblin_vault') {
      const flipU = Math.min(1, this.goblinVaultClock / 0.36);
      this.bodyRig.rotation.x = -flipU * Math.PI * 2;
    } else {
      if (Math.abs(this.bodyRig.rotation.x) > Math.PI) {
        this.bodyRig.rotation.x = ((this.bodyRig.rotation.x + Math.PI) % (Math.PI * 2)) - Math.PI;
      }
      this.bodyRig.rotation.x = THREE.MathUtils.damp(this.bodyRig.rotation.x, bodyPitch, 12, dt);
    }
    this.bodyRig.rotation.z = THREE.MathUtils.damp(this.bodyRig.rotation.z, bodyRoll, 16, dt);
    this.torsoVisualGroup.scale.x = THREE.MathUtils.damp(this.torsoVisualGroup.scale.x, torsoScaleX, 12, dt);
    this.torsoVisualGroup.scale.y = THREE.MathUtils.damp(this.torsoVisualGroup.scale.y, torsoScaleY, 12, dt);
    this.torsoVisualGroup.scale.z = THREE.MathUtils.damp(this.torsoVisualGroup.scale.z, torsoScaleZ, 12, dt);
    if (this.torsoMesh.morphTargetInfluences) {
      this.torsoMesh.morphTargetInfluences[0] = THREE.MathUtils.damp(
        this.torsoMesh.morphTargetInfluences[0],
        curlAmount,
        9,
        dt,
      );
    }
    this.headGroup.position.y = THREE.MathUtils.damp(this.headGroup.position.y, headY, 12, dt);
    this.headGroup.position.z = THREE.MathUtils.damp(this.headGroup.position.z, headZ, 12, dt);
    this.headGroup.rotation.x = THREE.MathUtils.damp(this.headGroup.rotation.x, headPitch, 12, dt);
    this.headGroup.rotation.y = THREE.MathUtils.damp(this.headGroup.rotation.y, headYaw, 12, dt);
    this.headGroup.rotation.z = THREE.MathUtils.damp(this.headGroup.rotation.z, headRoll, 12, dt);
    this.ruffGroup.scale.setScalar(THREE.MathUtils.damp(this.ruffGroup.scale.x, ruffScale, 10, dt));

    this.legs.forEach((leg, idx) => {
      let targetHipX = leg.restHipX;
      let targetHipZ = 0;
      let targetLowerX = leg.restLowerX;
      let targetPawX = 0;
      let targetScale = 1;
      let targetPosX = leg.baseX;
      let targetPosY = leg.baseY;
      let targetPosZ = leg.baseZ;

      if (action === 'loaf') {
        targetScale = 0.86;
        if (leg.front) {
          targetHipX = 1.38;
          targetLowerX = -1.42;
          targetPawX = 0.10;
          targetPosX = Math.sign(leg.baseX) * 0.028;
          targetPosY = -0.024;
          targetPosZ = 0.085;
        } else {
          targetHipX = -1.34;
          targetLowerX = 1.36;
          targetPosX = Math.sign(leg.baseX) * 0.044;
          targetPosY = -0.016;
          targetPosZ = -0.095;
        }
      } else if (action === 'knead') {
        if (leg.front) {
          const kPhase = idx === 0 ? t * 5.4 : t * 5.4 + Math.PI;
          targetHipX = -0.35 + Math.sin(kPhase) * 0.42;
          targetLowerX = 0.25 + Math.max(0, Math.cos(kPhase)) * 0.42;
        } else {
          targetHipX = -1.25;
          targetLowerX = 1.25;
          targetScale = 0.84;
          targetPosY = -0.012;
        }
      } else if (action === 'groom') {
        if (leg.front && idx === 1) {
          if (isGroomEarWash) {
            const wash = Math.sin(this.groomClock * 5.4);
            targetHipX = -1.86 + wash * 0.22;
            targetLowerX = -0.96 - wash * 0.14;
            targetPawX = 0.42;
            targetHipZ = 0.08;
            targetPosX = 0.036;
            targetPosY = 0.028;
            targetPosZ = 0.102;
          } else {
            targetHipX = -1.52 + groomLickWave * 0.16;
            targetLowerX = -0.84 + groomLickWave * 0.16;
            targetPawX = 0.56;
            targetHipZ = 0.14;
            targetPosX = 0.032;
            targetPosY = 0.016;
            targetPosZ = 0.106;
          }
        } else if (leg.front) {
          targetHipX = 0.48;
          targetLowerX = 0.04;
          targetPawX = -0.08;
          targetPosY = -0.008;
          targetPosZ = 0.096;
        } else {
          targetScale = 0.94;
          targetHipX = -1.24;
          targetLowerX = 1.28;
          targetPawX = -0.04;
          targetHipZ = leg.baseX < 0 ? -0.14 : 0.14;
          targetPosY = -0.012;
          targetPosZ = -0.095;
        }
      } else if (action === 'paw_interact') {
        const pawU = THREE.MathUtils.clamp(this.pawInteractClock / 0.48, 0, 1);
        const swat = Math.sin(pawU * Math.PI * 2.4);
        if (leg.front && idx === 1) {
          targetHipX = -1.72 + swat * 0.34;
          targetLowerX = 0.22 - Math.abs(swat) * 0.18;
          targetPawX = 0.45;
          targetHipZ = 0.08;
          targetPosZ = 0.112;
        } else if (leg.front) {
          targetHipX = 0.42;
          targetLowerX = 0.08;
          targetPawX = -0.06;
        } else {
          targetHipX = -0.58;
          targetLowerX = 0.78;
        }
      } else if (action === 'scratch') {
        if (leg.front) {
          const sPhase = idx === 0 ? t * 14.0 : t * 14.0 + Math.PI;
          targetHipX = -1.1 + Math.sin(sPhase) * 0.55;
          targetLowerX = 0.45 + Math.cos(sPhase) * 0.35;
        } else {
          targetHipX = -0.55;
          targetLowerX = 0.65;
        }
      } else if (action === 'drink') {
        targetHipX = leg.front ? 0.36 : -0.32;
        targetLowerX = leg.front ? -0.36 : 0.52;
      } else if (action === 'pounce_attack') {
        if (leg.front) {
          const swatPhase = idx === 0 ? this.pounceClock * 26 : this.pounceClock * 26 + Math.PI;
          targetHipX = -1.42 + Math.sin(swatPhase) * 0.48;
          targetLowerX = 0.18 + Math.max(0, Math.cos(swatPhase)) * 0.42;
          targetHipZ = idx === 0 ? 0.14 : -0.14;
          targetPawX = 0.36;
        } else {
          targetHipX = 0.82;
          targetLowerX = 0.22;
        }
      } else if (action === 'goblin_leap') {
        if (leg.front) {
          targetHipX = -1.55;
          targetLowerX = 0.12;
          targetHipZ = idx === 0 ? 0.16 : -0.16;
          targetPawX = 0.45;
        } else {
          targetHipX = 0.95;
          targetLowerX = 0.15;
        }
      } else if (action === 'shoulder_goblin') {
        if (leg.front) {
          // Hyper-energetic alternating bap-bats while clinging to human's shoulders
          const batPhase = idx === 0 ? t * 28 : t * 28 + Math.PI;
          targetHipX = -1.35 + Math.sin(batPhase) * 0.68;
          targetLowerX = 0.38 + Math.cos(batPhase) * 0.44;
          targetHipZ = idx === 0 ? -0.22 : 0.22;
          targetPawX = 0.36;
        } else {
          // Hind legs bicycle & grip tightly around shoulders
          targetHipX = -0.82 + Math.sin(t * 20 + idx) * 0.28;
          targetLowerX = 0.96;
          targetHipZ = idx === 2 ? -0.36 : 0.36;
        }
      } else if (action === 'goblin_vault') {
        targetHipX = leg.front ? -1.15 : -0.85;
        targetLowerX = 0.95;
      } else if (action === 'cat_fight') {
        const brawlPhase = this.fightClock * 32 + idx * (Math.PI * 0.5);
        targetHipX = (leg.front ? -1.45 : 0.65) + Math.sin(brawlPhase) * 0.68;
        targetLowerX = 0.35 + Math.cos(brawlPhase) * 0.48;
        targetHipZ = idx % 2 === 0 ? 0.22 : -0.22;
        targetPawX = 0.42;
      } else if (action === 'sit_in') {
        if (leg.front) {
          targetHipX = 0.62;
          targetLowerX = 0.24;
          targetScale = 0.78;
          targetPosX = Math.sign(leg.baseX) * 0.032;
          targetPosY = -0.01;
          targetPosZ = 0.088;
        } else {
          targetHipX = -1.32;
          targetLowerX = 1.32;
          targetScale = 0.78;
          targetPosX = Math.sign(leg.baseX) * 0.034;
          targetPosY = -0.010;
        }
      } else if (action === 'jump') {
        targetHipX = leg.front ? -0.75 : 0.68;
        targetLowerX = 0.25;
      } else if (action === 'curtain_climb') {
        targetHipX = Math.sin(t * 16 + idx * 1.6) * 0.75;
        targetLowerX = -0.35;
      } else if (moving) {
        const phase = idx === 0 ? 0 : idx === 3 ? 0.3 : idx === 1 ? Math.PI : Math.PI + 0.3;
        const amp = action === 'zoomies' ? 0.76 : action === 'crouch' || action === 'peek' ? 0.34 : 0.5;
        targetHipX = leg.restHipX + Math.sin(this.gaitTime + phase) * amp;
        targetLowerX = leg.restLowerX + Math.max(0, -Math.cos(this.gaitTime + phase)) * 0.42;
      } else if (action === 'crouch' || action === 'peek' || action === 'pounce_charge') {
        targetHipX = leg.front ? -0.55 : -0.75;
        targetLowerX = leg.front ? 0.75 : 1.05;
      } else if (action === 'rest_chin') {
        if (leg.front) {
          targetHipX = -1.44;
          targetLowerX = -0.06;
          targetPawX = 1.48;
          targetPosX = Math.sign(leg.baseX) * 0.040;
          targetPosY = -0.028;
          targetPosZ = 0.104;
        } else {
          targetHipX = -1.32;
          targetLowerX = 1.34;
          targetScale = 0.88;
          targetPosX = Math.sign(leg.baseX) * 0.048;
          targetPosY = -0.018;
          targetPosZ = -0.102;
        }
      } else if (action === 'sleep_side') {
        const isUpperSide = idx === 1 || idx === 3;
        if (leg.front) {
          targetHipX = isUpperSide ? -0.74 : -0.82;
          targetLowerX = isUpperSide ? 0.88 : 0.82;
          targetPawX = 0.20;
          targetHipZ = isUpperSide ? -0.62 : -0.05;
          targetPosX = isUpperSide ? 0.036 : -0.046;
          targetPosY = isUpperSide ? -0.008 : -0.014;
        } else {
          targetHipX = isUpperSide ? -0.54 : -0.62;
          targetLowerX = isUpperSide ? 0.94 : 0.88;
          targetPawX = 0.18;
          targetHipZ = isUpperSide ? -0.54 : -0.05;
          targetPosX = isUpperSide ? 0.038 : -0.048;
          targetPosY = isUpperSide ? -0.006 : -0.012;
        }
        targetScale = 0.95;
      } else if (action === 'sprawl') {
        if (leg.front) {
          targetHipX = -1.42;
          targetLowerX = -0.08;
          targetPawX = 1.48;
          targetHipZ = idx === 0 ? -0.12 : 0.12;
          targetPosZ = 0.106;
          targetPosY = -0.028;
        } else {
          targetHipX = 1.42;
          targetLowerX = 0.08;
          targetPawX = -1.48;
          targetHipZ = idx === 2 ? -0.14 : 0.14;
          targetPosZ = -0.134;
          targetPosY = -0.026;
        }
      } else if (action === 'sleep_curl') {
        targetScale = 0.84;
        if (leg.front) {
          targetHipX = 1.32;
          targetLowerX = -1.36;
          targetPawX = 0.08;
          targetPosX = Math.sign(leg.baseX) * 0.026 + 0.020;
          targetPosY = -0.022;
          targetPosZ = 0.068;
        } else {
          targetHipX = -1.36;
          targetLowerX = 1.38;
          targetPosX = Math.sign(leg.baseX) * 0.038 + 0.015;
          targetPosY = -0.018;
          targetPosZ = -0.088;
        }
      } else if (action === 'stretch_yawn') {
        if (leg.front) {
          targetHipX = -1.08;
          targetLowerX = 0.08;
          targetPawX = 0.72;
          targetPosZ = 0.106;
          targetPosY = -0.016;
        } else {
          targetHipX = -0.26;
          targetLowerX = 0.42;
          targetPawX = -0.18;
        }
      }

      leg.hip.rotation.x = THREE.MathUtils.damp(leg.hip.rotation.x, targetHipX, 16, dt);
      leg.hip.rotation.z = THREE.MathUtils.damp(leg.hip.rotation.z, targetHipZ, 16, dt);
      leg.lower.rotation.x = THREE.MathUtils.damp(leg.lower.rotation.x, targetLowerX, 16, dt);
      leg.paw.rotation.x = THREE.MathUtils.damp(leg.paw.rotation.x, targetPawX, 16, dt);
      leg.hip.scale.x = THREE.MathUtils.damp(leg.hip.scale.x, targetScale, 14, dt);
      leg.hip.scale.y = THREE.MathUtils.damp(leg.hip.scale.y, targetScale, 14, dt);
      leg.hip.scale.z = THREE.MathUtils.damp(leg.hip.scale.z, targetScale, 14, dt);
      leg.hip.position.x = THREE.MathUtils.damp(leg.hip.position.x, targetPosX, 14, dt);
      leg.hip.position.y = THREE.MathUtils.damp(leg.hip.position.y, targetPosY, 14, dt);
      leg.hip.position.z = THREE.MathUtils.damp(leg.hip.position.z, targetPosZ, 14, dt);
    });

    const earTwitch = Math.sin(t * 3.5) * 0.04 + meowPulse * 0.14;
    const earTilt =
      action === 'cat_fight'
        ? 0.62
        : action === 'goblin_leap' || action === 'shoulder_goblin' || action === 'pounce_attack'
          ? 0.48
          : action === 'stretch_yawn'
            ? 0.18
            : sleepingEyesClosed
              ? 0.10
              : 0;
    this.earL.rotation.z = 0.34 + earTilt + earTwitch;
    this.earR.rotation.z = -0.34 - earTilt - earTwitch * 0.6;

    this.tailSegments.forEach((seg, i) => {
      let baseLift = 0.28;
      let targetY = Math.sin(t * 2.6 - i * 0.42) * 0.11;
      let segPitch = 0.10;

      if (action === 'zoomies') {
        baseLift = 0.42;
        targetY = Math.sin(t * 9.0 - i * 0.42) * 0.16;
      } else if (action === 'cat_fight') {
        baseLift = 0.85;
        targetY = Math.sin(t * 24.0 - i * 0.5) * 0.32;
      } else if (action === 'shoulder_goblin' || action === 'goblin_vault') {
        baseLift = 0.64;
        targetY = Math.sin(t * 18.0 - i * 0.48) * 0.28;
      } else if (action === 'pounce_attack' || action === 'goblin_leap' || action === 'paw_interact') {
        baseLift = action === 'paw_interact' ? 0.52 : 0.16;
        targetY = Math.sin(t * 14.0 - i * 0.35) * 0.16;
      } else if (action === 'loaf' || action === 'rest_chin') {
        baseLift = 0.01;
        segPitch = 0.015;
        targetY = i === 0 ? 0.54 : 0.22 + Math.sin(t * 1.4 - i * 0.25) * 0.025;
      } else if (action === 'sleep_curl') {
        baseLift = -0.04;
        segPitch = 0.015;
        targetY = i === 0 ? 0.62 : 0.23;
      } else if (action === 'sleep_side' || action === 'sprawl') {
        baseLift = -0.02;
        segPitch = 0.018;
        targetY = Math.sin(t * 0.9 - i * 0.20) * 0.04;
      } else if (action === 'stretch_yawn') {
        baseLift = 0.58;
        segPitch = -0.04;
        targetY = Math.sin(t * 4.0 - i * 0.28) * 0.07;
      } else if (action === 'sit_in') {
        baseLift = 0.56;
        segPitch = 0.04;
        targetY = i === 0 ? 0.64 : 0.34;
      } else if (action === 'groom') {
        baseLift = 0.04;
        segPitch = 0.03;
        targetY = i === 0 ? -0.44 : -0.18 + Math.sin(t * 2.2 - i * 0.2) * 0.02;
      } else if (action === 'pounce_charge') {
        baseLift = 0.08;
        targetY = Math.sin(t * 14.0 - i * 0.4) * 0.18;
      } else if (meowPulse > 0.1) {
        baseLift = 0.42;
      }

      const targetX = i === 0 ? baseLift : segPitch;
      seg.rotation.x = THREE.MathUtils.damp(seg.rotation.x, targetX, 10, dt);
      seg.rotation.y = THREE.MathUtils.damp(seg.rotation.y, targetY, 10, dt);
    });
  }
}
