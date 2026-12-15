/**
 * Procreate Drawing Guides & Arabic Calligraphy Mashq / Ruled Lines Overlay
 * Supports:
 *  - Arabic Ruled Calligraphy Lines (Baseline, Ascender, Descender, Slant guides)
 *  - 2D Square Grid (with Kufic Snap & Tatreez grid)
 *  - Isometric Grid (30°/150°)
 *  - Perspective Guide (1-point vanishing point)
 *  - Symmetry Guides (Vertical, Horizontal, Quadrant, Radial 8-fold Islamic Mandala)
 *  - Mashq Arabic Tracing Text Guide
 */

export const DEFAULT_GUIDE_CONFIG = {
  enabled: true,
  type: 'calligraphy', // 'calligraphy' | 'grid' | 'isometric' | 'perspective' | 'symmetry'
  gridSize: 44,
  lineHeight: 160,
  slantAngle: 70,
  showSlant: false,
  symmetryMode: 'vertical', // 'vertical' | 'horizontal' | 'quadrant' | 'radial8'
  assistedDrawing: false,
  color: '#0a84ff',
  opacity: 0.36,
  // Mashq Tracing overlay
  mashqEnabled: false,
  mashqText: 'ليلة القدر',
  mashqStyle: 'thuluth',
  mashqSize: 150,
  mashqOpacity: 0.24,
};

export function renderDrawingGuides(canvas, config) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // 1. Mashq Tracing Text Guide (independent toggle)
  if (config.mashqEnabled && config.mashqText) {
    ctx.save();
    ctx.globalAlpha = config.mashqOpacity ?? 0.25;
    ctx.fillStyle = config.color || '#0a84ff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    ctx.font = getArabicFontSpec(config.mashqStyle, config.mashqSize || 140);
    ctx.fillText(config.mashqText, w * 0.5, h * 0.5);
    ctx.restore();
  }

  if (!config.enabled) return;

  ctx.save();
  ctx.strokeStyle = config.color || '#0a84ff';
  ctx.globalAlpha = config.opacity ?? 0.35;
  ctx.lineWidth = 1.25;

  if (config.type === 'calligraphy') {
    const lh = Math.max(60, config.lineHeight || 160);
    const startY = (h % lh) * 0.5 + lh * 0.5;
    for (let baseY = startY; baseY < h; baseY += lh) {
      // Main Baseline (strong crisp line like Image 1!)
      ctx.save();
      ctx.globalAlpha = Math.min(0.85, (config.opacity || 0.36) * 1.6);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, baseY);
      ctx.lineTo(w, baseY);
      ctx.stroke();
      ctx.restore();

      // Ascender & Descender dashed lines
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.globalAlpha = (config.opacity || 0.36) * 0.65;
      ctx.beginPath();
      ctx.moveTo(0, baseY - lh * 0.48);
      ctx.lineTo(w, baseY - lh * 0.48);
      ctx.moveTo(0, baseY + lh * 0.24);
      ctx.lineTo(w, baseY + lh * 0.24);
      ctx.stroke();
      ctx.restore();
    }

    if (config.showSlant) {
      const step = Math.max(40, lh * 0.45);
      const rad = ((90 - (config.slantAngle || 70)) * Math.PI) / 180;
      const dx = Math.tan(rad) * h;
      ctx.save();
      ctx.globalAlpha = (config.opacity || 0.36) * 0.42;
      ctx.beginPath();
      for (let x = -h; x < w + h; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x - dx, h);
      }
      ctx.stroke();
      ctx.restore();
    }
  } else if (config.type === 'grid') {
    const step = Math.max(12, config.gridSize || 44);
    ctx.beginPath();
    for (let x = 0; x <= w; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = 0; y <= h; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();
  } else if (config.type === 'isometric') {
    const step = Math.max(20, config.gridSize || 48);
    const angle = Math.PI / 6; // 30 deg
    const dy = Math.tan(angle) * w;
    ctx.beginPath();
    for (let y = -dy; y < h + dy; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y + dy);
      ctx.moveTo(0, y);
      ctx.lineTo(w, y - dy);
    }
    for (let x = 0; x <= w; x += step * Math.cos(angle)) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    ctx.stroke();
  } else if (config.type === 'perspective') {
    const vx = w * 0.5;
    const vy = h * 0.45;
    ctx.beginPath();
    ctx.moveTo(0, vy);
    ctx.lineTo(w, vy);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.moveTo(vx, vy);
      ctx.lineTo(vx + Math.cos(a) * Math.max(w, h) * 1.5, vy + Math.sin(a) * Math.max(w, h) * 1.5);
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(vx, vy, 7, 0, Math.PI * 2);
    ctx.stroke();
  } else if (config.type === 'symmetry') {
    const cx = w * 0.5;
    const cy = h * 0.5;
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (config.symmetryMode === 'vertical' || config.symmetryMode === 'quadrant') {
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, h);
    }
    if (config.symmetryMode === 'horizontal' || config.symmetryMode === 'quadrant') {
      ctx.moveTo(0, cy);
      ctx.lineTo(w, cy);
    }
    if (config.symmetryMode === 'radial8') {
      const r = Math.hypot(w, h);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
    }
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Returns mirrored points for Symmetry Assisted Drawing.
 */
export function getSymmetryMirrors(pt, width, height, guideConfig) {
  const result = [pt];
  if (!guideConfig.enabled || guideConfig.type !== 'symmetry') return result;

  const cx = width * 0.5;
  const cy = height * 0.5;
  const mode = guideConfig.symmetryMode;

  if (mode === 'vertical') {
    result.push({ ...pt, x: width - pt.x });
  } else if (mode === 'horizontal') {
    result.push({ ...pt, y: height - pt.y });
  } else if (mode === 'quadrant') {
    result.push({ ...pt, x: width - pt.x });
    result.push({ ...pt, y: height - pt.y });
    result.push({ ...pt, x: width - pt.x, y: height - pt.y });
  } else if (mode === 'radial8') {
    const dx = pt.x - cx;
    const dy = pt.y - cy;
    for (let i = 1; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      result.push({
        ...pt,
        x: cx + dx * cos - dy * sin,
        y: cy + dx * sin + dy * cos,
      });
    }
  }
  return result;
}

export function getArabicFontSpec(style, sizePx) {
  const s = Math.max(16, Math.round(sizePx));
  switch (style) {
    case 'thuluth':
      return `700 ${s}px "Traditional Arabic", "Amiri", "Sakkal Majalla", serif`;
    case 'naskh':
      return `600 ${s}px "Sakkal Majalla", "Traditional Arabic", "Times New Roman", serif`;
    case 'ruqah':
      return `600 ${s}px "Simplified Arabic", "Segoe UI", Tahoma, sans-serif`;
    case 'diwani':
      return `italic 700 ${s}px "Andalus", "Traditional Arabic", serif`;
    case 'kufic':
      return `800 ${s}px "Tahoma", "Segoe UI", sans-serif`;
    case 'modern':
    default:
      return `700 ${s}px "Segoe UI", "Arial", sans-serif`;
  }
}
