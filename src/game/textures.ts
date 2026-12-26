import * as THREE from 'three';

export interface ProceduralTextureSet {
  waferDeck: THREE.CanvasTexture;
  waferBump: THREE.CanvasTexture;
  biscuitDeck: THREE.CanvasTexture;
  candyStripe: THREE.CanvasTexture;
  chocolateStripe: THREE.CanvasTexture;
  lollipopPink: THREE.CanvasTexture;
  lollipopMint: THREE.CanvasTexture;
  lollipopBerry: THREE.CanvasTexture;
  chocolateRiver: THREE.CanvasTexture;
  frostingGround: THREE.CanvasTexture;
  chevronWarning: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  skyDome: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor = true,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function makeWaferDeck(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Warm biscuit base
  ctx.fillStyle = '#f2c894';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle baked wafer grid
  const step = 32;
  for (let y = 0; y < 512; y += step) {
    for (let x = 0; x < 512; x += step) {
      const shade = ((x / step + y / step) % 2 === 0) ? '#e8b97e' : '#f6d1a2';
      ctx.fillStyle = shade;
      ctx.fillRect(x + 3, y + 3, step - 6, step - 6);
      ctx.strokeStyle = 'rgba(154, 91, 42, 0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, step - 2, step - 2);
    }
  }

  // Cream-pink lane divider stripes running vertically (track Z)
  const drawLaneRail = (cx: number) => {
    ctx.fillStyle = 'rgba(255, 248, 240, 0.85)';
    ctx.fillRect(cx - 10, 0, 20, 512);
    for (let y = 0; y < 512; y += 64) {
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(cx - 6, y + 10, 12, 34);
    }
  };
  drawLaneRail(170);
  drawLaneRail(342);

  // Sugar frosting side strips
  ctx.fillStyle = '#fff5f7';
  ctx.fillRect(0, 0, 24, 512);
  ctx.fillRect(488, 0, 24, 512);
  ctx.fillStyle = '#fb7185';
  for (let y = 0; y < 512; y += 48) {
    ctx.fillRect(0, y, 10, 24);
    ctx.fillRect(502, y + 24, 10, 24);
  }

  return c;
}

function makeWaferBump(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#707070';
  ctx.fillRect(0, 0, 256, 256);
  const step = 16;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      ctx.fillStyle = '#dcdcdc';
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
    }
  }
  return c;
}

function makeBiscuitDeck(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d98c46';
  ctx.fillRect(0, 0, 256, 256);

  // Golden caramel border & pinhole dimples
  ctx.strokeStyle = '#a05a20';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 246);

  ctx.fillStyle = '#b46928';
  for (let y = 32; y < 256; y += 48) {
    for (let x = 32; x < 256; x += 48) {
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return c;
}

function makeStripes(colorA: string, colorB: string, stripeCount = 6): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = colorA;
  ctx.fillRect(0, 0, 256, 256);

  ctx.save();
  ctx.translate(128, 128);
  ctx.rotate(Math.PI / 4);
  const w = 512 / (stripeCount * 2);
  ctx.fillStyle = colorB;
  for (let i = -stripeCount * 2; i < stripeCount * 2; i++) {
    ctx.fillRect(i * w * 2, -260, w, 520);
  }
  ctx.restore();
  return c;
}

function makeLollipopSwirl(colorA: string, colorB: string, accent: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const cx = 256;
  const cy = 256;

  ctx.fillStyle = colorA;
  ctx.fillRect(0, 0, 512, 512);

  // Pinwheel spiral arms
  const arms = 6;
  for (let a = 0; a < arms; a++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((a / arms) * Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let t = 0; t <= 1; t += 0.04) {
      const r = t * 290;
      const ang = t * 3.4;
      ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
    }
    for (let t = 1; t >= 0; t -= 0.04) {
      const r = t * 290;
      const ang = t * 3.4 + 0.54;
      ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
    }
    ctx.closePath();
    ctx.fillStyle = a % 2 === 0 ? colorB : accent;
    ctx.fill();
    ctx.restore();
  }

  // Gloss center dot
  ctx.beginPath();
  ctx.arc(cx, cy, 22, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  return c;
}

function makeChocolateRiver(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, '#4c2618');
  grad.addColorStop(0.5, '#6e3820');
  grad.addColorStop(1, '#4c2618');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Creamy swirl ripples
  ctx.strokeStyle = 'rgba(245, 200, 150, 0.24)';
  ctx.lineWidth = 10;
  for (let i = 0; i < 12; i++) {
    const y0 = i * 44;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 16) {
      const y = y0 + Math.sin((x / 512) * Math.PI * 4 + i * 0.9) * 14;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  return c;
}

function makeFrostingGround(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fce7f3';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle pastel speckles like sugar sprinkles
  const colors = ['#f9a8d4', '#6ee7b7', '#fde68a', '#bae6fd', '#ffffff'];
  for (let i = 0; i < 180; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    ctx.fillStyle = colors[i % colors.length];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((i * 0.7) % Math.PI);
    ctx.fillRect(-5, -2, 10, 4);
    ctx.restore();
  }
  return c;
}

function makeChevronWarning(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#f43f5e';
  for (let x = -64; x < 320; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 32, 0);
    ctx.lineTo(x + 64, 128);
    ctx.lineTo(x + 32, 128);
    ctx.closePath();
    ctx.fill();
  }
  return c;
}

function makeContactShadow(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0, 'rgba(35, 16, 28, 0.55)');
  grad.addColorStop(0.55, 'rgba(35, 16, 28, 0.22)');
  grad.addColorStop(1, 'rgba(35, 16, 28, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return c;
}

function makeSkyDome(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, '#4f9be8'); // Crisp bright sky zenith
  g.addColorStop(0.32, '#8ed2f7');
  g.addColorStop(0.54, '#ffd7e4'); // Cotton-candy horizon blush
  g.addColorStop(0.66, '#ffe5b8'); // Warm apricot sunlit band
  g.addColorStop(1.0, '#f5c0d5');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle glowing sun disc on horizon
  const sun = ctx.createRadialGradient(256, 285, 8, 256, 285, 110);
  sun.addColorStop(0, 'rgba(255, 251, 224, 0.95)');
  sun.addColorStop(0.35, 'rgba(255, 232, 179, 0.45)');
  sun.addColorStop(1, 'rgba(255, 232, 179, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, 512, 512);

  return c;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const aniso = Math.max(1, maxAnisotropy);
  const waferDeck = finalizeTexture(makeWaferDeck(), aniso, true, 1, 2);
  const waferBump = finalizeTexture(makeWaferBump(), aniso, false, 2, 4);
  const biscuitDeck = finalizeTexture(makeBiscuitDeck(), aniso, true, 1, 2);
  const candyStripe = finalizeTexture(makeStripes('#fff7f7', '#f43f5e', 5), aniso, true, 1, 1);
  const chocolateStripe = finalizeTexture(makeStripes('#4a2515', '#fbbf24', 5), aniso, true, 1, 1);
  const lollipopPink = finalizeTexture(makeLollipopSwirl('#fff1f2', '#f43f5e', '#fda4af'), aniso, true, 1, 1);
  const lollipopMint = finalizeTexture(makeLollipopSwirl('#f0fdfa', '#14b8a6', '#5eead4'), aniso, true, 1, 1);
  const lollipopBerry = finalizeTexture(makeLollipopSwirl('#fefce8', '#a855f7', '#f472b6'), aniso, true, 1, 1);
  const chocolateRiver = finalizeTexture(makeChocolateRiver(), aniso, true, 4, 10);
  const frostingGround = finalizeTexture(makeFrostingGround(), aniso, true, 6, 6);
  const chevronWarning = finalizeTexture(makeChevronWarning(), aniso, true, 1, 1);

  const contactShadow = new THREE.CanvasTexture(makeContactShadow());
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  contactShadow.needsUpdate = true;

  const skyDome = new THREE.CanvasTexture(makeSkyDome());
  skyDome.colorSpace = THREE.SRGBColorSpace;
  skyDome.needsUpdate = true;

  const all = [
    waferDeck,
    waferBump,
    biscuitDeck,
    candyStripe,
    chocolateStripe,
    lollipopPink,
    lollipopMint,
    lollipopBerry,
    chocolateRiver,
    frostingGround,
    chevronWarning,
    contactShadow,
    skyDome,
  ];

  return {
    waferDeck,
    waferBump,
    biscuitDeck,
    candyStripe,
    chocolateStripe,
    lollipopPink,
    lollipopMint,
    lollipopBerry,
    chocolateRiver,
    frostingGround,
    chevronWarning,
    contactShadow,
    skyDome,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
