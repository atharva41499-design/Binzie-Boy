import * as THREE from 'three';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  anisotropy = 4,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function finalizeBumpTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  anisotropy = 4,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export interface ApartmentTextures {
  porcelainTile: THREE.CanvasTexture;
  porcelainBump: THREE.CanvasTexture;
  porcelainRoughness: THREE.CanvasTexture;
  plasterBump: THREE.CanvasTexture;
  balconyTile: THREE.CanvasTexture;
  bathroomTile: THREE.CanvasTexture;
  subwayTile: THREE.CanvasTexture;
  blackMosaicTile: THREE.CanvasTexture;
  tealPlaster: THREE.CanvasTexture;
  walnutWood: THREE.CanvasTexture;
  walnutBump: THREE.CanvasTexture;
  mustardFabric: THREE.CanvasTexture;
  fabricBump: THREE.CanvasTexture;
  burgundyLeather: THREE.CanvasTexture;
  wavyRug: THREE.CanvasTexture;
  brickArt: THREE.CanvasTexture;
  orangeStripedCurtain: THREE.CanvasTexture;
  blackGoldCurtain: THREE.CanvasTexture;
  terracottaPot: THREE.CanvasTexture;
  cardboardBox: THREE.CanvasTexture;
  laptopScreen: THREE.CanvasTexture;
  studyScreen: THREE.CanvasTexture;
  tvScreenMusic: THREE.CanvasTexture;
  tvScreenCatTv: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  tabbyFur: THREE.CanvasTexture;
  brownieFaceFur: THREE.CanvasTexture;
  ruffFur: THREE.CanvasTexture;
  limbFur: THREE.CanvasTexture;
  furBump: THREE.CanvasTexture;
  furAlphaTuft: THREE.CanvasTexture;
  brownieEye: THREE.CanvasTexture;
  glowHalo: THREE.CanvasTexture;
  cityWindowGrid: THREE.CanvasTexture;
  corridorTile: THREE.CanvasTexture;
  courtyardPavers: THREE.CanvasTexture;
  paversBump: THREE.CanvasTexture;
  streetAsphalt: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  corrugatedMetalBump: THREE.CanvasTexture;
  societySignboard: THREE.CanvasTexture;
  tapriBanner: THREE.CanvasTexture;
  mailboxPlates: THREE.CanvasTexture;
  mhPlateSedan: THREE.CanvasTexture;
  mhPlateScooter: THREE.CanvasTexture;
  nightSky: THREE.CanvasTexture;
  pigeonPlumage: THREE.CanvasTexture;
  pomFur: THREE.CanvasTexture;
  calicoFur: THREE.CanvasTexture;
  dispose: () => void;
}

export function createApartmentTextures(maxAnisotropy: number): ApartmentTextures {
  const aniso = Math.min(8, maxAnisotropy || 4);

  // 1. Glossy cream porcelain floor tiles with realistic warm Calacatta marble veining & beveled grout
  const [tileC, tileCtx] = makeCanvas(512, 512);
  const tileGrad = tileCtx.createLinearGradient(0, 0, 512, 512);
  tileGrad.addColorStop(0, '#f1ebe0');
  tileGrad.addColorStop(0.5, '#eae3d6');
  tileGrad.addColorStop(1, '#eee8dc');
  tileCtx.fillStyle = tileGrad;
  tileCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 65; i++) {
    const warmVein = i % 3 === 0;
    tileCtx.strokeStyle = warmVein
      ? `rgba(182, 152, 118, ${0.12 + Math.random() * 0.14})`
      : `rgba(170, 162, 150, ${0.14 + Math.random() * 0.16})`;
    tileCtx.lineWidth = 0.8 + Math.random() * 2.1;
    tileCtx.beginPath();
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    tileCtx.moveTo(x, y);
    tileCtx.bezierCurveTo(
      x + 38 + Math.random() * 22,
      y - 26 + Math.random() * 14,
      x + 88,
      y + 24 + Math.random() * 18,
      x + 150,
      y + (Math.random() - 0.5) * 28,
    );
    tileCtx.stroke();
  }
  // Subtle micro-bevel highlight + crisp grout joint
  tileCtx.strokeStyle = 'rgba(255, 252, 246, 0.5)';
  tileCtx.lineWidth = 4;
  tileCtx.strokeRect(4, 4, 504, 504);
  tileCtx.strokeStyle = 'rgba(150, 140, 126, 0.65)';
  tileCtx.lineWidth = 3.5;
  tileCtx.strokeRect(1.5, 1.5, 509, 509);
  const porcelainTile = finalizeColorTexture(tileC, 8, 8, aniso);

  // 2. Balcony dark slate/charcoal stone tile
  const [balC, balCtx] = makeCanvas(256, 256);
  balCtx.fillStyle = '#40362e';
  balCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 240; i++) {
    balCtx.fillStyle = Math.random() > 0.5 ? 'rgba(255,245,230,0.045)' : 'rgba(15,10,8,0.08)';
    balCtx.fillRect(Math.random() * 256, Math.random() * 256, 7, 5);
  }
  balCtx.strokeStyle = '#29221d';
  balCtx.lineWidth = 4;
  balCtx.strokeRect(2, 2, 252, 252);
  const balconyTile = finalizeColorTexture(balC, 4, 4, aniso);

  // 3. Bathroom beige marble tile with horizontal bevel grooves
  const [bathC, bathCtx] = makeCanvas(512, 512);
  bathCtx.fillStyle = '#d8cab7';
  bathCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) {
    bathCtx.strokeStyle = 'rgba(155, 136, 114, 0.25)';
    bathCtx.lineWidth = 1.6;
    bathCtx.beginPath();
    const y = Math.random() * 512;
    bathCtx.moveTo(0, y);
    bathCtx.bezierCurveTo(170, y + (Math.random() - 0.5) * 40, 340, y + (Math.random() - 0.5) * 40, 512, y);
    bathCtx.stroke();
  }
  bathCtx.strokeStyle = 'rgba(116, 102, 86, 0.5)';
  bathCtx.lineWidth = 3;
  for (let row = 0; row < 4; row++) {
    bathCtx.beginPath();
    bathCtx.moveTo(0, row * 128);
    bathCtx.lineTo(512, row * 128);
    bathCtx.stroke();
  }
  bathCtx.strokeRect(1.5, 1.5, 509, 509);
  const bathroomTile = finalizeColorTexture(bathC, 3, 3, aniso);

  // 4. White horizontal subway/grooved wall tile (kitchen backsplash & hallway vanity wall)
  const [subC, subCtx] = makeCanvas(256, 256);
  subCtx.fillStyle = '#f2eee6';
  subCtx.fillRect(0, 0, 256, 256);
  subCtx.strokeStyle = 'rgba(180, 173, 162, 0.65)';
  subCtx.lineWidth = 2;
  for (let y = 0; y < 256; y += 32) {
    subCtx.beginPath();
    subCtx.moveTo(0, y);
    subCtx.lineTo(256, y);
    subCtx.stroke();
    const offset = ((y / 32) % 2) * 64;
    for (let x = offset; x < 256; x += 128) {
      subCtx.beginPath();
      subCtx.moveTo(x, y);
      subCtx.lineTo(x, y + 32);
      subCtx.stroke();
    }
  }
  const subwayTile = finalizeColorTexture(subC, 3, 3, aniso);

  // 5. Black geometric diamond mosaic accent tile (kitchen corner)
  const [mosC, mosCtx] = makeCanvas(256, 256);
  mosCtx.fillStyle = '#1b1d22';
  mosCtx.fillRect(0, 0, 256, 256);
  mosCtx.strokeStyle = '#3a3f4a';
  mosCtx.lineWidth = 2;
  for (let i = -256; i < 512; i += 32) {
    mosCtx.beginPath();
    mosCtx.moveTo(i, 0);
    mosCtx.lineTo(i + 256, 256);
    mosCtx.stroke();
    mosCtx.beginPath();
    mosCtx.moveTo(i + 256, 0);
    mosCtx.lineTo(i, 256);
    mosCtx.stroke();
  }
  const blackMosaicTile = finalizeColorTexture(mosC, 2, 2, aniso);

  // 6. Deep ocean-teal matte living room feature wall
  const [tealC, tealCtx] = makeCanvas(256, 256);
  tealCtx.fillStyle = '#0c3d4e';
  tealCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    tealCtx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.035)';
    tealCtx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const tealPlaster = finalizeColorTexture(tealC, 2, 2, aniso);

  // 7. Rich dark walnut wood grain with warm cathedral figure & knots
  const [walC, walCtx] = makeCanvas(256, 256);
  const walG = walCtx.createLinearGradient(0, 0, 256, 0);
  walG.addColorStop(0, '#362115');
  walG.addColorStop(0.5, '#432a1c');
  walG.addColorStop(1, '#342014');
  walCtx.fillStyle = walG;
  walCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    walCtx.fillStyle = y % 4 === 0 ? 'rgba(16, 9, 5, 0.36)' : 'rgba(96, 62, 38, 0.22)';
    walCtx.fillRect(0, y, 256, 1.5);
  }
  for (let i = 0; i < 24; i++) {
    walCtx.strokeStyle = i % 2 === 0 ? 'rgba(18, 9, 4, 0.28)' : 'rgba(112, 74, 46, 0.18)';
    walCtx.lineWidth = 1.4;
    walCtx.beginPath();
    const y = Math.random() * 256;
    walCtx.moveTo(0, y);
    walCtx.bezierCurveTo(85, y + 10, 170, y - 10, 256, y);
    walCtx.stroke();
  }
  for (let k = 0; k < 2; k++) {
    walCtx.strokeStyle = 'rgba(18, 9, 4, 0.32)';
    walCtx.lineWidth = 1.2;
    walCtx.beginPath();
    walCtx.ellipse(70 + k * 116, 64 + k * 124, 18, 6, 0.08, 0, Math.PI * 2);
    walCtx.stroke();
  }
  const walnutWood = finalizeColorTexture(walC, 1, 1, aniso);

  // 8. Textured mustard-ochre sofa upholstery
  const [musC, musCtx] = makeCanvas(256, 256);
  musCtx.fillStyle = '#a87624';
  musCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 3) {
    musCtx.fillStyle = i % 6 === 0 ? 'rgba(65, 42, 8, 0.11)' : 'rgba(235, 195, 110, 0.06)';
    musCtx.fillRect(i, 0, 1, 256);
    musCtx.fillRect(0, i, 256, 1);
  }
  const mustardFabric = finalizeColorTexture(musC, 4, 4, aniso);

  // 9. Rich burgundy leather beanbag
  const [burC, burCtx] = makeCanvas(256, 256);
  burCtx.fillStyle = '#531924';
  burCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 550; i++) {
    burCtx.fillStyle = Math.random() > 0.5 ? 'rgba(255, 220, 225, 0.035)' : 'rgba(20, 4, 8, 0.06)';
    burCtx.fillRect(Math.random() * 256, Math.random() * 256, 5, 3);
  }
  const burgundyLeather = finalizeColorTexture(burC, 2, 2, aniso);

  // 10. High-res wavy brown, taupe & cream shag rug
  const [rugC, rugCtx] = makeCanvas(512, 256);
  rugCtx.fillStyle = '#d4c6b3';
  rugCtx.fillRect(0, 0, 512, 256);
  const rugColors = ['#664836', '#9d836c', '#3d291e', '#c6b39b', '#7b5944'];
  rugColors.forEach((col, idx) => {
    rugCtx.fillStyle = col;
    rugCtx.beginPath();
    rugCtx.moveTo(0, 28 + idx * 46);
    for (let x = 0; x <= 512; x += 24) {
      rugCtx.lineTo(x, 28 + idx * 46 + Math.sin(x * 0.018 + idx * 1.1) * 20);
    }
    rugCtx.lineTo(512, 256);
    rugCtx.lineTo(0, 256);
    rugCtx.closePath();
    rugCtx.fill();
  });
  for (let i = 0; i < 2400; i++) {
    rugCtx.fillStyle = Math.random() > 0.5 ? 'rgba(255,248,235,0.08)' : 'rgba(30,18,10,0.08)';
    rugCtx.fillRect(Math.random() * 512, Math.random() * 256, 2, 2);
  }
  const wavyRug = finalizeColorTexture(rugC, 1, 1, aniso);

  // 11. Rustic brick/stone triptych art with mortar shadow relief
  const [brC, brCtx] = makeCanvas(512, 512);
  brCtx.fillStyle = '#3c2b21';
  brCtx.fillRect(0, 0, 512, 512);
  const brickTones = ['#87614b', '#563c2d', '#9b775d', '#6d4e3c', '#7c5944'];
  for (let row = 0; row < 10; row++) {
    const offset = (row % 2) * 52;
    for (let col = -1; col < 6; col++) {
      const bx = col * 104 + offset + 4;
      const by = row * 51 + 4;
      brCtx.fillStyle = brickTones[(row * 5 + col + 7) % brickTones.length];
      brCtx.fillRect(bx, by, 96, 43);
      brCtx.fillStyle = 'rgba(255,240,220,0.08)';
      brCtx.fillRect(bx, by, 96, 5);
      brCtx.fillStyle = 'rgba(0,0,0,0.22)';
      brCtx.fillRect(bx, by + 37, 96, 6);
    }
  }
  const brickArt = finalizeColorTexture(brC, 1, 1, aniso);

  // 12. Orange-and-maroon striped kitchen curtain
  const [orC, orCtx] = makeCanvas(256, 256);
  for (let x = 0; x < 256; x += 32) {
    orCtx.fillStyle = '#cb5419';
    orCtx.fillRect(x, 0, 20, 256);
    orCtx.fillStyle = '#731e14';
    orCtx.fillRect(x + 20, 0, 12, 256);
  }
  const orangeStripedCurtain = finalizeColorTexture(orC, 3, 1, aniso);

  // 13. Black curtain with gold leaf branches
  const [bkC, bkCtx] = makeCanvas(256, 256);
  bkCtx.fillStyle = '#11141a';
  bkCtx.fillRect(0, 0, 256, 256);
  bkCtx.strokeStyle = 'rgba(205, 166, 88, 0.52)';
  bkCtx.lineWidth = 2.2;
  for (let i = 0; i < 8; i++) {
    const x = 16 + i * 32;
    bkCtx.beginPath();
    bkCtx.moveTo(x, 256);
    bkCtx.bezierCurveTo(x - 14, 180, x + 16, 90, x - 4, 0);
    bkCtx.stroke();
  }
  const blackGoldCurtain = finalizeColorTexture(bkC, 2, 1, aniso);

  // 14. Terracotta matka/handi with painted ethnic band
  const [terC, terCtx] = makeCanvas(256, 256);
  terCtx.fillStyle = '#97452c';
  terCtx.fillRect(0, 0, 256, 256);
  terCtx.fillStyle = '#251410';
  terCtx.fillRect(0, 110, 256, 10);
  terCtx.fillRect(0, 140, 256, 8);
  terCtx.fillStyle = '#e8d7c1';
  for (let x = 8; x < 256; x += 28) {
    terCtx.beginPath();
    terCtx.arc(x, 129, 4, 0, Math.PI * 2);
    terCtx.fill();
  }
  const terracottaPot = finalizeColorTexture(terC, 1, 1, aniso);

  // 15. Brownie's warm golden-ginger & honey-apricot longhair coat (Reference B)
  const [furC, furCtx] = makeCanvas(512, 512);
  const grad = furCtx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#b8641d'); // warm ginger-orange dorsal spine
  grad.addColorStop(0.34, '#d98230'); // classic vibrant orange-ginger upper flanks
  grad.addColorStop(0.70, '#eba454'); // soft golden-apricot lower flanks
  grad.addColorStop(1, '#f7cb88'); // plush honey-apricot underbelly
  furCtx.fillStyle = grad;
  furCtx.fillRect(0, 0, 512, 512);

  // Classic warm marmalade tabby stripes sweeping smoothly across flanks & haunches
  for (let x = 18; x < 512; x += 38) {
    furCtx.strokeStyle = 'rgba(148, 68, 14, 0.24)';
    furCtx.lineWidth = 16;
    furCtx.lineCap = 'round';
    furCtx.beginPath();
    furCtx.moveTo(x, 8);
    furCtx.bezierCurveTo(x - 16, 136, x + 16, 260, x - 5, 395);
    furCtx.stroke();
  }

  // Dense feathery longhair strands in warm ginger, apricot & sunlit honey
  for (let i = 0; i < 8800; i++) {
    const r = Math.random();
    furCtx.strokeStyle =
      r > 0.60
        ? 'rgba(252, 206, 140, 0.38)'
        : r > 0.26
          ? 'rgba(222, 130, 52, 0.30)'
          : 'rgba(156, 76, 18, 0.22)';
    furCtx.lineWidth = 1.5;
    const fx = Math.random() * 512;
    const fy = Math.random() * 512;
    const len = 18 + Math.random() * 20;
    furCtx.beginPath();
    furCtx.moveTo(fx, fy);
    furCtx.quadraticCurveTo(fx + (Math.random() - 0.5) * 9, fy + len * 0.5, fx + (Math.random() - 0.5) * 7, fy + len);
    furCtx.stroke();
  }
  const tabbyFur = finalizeColorTexture(furC, 1, 1, aniso);

  // 16. Brownie's cute golden-ginger Persian face fur with soft forehead 'M' & cheek stripes (Reference B)
  const [faceC, faceCtx] = makeCanvas(256, 256);
  const fGrad = faceCtx.createRadialGradient(128, 144, 16, 128, 128, 134);
  fGrad.addColorStop(0, '#f9d59c'); // soft creamy-apricot snout & whisker pads
  fGrad.addColorStop(0.54, '#e49442'); // warm golden-ginger cheeks & brow
  fGrad.addColorStop(1, '#c26a22'); // warm ginger-orange outer crown
  faceCtx.fillStyle = fGrad;
  faceCtx.fillRect(0, 0, 256, 256);

  // Soft ginger tabby forehead 'M' markings + gentle cheek stripes
  faceCtx.strokeStyle = 'rgba(132, 58, 14, 0.38)';
  faceCtx.lineWidth = 4.4;
  faceCtx.lineCap = 'round';
  for (const offset of [-24, -9, 9, 24]) {
    faceCtx.beginPath();
    faceCtx.moveTo(128 + offset * 0.55, 88);
    faceCtx.quadraticCurveTo(128 + offset * 0.92, 62, 128 + offset * 1.25, 36);
    faceCtx.stroke();
  }
  for (const side of [-1, 1]) {
    faceCtx.beginPath();
    faceCtx.moveTo(128 + side * 34, 128);
    faceCtx.quadraticCurveTo(128 + side * 66, 136, 128 + side * 92, 152);
    faceCtx.stroke();
  }
  for (let i = 0; i < 3400; i++) {
    faceCtx.strokeStyle = Math.random() > 0.45 ? 'rgba(252, 212, 148, 0.32)' : 'rgba(164, 82, 22, 0.22)';
    faceCtx.lineWidth = 1.2;
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    faceCtx.beginPath();
    faceCtx.moveTo(x, y);
    faceCtx.lineTo(x + (x - 128) * 0.08, y + 12);
    faceCtx.stroke();
  }
  const brownieFaceFur = finalizeColorTexture(faceC, 1, 1, aniso);

  // 16b. Soft Fluffy Honey-Apricot Chest Ruff Texture (Reference B)
  const [ruffC, ruffCtx] = makeCanvas(256, 256);
  const ruffG = ruffCtx.createLinearGradient(0, 0, 0, 256);
  ruffG.addColorStop(0, '#fae0b0'); // sunlit honey-cream inner ruff curls
  ruffG.addColorStop(0.52, '#ebb268'); // soft golden-apricot mid-ruff
  ruffG.addColorStop(1, '#d18334'); // warm ginger lower fluff
  ruffCtx.fillStyle = ruffG;
  ruffCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ruffCtx.strokeStyle =
      Math.random() > 0.42 ? 'rgba(255, 232, 185, 0.48)' : 'rgba(186, 100, 32, 0.26)';
    ruffCtx.lineWidth = 2.0;
    ruffCtx.beginPath();
    ruffCtx.moveTo(x, y);
    ruffCtx.bezierCurveTo(x - 7, y + 8, x + 7, y + 16, x - 2, y + 26);
    ruffCtx.stroke();
  }
  const ruffFur = finalizeColorTexture(ruffC, 1, 1, aniso);

  // 16c. Warm Apricot-Ginger Limb Coat Texture (matches Reference B plush leg shading)
  const [limbC, limbCtx] = makeCanvas(256, 256);
  const limbG = limbCtx.createLinearGradient(0, 0, 0, 256);
  limbG.addColorStop(0.0, '#d98032');
  limbG.addColorStop(0.48, '#ebb268');
  limbG.addColorStop(1.0, '#f4c586');
  limbCtx.fillStyle = limbG;
  limbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    limbCtx.strokeStyle =
      Math.random() > 0.44 ? 'rgba(255, 232, 185, 0.36)' : 'rgba(176, 90, 26, 0.22)';
    limbCtx.lineWidth = 1.4;
    limbCtx.beginPath();
    limbCtx.moveTo(x, y);
    limbCtx.quadraticCurveTo(x + (Math.random() - 0.5) * 5, y + 8, x + (Math.random() - 0.5) * 4, y + 16);
    limbCtx.stroke();
  }
  const limbFur = finalizeColorTexture(limbC, 1, 1, aniso);

  // 16d. Long-Hair Fur Strand Bump Map (NoColorSpace, Reference B plush relief)
  const [fBumpC, fBumpCtx] = makeCanvas(256, 256);
  fBumpCtx.fillStyle = '#808080';
  fBumpCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    fBumpCtx.strokeStyle = Math.random() > 0.5 ? '#c8c8c8' : '#404040';
    fBumpCtx.lineWidth = 1.6;
    fBumpCtx.beginPath();
    fBumpCtx.moveTo(x, y);
    fBumpCtx.quadraticCurveTo(x + (Math.random() - 0.5) * 6, y + 9, x + (Math.random() - 0.5) * 5, y + 18);
    fBumpCtx.stroke();
  }
  const furBump = finalizeBumpTexture(fBumpC, 1, 1, aniso);

  // 17. Feathered Long-Hair Fur Tuft Alpha Mask (for cheek ruffs, pantaloons & bottle-brush tail)
  const [tuftC, tuftCtx] = makeCanvas(128, 128);
  tuftCtx.clearRect(0, 0, 128, 128);
  const strandCount = 26;
  for (let i = 0; i < strandCount; i++) {
    const u = i / (strandCount - 1);
    const sx = 24 + u * 80;
    const tipY = 82 + Math.sin(u * Math.PI) * 42 + (Math.random() - 0.5) * 14;
    const spread = (u - 0.5) * 34;
    const gradS = tuftCtx.createLinearGradient(sx, 8, sx + spread, tipY);
    gradS.addColorStop(0, 'rgba(255,255,255,0.95)');
    gradS.addColorStop(0.65, 'rgba(255,255,255,0.85)');
    gradS.addColorStop(1, 'rgba(255,255,255,0)');
    tuftCtx.strokeStyle = gradS;
    tuftCtx.lineWidth = 5.5 + Math.random() * 3.5;
    tuftCtx.lineCap = 'round';
    tuftCtx.beginPath();
    tuftCtx.moveTo(sx, 10);
    tuftCtx.quadraticCurveTo(sx + spread * 0.45, tipY * 0.52, sx + spread, tipY);
    tuftCtx.stroke();
  }
  const furAlphaTuft = new THREE.CanvasTexture(tuftC);
  furAlphaTuft.wrapS = THREE.ClampToEdgeWrapping;
  furAlphaTuft.wrapT = THREE.ClampToEdgeWrapping;
  furAlphaTuft.anisotropy = aniso;
  furAlphaTuft.needsUpdate = true;

  // 18. Luminous warm honey-amber Persian cat eye iris texture (centered radial)
  const [eyeC, eyeCtx] = makeCanvas(128, 128);
  eyeCtx.fillStyle = '#18110c';
  eyeCtx.fillRect(0, 0, 128, 128);
  const irisG = eyeCtx.createRadialGradient(64, 64, 14, 64, 64, 58);
  irisG.addColorStop(0, '#f4b53a');
  irisG.addColorStop(0.55, '#c47716');
  irisG.addColorStop(0.88, '#4a2e08');
  irisG.addColorStop(1, '#140b05');
  eyeCtx.fillStyle = irisG;
  eyeCtx.beginPath();
  eyeCtx.arc(64, 64, 58, 0, Math.PI * 2);
  eyeCtx.fill();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    eyeCtx.strokeStyle = 'rgba(255, 224, 140, 0.25)';
    eyeCtx.lineWidth = 1.4;
    eyeCtx.beginPath();
    eyeCtx.moveTo(64 + Math.cos(a) * 20, 64 + Math.sin(a) * 20);
    eyeCtx.lineTo(64 + Math.cos(a) * 52, 64 + Math.sin(a) * 52);
    eyeCtx.stroke();
  }
  const brownieEye = finalizeColorTexture(eyeC, 1, 1, aniso);
  brownieEye.wrapS = THREE.ClampToEdgeWrapping;
  brownieEye.wrapT = THREE.ClampToEdgeWrapping;

  // 19. Soft radial warm glow sprite/floor pool texture
  const [glowC, glowCtx] = makeCanvas(128, 128);
  const glowG = glowCtx.createRadialGradient(64, 64, 4, 64, 64, 64);
  glowG.addColorStop(0, 'rgba(255, 225, 165, 0.85)');
  glowG.addColorStop(0.45, 'rgba(255, 190, 110, 0.32)');
  glowG.addColorStop(1, 'rgba(255, 180, 90, 0)');
  glowCtx.fillStyle = glowG;
  glowCtx.fillRect(0, 0, 128, 128);
  const glowHalo = finalizeColorTexture(glowC, 1, 1, aniso);
  glowHalo.wrapS = THREE.ClampToEdgeWrapping;
  glowHalo.wrapT = THREE.ClampToEdgeWrapping;

  // 20. Nighttime city building lit architectural facade grid (varied apartment interiors + mullions)
  const [cityC, cityCtx] = makeCanvas(256, 512);
  const cityGrad = cityCtx.createLinearGradient(0, 0, 0, 512);
  cityGrad.addColorStop(0, '#131d33');
  cityGrad.addColorStop(0.6, '#0d1424');
  cityGrad.addColorStop(1, '#080c16');
  cityCtx.fillStyle = cityGrad;
  cityCtx.fillRect(0, 0, 256, 512);
  for (let y = 14; y < 498; y += 26) {
    // Concrete floor slab ledge & shadow strip
    cityCtx.fillStyle = 'rgba(36, 46, 68, 0.78)';
    cityCtx.fillRect(0, y + 16, 256, 3);
    cityCtx.fillStyle = 'rgba(6, 8, 14, 0.65)';
    cityCtx.fillRect(0, y + 19, 256, 2);
    for (let x = 12; x < 242; x += 28) {
      const r = Math.random();
      if (r > 0.40) {
        const tint =
          r > 0.87
            ? 'rgba(155, 218, 255, 0.76)'
            : r > 0.68
              ? 'rgba(255, 218, 146, 0.92)'
              : r > 0.52
                ? 'rgba(248, 172, 82, 0.74)'
                : 'rgba(255, 198, 132, 0.42)';
        cityCtx.fillStyle = tint;
        cityCtx.fillRect(x, y, 18, 14);
        // Curtain half-draw silhouette or balcony rail bar
        if (r > 0.56 && r < 0.78) {
          cityCtx.fillStyle = 'rgba(18, 22, 32, 0.45)';
          cityCtx.fillRect(x, y, 6, 14);
        }
        // Subtle window mullion bar
        cityCtx.fillStyle = 'rgba(10, 14, 24, 0.52)';
        cityCtx.fillRect(x + 8, y, 2, 14);
      } else {
        cityCtx.fillStyle = 'rgba(20, 28, 44, 0.94)';
        cityCtx.fillRect(x, y, 18, 14);
      }
    }
  }
  const cityWindowGrid = finalizeColorTexture(cityC, 1, 2, aniso);

  // 20b. Procedural Mumbai Twilight & Starry Midnight Sky Dome with horizon city haze & moonlit clouds
  const [skyC, skyCtx] = makeCanvas(512, 256);
  const nightSkyG = skyCtx.createLinearGradient(0, 0, 0, 256);
  nightSkyG.addColorStop(0.0, '#050814');
  nightSkyG.addColorStop(0.28, '#0e142a');
  nightSkyG.addColorStop(0.44, '#241e3a');
  nightSkyG.addColorStop(0.52, '#492c34');
  nightSkyG.addColorStop(0.57, '#5a352c');
  nightSkyG.addColorStop(0.65, '#1f161b');
  nightSkyG.addColorStop(1.0, '#0b0807');
  skyCtx.fillStyle = nightSkyG;
  skyCtx.fillRect(0, 0, 512, 256);
  // Subtle wispy twilight clouds along upper sky
  for (let c = 0; c < 14; c++) {
    const cx = (c * 43) % 512;
    const cy = 68 + (c % 5) * 14;
    const cGrad = skyCtx.createRadialGradient(cx, cy, 4, cx, cy, 52);
    cGrad.addColorStop(0, 'rgba(115, 92, 130, 0.14)');
    cGrad.addColorStop(1, 'rgba(30, 24, 48, 0)');
    skyCtx.fillStyle = cGrad;
    skyCtx.fillRect(cx - 56, cy - 18, 112, 36);
  }
  for (let i = 0; i < 210; i++) {
    const sx = Math.random() * 512;
    const sy = Math.random() * 116;
    const alpha = 0.22 + Math.random() * 0.72;
    const size = Math.random() > 0.85 ? 2.0 : 1.1;
    skyCtx.fillStyle = Math.random() > 0.78 ? `rgba(255, 232, 195, ${alpha})` : `rgba(218, 234, 255, ${alpha})`;
    skyCtx.fillRect(sx, sy, size, size);
  }
  const nightSky = finalizeColorTexture(skyC, 1, 1, aniso);
  nightSky.wrapS = THREE.RepeatWrapping;
  nightSky.wrapT = THREE.ClampToEdgeWrapping;

  // 20c. Procedural Rock Pigeon Plumage Texture (feather scallops + subtle wing-bar tone)
  const [pgC, pgCtx] = makeCanvas(256, 256);
  const pgGrad = pgCtx.createLinearGradient(0, 0, 0, 256);
  pgGrad.addColorStop(0.0, '#8d99a8');
  pgGrad.addColorStop(0.55, '#768292');
  pgGrad.addColorStop(1.0, '#5a6574');
  pgCtx.fillStyle = pgGrad;
  pgCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 20; row++) {
    const py = row * 13;
    for (let col = 0; col < 16; col++) {
      const px = col * 16 + (row % 2) * 8;
      pgCtx.fillStyle = (row + col) % 3 === 0 ? 'rgba(175, 188, 205, 0.22)' : 'rgba(62, 72, 86, 0.20)';
      pgCtx.beginPath();
      pgCtx.arc(px, py, 7.5, 0, Math.PI);
      pgCtx.fill();
    }
  }
  pgCtx.fillStyle = 'rgba(34, 40, 50, 0.55)';
  pgCtx.fillRect(0, 148, 256, 14);
  pgCtx.fillRect(0, 174, 256, 11);
  const pigeonPlumage = finalizeColorTexture(pgC, 1, 1, aniso);

  // 20d. Procedural Pomeranian Double-Coat Fur Texture (Sheru)
  const [pmC, pmCtx] = makeCanvas(256, 256);
  const pmGrad = pmCtx.createLinearGradient(0, 0, 0, 256);
  pmGrad.addColorStop(0.0, '#fff7e8');
  pmGrad.addColorStop(0.55, '#f6e3c2');
  pmGrad.addColorStop(1.0, '#e5c697');
  pmCtx.fillStyle = pmGrad;
  pmCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const fx = Math.random() * 256;
    const fy = Math.random() * 256;
    const len = 10 + Math.random() * 14;
    pmCtx.strokeStyle =
      Math.random() > 0.45 ? 'rgba(255, 252, 244, 0.34)' : 'rgba(216, 178, 128, 0.24)';
    pmCtx.lineWidth = 1.2 + Math.random() * 1.4;
    pmCtx.beginPath();
    pmCtx.moveTo(fx, fy);
    pmCtx.lineTo(fx + (Math.random() - 0.5) * 4, fy + len);
    pmCtx.stroke();
  }
  const pomFur = finalizeColorTexture(pmC, 1, 1, aniso);

  // 20e. Procedural Silky Cream Calico Coat Texture (Lulza)
  const [lcC, lcCtx] = makeCanvas(256, 256);
  lcCtx.fillStyle = '#f8f0e4';
  lcCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 520; i++) {
    const fx = Math.random() * 256;
    const fy = Math.random() * 256;
    const len = 8 + Math.random() * 12;
    lcCtx.strokeStyle =
      Math.random() > 0.4 ? 'rgba(255, 252, 247, 0.32)' : 'rgba(222, 206, 186, 0.22)';
    lcCtx.lineWidth = 1 + Math.random() * 1.1;
    lcCtx.beginPath();
    lcCtx.moveTo(fx, fy);
    lcCtx.lineTo(fx + (Math.random() - 0.5) * 3, fy + len);
    lcCtx.stroke();
  }
  const calicoFur = finalizeColorTexture(lcC, 1, 1, aniso);

  // 21. Porcelain Tile Grout Bump Map & Specular Roughness Map (glossy marble faces + matte grout)
  const [pbC, pbCtx] = makeCanvas(256, 256);
  pbCtx.fillStyle = '#ebebeb';
  pbCtx.fillRect(0, 0, 256, 256);
  pbCtx.strokeStyle = '#323232';
  pbCtx.lineWidth = 4;
  pbCtx.strokeRect(2, 2, 252, 252);
  const porcelainBump = finalizeBumpTexture(pbC, 8, 8, aniso);

  const [prC, prCtx] = makeCanvas(256, 256);
  prCtx.fillStyle = '#202020';
  prCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 45; i++) {
    prCtx.fillStyle = 'rgba(65, 65, 65, 0.14)';
    prCtx.fillRect(Math.random() * 240, Math.random() * 240, 24, 14);
  }
  prCtx.strokeStyle = '#dcdcdc';
  prCtx.lineWidth = 5;
  prCtx.strokeRect(2, 2, 252, 252);
  const porcelainRoughness = finalizeBumpTexture(prC, 8, 8, aniso);

  // 21b. Interior Plaster Micro-Trowel Wall Bump Map
  const [plBC, plBCtx] = makeCanvas(256, 256);
  plBCtx.fillStyle = '#808080';
  plBCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    plBCtx.fillStyle = Math.random() > 0.5 ? '#969696' : '#6c6c6c';
    plBCtx.fillRect(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 5, 2 + Math.random() * 3);
  }
  const plasterBump = finalizeBumpTexture(plBC, 4, 4, aniso);

  // 22. Walnut Wood Grain Bump Map
  const [wbC, wbCtx] = makeCanvas(256, 256);
  wbCtx.fillStyle = '#a0a0a0';
  wbCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    wbCtx.fillStyle = y % 6 === 0 ? '#555555' : '#d0d0d0';
    wbCtx.fillRect(0, y, 256, 2);
  }
  const walnutBump = finalizeBumpTexture(wbC, 1, 1, aniso);

  // 23. Woven Sofa Fabric Bump Map
  const [fbC, fbCtx] = makeCanvas(128, 128);
  fbCtx.fillStyle = '#888888';
  fbCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 4) {
    fbCtx.fillStyle = i % 8 === 0 ? '#c8c8c8' : '#585858';
    fbCtx.fillRect(i, 0, 2, 128);
    fbCtx.fillRect(0, i, 128, 2);
  }
  const fabricBump = finalizeBumpTexture(fbC, 6, 6, aniso);

  // 24. Corrugated Cardboard Delivery Box Texture (Brownie's Stealth Tank!)
  const [boxC, boxCtx] = makeCanvas(256, 256);
  boxCtx.fillStyle = '#b48758';
  boxCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    boxCtx.fillStyle = y % 8 === 0 ? 'rgba(85,54,28,0.12)' : 'rgba(235,205,165,0.08)';
    boxCtx.fillRect(0, y, 256, 2);
  }
  boxCtx.fillStyle = 'rgba(218,196,158,0.55)';
  boxCtx.fillRect(108, 0, 40, 256); // packing tape strip
  boxCtx.strokeStyle = '#332418';
  boxCtx.lineWidth = 3;
  boxCtx.beginPath();
  boxCtx.moveTo(42, 185);
  boxCtx.quadraticCurveTo(128, 224, 214, 182);
  boxCtx.stroke();
  const cardboardBox = finalizeColorTexture(boxC, 1, 1, aniso);

  // 25. Glowing Sofa Laptop Screen (Code + Chat Window)
  const [lapC, lapCtx] = makeCanvas(256, 160);
  lapCtx.fillStyle = '#111827';
  lapCtx.fillRect(0, 0, 256, 160);
  lapCtx.fillStyle = '#1f2937';
  lapCtx.fillRect(0, 0, 256, 18);
  lapCtx.fillStyle = '#ef4444';
  lapCtx.fillRect(8, 6, 6, 6);
  lapCtx.fillStyle = '#f59e0b';
  lapCtx.fillRect(18, 6, 6, 6);
  lapCtx.fillStyle = '#10b981';
  lapCtx.fillRect(28, 6, 6, 6);
  const codeCols = ['#60a5fa', '#fbbf24', '#34d399', '#c084fc', '#e5e7eb'];
  for (let row = 0; row < 12; row++) {
    lapCtx.fillStyle = codeCols[row % codeCols.length];
    lapCtx.fillRect(18 + ((row * 13) % 24), 28 + row * 10, 48 + ((row * 37) % 130), 5);
  }
  const laptopScreen = finalizeColorTexture(lapC, 1, 1, aniso);

  // 26. Study Dual Monitor Screen
  const [stC, stCtx] = makeCanvas(256, 160);
  stCtx.fillStyle = '#0c1524';
  stCtx.fillRect(0, 0, 256, 160);
  stCtx.fillStyle = '#16243d';
  stCtx.fillRect(10, 12, 70, 136);
  stCtx.fillRect(88, 12, 158, 92);
  stCtx.fillStyle = '#0f1c30';
  stCtx.fillRect(88, 110, 158, 38);
  for (let i = 0; i < 8; i++) {
    stCtx.fillStyle = i % 2 === 0 ? '#38bdf8' : '#a7f3d0';
    stCtx.fillRect(98, 22 + i * 9, 40 + ((i * 29) % 95), 4);
  }
  const studyScreen = finalizeColorTexture(stC, 1, 1, aniso);

  // 27. Living Room TV Idle Screen (Warm Lo-Fi Sunset Album Visual)
  const [tvMC, tvMCtx] = makeCanvas(512, 288);
  const tvG = tvMCtx.createLinearGradient(0, 0, 512, 288);
  tvG.addColorStop(0, '#1e162b');
  tvG.addColorStop(0.55, '#592836');
  tvG.addColorStop(1, '#c96f38');
  tvMCtx.fillStyle = tvG;
  tvMCtx.fillRect(0, 0, 512, 288);
  tvMCtx.fillStyle = '#ffd27d';
  tvMCtx.beginPath();
  tvMCtx.arc(256, 148, 56, 0, Math.PI * 2);
  tvMCtx.fill();
  tvMCtx.fillStyle = 'rgba(255,255,255,0.85)';
  tvMCtx.font = 'bold 22px sans-serif';
  tvMCtx.fillText('EVENING LO-FI · APT 4B', 132, 252);
  const tvScreenMusic = finalizeColorTexture(tvMC, 1, 1, aniso);

  // 28. Living Room Cat TV Channel (Birbs & Fish!)
  const [tvCC, tvCCtx] = makeCanvas(512, 288);
  const skyG = tvCCtx.createLinearGradient(0, 0, 0, 288);
  skyG.addColorStop(0, '#5ec4f2');
  skyG.addColorStop(0.65, '#a8e4ff');
  skyG.addColorStop(0.66, '#488c3a');
  skyG.addColorStop(1, '#2c6122');
  tvCCtx.fillStyle = skyG;
  tvCCtx.fillRect(0, 0, 512, 288);
  // Stylized bright birbs + seed tray for Brownie to ekekek at
  for (const [bx, by, col] of [
    [155, 118, '#f59e0b'],
    [270, 142, '#ef4444'],
    [372, 108, '#3b82f6'],
  ] as Array<[number, number, string]>) {
    tvCCtx.fillStyle = col;
    tvCCtx.beginPath();
    tvCCtx.ellipse(bx, by, 24, 16, -0.2, 0, Math.PI * 2);
    tvCCtx.fill();
    tvCCtx.beginPath();
    tvCCtx.arc(bx + 18, by - 12, 11, 0, Math.PI * 2);
    tvCCtx.fill();
    tvCCtx.fillStyle = '#fde047';
    tvCCtx.beginPath();
    tvCCtx.moveTo(bx + 28, by - 14);
    tvCCtx.lineTo(bx + 38, by - 10);
    tvCCtx.lineTo(bx + 28, by - 6);
    tvCCtx.fill();
  }
  tvCCtx.fillStyle = '#18181b';
  tvCCtx.fillRect(20, 20, 152, 34);
  tvCCtx.fillStyle = '#fde047';
  tvCCtx.font = 'bold 18px sans-serif';
  tvCCtx.fillText('CAT TV · BIRBS', 32, 43);
  const tvScreenCatTv = finalizeColorTexture(tvCC, 1, 1, aniso);

  // 29. Soft Grounding Contact Shadow Disc
  const [shC, shCtx] = makeCanvas(128, 128);
  const shG = shCtx.createRadialGradient(64, 64, 8, 64, 64, 62);
  shG.addColorStop(0, 'rgba(8, 10, 14, 0.56)');
  shG.addColorStop(0.55, 'rgba(8, 10, 14, 0.24)');
  shG.addColorStop(1, 'rgba(8, 10, 14, 0)');
  shCtx.fillStyle = shG;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = finalizeColorTexture(shC, 1, 1, aniso);
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  // 30. Luxury Corridor Checkered Granite Tile (warm cream & dark charcoal with speckled grain & brass inlay)
  const [corC, corCtx] = makeCanvas(256, 256);
  corCtx.fillStyle = '#d7ccbc';
  corCtx.fillRect(0, 0, 128, 128);
  corCtx.fillRect(128, 128, 128, 128);
  corCtx.fillStyle = '#2d2a29';
  corCtx.fillRect(128, 0, 128, 128);
  corCtx.fillRect(0, 128, 128, 128);
  for (let i = 0; i < 240; i++) {
    corCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
    corCtx.fillRect(Math.random() * 252, Math.random() * 252, 4, 3);
  }
  corCtx.strokeStyle = 'rgba(202, 162, 102, 0.7)';
  corCtx.lineWidth = 3;
  corCtx.strokeRect(1.5, 1.5, 253, 253);
  corCtx.beginPath();
  corCtx.moveTo(128, 0);
  corCtx.lineTo(128, 256);
  corCtx.moveTo(0, 128);
  corCtx.lineTo(256, 128);
  corCtx.stroke();
  const corridorTile = finalizeColorTexture(corC, 5, 5, aniso);

  // 31. Interlocking Indian Courtyard Pavers + Height Bump Map
  const [pavC, pavCtx] = makeCanvas(512, 512);
  const [pavBC, pavBCtx] = makeCanvas(512, 512);
  pavCtx.fillStyle = '#504943';
  pavCtx.fillRect(0, 0, 512, 512);
  pavBCtx.fillStyle = '#282828';
  pavBCtx.fillRect(0, 0, 512, 512);
  const paverPalette = ['#8c634f', '#9a715c', '#6e6862', '#7e5947', '#a38068'];
  const pw = 64;
  const ph = 42;
  for (let row = 0; row < 13; row++) {
    const xOff = (row % 2) * (pw * 0.5);
    for (let col = -1; col < 9; col++) {
      const px = col * pw + xOff;
      const py = row * ph;
      const tone = paverPalette[Math.abs(row * 7 + col * 3) % paverPalette.length];
      pavCtx.fillStyle = tone;
      pavCtx.fillRect(px + 3, py + 3, pw - 6, ph - 6);
      pavCtx.fillStyle = 'rgba(255,245,230,0.08)';
      pavCtx.fillRect(px + 3, py + 3, pw - 6, 4);
      pavCtx.fillStyle = 'rgba(0,0,0,0.16)';
      pavCtx.fillRect(px + 3, py + ph - 7, pw - 6, 4);

      pavBCtx.fillStyle = '#d4d4d4';
      pavBCtx.fillRect(px + 3, py + 3, pw - 6, ph - 6);
    }
  }
  for (let i = 0; i < 2400; i++) {
    const sx = Math.random() * 512;
    const sy = Math.random() * 512;
    pavCtx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(20,15,12,0.07)';
    pavCtx.fillRect(sx, sy, 2, 2);
  }
  const courtyardPavers = finalizeColorTexture(pavC, 4, 4, aniso);
  const paversBump = finalizeBumpTexture(pavBC, 4, 4, aniso);

  // 32. Weathered Indian Street Asphalt + Aggregate Bump Map
  const [aspC, aspCtx] = makeCanvas(512, 512);
  const [aspBC, aspBCtx] = makeCanvas(512, 512);
  aspCtx.fillStyle = '#1b1d22';
  aspCtx.fillRect(0, 0, 512, 512);
  aspBCtx.fillStyle = '#787878';
  aspBCtx.fillRect(0, 0, 512, 512);
  // Subtle dark tar patches & worn tyre tracks
  aspCtx.fillStyle = 'rgba(12, 13, 17, 0.42)';
  aspCtx.fillRect(72, 0, 74, 512);
  aspCtx.fillRect(366, 0, 74, 512);
  aspCtx.fillStyle = 'rgba(42, 44, 50, 0.35)';
  aspCtx.beginPath();
  aspCtx.ellipse(190, 210, 62, 34, 0.25, 0, Math.PI * 2);
  aspCtx.fill();
  for (let i = 0; i < 6000; i++) {
    const ax = Math.random() * 512;
    const ay = Math.random() * 512;
    const bright = Math.random() > 0.5;
    aspCtx.fillStyle = bright ? 'rgba(130, 135, 145, 0.14)' : 'rgba(8, 9, 12, 0.22)';
    aspCtx.fillRect(ax, ay, 2, 2);
    aspBCtx.fillStyle = bright ? '#c2c2c2' : '#3a3a3a';
    aspBCtx.fillRect(ax, ay, 2, 2);
  }
  // Hairline tarmac cracks
  aspCtx.strokeStyle = 'rgba(6, 7, 9, 0.68)';
  aspCtx.lineWidth = 1.6;
  for (let c = 0; c < 4; c++) {
    let cx = 60 + c * 115;
    let cy = (c * 130) % 512;
    aspCtx.beginPath();
    aspCtx.moveTo(cx, cy);
    for (let s = 0; s < 6; s++) {
      cx += (Math.random() - 0.5) * 44;
      cy += 38;
      aspCtx.lineTo(cx, cy);
    }
    aspCtx.stroke();
  }
  const streetAsphalt = finalizeColorTexture(aspC, 3, 16, aniso);
  const asphaltBump = finalizeBumpTexture(aspBC, 3, 16, aniso);

  // 33. Sinusoidal Corrugated Tin Roof Bump Map
  const [corrugC, corrugCtx] = makeCanvas(256, 64);
  for (let x = 0; x < 256; x++) {
    const v = Math.round(128 + 115 * Math.sin((x / 256) * Math.PI * 16));
    corrugCtx.fillStyle = `rgb(${v},${v},${v})`;
    corrugCtx.fillRect(x, 0, 1, 64);
  }
  const corrugatedMetalBump = finalizeBumpTexture(corrugC, 3, 1, aniso);

  // 34. Society Noticeboard & Entrance Header Texture
  const [notC, notCtx] = makeCanvas(512, 320);
  notCtx.fillStyle = '#1d3a2f';
  notCtx.fillRect(0, 0, 512, 320);
  notCtx.fillStyle = '#d4aa4d';
  notCtx.fillRect(0, 0, 512, 58);
  notCtx.fillStyle = '#18241e';
  notCtx.font = 'bold 26px sans-serif';
  notCtx.fillText('GULMOHAR RESIDENCY · WING B', 42, 38);
  // Pinned society notices
  const cards: Array<[number, number, number, number, string, string]> = [
    [26, 78, 140, 102, '#f8f2e4', 'WATER TANK CLEANING'],
    [186, 78, 140, 102, '#fef08a', 'NO STRAY FEEDING? NO!'],
    [346, 78, 140, 102, '#e0f2fe', 'LIFT SERVICE SAT 11AM'],
    [26, 198, 212, 98, '#f8f2e4', 'EMERGENCY: WATCHMAN 9820'],
    [258, 198, 228, 98, '#fde68a', 'BEWARE: ORANGE CAT 4B'],
  ];
  for (const [cx, cy, cw, ch, col, txt] of cards) {
    notCtx.fillStyle = col;
    notCtx.fillRect(cx, cy, cw, ch);
    notCtx.fillStyle = '#b91c1c';
    notCtx.beginPath();
    notCtx.arc(cx + cw * 0.5, cy + 10, 5, 0, Math.PI * 2);
    notCtx.fill();
    notCtx.fillStyle = '#1e293b';
    notCtx.font = 'bold 12px sans-serif';
    notCtx.fillText(txt, cx + 10, cy + 36);
    notCtx.fillStyle = 'rgba(30,41,59,0.45)';
    notCtx.fillRect(cx + 10, cy + 50, cw - 24, 4);
    notCtx.fillRect(cx + 10, cy + 62, cw - 38, 4);
    notCtx.fillRect(cx + 10, cy + 74, cw - 30, 4);
  }
  const societySignboard = finalizeColorTexture(notC, 1, 1, aniso);
  societySignboard.wrapS = THREE.ClampToEdgeWrapping;
  societySignboard.wrapT = THREE.ClampToEdgeWrapping;

  // 35. Painted Raju Chai Tapri Signboard
  const [tapC, tapCtx] = makeCanvas(512, 160);
  tapCtx.fillStyle = '#0f5c6e';
  tapCtx.fillRect(0, 0, 512, 160);
  tapCtx.strokeStyle = '#fbbf24';
  tapCtx.lineWidth = 8;
  tapCtx.strokeRect(8, 8, 496, 144);
  tapCtx.fillStyle = '#fef3c7';
  tapCtx.font = 'bold 42px sans-serif';
  tapCtx.fillText('RAJU CHAI TAPRI', 72, 72);
  tapCtx.fillStyle = '#fbbf24';
  tapCtx.font = 'bold 21px sans-serif';
  tapCtx.fillText('MASALA CHAI  ·  BUN MASKA  ·  KULHAD', 46, 118);
  const tapriBanner = finalizeColorTexture(tapC, 1, 1, aniso);
  tapriBanner.wrapS = THREE.ClampToEdgeWrapping;
  tapriBanner.wrapT = THREE.ClampToEdgeWrapping;

  // 36. Numbered Brass Mailboxes (401 - 404)
  const [mbC, mbCtx] = makeCanvas(512, 256);
  mbCtx.fillStyle = '#8b6a2b';
  mbCtx.fillRect(0, 0, 512, 256);
  const flats = ['401', '402', '403', '404'];
  for (let i = 0; i < 4; i++) {
    const mx = 10 + i * 124;
    mbCtx.fillStyle = '#c9a148';
    mbCtx.fillRect(mx, 14, 116, 228);
    mbCtx.strokeStyle = '#4a3511';
    mbCtx.lineWidth = 4;
    mbCtx.strokeRect(mx, 14, 116, 228);
    // Mail slot
    mbCtx.fillStyle = '#1f1608';
    mbCtx.fillRect(mx + 18, 40, 80, 14);
    // Brass plate
    mbCtx.fillStyle = '#1f2937';
    mbCtx.fillRect(mx + 24, 96, 68, 42);
    mbCtx.fillStyle = '#fde68a';
    mbCtx.font = 'bold 26px sans-serif';
    mbCtx.fillText(flats[i], mx + 34, 126);
    // Keyhole
    mbCtx.fillStyle = '#2e2414';
    mbCtx.beginPath();
    mbCtx.arc(mx + 96, 184, 7, 0, Math.PI * 2);
    mbCtx.fill();
  }
  const mailboxPlates = finalizeColorTexture(mbC, 1, 1, aniso);
  mailboxPlates.wrapS = THREE.ClampToEdgeWrapping;
  mailboxPlates.wrapT = THREE.ClampToEdgeWrapping;

  // 37. Vehicle MH Number Plates
  const makePlate = (text: string, bg: string) => {
    const [pc, pctx] = makeCanvas(256, 64);
    pctx.fillStyle = bg;
    pctx.fillRect(0, 0, 256, 64);
    pctx.strokeStyle = '#111827';
    pctx.lineWidth = 5;
    pctx.strokeRect(3, 3, 250, 58);
    pctx.fillStyle = '#1d4ed8';
    pctx.fillRect(6, 6, 22, 52);
    pctx.fillStyle = '#0f172a';
    pctx.font = 'bold 28px monospace';
    pctx.fillText(text, 34, 42);
    const t = finalizeColorTexture(pc, 1, 1, aniso);
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  };
  const mhPlateSedan = makePlate('MH 02 DN 4817', '#f8fafc');
  const mhPlateScooter = makePlate('MH 02 BH 1994', '#f8fafc');

  return {
    porcelainTile,
    porcelainBump,
    porcelainRoughness,
    plasterBump,
    balconyTile,
    bathroomTile,
    subwayTile,
    blackMosaicTile,
    tealPlaster,
    walnutWood,
    walnutBump,
    mustardFabric,
    fabricBump,
    burgundyLeather,
    wavyRug,
    brickArt,
    orangeStripedCurtain,
    blackGoldCurtain,
    terracottaPot,
    cardboardBox,
    laptopScreen,
    studyScreen,
    tvScreenMusic,
    tvScreenCatTv,
    contactShadow,
    tabbyFur,
    brownieFaceFur,
    ruffFur,
    limbFur,
    furBump,
    furAlphaTuft,
    brownieEye,
    glowHalo,
    cityWindowGrid,
    corridorTile,
    courtyardPavers,
    paversBump,
    streetAsphalt,
    asphaltBump,
    corrugatedMetalBump,
    societySignboard,
    tapriBanner,
    mailboxPlates,
    mhPlateSedan,
    mhPlateScooter,
    nightSky,
    pigeonPlumage,
    pomFur,
    calicoFur,
    dispose: () => {
      porcelainTile.dispose();
      porcelainBump.dispose();
      porcelainRoughness.dispose();
      plasterBump.dispose();
      balconyTile.dispose();
      bathroomTile.dispose();
      subwayTile.dispose();
      blackMosaicTile.dispose();
      tealPlaster.dispose();
      walnutWood.dispose();
      walnutBump.dispose();
      mustardFabric.dispose();
      fabricBump.dispose();
      burgundyLeather.dispose();
      wavyRug.dispose();
      brickArt.dispose();
      orangeStripedCurtain.dispose();
      blackGoldCurtain.dispose();
      terracottaPot.dispose();
      cardboardBox.dispose();
      laptopScreen.dispose();
      studyScreen.dispose();
      tvScreenMusic.dispose();
      tvScreenCatTv.dispose();
      contactShadow.dispose();
      tabbyFur.dispose();
      brownieFaceFur.dispose();
      ruffFur.dispose();
      limbFur.dispose();
      furBump.dispose();
      furAlphaTuft.dispose();
      brownieEye.dispose();
      glowHalo.dispose();
      cityWindowGrid.dispose();
      nightSky.dispose();
      pigeonPlumage.dispose();
      pomFur.dispose();
      calicoFur.dispose();
      corridorTile.dispose();
      courtyardPavers.dispose();
      paversBump.dispose();
      streetAsphalt.dispose();
      asphaltBump.dispose();
      corrugatedMetalBump.dispose();
      societySignboard.dispose();
      tapriBanner.dispose();
      mailboxPlates.dispose();
      mhPlateSedan.dispose();
      mhPlateScooter.dispose();
    },
  };
}
