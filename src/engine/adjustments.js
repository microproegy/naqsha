/**
 * Procreate Adjustments Engine (100% Local Pixel Processing)
 * Supports: HSB, Color Balance, Gaussian Blur, Sharpen, Noise, Bloom,
 * Halftone, Chromatic Aberration, Gradient Map (Gold, Silver, Royal Teal, Sunset).
 */

export const ADJUSTMENT_DEFS = [
  {
    id: 'hsb',
    name: 'Hue, Saturation, Brightness — درجة وتشبع وإضاءة',
    params: [
      { key: 'hue', label: 'Hue', min: -180, max: 180, default: 0 },
      { key: 'sat', label: 'Sat', min: -100, max: 100, default: 0 },
      { key: 'bri', label: 'Bright', min: -100, max: 100, default: 0 },
    ],
  },
  {
    id: 'colorBalance',
    name: 'Color Balance — توازن الألوان',
    params: [
      { key: 'r', label: 'Cyan/Red', min: -100, max: 100, default: 0 },
      { key: 'g', label: 'Mag/Green', min: -100, max: 100, default: 0 },
      { key: 'b', label: 'Yel/Blue', min: -100, max: 100, default: 0 },
    ],
  },
  {
    id: 'blur',
    name: 'Gaussian Blur — تمويه ضبابي',
    params: [{ key: 'radius', label: 'Blur px', min: 0, max: 40, default: 6 }],
  },
  {
    id: 'bloom',
    name: 'Bloom — توهج فني',
    params: [{ key: 'amount', label: 'Glow', min: 0, max: 100, default: 45 }],
  },
  {
    id: 'noise',
    name: 'Noise — تحبيب ورقي',
    params: [{ key: 'amount', label: 'Noise', min: 0, max: 100, default: 25 }],
  },
  {
    id: 'chromatic',
    name: 'Chromatic Aberration — انزياح لوني',
    params: [{ key: 'shift', label: 'Shift px', min: 0, max: 24, default: 6 }],
  },
  {
    id: 'gradientMap',
    name: 'Gradient Map — خريطة تدرج (ذهبي/فضي)',
    params: [{ key: 'preset', label: 'Map (0=Gold 1=Silver 2=Royal 3=Fire)', min: 0, max: 3, default: 0 }],
  },
  {
    id: 'invert',
    name: 'Invert Colors — عكس الألوان',
    params: [{ key: 'strength', label: 'Invert %', min: 0, max: 100, default: 100 }],
  },
];

const GRADIENT_MAPS = [
  // 0: Gold Metallic
  [[24, 14, 4], [140, 88, 18], [229, 184, 75], [255, 244, 194]],
  // 1: Silver Chrome
  [[15, 23, 42], [100, 116, 139], [203, 213, 225], [255, 255, 255]],
  // 2: Royal Teal & Gold
  [[7, 34, 48], [13, 86, 114], [218, 168, 72], [250, 239, 206]],
  // 3: Crimson Sunset
  [[30, 10, 24], [160, 28, 66], [244, 128, 52], [255, 234, 150]],
];

export function applyAdjustment(sourceCanvas, targetCanvas, adjustmentId, values) {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const ctx = targetCanvas.getContext('2d', { willReadFrequently: true });
  ctx.clearRect(0, 0, w, h);

  if (adjustmentId === 'blur') {
    const r = Number(values.radius || 0);
    ctx.save();
    ctx.filter = r > 0 ? `blur(${r}px)` : 'none';
    ctx.drawImage(sourceCanvas, 0, 0);
    ctx.restore();
    return;
  }

  if (adjustmentId === 'bloom') {
    const amt = Number(values.amount || 0);
    ctx.drawImage(sourceCanvas, 0, 0);
    if (amt > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = Math.min(1, amt / 100);
      ctx.filter = `blur(${Math.max(2, Math.round(amt * 0.25))}px) brightness(1.3)`;
      ctx.drawImage(sourceCanvas, 0, 0);
      ctx.restore();
    }
    return;
  }

  ctx.drawImage(sourceCanvas, 0, 0);
  const img = ctx.getImageData(0, 0, w, h);
  const data = img.data;

  if (adjustmentId === 'hsb') {
    const hueShift = Number(values.hue || 0);
    const satShift = Number(values.sat || 0) / 100;
    const briShift = Number(values.bri || 0) * 2.55;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue;
      const [h0, s0, v0] = rgbToHsv(data[i], data[i + 1], data[i + 2]);
      const nh = (h0 + hueShift + 360) % 360;
      const ns = Math.max(0, Math.min(1, s0 + satShift));
      const [r, g, b] = hsvToRgb(nh, ns, v0);
      data[i] = clamp255(r + briShift);
      data[i + 1] = clamp255(g + briShift);
      data[i + 2] = clamp255(b + briShift);
    }
  } else if (adjustmentId === 'colorBalance') {
    const dr = Number(values.r || 0) * 1.8;
    const dg = Number(values.g || 0) * 1.8;
    const db = Number(values.b || 0) * 1.8;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue;
      data[i] = clamp255(data[i] + dr);
      data[i + 1] = clamp255(data[i + 1] + dg);
      data[i + 2] = clamp255(data[i + 2] + db);
    }
  } else if (adjustmentId === 'noise') {
    const amt = Number(values.amount || 0) * 1.6;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue;
      const n = (Math.random() - 0.5) * amt;
      data[i] = clamp255(data[i] + n);
      data[i + 1] = clamp255(data[i + 1] + n);
      data[i + 2] = clamp255(data[i + 2] + n);
    }
  } else if (adjustmentId === 'chromatic') {
    const shift = Math.round(Number(values.shift || 0));
    if (shift > 0) {
      const copy = new Uint8ClampedArray(data);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const xr = Math.min(w - 1, x + shift);
          const xb = Math.max(0, x - shift);
          data[i] = copy[(y * w + xr) * 4];
          data[i + 2] = copy[(y * w + xb) * 4 + 2];
        }
      }
    }
  } else if (adjustmentId === 'gradientMap') {
    const stops = GRADIENT_MAPS[Math.round(Number(values.preset || 0))] || GRADIENT_MAPS[0];
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue;
      const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
      const pos = lum * (stops.length - 1);
      const lo = Math.floor(pos);
      const hi = Math.min(stops.length - 1, lo + 1);
      const frac = pos - lo;
      data[i] = Math.round(stops[lo][0] * (1 - frac) + stops[hi][0] * frac);
      data[i + 1] = Math.round(stops[lo][1] * (1 - frac) + stops[hi][1] * frac);
      data[i + 2] = Math.round(stops[lo][2] * (1 - frac) + stops[hi][2] * frac);
    }
  } else if (adjustmentId === 'invert') {
    const f = Number(values.strength ?? 100) / 100;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue;
      data[i] = Math.round(data[i] * (1 - f) + (255 - data[i]) * f);
      data[i + 1] = Math.round(data[i + 1] * (1 - f) + (255 - data[i + 1]) * f);
      data[i + 2] = Math.round(data[i + 2] * (1 - f) + (255 - data[i + 2]) * f);
    }
  }

  ctx.putImageData(img, 0, 0);
}

function clamp255(v) {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

export function rgbToHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return [h, s, max];
}

export function hsvToRgb(h, s, v) {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

export function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map((v) => clamp255(v).toString(16).padStart(2, '0')).join('');
}

export function hexToRgbTuple(hex) {
  const clean = (hex || '#000000').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16) || 0;
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}
