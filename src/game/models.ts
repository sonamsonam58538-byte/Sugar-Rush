import * as THREE from 'three';
import type { ProceduralTextureSet } from './textures';
import type { PowerUpType, SkinDef } from './types';

export interface MaterialLibrary {
  waferDeck: THREE.MeshStandardMaterial;
  biscuitDeck: THREE.MeshStandardMaterial;
  candyStripe: THREE.MeshPhysicalMaterial;
  chocolateStripe: THREE.MeshStandardMaterial;
  chocolateDark: THREE.MeshStandardMaterial;
  frostingWhite: THREE.MeshStandardMaterial;
  frostingPink: THREE.MeshStandardMaterial;
  frostingMint: THREE.MeshStandardMaterial;
  caramelGold: THREE.MeshStandardMaterial;
  coinGold: THREE.MeshStandardMaterial;
  lollipopPink: THREE.MeshPhysicalMaterial;
  lollipopMint: THREE.MeshPhysicalMaterial;
  lollipopBerry: THREE.MeshPhysicalMaterial;
  licorice: THREE.MeshStandardMaterial;
  chevronWarning: THREE.MeshStandardMaterial;
  chocolateRiver: THREE.MeshPhysicalMaterial;
  frostingGround: THREE.MeshStandardMaterial;
  cloudMat: THREE.MeshStandardMaterial;
  starGem: THREE.MeshPhysicalMaterial;
  shieldBubble: THREE.MeshPhysicalMaterial;
  dispose: () => void;
}

export function createMaterialLibrary(textures: ProceduralTextureSet): MaterialLibrary {
  const waferDeck = new THREE.MeshStandardMaterial({
    map: textures.waferDeck,
    bumpMap: textures.waferBump,
    bumpScale: 0.035,
    roughness: 0.78,
    metalness: 0.02,
  });

  const biscuitDeck = new THREE.MeshStandardMaterial({
    map: textures.biscuitDeck,
    roughness: 0.82,
    metalness: 0.02,
  });

  const candyStripe = new THREE.MeshPhysicalMaterial({
    map: textures.candyStripe,
    roughness: 0.2,
    metalness: 0.05,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  });

  const chocolateStripe = new THREE.MeshStandardMaterial({
    map: textures.chocolateStripe,
    roughness: 0.42,
    metalness: 0.12,
  });

  const chocolateDark = new THREE.MeshStandardMaterial({
    color: 0x4b2416,
    roughness: 0.48,
    metalness: 0.06,
  });

  const frostingWhite = new THREE.MeshStandardMaterial({
    color: 0xfff8f4,
    roughness: 0.72,
    metalness: 0.0,
  });

  const frostingPink = new THREE.MeshStandardMaterial({
    color: 0xfb7185,
    roughness: 0.55,
    metalness: 0.02,
  });

  const frostingMint = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    roughness: 0.52,
    metalness: 0.02,
  });

  const caramelGold = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.28,
    metalness: 0.78,
  });

  const coinGold = new THREE.MeshStandardMaterial({
    color: 0xffd147,
    emissive: 0x8a5200,
    emissiveIntensity: 0.28,
    roughness: 0.18,
    metalness: 0.9,
  });

  const lollipopPink = new THREE.MeshPhysicalMaterial({
    map: textures.lollipopPink,
    roughness: 0.16,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const lollipopMint = new THREE.MeshPhysicalMaterial({
    map: textures.lollipopMint,
    roughness: 0.16,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const lollipopBerry = new THREE.MeshPhysicalMaterial({
    map: textures.lollipopBerry,
    roughness: 0.16,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const licorice = new THREE.MeshStandardMaterial({
    color: 0x261421,
    roughness: 0.35,
    metalness: 0.15,
  });

  const chevronWarning = new THREE.MeshStandardMaterial({
    map: textures.chevronWarning,
    roughness: 0.55,
    metalness: 0.05,
    emissive: 0x450a18,
    emissiveIntensity: 0.22,
  });

  const chocolateRiver = new THREE.MeshPhysicalMaterial({
    map: textures.chocolateRiver,
    roughness: 0.16,
    metalness: 0.08,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });

  const frostingGround = new THREE.MeshStandardMaterial({
    map: textures.frostingGround,
    roughness: 0.88,
    metalness: 0.0,
  });

  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xfffafa,
    roughness: 0.95,
    metalness: 0.0,
    emissive: 0xffedf4,
    emissiveIntensity: 0.15,
  });

  const starGem = new THREE.MeshPhysicalMaterial({
    color: 0xf472b6,
    emissive: 0x9d174d,
    emissiveIntensity: 0.45,
    roughness: 0.1,
    metalness: 0.45,
    clearcoat: 1.0,
  });

  const shieldBubble = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.32,
    roughness: 0.08,
    metalness: 0.1,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const all = [
    waferDeck,
    biscuitDeck,
    candyStripe,
    chocolateStripe,
    chocolateDark,
    frostingWhite,
    frostingPink,
    frostingMint,
    caramelGold,
    coinGold,
    lollipopPink,
    lollipopMint,
    lollipopBerry,
    licorice,
    chevronWarning,
    chocolateRiver,
    frostingGround,
    cloudMat,
    starGem,
    shieldBubble,
  ];

  return {
    waferDeck,
    biscuitDeck,
    candyStripe,
    chocolateStripe,
    chocolateDark,
    frostingWhite,
    frostingPink,
    frostingMint,
    caramelGold,
    coinGold,
    lollipopPink,
    lollipopMint,
    lollipopBerry,
    licorice,
    chevronWarning,
    chocolateRiver,
    frostingGround,
    cloudMat,
    starGem,
    shieldBubble,
    dispose: () => all.forEach((m) => m.dispose()),
  };
}

export interface RunnerRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  scarfSeg1: THREE.Mesh;
  scarfSeg2: THREE.Mesh;
  shieldMesh: THREE.Mesh;
  magnetRingGroup: THREE.Group;
  dashFlames: THREE.Group;
  applySkin: (skin: SkinDef) => void;
}

export function createRunnerModel(initialSkin: SkinDef, mats: MaterialLibrary): RunnerRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.95;
  root.add(bodyPivot);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: initialSkin.body,
    roughness: 0.55,
    metalness: 0.08,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: initialSkin.accent,
    roughness: 0.72,
    metalness: 0.02,
  });
  const scarfMat = new THREE.MeshStandardMaterial({
    color: initialSkin.scarf,
    roughness: 0.65,
    metalness: 0.05,
  });
  const shoeMat = new THREE.MeshPhysicalMaterial({
    color: initialSkin.shoes,
    roughness: 0.35,
    metalness: 0.1,
    clearcoat: 0.4,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: initialSkin.hair,
    roughness: 0.68,
    metalness: 0.04,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: initialSkin.skin,
    roughness: 0.62,
    metalness: 0.0,
  });

  // Torso jacket (primary silhouette)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.7, 0.36), bodyMat);
  torso.position.y = 0.25;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Cream chest stripe & belt
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.71, 0.38), accentMat);
  stripe.position.y = 0.25;
  bodyPivot.add(stripe);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.11, 0.39), mats.chocolateDark);
  belt.position.y = -0.05;
  bodyPivot.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.08), mats.caramelGold);
  buckle.position.set(0, -0.05, 0.2);
  bodyPivot.add(buckle);

  // Candy backpack / jetpack
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.24), accentMat);
  pack.position.set(0, 0.28, 0.27);
  pack.castShadow = true;
  bodyPivot.add(pack);

  const canisterGeo = new THREE.CylinderGeometry(0.085, 0.095, 0.42, 10);
  const canL = new THREE.Mesh(canisterGeo, mats.candyStripe);
  canL.position.set(-0.15, 0.27, 0.41);
  const canR = new THREE.Mesh(canisterGeo, mats.candyStripe);
  canR.position.set(0.15, 0.27, 0.41);
  bodyPivot.add(canL, canR);

  // Dash flames (toggled on during dash ability)
  const dashFlames = new THREE.Group();
  dashFlames.visible = false;
  const flameGeo = new THREE.ConeGeometry(0.12, 0.75, 10);
  flameGeo.rotateX(Math.PI / 2);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  const flameInnerMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });
  const fL = new THREE.Mesh(flameGeo, flameMat);
  fL.position.set(-0.15, 0.2, 0.72);
  const fR = new THREE.Mesh(flameGeo, flameMat);
  fR.position.set(0.15, 0.2, 0.72);
  const fC = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.95, 10).rotateX(Math.PI / 2), flameInnerMat);
  fC.position.set(0, 0.22, 0.85);
  dashFlames.add(fL, fR, fC);
  bodyPivot.add(dashFlames);

  // Head group
  const head = new THREE.Group();
  head.position.set(0, 0.78, 0);
  bodyPivot.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), skinMat);
  cranium.castShadow = true;
  head.add(cranium);

  // Hair cap + cheerful tuft
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.335, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat,
  );
  hairCap.position.y = 0.03;
  hairCap.rotation.x = 0.22;
  head.add(hairCap);

  // Goggles / racing headband facing -Z (away from camera, running forward)
  const headband = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.048, 8, 24), scarfMat);
  headband.rotation.x = Math.PI / 2;
  headband.position.y = 0.1;
  head.add(headband);

  // Rear eyes visible when camera orbits to front (hero store preview)
  const eyeGeo = new THREE.SphereGeometry(0.045, 8, 8);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1f1120 });
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.11, -0.01, -0.29);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.11, -0.01, -0.29);
  head.add(eyeL, eyeR);

  // Flowing scarf trailing behind (+Z)
  const scarfCollar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.075, 8, 20), scarfMat);
  scarfCollar.rotation.x = Math.PI / 2;
  scarfCollar.position.set(0, 0.57, 0);
  bodyPivot.add(scarfCollar);

  const scarfSeg1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.055, 0.52), scarfMat);
  scarfSeg1.position.set(0, 0.56, 0.34);
  bodyPivot.add(scarfSeg1);

  const scarfSeg2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.048, 0.44), scarfMat);
  scarfSeg2.position.set(0, 0.54, 0.72);
  bodyPivot.add(scarfSeg2);

  // Arms
  const buildArm = (side: -1 | 1): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(side * 0.42, 0.52, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.36, 6, 10), bodyMat);
    sleeve.position.y = -0.22;
    sleeve.castShadow = true;
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), accentMat);
    glove.position.y = -0.46;
    g.add(sleeve, glove);
    return g;
  };
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  bodyPivot.add(leftArm, rightArm);

  // Legs + chunky candy sneakers
  const buildLeg = (side: -1 | 1): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(side * 0.19, -0.05, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.48, 6, 10), mats.chocolateDark);
    leg.position.y = -0.34;
    leg.castShadow = true;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.12, 10), accentMat);
    cuff.position.y = -0.64;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.42), shoeMat);
    shoe.position.set(0, -0.78, -0.08);
    shoe.castShadow = true;
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.055, 0.44), accentMat);
    sole.position.set(0, -0.87, -0.08);
    g.add(leg, cuff, shoe, sole);
    return g;
  };
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  bodyPivot.add(leftLeg, rightLeg);

  // Shield bubble visual
  const shieldMesh = new THREE.Mesh(new THREE.SphereGeometry(1.22, 22, 18), mats.shieldBubble);
  shieldMesh.position.y = 1.05;
  shieldMesh.visible = false;
  shieldMesh.renderOrder = 4;
  root.add(shieldMesh);

  // Magnet orbiting rings visual
  const magnetRingGroup = new THREE.Group();
  magnetRingGroup.position.y = 1.05;
  magnetRingGroup.visible = false;
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.7 });
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.035, 8, 28), ringMat);
  r1.rotation.x = Math.PI / 2.2;
  const r2 = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.025, 8, 28), new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.55 }));
  r2.rotation.x = -Math.PI / 2.4;
  magnetRingGroup.add(r1, r2);
  root.add(magnetRingGroup);

  return {
    root,
    bodyPivot,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    scarfSeg1,
    scarfSeg2,
    shieldMesh,
    magnetRingGroup,
    dashFlames,
    applySkin: (skin: SkinDef) => {
      bodyMat.color.setHex(skin.body);
      accentMat.color.setHex(skin.accent);
      scarfMat.color.setHex(skin.scarf);
      shoeMat.color.setHex(skin.shoes);
      hairMat.color.setHex(skin.hair);
      skinMat.color.setHex(skin.skin);
    },
  };
}

export interface GuardianRig {
  root: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  body: THREE.Group;
}

export function createGuardianModel(mats: MaterialLibrary): GuardianRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 1.8;
  root.add(body);

  const cocoaBody = new THREE.Mesh(new THREE.SphereGeometry(1.42, 16, 14), mats.chocolateDark);
  cocoaBody.scale.set(1.12, 1.0, 0.95);
  cocoaBody.castShadow = true;
  body.add(cocoaBody);

  // Melted frosting cap
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(1.46, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.45),
    mats.frostingPink,
  );
  cap.position.y = 0.08;
  cap.scale.set(1.12, 1.02, 0.96);
  body.add(cap);

  // Glowing caramel eyes facing -Z toward player
  const eyeGeo = new THREE.SphereGeometry(0.22, 10, 10);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.48, 0.3, -1.18);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.48, 0.3, -1.18);
  body.add(eyeL, eyeR);

  // Giant cherry crown
  const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), new THREE.MeshPhysicalMaterial({ color: 0xe11d48, roughness: 0.14, clearcoat: 1 }));
  cherry.position.set(0, 1.65, 0);
  body.add(cherry);

  // Chunky arms
  const buildArm = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 1.55, 0.35, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 1.15, 6, 10), mats.chocolateDark);
    arm.position.set(0, -0.5, -0.45);
    arm.rotation.x = 0.85;
    arm.castShadow = true;
    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 10), mats.frostingWhite);
    fist.position.set(0, -1.0, -0.95);
    g.add(arm, fist);
    return g;
  };
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  body.add(leftArm, rightArm);

  return { root, leftArm, rightArm, body };
}

export function createLollipopTree(
  mats: MaterialLibrary,
  variant: 0 | 1 | 2,
  height = 8.5,
): THREE.Group {
  const g = new THREE.Group();
  const swirlMat = variant === 0 ? mats.lollipopPink : variant === 1 ? mats.lollipopMint : mats.lollipopBerry;
  const collarMat = variant === 1 ? mats.frostingPink : mats.frostingMint;

  // Grounded frosting mound
  const mound = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.55, 0.55, 12), mats.frostingWhite);
  mound.position.y = 0.275;
  g.add(mound);

  // Stick
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, height, 10), mats.frostingWhite);
  stick.position.y = height / 2;
  stick.castShadow = true;
  g.add(stick);

  // Collar ribbon torus
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.16, 8, 16), collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = height - 1.3;
  g.add(collar);

  // Giant swirl candy disc
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.35, 0.72, 24), swirlMat);
  disc.rotation.x = Math.PI / 2;
  disc.position.y = height + 0.9;
  disc.castShadow = true;
  g.add(disc);

  // Glossy rim ring
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.18, 10, 28), mats.frostingWhite);
  rim.position.y = height + 0.9;
  g.add(rim);

  return g;
}

export function createCandyArch(mats: MaterialLibrary, trackWidth: number): THREE.Group {
  const g = new THREE.Group();
  const half = trackWidth / 2 + 1.25;
  const colHeight = 7.4;

  // Left & right striped candy-cane columns
  [-half, half].forEach((x) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.2, 1.5), mats.chocolateDark);
    base.position.set(x, 0.6, 0);
    g.add(base);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.28, 1.68), mats.caramelGold);
    trim.position.set(x, 1.28, 0);
    g.add(trim);

    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, colHeight, 14), mats.candyStripe);
    col.position.set(x, 1.2 + colHeight / 2, 0);
    col.castShadow = true;
    g.add(col);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.76, 12, 10), mats.frostingWhite);
    cap.position.set(x, colHeight + 1.2, 0);
    g.add(cap);
  });

  // Top sweeping arch beam
  const archSpan = new THREE.Mesh(
    new THREE.TorusGeometry(half, 0.56, 12, 32, Math.PI),
    mats.candyStripe,
  );
  archSpan.position.y = colHeight + 1.2;
  g.add(archSpan);

  // Keystone golden crown star
  const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), mats.coinGold);
  crown.position.set(0, colHeight + half + 1.2, 0);
  crown.scale.set(1.1, 1.1, 0.55);
  g.add(crown);

  return g;
}

export function createMacaronTower(mats: MaterialLibrary, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const colors = [0xf472b6, 0x2dd4bf, 0xfbbf24, 0xc084fc];
  let y = 0;
  for (let i = 0; i < 4; i++) {
    const r = (4.2 - i * 0.65) * scale;
    const h = 1.65 * scale;
    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.94, r, h, 20),
      new THREE.MeshStandardMaterial({ color: colors[i], roughness: 0.62, metalness: 0.04 }),
    );
    shell.position.y = y + h * 0.5;
    g.add(shell);

    const filling = new THREE.Mesh(new THREE.TorusGeometry(r * 0.92, 0.28 * scale, 8, 22), mats.frostingWhite);
    filling.rotation.x = Math.PI / 2;
    filling.position.y = y + h * 0.5;
    g.add(filling);

    y += h * 0.92;
  }

  // Whipped cream peak
  const peak = new THREE.Mesh(new THREE.ConeGeometry(2.1 * scale, 3.4 * scale, 16), mats.frostingWhite);
  peak.position.y = y + 1.6 * scale;
  g.add(peak);

  const cherry = new THREE.Mesh(
    new THREE.SphereGeometry(0.7 * scale, 12, 10),
    new THREE.MeshPhysicalMaterial({ color: 0xe11d48, roughness: 0.14, clearcoat: 1 }),
  );
  cherry.position.y = y + 3.45 * scale;
  g.add(cherry);

  return g;
}

export function createGumdropCluster(mats: MaterialLibrary, colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.22,
    metalness: 0.02,
    clearcoat: 0.75,
  });

  const main = new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), mat);
  main.scale.set(1, 1.3, 1);
  g.add(main);

  const sub1 = new THREE.Mesh(new THREE.SphereGeometry(1.3, 8, 7, 0, Math.PI * 2, 0, Math.PI * 0.55), mats.frostingMint);
  sub1.position.set(1.8, 0, 0.8);
  sub1.scale.set(1, 1.15, 1);
  g.add(sub1);

  const sub2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), mats.caramelGold);
  sub2.position.set(-1.7, 0.75, -0.5);
  sub2.scale.set(0.7, 1.25, 0.7);
  g.add(sub2);

  return g;
}

export function createCloudCluster(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(1, 10, 8);
  const parts: Array<[number, number, number, number]> = [
    [0, 0, 0, 2.8],
    [-2.4, -0.4, 0.3, 2.1],
    [2.5, -0.3, -0.2, 2.25],
    [0.8, 1.1, 0.2, 1.9],
    [-1.1, 0.8, -0.3, 1.65],
  ];
  for (const [x, y, z, s] of parts) {
    const m = new THREE.Mesh(geo, mats.cloudMat);
    m.position.set(x, y, z);
    m.scale.set(s * 1.2, s * 0.75, s * 0.9);
    g.add(m);
  }
  return g;
}

export function createCoinMesh(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.14, 18), mats.coinGold);
  disc.rotation.x = Math.PI / 2;
  g.add(disc);
  const inner = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), mats.frostingWhite);
  inner.scale.set(1, 1, 0.45);
  g.add(inner);
  return g;
}

export function createStarGem(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const a = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), mats.starGem);
  const b = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), mats.coinGold);
  b.rotation.z = Math.PI / 4;
  b.rotation.y = Math.PI / 4;
  g.add(a, b);
  return g;
}

const POWERUP_COLORS: Record<PowerUpType, { core: number; ring: number }> = {
  magnet: { core: 0xf43f5e, ring: 0xfecdd3 },
  shield: { core: 0x38bdf8, ring: 0xbae6fd },
  dash: { core: 0xf59e0b, ring: 0xfef08a },
  multiplier: { core: 0xa855f7, ring: 0xf5d0fe },
  spring: { core: 0x10b981, ring: 0xa7f3d0 },
};

export function createPowerUpOrb(type: PowerUpType): THREE.Group {
  const g = new THREE.Group();
  const palette = POWERUP_COLORS[type];
  const coreMat = new THREE.MeshPhysicalMaterial({
    color: palette.core,
    emissive: palette.core,
    emissiveIntensity: 0.42,
    roughness: 0.14,
    metalness: 0.3,
    clearcoat: 1,
  });
  const ringMat = new THREE.MeshBasicMaterial({ color: palette.ring });

  const core = new THREE.Mesh(
    type === 'dash'
      ? new THREE.OctahedronGeometry(0.62, 0)
      : type === 'shield'
        ? new THREE.IcosahedronGeometry(0.58, 0)
        : type === 'multiplier'
          ? new THREE.DodecahedronGeometry(0.56, 0)
          : type === 'spring'
            ? new THREE.ConeGeometry(0.52, 0.95, 10)
            : new THREE.TorusGeometry(0.42, 0.16, 10, 20),
    coreMat,
  );
  g.add(core);

  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.055, 8, 28), ringMat);
  g.add(halo);
  return g;
}

export type ObstacleKind = 'hurdle' | 'arch' | 'wall' | 'roller';

export function createObstacleMesh(kind: ObstacleKind, mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();

  if (kind === 'hurdle') {
    // Low striped jump hurdle
    const postGeo = new THREE.CylinderGeometry(0.14, 0.16, 1.38, 10);
    const pL = new THREE.Mesh(postGeo, mats.chocolateDark);
    pL.position.set(-1.12, 0.69, 0);
    pL.castShadow = true;
    const pR = new THREE.Mesh(postGeo, mats.chocolateDark);
    pR.position.set(1.12, 0.69, 0);
    pR.castShadow = true;

    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.62, 0.42), mats.candyStripe);
    bar.position.y = 0.85;
    bar.castShadow = true;

    const topTrim = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 0.48), mats.frostingWhite);
    topTrim.position.y = 1.24;
    g.add(pL, pR, bar, topTrim);
  } else if (kind === 'arch') {
    // High overhead licorice barrier (slide under!)
    const pillarGeo = new THREE.BoxGeometry(0.32, 3.1, 0.42);
    const pL = new THREE.Mesh(pillarGeo, mats.licorice);
    pL.position.set(-1.24, 1.55, 0);
    pL.castShadow = true;
    const pR = new THREE.Mesh(pillarGeo, mats.licorice);
    pR.position.set(1.24, 1.55, 0);
    pR.castShadow = true;

    const sign = new THREE.Mesh(new THREE.BoxGeometry(2.75, 1.45, 0.46), mats.chevronWarning);
    sign.position.y = 2.08;
    sign.castShadow = true;

    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.24, 0.6), mats.chocolateDark);
    roof.position.y = 2.9;

    const lowerLip = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 0.52), mats.caramelGold);
    lowerLip.position.y = 1.32;
    g.add(pL, pR, sign, roof, lowerLip);
  } else if (kind === 'wall') {
    // Full-height giant chocolate truffle / jawbreaker wall (switch lanes!)
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.48, 3.15, 1.55), mats.chocolateStripe);
    base.position.y = 1.575;
    base.castShadow = true;
    const icing = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.34, 1.66), mats.frostingWhite);
    icing.position.y = 3.12;
    const jewel = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), mats.lollipopPink);
    jewel.position.set(0, 1.9, 0.8);
    g.add(base, icing, jewel);
  } else {
    // Rolling peppermint wheel
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.9, 22), mats.lollipopMint);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.y = 1.15;
    wheel.castShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.14, 8, 22), mats.frostingPink);
    rim.rotation.y = Math.PI / 2;
    rim.position.y = 1.15;
    g.add(wheel, rim);
  }

  return g;
}
