/**
 * 100% Local Client-Side Exporters (Zero APIs, Zero Server Uploads)
 * Supports: PNG, JPEG, WEBP, PDF (Binary 1.4), PSD (Photoshop RGB Document),
 * Animated GIF (GIF89a), Project JSON (.procreate-studio.json), and PNG Layers.
 */

export function triggerDownload(blobOrUrl, filename) {
  const a = document.createElement('a');
  if (typeof blobOrUrl === 'string') {
    a.href = blobOrUrl;
  } else {
    a.href = URL.createObjectURL(blobOrUrl);
  }
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    if (typeof blobOrUrl !== 'string') URL.revokeObjectURL(a.href);
  }, 500);
}

export function exportImage(canvas, format = 'png', filename = 'artwork') {
  const mime = format === 'jpeg' ? 'image/jpeg' : format === 'webp' ? 'image/webp' : 'image/png';
  const ext = format === 'jpeg' ? 'jpg' : format;
  const url = canvas.toDataURL(mime, 0.94);
  triggerDownload(url, `${filename}.${ext}`);
}

export function exportProjectJson(projectData) {
  const blob = new Blob([JSON.stringify(projectData, null, 2)], { type: 'application/json' });
  triggerDownload(blob, `${projectData.name || 'artwork'}.procreate-studio.json`);
}

/**
 * Pure-JS valid Binary PDF 1.4 Generator wrapping a high-quality JPEG image.
 * Works completely offline with zero external libraries.
 */
export function buildPdfBytesFromJpeg(jpegBytes, imgWidth, imgHeight) {
  const pageW = Math.round((imgWidth / 300) * 72);
  const pageH = Math.round((imgHeight / 300) * 72);
  const encoder = new TextEncoder();

  const chunks = [];
  const offsets = [0];
  let byteLen = 0;

  function pushStr(str) {
    const b = encoder.encode(str);
    chunks.push(b);
    byteLen += b.length;
  }
  function pushBytes(b) {
    chunks.push(b);
    byteLen += b.length;
  }

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  // 1: Catalog
  offsets.push(byteLen);
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  offsets.push(byteLen);
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // 3: Page
  offsets.push(byteLen);
  pushStr(`3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`);

  // 4: Image XObject (DCTDecode JPEG)
  offsets.push(byteLen);
  pushStr(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`);
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  // 5: Page Content Stream
  const contentStream = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;
  offsets.push(byteLen);
  pushStr(`5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`);

  // XRef table
  const xrefPos = byteLen;
  pushStr(`xref\n0 ${offsets.length}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i < offsets.length; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`);

  const out = new Uint8Array(byteLen);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return out;
}

export function exportPdf(canvas, filename = 'artwork') {
  const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
  const b64 = dataUrl.split(',')[1];
  const binStr = atob(b64);
  const jpegBytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) jpegBytes[i] = binStr.charCodeAt(i);
  const pdfBytes = buildPdfBytesFromJpeg(jpegBytes, canvas.width, canvas.height);
  triggerDownload(new Blob([pdfBytes], { type: 'application/pdf' }), `${filename}.pdf`);
}

/**
 * Pure-JS valid Adobe Photoshop PSD (8-bit RGB, Uncompressed Raw Planar) Encoder.
 * Produces a standards-compliant .psd file readable by Photoshop, Photopea & Procreate.
 */
export function buildPsdBytes(rgbaData, width, height) {
  const pixelCount = width * height;
  const headerSize = 26;
  const colorModeSize = 4;
  const imageResSize = 4;
  const layerMaskSize = 4;
  const imageDataHeader = 2; // Compression = 0 (raw)
  const channels = 4; // R, G, B, A
  const totalSize = headerSize + colorModeSize + imageResSize + layerMaskSize + imageDataHeader + pixelCount * channels;

  const buf = new ArrayBuffer(totalSize);
  const view = new DataView(buf);
  const bytes = new Uint8Array(buf);
  let off = 0;

  // Signature '8BPS'
  bytes[off++] = 0x38; bytes[off++] = 0x42; bytes[off++] = 0x50; bytes[off++] = 0x53;
  view.setUint16(off, 1, false); off += 2; // Version 1
  off += 6; // Reserved 6 zero bytes
  view.setUint16(off, channels, false); off += 2; // 4 channels (RGBA)
  view.setUint32(off, height, false); off += 4;
  view.setUint32(off, width, false); off += 4;
  view.setUint16(off, 8, false); off += 2; // 8 bits per channel
  view.setUint16(off, 3, false); off += 2; // Color Mode 3 = RGB

  // Color Mode Data Section (length 0)
  view.setUint32(off, 0, false); off += 4;
  // Image Resources Section (length 0)
  view.setUint32(off, 0, false); off += 4;
  // Layer and Mask Information Section (length 0)
  view.setUint32(off, 0, false); off += 4;

  // Image Data Section: Compression 0 = Raw
  view.setUint16(off, 0, false); off += 2;

  // Planar RGBA order: all R, then all G, then all B, then all A
  for (let ch = 0; ch < 4; ch++) {
    for (let p = 0; p < pixelCount; p++) {
      bytes[off++] = rgbaData[p * 4 + ch];
    }
  }
  return bytes;
}

export function exportPsd(canvas, filename = 'artwork') {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const psdBytes = buildPsdBytes(imgData.data, canvas.width, canvas.height);
  triggerDownload(new Blob([psdBytes], { type: 'application/octet-stream' }), `${filename}.psd`);
}

/**
 * Pure-JS GIF89a Multi-Frame Animated GIF Encoder (216 Web-Safe Palette + Uncompressed LZW Blocks)
 * Guarantees crisp offline animated GIF export for Animation Assist frames!
 */
export function buildAnimatedGifBytes(framesImageData, width, height, delayCs = 12) {
  const out = [];
  const pushBytes = (...arr) => { for (const b of arr) out.push(b & 0xff); };
  const pushU16 = (v) => { out.push(v & 0xff, (v >> 8) & 0xff); };

  // Header GIF89a
  pushBytes(0x47, 0x49, 0x46, 0x38, 0x39, 0x61);
  pushU16(width);
  pushU16(height);
  pushBytes(0xf7, 0x00, 0x00); // Global color table 256 colors (8-bit)

  // Build 6x6x6 RGB color cube (216) + 40 grayscale levels = 256 colors
  for (let r = 0; r < 6; r++) {
    for (let g = 0; g < 6; g++) {
      for (let b = 0; b < 6; b++) {
        pushBytes(r * 51, g * 51, b * 51);
      }
    }
  }
  for (let i = 0; i < 40; i++) {
    const v = Math.round((i / 39) * 255);
    pushBytes(v, v, v);
  }

  // Netscape 2.0 looping extension (infinite loop)
  pushBytes(0x21, 0xff, 0x0b, 0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30, 0x03, 0x01, 0x00, 0x00, 0x00);

  for (const frame of framesImageData) {
    // Graphic Control Extension
    pushBytes(0x21, 0xf9, 0x04, 0x04);
    pushU16(delayCs);
    pushBytes(0x00, 0x00);

    // Image Descriptor
    pushBytes(0x2c);
    pushU16(0); pushU16(0);
    pushU16(width); pushU16(height);
    pushBytes(0x00);

    // Map RGBA pixels to palette index
    const indices = new Uint8Array(width * height);
    const d = frame.data;
    for (let p = 0; p < width * height; p++) {
      const r = d[p * 4];
      const g = d[p * 4 + 1];
      const b = d[p * 4 + 2];
      const ri = Math.round((r / 255) * 5);
      const gi = Math.round((g / 255) * 5);
      const bi = Math.round((b / 255) * 5);
      indices[p] = ri * 36 + gi * 6 + bi;
    }

    // Minimal valid LZW stream (8-bit min code size, 9-bit codes with frequent Clear codes)
    const minCodeSize = 8;
    const clearCode = 256;
    const eoiCode = 257;
    pushBytes(minCodeSize);

    const subBlock = [];
    let bitBuf = 0;
    let bitCount = 0;

    function emitCode9(code) {
      bitBuf |= (code << bitCount);
      bitCount += 9;
      while (bitCount >= 8) {
        subBlock.push(bitBuf & 0xff);
        bitBuf >>= 8;
        bitCount -= 8;
        if (subBlock.length === 255) {
          out.push(255);
          for (let i = 0; i < 255; i++) out.push(subBlock[i]);
          subBlock.length = 0;
        }
      }
    }

    emitCode9(clearCode);
    let sinceClear = 0;
    for (let i = 0; i < indices.length; i++) {
      emitCode9(indices[i]);
      sinceClear++;
      if (sinceClear >= 250) {
        emitCode9(clearCode);
        sinceClear = 0;
      }
    }
    emitCode9(eoiCode);
    if (bitCount > 0) subBlock.push(bitBuf & 0xff);
    if (subBlock.length > 0) {
      out.push(subBlock.length);
      for (let i = 0; i < subBlock.length; i++) out.push(subBlock[i]);
    }
    pushBytes(0x00); // Block terminator
  }

  pushBytes(0x3b); // Trailer
  return new Uint8Array(out);
}

export function exportAnimatedGif(engine, fps = 8, filename = 'animation') {
  const maxW = 480;
  const scale = Math.min(1, maxW / engine.width);
  const w = Math.max(32, Math.round(engine.width * scale));
  const h = Math.max(32, Math.round(engine.height * scale));
  const tmp = document.createElement('canvas');
  tmp.width = w;
  tmp.height = h;
  const ctx = tmp.getContext('2d', { willReadFrequently: true });

  const frames = engine.layers.map((layer) => {
    ctx.clearRect(0, 0, w, h);
    if (engine.backgroundVisible) {
      ctx.fillStyle = engine.backgroundColor;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(layer.canvas, 0, 0, w, h);
    return ctx.getImageData(0, 0, w, h);
  });

  const delayCs = Math.max(3, Math.round(100 / Math.max(1, fps)));
  const gifBytes = buildAnimatedGifBytes(frames, w, h, delayCs);
  triggerDownload(new Blob([gifBytes], { type: 'image/gif' }), `${filename}.gif`);
}

export function exportAllLayersPng(engine) {
  engine.layers.forEach((layer, i) => {
    setTimeout(() => {
      exportImage(layer.canvas, 'png', `${engine.projectName || 'layer'}_${i + 1}_${layer.name}`);
    }, i * 180);
  });
}
