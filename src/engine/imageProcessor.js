/**
 * 100% Local Offline Smart Calligraphy Image Processor
 * Zero APIs, zero external services, runs directly on HTML5 Canvas pixels.
 *
 * Capabilities:
 *  1. Automatically analyzes framed calligraphy posters (e.g. colored center panel
 *     with written calligraphy + patterned calligraphic outer background) as well
 *     as uniform-background calligraphy images.
 *  2. Smartly removes foreground written calligraphy while preserving crisp
 *     geometric panel borders, seamlessly inpainting the panel background.
 *  3. Smartly removes or softens outer background calligraphy patterns (نقوش)
 *     without damaging the central frame.
 *  4. Supports optional tap-to-pick custom ink color targeting.
 */

function colorDist(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function findDominantColor(data, width, height, regionFn, stride = 2) {
  const bins = new Map();
  for (let y = 0; y < height; y += stride) {
    for (let x = 0; x < width; x += stride) {
      if (!regionFn(x, y)) continue;
      const i = (y * width + x) * 4;
      if (data[i + 3] < 128) continue;
      const qr = data[i] >> 4;
      const qg = data[i + 1] >> 4;
      const qb = data[i + 2] >> 4;
      const key = (qr << 8) | (qg << 4) | qb;
      let entry = bins.get(key);
      if (!entry) {
        entry = { count: 0, rSum: 0, gSum: 0, bSum: 0 };
        bins.set(key, entry);
      }
      entry.count++;
      entry.rSum += data[i];
      entry.gSum += data[i + 1];
      entry.bSum += data[i + 2];
    }
  }
  const sorted = Array.from(bins.values()).sort((a, b) => b.count - a.count);
  return sorted.map((e) => ({
    r: Math.round(e.rSum / e.count),
    g: Math.round(e.gSum / e.count),
    b: Math.round(e.bSum / e.count),
    count: e.count,
  }));
}

/**
 * Analyzes an ImageData object to detect outer background base, inner panel rect & base color.
 */
export function analyzeCalligraphyImage(imgData) {
  const { data, width, height } = imgData;

  // 1. Sample outer margin (12% perimeter) for outer paper base + outer ornament ink
  const mx = Math.max(4, Math.floor(width * 0.12));
  const my = Math.max(4, Math.floor(height * 0.12));
  const outerClusters = findDominantColor(
    data,
    width,
    height,
    (x, y) => x < mx || x >= width - mx || y < my || y >= height - my,
    2
  );
  // Outer base: among top 4 significant margin clusters (>=12% of largest), prefer the brightest paper/parchment base!
  let outerBase = outerClusters[0] || { r: 245, g: 240, b: 228, count: 1 };
  if (outerClusters.length >= 2) {
    const topCount = outerClusters[0].count;
    let bestPaper = outerBase;
    let bestLum = 0.299 * bestPaper.r + 0.587 * bestPaper.g + 0.114 * bestPaper.b;
    for (let k = 1; k < Math.min(5, outerClusters.length); k++) {
      const c = outerClusters[k];
      if (c.count < topCount * 0.18) continue;
      const lum = 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
      if (lum > bestLum + 35) {
        bestPaper = c;
        bestLum = lum;
      }
    }
    outerBase = bestPaper;
  }

  // 2. Sample center region (26%..74%) for central panel base color
  const cx0 = Math.floor(width * 0.26);
  const cx1 = Math.floor(width * 0.74);
  const cy0 = Math.floor(height * 0.26);
  const cy1 = Math.floor(height * 0.74);
  const centerClusters = findDominantColor(
    data,
    width,
    height,
    (x, y) => x >= cx0 && x <= cx1 && y >= cy0 && y <= cy1,
    2
  );
  const innerBase = centerClusters[0] || outerBase;

  const isFramed = colorDist(innerBase.r, innerBase.g, innerBase.b, outerBase.r, outerBase.g, outerBase.b) > 55;

  let panelRect = null;
  if (isFramed) {
    // Detect exact rectangular bounds of the inner colored panel
    const rowMatch = new Uint32Array(height);
    const colMatch = new Uint32Array(width);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        if (colorDist(data[i], data[i + 1], data[i + 2], innerBase.r, innerBase.g, innerBase.b) < 62) {
          rowMatch[y]++;
          colMatch[x]++;
        }
      }
    }
    const maxRow = Math.max(...rowMatch);
    const maxCol = Math.max(...colMatch);
    if (maxRow > width * 0.18 && maxCol > height * 0.18) {
      let top = 0, bottom = height - 1, left = 0, right = width - 1;
      for (let y = 0; y < height; y++) { if (rowMatch[y] > maxRow * 0.35) { top = y; break; } }
      for (let y = height - 1; y >= 0; y--) { if (rowMatch[y] > maxRow * 0.35) { bottom = y; break; } }
      for (let x = 0; x < width; x++) { if (colMatch[x] > maxCol * 0.35) { left = x; break; } }
      for (let x = width - 1; x >= 0; x--) { if (colMatch[x] > maxCol * 0.35) { right = x; break; } }
      panelRect = { left, top, right, bottom };
    }
  }

  return { isFramed: !!panelRect, outerBase, innerBase, panelRect };
}

function dilateMask(mask, width, height, radius = 2) {
  if (radius <= 0) return mask;
  const temp = new Uint8Array(width * height);
  const out = new Uint8Array(width * height);

  // Horizontal pass
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      if (!mask[row + x]) continue;
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(width - 1, x + radius);
      for (let k = x0; k <= x1; k++) temp[row + k] = 1;
    }
  }
  // Vertical pass
  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(height - 1, y + radius);
    for (let x = 0; x < width; x++) {
      if (!temp[y * width + x]) continue;
      for (let k = y0; k <= y1; k++) out[k * width + x] = 1;
    }
  }
  return out;
}

/**
 * Multi-wave boundary-respecting diffusion inpainting.
 * Fills every masked pixel smoothly from known neighboring pixels (or fallback base color).
 */
function inpaintMasked(data, mask, width, height, fallbackColor, bounds = null) {
  const bx0 = bounds ? Math.max(0, bounds.left) : 0;
  const by0 = bounds ? Math.max(0, bounds.top) : 0;
  const bx1 = bounds ? Math.min(width - 1, bounds.right) : width - 1;
  const by1 = bounds ? Math.min(height - 1, bounds.bottom) : height - 1;

  // known[p] === 1 means valid pixel ready to diffuse inward
  const known = new Uint8Array(width * height);
  let remaining = 0;
  for (let y = by0; y <= by1; y++) {
    const row = y * width;
    for (let x = bx0; x <= bx1; x++) {
      const p = row + x;
      if (mask[p]) remaining++;
      else known[p] = 1;
    }
  }

  const maxPasses = 48;
  const nextKnown = [];
  const nextColors = [];

  for (let pass = 0; pass < maxPasses && remaining > 0; pass++) {
    nextKnown.length = 0;
    nextColors.length = 0;

    for (let y = by0; y <= by1; y++) {
      const row = y * width;
      for (let x = bx0; x <= bx1; x++) {
        const p = row + x;
        if (known[p]) continue;

        let rSum = 0, gSum = 0, bSum = 0, wSum = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = y + dy;
          if (ny < by0 || ny > by1) continue;
          const nrow = ny * width;
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nx = x + dx;
            if (nx < bx0 || nx > bx1) continue;
            const np = nrow + nx;
            if (!known[np]) continue;
            const w = (dx === 0 || dy === 0) ? 2 : 1;
            const ni = np * 4;
            rSum += data[ni] * w;
            gSum += data[ni + 1] * w;
            bSum += data[ni + 2] * w;
            wSum += w;
          }
        }

        if (wSum > 0) {
          nextKnown.push(p);
          nextColors.push(Math.round(rSum / wSum), Math.round(gSum / wSum), Math.round(bSum / wSum));
        }
      }
    }

    if (nextKnown.length === 0) break;
    for (let k = 0; k < nextKnown.length; k++) {
      const p = nextKnown[k];
      known[p] = 1;
      const idx = p * 4;
      data[idx] = nextColors[k * 3];
      data[idx + 1] = nextColors[k * 3 + 1];
      data[idx + 2] = nextColors[k * 3 + 2];
      remaining--;
    }
  }

  // Fill any deeply enclosed core pixels cleanly with fallbackColor
  if (remaining > 0) {
    for (let y = by0; y <= by1; y++) {
      const row = y * width;
      for (let x = bx0; x <= bx1; x++) {
        const p = row + x;
        if (!known[p]) {
          const idx = p * 4;
          data[idx] = fallbackColor.r;
          data[idx + 1] = fallbackColor.g;
          data[idx + 2] = fallbackColor.b;
        }
      }
    }
  }
}

/**
 * Processes an ImageData buffer with Smart Calligraphy Removal & Background Pattern Removal.
 * Returns a new processed ImageData plus analysis metadata.
 */
export function processCalligraphyImageData(srcImgData, options = {}) {
  const {
    removeText = false,
    textSensitivity = 58,     // 10..100
    removeBgPatterns = false,
    bgSensitivity = 56,       // 10..100
    bgFade = 0,               // 0..100%
    customTextColor = null,   // optional { r, g, b } tapped by user
  } = options;

  const width = srcImgData.width;
  const height = srcImgData.height;
  const outData = new Uint8ClampedArray(srcImgData.data);
  const analysis = analyzeCalligraphyImage(srcImgData);

  // 1. Smart Foreground Written Calligraphy Removal (Optional)
  if (removeText) {
    // Threshold inversely proportional to sensitivity: higher sensitivity = catches closer shades
    const textDistThreshold = Math.max(24, 130 - textSensitivity * 0.95);
    const customDistThreshold = Math.max(28, 35 + textSensitivity * 1.15);
    const mask = new Uint8Array(width * height);

    // If framed poster, keep a clean inward margin so the outer decorative border line is preserved!
    const borderSafe = analysis.isFramed ? Math.max(4, Math.round(Math.min(width, height) * 0.009)) : 0;
    const zone = analysis.isFramed
      ? {
          left: Math.min(width - 1, analysis.panelRect.left + borderSafe),
          top: Math.min(height - 1, analysis.panelRect.top + borderSafe),
          right: Math.max(0, analysis.panelRect.right - borderSafe),
          bottom: Math.max(0, analysis.panelRect.bottom - borderSafe),
        }
      : { left: 0, top: 0, right: width - 1, bottom: height - 1 };

    const base = analysis.innerBase;
    for (let y = zone.top; y <= zone.bottom; y++) {
      const row = y * width;
      for (let x = zone.left; x <= zone.right; x++) {
        const i = (row + x) * 4;
        const r = outData[i], g = outData[i + 1], b = outData[i + 2];
        if (customTextColor) {
          if (colorDist(r, g, b, customTextColor.r, customTextColor.g, customTextColor.b) <= customDistThreshold) {
            mask[row + x] = 1;
          }
        } else {
          if (colorDist(r, g, b, base.r, base.g, base.b) >= textDistThreshold) {
            mask[row + x] = 1;
          }
        }
      }
    }

    const dilated = dilateMask(mask, width, height, 2);
    // Clamp dilated mask strictly inside zone so the crisp frame border is NEVER touched
    for (let y = 0; y < height; y++) {
      const row = y * width;
      for (let x = 0; x < width; x++) {
        if (x < zone.left || x > zone.right || y < zone.top || y > zone.bottom) {
          dilated[row + x] = 0;
        }
      }
    }

    inpaintMasked(outData, dilated, width, height, base, zone);
  }

  // 2. Smart Background Ornaments / Patterns Removal or Softening (Optional)
  if (removeBgPatterns || bgFade > 0) {
    const bgDistThreshold = Math.max(22, 125 - bgSensitivity * 0.92);
    const outerMask = new Uint8Array(width * height);
    const base = analysis.outerBase;

    // Protect the central panel + its crisp thin border (exact 2-3px safety margin)
    const framePad = analysis.isFramed ? Math.max(2, Math.round(Math.min(width, height) * 0.004)) : 0;
    const pr = analysis.panelRect;

    const isInsideProtectedFrame = (x, y) => {
      if (!pr) return false;
      return x >= pr.left - framePad && x <= pr.right + framePad && y >= pr.top - framePad && y <= pr.bottom + framePad;
    };

    for (let y = 0; y < height; y++) {
      const row = y * width;
      for (let x = 0; x < width; x++) {
        if (isInsideProtectedFrame(x, y)) continue;
        const i = (row + x) * 4;
        if (colorDist(outData[i], outData[i + 1], outData[i + 2], base.r, base.g, base.b) >= bgDistThreshold) {
          outerMask[row + x] = 1;
        }
      }
    }

    const dilatedOuter = dilateMask(outerMask, width, height, 2);
    for (let y = 0; y < height; y++) {
      const row = y * width;
      for (let x = 0; x < width; x++) {
        if (isInsideProtectedFrame(x, y)) dilatedOuter[row + x] = 0;
      }
    }

    if (removeBgPatterns) {
      // Smoothly replace outer ornaments with clean parchment/background base
      for (let y = 0; y < height; y++) {
        const row = y * width;
        for (let x = 0; x < width; x++) {
          if (!dilatedOuter[row + x]) continue;
          const i = (row + x) * 4;
          outData[i] = base.r;
          outData[i + 1] = base.g;
          outData[i + 2] = base.b;
        }
      }
    } else if (bgFade > 0) {
      const f = Math.min(1, bgFade / 100);
      for (let y = 0; y < height; y++) {
        const row = y * width;
        for (let x = 0; x < width; x++) {
          if (!dilatedOuter[row + x]) continue;
          const i = (row + x) * 4;
          outData[i] = Math.round(outData[i] * (1 - f) + base.r * f);
          outData[i + 1] = Math.round(outData[i + 1] * (1 - f) + base.g * f);
          outData[i + 2] = Math.round(outData[i + 2] * (1 - f) + base.b * f);
        }
      }
    }
  }

  return {
    data: outData,
    width,
    height,
    analysis,
  };
}
