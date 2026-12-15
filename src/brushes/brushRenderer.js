/**
 * High-Precision Brush Physics & Stroke Renderer
 * Supports:
 *  - qalam (authentic Arabic flat reed pen with polygonal ribbon bridging)
 *  - qalam-split (split-nib double-line calligraphy)
 *  - 3d-bevel (inflated 3D, 3D Thuluth, Glass, Glossy, Light & Shadow ribbons)
 *  - metallic (Gold/Silver/Copper lustrous sheen)
 *  - monoline (smooth rounded variable-width lettering)
 *  - kufic-square (grid-snapping square nib)
 *  - tatreez (traditional X cross-stitch)
 *  - stamp-tashkeel & stamp-harf (vector Arabic diacritics & letters)
 *  - pencil, charcoal, oil, airbrush, cloud, watercolor, spray, luminance, glimmer
 *  - smudge (true pixel sampling & directional blending)
 */

import { drawTashkeelStamp, drawLetterStamp } from './tashkeelVectors.js';

function hexToRgb(hex) {
  const clean = (hex || '#000000').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16) || 0;
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function rgbaStr(rgb, a) {
  return `rgba(${rgb.r},${rgb.g},${rgb.b},${Math.max(0, Math.min(1, a))})`;
}

// Deterministic fast hash for grain/cloud textures (avoids jitter flicker)
function seededRand(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Computes the flat reed nib half-vector for a given angle (degrees) and half-width.
 */
export function getNibVector(angleDeg, halfWidth) {
  // Traditional Arabic calligraphy angle: 0° = horizontal, 60°–75° = classic slanted reed
  const rad = (-angleDeg * Math.PI) / 180;
  return {
    dx: Math.cos(rad) * halfWidth,
    dy: Math.sin(rad) * halfWidth,
  };
}

/**
 * Draws a continuous calligraphic segment from p0 to p1 onto `ctx`.
 */
export function drawBrushSegment(ctx, p0, p1, opts) {
  const {
    brush,
    size,
    opacity,
    color,
    nibAngleOverride,
    isEraser = false,
    isSmudge = false,
    gridSize = 40,
    smudgeSourceCanvas = null,
    strokeIndex = 0,
  } = opts;

  const angle0 = typeof p0.nibAngle === 'number'
    ? p0.nibAngle
    : (typeof nibAngleOverride === 'number' && (brush.engine === 'qalam' || brush.engine === 'qalam-split' || brush.engine === 'metallic' || brush.bevelMode === 'qalam-3d' || brush.bevelMode === 'light-ribbon' || brush.bevelMode === 'shadow-ribbon')
      ? nibAngleOverride
      : (brush.nibAngle ?? 65));
  const angle1 = typeof p1.nibAngle === 'number' ? p1.nibAngle : angle0;
  const angle = angle1;

  const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
  const s0 = Math.max(1.5, typeof p0.size === 'number' ? p0.size : size);
  const s1 = Math.max(1.5, typeof p1.size === 'number' ? p1.size : size);
  const effectiveSize = (s0 + s1) * 0.5;

  ctx.save();
  if (isEraser) {
    ctx.globalCompositeOperation = 'destination-out';
  }

  // Smudge mode: sample pixels from previous position and blend along segment
  if (isSmudge && smudgeSourceCanvas) {
    drawSmudgeSegment(ctx, smudgeSourceCanvas, p0, p1, effectiveSize, opacity);
    ctx.restore();
    return;
  }

  // One-tap Stamps (Tashkeel & Harfiyat)
  if (brush.engine === 'stamp-tashkeel') {
    if (p0 === p1 || dist >= effectiveSize * (brush.spacing || 1.4)) {
      ctx.globalAlpha = opacity;
      drawTashkeelStamp(ctx, brush.stampId || 'dot1', p1.x, p1.y, effectiveSize * 0.72, isEraser ? '#000' : color, 0);
    }
    ctx.restore();
    return;
  }
  if (brush.engine === 'stamp-harf') {
    if (p0 === p1 || dist >= effectiveSize * (brush.spacing || 1.8)) {
      ctx.globalAlpha = opacity;
      drawLetterStamp(ctx, brush.letter || 'ا', brush.letterStyle || 'thuluth', p1.x, p1.y, effectiveSize * 0.65, isEraser ? '#000' : color);
    }
    ctx.restore();
    return;
  }

  // Square Kufic Grid Nib
  if (brush.engine === 'kufic-square') {
    drawKuficSegment(ctx, p0, p1, effectiveSize, opacity, color, brush.gridSnap ? gridSize : 0);
    ctx.restore();
    return;
  }

  // Tatreez X Cross-Stitch
  if (brush.engine === 'tatreez') {
    drawTatreezSegment(ctx, p0, p1, effectiveSize, opacity, color, gridSize);
    ctx.restore();
    return;
  }

  // Classic Arabic Flat Reed Qalam (polygon ribbon bridging = razor crisp edges + per-point S-Pen twist!)
  if (brush.engine === 'qalam') {
    drawQalamPolygon(ctx, p0, p1, s0, s1, angle0, angle1, brush.nibAspect ?? 0.16, opacity, color);
    ctx.restore();
    return;
  }

  // Split-Nib Qalam (قصب مشقوق)
  if (brush.engine === 'qalam-split') {
    const gap = brush.splitGap ?? 0.22;
    const rad = (-angle * Math.PI) / 180;
    const offset = effectiveSize * 0.28;
    const ox = Math.cos(rad) * offset;
    const oy = Math.sin(rad) * offset;
    const sub0 = s0 * (0.48 - gap * 0.4);
    const sub1 = s1 * (0.48 - gap * 0.4);
    drawQalamPolygon(ctx, { ...p0, x: p0.x - ox, y: p0.y - oy }, { ...p1, x: p1.x - ox, y: p1.y - oy }, sub0, sub1, angle0, angle1, brush.nibAspect ?? 0.18, opacity, color);
    drawQalamPolygon(ctx, { ...p0, x: p0.x + ox, y: p0.y + oy }, { ...p1, x: p1.x + ox, y: p1.y + oy }, sub0, sub1, angle0, angle1, brush.nibAspect ?? 0.18, opacity, color);
    ctx.restore();
    return;
  }

  // Metallic Gold / Silver / Copper Calligraphy
  if (brush.engine === 'metallic') {
    const stops = brush.metallicStops || ['#fff2b2', '#e8b948', '#b77f1d', '#f7dc7a'];
    const grad = ctx.createLinearGradient(p1.x - 160, p1.y - 160, p1.x + 160, p1.y + 160);
    stops.forEach((c, idx) => grad.addColorStop(idx / Math.max(1, stops.length - 1), c));
    if (brush.nibAspect >= 0.9) {
      drawMonolineDabs(ctx, p0, p1, effectiveSize, opacity, grad, brush.pressureWidth ?? 0.6);
    } else {
      drawQalamPolygon(ctx, p0, p1, s0, s1, angle0, angle1, brush.nibAspect ?? 0.17, opacity, grad);
    }
    ctx.restore();
    return;
  }

  // 3D Bevel / Inflated / Glass / Light & Shadow Ribbons (Images 3, 6, 7)
  if (brush.engine === '3d-bevel') {
    draw3DBevelSegment(ctx, p0, p1, effectiveSize, angle, brush, opacity, color);
    ctx.restore();
    return;
  }

  // Smooth Monoline / Modern Arabic Lettering / Inking
  if (brush.engine === 'monoline') {
    drawMonolineDabs(ctx, p0, p1, effectiveSize, opacity, color, brush.pressureWidth ?? 0.5);
    ctx.restore();
    return;
  }

  // Pencils & Charcoals (organic textured grain)
  if (brush.engine === 'pencil' || brush.engine === 'charcoal') {
    drawTexturedGrainSegment(ctx, p0, p1, effectiveSize, opacity, color, brush.grain ?? 0.6, brush.engine === 'pencil', strokeIndex);
    ctx.restore();
    return;
  }

  // Oil / Gouache Bristles
  if (brush.engine === 'oil') {
    drawOilBristleSegment(ctx, p0, p1, effectiveSize, opacity, color, brush.bristles ?? 12, brush.flat);
    ctx.restore();
    return;
  }

  // Soft Airbrush
  if (brush.engine === 'airbrush') {
    drawAirbrushSegment(ctx, p0, p1, effectiveSize, opacity, color, brush.softness ?? 0.9);
    ctx.restore();
    return;
  }

  // Fluffy Clouds (Image 4)
  if (brush.engine === 'cloud') {
    drawCloudSegment(ctx, p0, p1, effectiveSize, opacity, color, brush.puffs ?? 8, strokeIndex);
    ctx.restore();
    return;
  }

  // Watercolor Wet Wash (Image 10)
  if (brush.engine === 'watercolor') {
    drawWatercolorSegment(ctx, p0, p1, effectiveSize, opacity, color, brush.wetEdge ?? 0.7, strokeIndex);
    ctx.restore();
    return;
  }

  // Spraypaint & Splatter
  if (brush.engine === 'spray') {
    drawSpraySegment(ctx, p0, p1, effectiveSize, opacity, color, brush.density ?? 20, brush.dotScale ?? 0.12, strokeIndex);
    ctx.restore();
    return;
  }

  // Luminance Lightpen
  if (brush.engine === 'luminance') {
    drawLuminanceSegment(ctx, p0, p1, effectiveSize, opacity, color);
    ctx.restore();
    return;
  }

  // Glimmer Stars
  if (brush.engine === 'glimmer') {
    drawGlimmerSegment(ctx, p0, p1, effectiveSize, opacity, color, strokeIndex);
    ctx.restore();
    return;
  }

  // Fallback monoline
  drawMonolineDabs(ctx, p0, p1, effectiveSize, opacity, color, 0.4);
  ctx.restore();
}

function drawQalamPolygon(ctx, p0, p1, size0, size1, angle0, angle1, nibAspect, opacity, fillStyle) {
  const pr0 = Math.max(0.2, p0.pressure ?? 0.85);
  const pr1 = Math.max(0.2, p1.pressure ?? 0.85);
  const hw0 = (size0 * 0.5) * (0.45 + 0.55 * pr0);
  const hw1 = (size1 * 0.5) * (0.45 + 0.55 * pr1);

  const v0 = getNibVector(angle0, hw0);
  const v1 = getNibVector(angle1, hw1);

  ctx.globalAlpha = opacity;
  ctx.fillStyle = fillStyle;

  // Draw crisp parallelogram ribbon connecting the flat nib at p0 to p1
  ctx.beginPath();
  ctx.moveTo(p0.x - v0.dx, p0.y - v0.dy);
  ctx.lineTo(p0.x + v0.dx, p0.y + v0.dy);
  ctx.lineTo(p1.x + v1.dx, p1.y + v1.dy);
  ctx.lineTo(p1.x - v1.dx, p1.y - v1.dy);
  ctx.closePath();
  ctx.fill();

  // Also stamp a subtle angled ellipse cap at p1 so sharp turns and taps look authentic
  const rad = (-angle1 * Math.PI) / 180;
  ctx.save();
  ctx.translate(p1.x, p1.y);
  ctx.rotate(rad);
  ctx.beginPath();
  ctx.ellipse(0, 0, hw1, Math.max(0.8, hw1 * nibAspect), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMonolineDabs(ctx, p0, p1, size, opacity, fillStyle, pressureWidth) {
  const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
  const steps = Math.max(1, Math.ceil(dist / Math.max(1, size * 0.08)));
  ctx.globalAlpha = opacity;
  ctx.fillStyle = fillStyle;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = p0.x + (p1.x - p0.x) * t;
    const y = p0.y + (p1.y - p0.y) * t;
    const pr = (p0.pressure ?? 0.85) * (1 - t) + (p1.pressure ?? 0.85) * t;
    const r = Math.max(0.7, (size * 0.5) * ((1 - pressureWidth) + pressureWidth * pr));
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function draw3DBevelSegment(ctx, p0, p1, size, angleDeg, brush, opacity, color) {
  const mode = brush.bevelMode || 'inflated';
  const rgb = hexToRgb(color);
  const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
  const steps = Math.max(1, Math.ceil(dist / Math.max(1.2, size * 0.07)));

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = p0.x + (p1.x - p0.x) * t;
    const y = p0.y + (p1.y - p0.y) * t;
    const pr = (p0.pressure ?? 0.85) * (1 - t) + (p1.pressure ?? 0.85) * t;
    const r = Math.max(2, (size * 0.5) * (0.35 + 0.65 * pr));

    if (mode === 'inflated' || mode === 'glossy' || mode === 'glass') {
      // Soft drop shadow offset bottom-right (gives exact Image 6 look!)
      ctx.save();
      ctx.globalAlpha = opacity * (mode === 'glass' ? 0.14 : 0.22);
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(x + r * 0.24, y + r * 0.28, r * 1.02, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Spherical/tubular radial shading gradient
      const grad = ctx.createRadialGradient(x - r * 0.32, y - r * 0.34, r * 0.08, x, y, r);
      const hi = {
        r: Math.min(255, rgb.r + 75),
        g: Math.min(255, rgb.g + 75),
        b: Math.min(255, rgb.b + 75),
      };
      const lo = {
        r: Math.max(0, rgb.r - 85),
        g: Math.max(0, rgb.g - 85),
        b: Math.max(0, rgb.b - 85),
      };
      if (mode === 'glass') {
        grad.addColorStop(0, 'rgba(255,255,255,0.85)');
        grad.addColorStop(0.4, rgbaStr(rgb, 0.28));
        grad.addColorStop(0.82, rgbaStr(hi, 0.55));
        grad.addColorStop(1, rgbaStr(lo, 0.68));
      } else {
        grad.addColorStop(0, rgbaStr(hi, 1));
        grad.addColorStop(0.58, rgbaStr(rgb, 1));
        grad.addColorStop(1, rgbaStr(lo, 1));
      }
      ctx.globalAlpha = opacity;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      if (mode === 'glossy') {
        ctx.globalAlpha = opacity * 0.65;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(x - r * 0.3, y - r * 0.32, r * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Qalam-3D / Light Ribbon / Shadow Ribbon (exact Image 7 look!)
      const rad = (-angleDeg * Math.PI) / 180;
      const rx = r;
      const ry = Math.max(2, r * (brush.nibAspect ?? 0.24));
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rad);

      const grad = ctx.createLinearGradient(-rx, 0, rx, 0);
      if (mode === 'light-ribbon') {
        grad.addColorStop(0, rgbaStr(rgb, 0.05));
        grad.addColorStop(0.5, rgbaStr({ r: 255, g: 255, b: 255 }, 0.95));
        grad.addColorStop(0.75, rgbaStr(rgb, 0.85));
        grad.addColorStop(1, rgbaStr(rgb, 0.1));
      } else if (mode === 'shadow-ribbon') {
        grad.addColorStop(0, 'rgba(0,0,0,0.75)');
        grad.addColorStop(0.55, rgbaStr(rgb, 0.92));
        grad.addColorStop(1, rgbaStr(rgb, 0.12));
      } else {
        const hi = { r: Math.min(255, rgb.r + 65), g: Math.min(255, rgb.g + 65), b: Math.min(255, rgb.b + 65) };
        const lo = { r: Math.max(0, rgb.r - 95), g: Math.max(0, rgb.g - 95), b: Math.max(0, rgb.b - 95) };
        grad.addColorStop(0, rgbaStr(lo, 1));
        grad.addColorStop(0.35, rgbaStr(rgb, 1));
        grad.addColorStop(0.65, rgbaStr(hi, 1));
        grad.addColorStop(1, rgbaStr(lo, 0.95));
      }

      ctx.globalAlpha = opacity;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawKuficSegment(ctx, p0, p1, size, opacity, color, gridSize) {
  ctx.globalAlpha = opacity;
  ctx.fillStyle = color;
  const cell = gridSize > 4 ? gridSize : Math.max(8, Math.round(size));
  const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
  const steps = Math.max(1, Math.ceil(dist / Math.max(4, cell * 0.25)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const rawX = p0.x + (p1.x - p0.x) * t;
    const rawY = p0.y + (p1.y - p0.y) * t;
    if (gridSize > 4) {
      const gx = Math.floor(rawX / cell) * cell;
      const gy = Math.floor(rawY / cell) * cell;
      ctx.fillRect(gx, gy, cell, cell);
    } else {
      ctx.fillRect(rawX - size / 2, rawY - size / 2, size, size);
    }
  }
}

function drawTatreezSegment(ctx, p0, p1, size, opacity, color, gridSize) {
  const cell = gridSize > 6 ? gridSize : Math.max(12, Math.round(size));
  const gx = Math.floor(p1.x / cell) * cell;
  const gy = Math.floor(p1.y / cell) * cell;
  const pad = cell * 0.16;
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, cell * 0.22);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(gx + pad, gy + pad);
  ctx.lineTo(gx + cell - pad, gy + cell - pad);
  ctx.moveTo(gx + cell - pad, gy + pad);
  ctx.lineTo(gx + pad, gy + cell - pad);
  ctx.stroke();
}

function drawTexturedGrainSegment(ctx, p0, p1, size, opacity, color, grain, isPencil, seedBase) {
  const rgb = hexToRgb(color);
  const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
  const steps = Math.max(1, Math.ceil(dist / Math.max(1.5, size * 0.18)));
  const particles = Math.max(6, Math.round(size * (isPencil ? 0.9 : 1.4)));

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = p0.x + (p1.x - p0.x) * t;
    const y = p0.y + (p1.y - p0.y) * t;
    const pr = (p0.pressure ?? 0.8) * (1 - t) + (p1.pressure ?? 0.8) * t;
    const r = (size * 0.5) * (0.4 + 0.6 * pr);

    for (let k = 0; k < particles; k++) {
      const s = seedBase * 101 + i * 31 + k * 7;
      const a = seededRand(s) * Math.PI * 2;
      const rad = Math.sqrt(seededRand(s + 1)) * r;
      const dotR = Math.max(0.6, seededRand(s + 2) * (isPencil ? 1.6 : 2.8));
      const alpha = opacity * (1 - grain * 0.55) * (0.25 + 0.75 * seededRand(s + 3)) * pr;
      ctx.fillStyle = rgbaStr(rgb, alpha);
      ctx.fillRect(x + Math.cos(a) * rad, y + Math.sin(a) * rad, dotR, dotR);
    }
  }
}

function drawOilBristleSegment(ctx, p0, p1, size, opacity, color, bristles, flat) {
  const rgb = hexToRgb(color);
  const angle = Math.atan2(p1.y - p0.y, p1.x - p0.x) + Math.PI / 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < bristles; i++) {
    const frac = (i / Math.max(1, bristles - 1)) - 0.5;
    const spread = frac * size * (flat ? 1.15 : 0.8);
    const ox = Math.cos(angle) * spread;
    const oy = Math.sin(angle) * spread;
    const jitter = (seededRand(i * 19 + 3) - 0.5) * 18;
    const shade = {
      r: Math.max(0, Math.min(255, Math.round(rgb.r + jitter))),
      g: Math.max(0, Math.min(255, Math.round(rgb.g + jitter))),
      b: Math.max(0, Math.min(255, Math.round(rgb.b + jitter))),
    };
    ctx.strokeStyle = rgbaStr(shade, opacity * (0.45 + 0.45 * (1 - Math.abs(frac))));
    ctx.lineWidth = Math.max(1.5, (size / bristles) * (flat ? 1.7 : 1.4));
    ctx.beginPath();
    ctx.moveTo(p0.x + ox, p0.y + oy);
    ctx.lineTo(p1.x + ox, p1.y + oy);
    ctx.stroke();
  }
}

function drawAirbrushSegment(ctx, p0, p1, size, opacity, color, softness) {
  const rgb = hexToRgb(color);
  const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
  const steps = Math.max(1, Math.ceil(dist / Math.max(2, size * 0.14)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = p0.x + (p1.x - p0.x) * t;
    const y = p0.y + (p1.y - p0.y) * t;
    const r = Math.max(2, size * 0.65);
    const grad = ctx.createRadialGradient(x, y, r * (1 - softness) * 0.5, x, y, r);
    grad.addColorStop(0, rgbaStr(rgb, opacity * 0.16));
    grad.addColorStop(0.55, rgbaStr(rgb, opacity * 0.06));
    grad.addColorStop(1, rgbaStr(rgb, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCloudSegment(ctx, p0, p1, size, opacity, color, puffs, seedBase) {
  const rgb = hexToRgb(color);
  const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
  const steps = Math.max(1, Math.ceil(dist / Math.max(6, size * 0.22)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const cx = p0.x + (p1.x - p0.x) * t;
    const cy = p0.y + (p1.y - p0.y) * t;
    for (let k = 0; k < puffs; k++) {
      const s = seedBase * 53 + i * 17 + k * 11;
      const a = seededRand(s) * Math.PI * 2;
      const d = seededRand(s + 1) * size * 0.42;
      const px = cx + Math.cos(a) * d;
      const py = cy + Math.sin(a) * d;
      const pr = size * (0.22 + seededRand(s + 2) * 0.34);
      const grad = ctx.createRadialGradient(px - pr * 0.15, py - pr * 0.15, pr * 0.1, px, py, pr);
      grad.addColorStop(0, rgbaStr(rgb, opacity * 0.18));
      grad.addColorStop(0.6, rgbaStr(rgb, opacity * 0.09));
      grad.addColorStop(1, rgbaStr(rgb, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWatercolorSegment(ctx, p0, p1, size, opacity, color, wetEdge, seedBase) {
  const rgb = hexToRgb(color);
  const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
  const steps = Math.max(1, Math.ceil(dist / Math.max(4, size * 0.18)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = p0.x + (p1.x - p0.x) * t;
    const y = p0.y + (p1.y - p0.y) * t;
    const s = seedBase * 37 + i * 13;
    const r = size * (0.45 + 0.15 * seededRand(s));
    const grad = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);
    grad.addColorStop(0, rgbaStr(rgb, opacity * 0.08));
    grad.addColorStop(0.75, rgbaStr(rgb, opacity * 0.11));
    grad.addColorStop(0.95, rgbaStr(rgb, opacity * 0.16 * wetEdge));
    grad.addColorStop(1, rgbaStr(rgb, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.75 + 0.35 * seededRand(s + 2)), seededRand(s + 3) * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSpraySegment(ctx, p0, p1, size, opacity, color, density, dotScale, seedBase) {
  const rgb = hexToRgb(color);
  const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
  const steps = Math.max(1, Math.ceil(dist / Math.max(4, size * 0.25)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const cx = p0.x + (p1.x - p0.x) * t;
    const cy = p0.y + (p1.y - p0.y) * t;
    for (let k = 0; k < density; k++) {
      const s = seedBase * 71 + i * 29 + k * 5;
      const a = seededRand(s) * Math.PI * 2;
      const d = Math.pow(seededRand(s + 1), 0.7) * size * 0.65;
      const dr = Math.max(0.8, seededRand(s + 2) * size * dotScale);
      ctx.fillStyle = rgbaStr(rgb, opacity * (0.35 + 0.65 * seededRand(s + 3)));
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, dr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawLuminanceSegment(ctx, p0, p1, size, opacity, color) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = color;
  ctx.shadowBlur = size * 1.4;
  ctx.strokeStyle = color;
  ctx.globalAlpha = opacity * 0.55;
  ctx.lineWidth = size * 0.75;
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.lineTo(p1.x, p1.y);
  ctx.stroke();

  ctx.shadowBlur = size * 0.4;
  ctx.strokeStyle = '#ffffff';
  ctx.globalAlpha = opacity * 0.95;
  ctx.lineWidth = Math.max(1.5, size * 0.28);
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.lineTo(p1.x, p1.y);
  ctx.stroke();
  ctx.restore();
}

function drawGlimmerSegment(ctx, p0, p1, size, opacity, color, seedBase) {
  const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
  if (dist < size * 0.45 && p0 !== p1) return;
  const x = p1.x + (seededRand(seedBase * 13) - 0.5) * size * 0.9;
  const y = p1.y + (seededRand(seedBase * 17) - 0.5) * size * 0.9;
  const r = size * (0.25 + seededRand(seedBase * 23) * 0.45);
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = opacity;
  ctx.shadowColor = color;
  ctx.shadowBlur = r * 0.9;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.22;
    const ang = (i * Math.PI) / 4;
    if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSmudgeSegment(ctx, srcCanvas, p0, p1, size, opacity) {
  const r = Math.max(4, size * 0.55);
  const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
  const steps = Math.max(1, Math.ceil(dist / Math.max(2, r * 0.25)));
  const strength = Math.min(0.85, Math.max(0.08, opacity * 0.55));

  for (let i = 1; i <= steps; i++) {
    const t0 = (i - 1) / steps;
    const t1 = i / steps;
    const sx = p0.x + (p1.x - p0.x) * t0;
    const sy = p0.y + (p1.y - p0.y) * t0;
    const dx = p0.x + (p1.x - p0.x) * t1;
    const dy = p0.y + (p1.y - p0.y) * t1;

    ctx.save();
    ctx.beginPath();
    ctx.arc(dx, dy, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.globalAlpha = strength;
    ctx.drawImage(srcCanvas, sx - r, sy - r, r * 2, r * 2, dx - r, dy - r, r * 2, r * 2);
    ctx.restore();
  }
}

/**
 * Renders an authentic live Procreate-style stroke preview into a brush card canvas.
 */
export function renderBrushPreview(canvas, brush, isLight = false) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const strokeColor = isLight ? '#141416' : '#f5f5f7';

  if (brush.engine === 'stamp-tashkeel') {
    drawTashkeelStamp(ctx, brush.stampId || 'dot1', w * 0.5, h * 0.5, h * 0.36, strokeColor, 0);
    return;
  }
  if (brush.engine === 'stamp-harf') {
    drawLetterStamp(ctx, brush.letter || 'ق', brush.letterStyle || 'thuluth', w * 0.5, h * 0.54, h * 0.36, strokeColor);
    return;
  }

  // Exact Image 2 bold white flat-nib ribbon preview for "نهايات كلاسيكية"
  if (brush.ribbonPreview) {
    const pts = [];
    const total = 30;
    for (let i = 0; i <= total; i++) {
      const u = i / total;
      const x = 18 + u * (w - 36);
      const y = h * 0.62 - Math.sin(u * Math.PI * 0.85) * (h * 0.22) - u * 4;
      pts.push({ x, y, pressure: 0.96, nibAngle: brush.nibAngle ?? 65, size: 17 });
    }
    for (let i = 1; i < pts.length; i++) {
      drawBrushSegment(ctx, pts[i - 1], pts[i], {
        brush,
        size: 17,
        opacity: 1,
        color: strokeColor,
        strokeIndex: i,
      });
    }
    return;
  }

  // Generate graceful S-curve sample points (Procreate signature preview wave)
  const pts = [];
  const total = 34;
  for (let i = 0; i <= total; i++) {
    const u = i / total;
    const x = 14 + u * (w - 28);
    const y = h * 0.52 + Math.sin(u * Math.PI * 1.85 - 0.3) * (h * 0.22);
    const edgeTaper = Math.sin(u * Math.PI);
    const pr = Math.max(0.18, Math.pow(edgeTaper, 0.55));
    pts.push({ x, y, pressure: pr });
  }

  const previewSize = Math.min(20, Math.max(7, (brush.sizeDefault || 20) * 0.45));
  for (let i = 1; i < pts.length; i++) {
    drawBrushSegment(ctx, pts[i - 1], pts[i], {
      brush,
      size: previewSize,
      opacity: 0.95,
      color: strokeColor,
      gridSize: 12,
      strokeIndex: i,
    });
  }
}
