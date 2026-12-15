/**
 * Procreate ColorDrop Flood Fill Engine
 * Scanline flood fill with configurable color tolerance (threshold) and
 * optional Reference Layer sampling so calligraphers can drop color into
 * closed letters cleanly on a separate layer!
 */

function parseHexColor(hex) {
  const clean = (hex || '#000000').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16) || 0;
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255, 255];
}

export function performColorDrop(targetCanvas, referenceCanvas, startX, startY, fillHex, tolerance = 38) {
  const width = targetCanvas.width;
  const height = targetCanvas.height;
  const sx = Math.floor(startX);
  const sy = Math.floor(startY);
  if (sx < 0 || sy < 0 || sx >= width || sy >= height) return false;

  const targetCtx = targetCanvas.getContext('2d', { willReadFrequently: true });
  const targetImg = targetCtx.getImageData(0, 0, width, height);
  const tData = targetImg.data;

  const sampleCanvas = referenceCanvas || targetCanvas;
  const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
  const sData = sampleCanvas === targetCanvas
    ? tData
    : sampleCtx.getImageData(0, 0, width, height).data;

  const [fr, fg, fb, fa] = parseHexColor(fillHex);
  const idx0 = (sy * width + sx) * 4;
  const sr = sData[idx0];
  const sg = sData[idx0 + 1];
  const sb = sData[idx0 + 2];
  const sa = sData[idx0 + 3];

  if (
    sampleCanvas === targetCanvas &&
    Math.abs(sr - fr) <= 2 &&
    Math.abs(sg - fg) <= 2 &&
    Math.abs(sb - fb) <= 2 &&
    Math.abs(sa - fa) <= 2
  ) {
    return false;
  }

  const tolSq = tolerance * tolerance * 3.5;
  const visited = new Uint8Array(width * height);

  function matches(pos) {
    const i = pos * 4;
    const dr = sData[i] - sr;
    const dg = sData[i + 1] - sg;
    const db = sData[i + 2] - sb;
    const da = sData[i + 3] - sa;
    return dr * dr + dg * dg + db * db + da * da <= tolSq;
  }

  const stack = [sx, sy];
  let filledPixels = 0;

  while (stack.length > 0) {
    const y = stack.pop();
    let x = stack.pop();
    let rowOffset = y * width;

    while (x >= 0 && !visited[rowOffset + x] && matches(rowOffset + x)) {
      x--;
    }
    x++;

    let spanAbove = false;
    let spanBelow = false;

    while (x < width && !visited[rowOffset + x] && matches(rowOffset + x)) {
      const p = rowOffset + x;
      visited[p] = 1;
      const di = p * 4;
      tData[di] = fr;
      tData[di + 1] = fg;
      tData[di + 2] = fb;
      tData[di + 3] = fa;
      filledPixels++;

      if (y > 0) {
        const up = (y - 1) * width + x;
        const upMatch = !visited[up] && matches(up);
        if (!spanAbove && upMatch) {
          stack.push(x, y - 1);
          spanAbove = true;
        } else if (spanAbove && !upMatch) {
          spanAbove = false;
        }
      }
      if (y < height - 1) {
        const down = (y + 1) * width + x;
        const downMatch = !visited[down] && matches(down);
        if (!spanBelow && downMatch) {
          stack.push(x, y + 1);
          spanBelow = true;
        } else if (spanBelow && !downMatch) {
          spanBelow = false;
        }
      }
      x++;
    }
  }

  targetCtx.putImageData(targetImg, 0, 0);
  return filledPixels > 0;
}
