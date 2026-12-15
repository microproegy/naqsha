/**
 * Procedural Vector Arabic Calligraphy Diacritics (Tashkeel), Diamond Dots,
 * Ornaments (Hilya/Zakhrafa) & Letterform Guide Stamps.
 * Matches the stamp brushes seen in Procreate Arabic Calligraphy reference images 1, 2, 3, 11.
 */

export const TASHKEEL_ITEMS = [
  { id: 'dot1', label: 'نقطة', glyph: '◆', name: 'نقطة مفردة معينة' },
  { id: 'dot2', label: 'نقطتان', glyph: '◆◆', name: 'نقطتان (ثلث/نسخ)' },
  { id: 'dot3', label: '٣ نقاط', glyph: '▲', name: 'ثلاث نقاط كلاسيك' },
  { id: 'dot-ruqah-2', label: 'شرطة رقعة', glyph: '▬', name: 'نقطتان رقعة' },
  { id: 'dot-ruqah-3', label: '٨ رقعة', glyph: '⌃', name: 'ثلاث نقاط رقعة' },
  { id: 'dot-round', label: 'دائرية', glyph: '●', name: 'نقطة خط حر دائرية' },
  { id: 'fatha', label: 'فتحة', glyph: 'َ', name: 'فتحة كلاسيكية' },
  { id: 'kasra', label: 'كسرة', glyph: 'ِ', name: 'كسرة' },
  { id: 'damma', label: 'ضمة', glyph: 'ُ', name: 'ضمة (ثلث/نسخ)' },
  { id: 'shadda', label: 'شدة', glyph: 'ّ', name: 'شدة مزخرفة' },
  { id: 'sukoon', label: 'سكون', glyph: 'ْ', name: 'سكون' },
  { id: 'tanween', label: 'تنوين', glyph: 'ً', name: 'تنوين فتح' },
  { id: 'madda', label: 'مدة', glyph: 'ٓ', name: 'مدة ثلث' },
  { id: 'hamza', label: 'همزة', glyph: 'ء', name: 'همزة قطع' },
  { id: 'mizan-v', label: 'ميزان', glyph: '∨', name: 'زخرفة ٧ (ميزان)' },
  { id: 'sifr', label: 'هلال/صفر', glyph: '◡', name: 'قوس زخرفي (حلية)' },
  { id: 'kaf-mark', label: 'شارة ك', glyph: 'ك', name: 'همزة كاف' },
  { id: 'heart-orn', label: 'قلب', glyph: '♥', name: 'إضافة قلب (خط حر)' },
];

/**
 * Draws a razor-sharp calligraphic diacritic or ornament centered at (x, y)
 * scaled by `size` (radius-like unit) and rotated by `angleDeg`.
 */
export function drawTashkeelStamp(ctx, stampId, x, y, size, color, angleDeg = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((angleDeg * Math.PI) / 180);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const s = Math.max(4, size);

  switch (stampId) {
    case 'dot1':
      drawDiamond(ctx, 0, 0, s * 0.55, s * 0.55, -10);
      break;

    case 'dot2':
      drawDiamond(ctx, -s * 0.52, s * 0.08, s * 0.44, s * 0.44, -10);
      drawDiamond(ctx, s * 0.52, -s * 0.08, s * 0.44, s * 0.44, -10);
      break;

    case 'dot3':
      drawDiamond(ctx, 0, -s * 0.52, s * 0.42, s * 0.42, -8);
      drawDiamond(ctx, -s * 0.52, s * 0.36, s * 0.42, s * 0.42, -8);
      drawDiamond(ctx, s * 0.52, s * 0.36, s * 0.42, s * 0.42, -8);
      break;

    case 'dot-ruqah-2':
      ctx.beginPath();
      ctx.moveTo(-s * 0.85, s * 0.25);
      ctx.quadraticCurveTo(0, -s * 0.05, s * 0.85, -s * 0.28);
      ctx.lineTo(s * 0.72, s * 0.14);
      ctx.quadraticCurveTo(0, s * 0.35, -s * 0.78, s * 0.55);
      ctx.closePath();
      ctx.fill();
      break;

    case 'dot-ruqah-3':
      ctx.beginPath();
      ctx.moveTo(-s * 0.75, s * 0.55);
      ctx.quadraticCurveTo(-s * 0.2, -s * 0.15, 0, -s * 0.65);
      ctx.quadraticCurveTo(s * 0.28, -s * 0.05, s * 0.82, s * 0.45);
      ctx.lineTo(s * 0.52, s * 0.65);
      ctx.quadraticCurveTo(s * 0.12, s * 0.15, -s * 0.02, -s * 0.22);
      ctx.quadraticCurveTo(-s * 0.22, s * 0.2, -s * 0.55, s * 0.72);
      ctx.closePath();
      ctx.fill();
      break;

    case 'dot-round':
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.52, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'fatha':
    case 'kasra':
      ctx.beginPath();
      ctx.moveTo(s * 0.95, -s * 0.42);
      ctx.quadraticCurveTo(s * 0.1, -s * 0.12, -s * 0.95, s * 0.22);
      ctx.lineTo(-s * 0.85, s * 0.48);
      ctx.quadraticCurveTo(s * 0.15, s * 0.14, s * 0.98, -s * 0.18);
      ctx.closePath();
      ctx.fill();
      break;

    case 'tanween':
      for (const dy of [-s * 0.36, s * 0.36]) {
        ctx.beginPath();
        ctx.moveTo(s * 0.85, dy - s * 0.32);
        ctx.quadraticCurveTo(0, dy - s * 0.05, -s * 0.85, dy + s * 0.22);
        ctx.lineTo(-s * 0.78, dy + s * 0.42);
        ctx.quadraticCurveTo(0, dy + s * 0.15, s * 0.88, dy - s * 0.12);
        ctx.closePath();
        ctx.fill();
      }
      break;

    case 'damma':
      // Classic calligraphy Damma (miniature Waw)
      ctx.beginPath();
      ctx.moveTo(s * 0.15, -s * 0.72);
      ctx.bezierCurveTo(s * 0.65, -s * 0.72, s * 0.72, -s * 0.05, s * 0.18, s * 0.12);
      ctx.bezierCurveTo(-s * 0.35, s * 0.22, -s * 0.32, -s * 0.55, s * 0.15, -s * 0.72);
      ctx.fill();
      // Cutout eye
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(s * 0.15, -s * 0.32, s * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // Tail
      ctx.beginPath();
      ctx.moveTo(s * 0.5, -s * 0.12);
      ctx.quadraticCurveTo(s * 0.45, s * 0.7, -s * 0.82, s * 0.82);
      ctx.quadraticCurveTo(s * 0.12, s * 0.45, s * 0.25, -s * 0.05);
      ctx.closePath();
      ctx.fill();
      break;

    case 'shadda':
      ctx.beginPath();
      ctx.moveTo(-s * 0.85, -s * 0.48);
      ctx.quadraticCurveTo(-s * 0.55, s * 0.58, -s * 0.15, s * 0.25);
      ctx.quadraticCurveTo(-s * 0.05, -s * 0.35, 0, -s * 0.55);
      ctx.quadraticCurveTo(s * 0.08, s * 0.55, s * 0.52, s * 0.22);
      ctx.quadraticCurveTo(s * 0.85, -s * 0.1, s * 0.88, -s * 0.52);
      ctx.lineWidth = Math.max(2, s * 0.26);
      ctx.stroke();
      break;

    case 'sukoon':
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.46, Math.PI * 0.15, Math.PI * 1.85);
      ctx.lineWidth = Math.max(2, s * 0.22);
      ctx.stroke();
      break;

    case 'madda':
      ctx.beginPath();
      ctx.moveTo(-s * 1.15, s * 0.28);
      ctx.bezierCurveTo(-s * 0.55, -s * 0.55, s * 0.45, s * 0.55, s * 1.15, -s * 0.28);
      ctx.bezierCurveTo(s * 0.45, s * 0.18, -s * 0.55, -s * 0.18, -s * 1.15, s * 0.28);
      ctx.closePath();
      ctx.fill();
      break;

    case 'hamza':
      ctx.beginPath();
      ctx.moveTo(s * 0.52, -s * 0.48);
      ctx.bezierCurveTo(s * 0.12, -s * 0.82, -s * 0.58, -s * 0.42, -s * 0.22, s * 0.05);
      ctx.lineTo(s * 0.62, s * 0.12);
      ctx.quadraticCurveTo(0, s * 0.42, -s * 0.72, s * 0.68);
      ctx.lineWidth = Math.max(2, s * 0.24);
      ctx.stroke();
      break;

    case 'mizan-v':
      ctx.beginPath();
      ctx.moveTo(-s * 0.55, -s * 0.58);
      ctx.quadraticCurveTo(-s * 0.15, s * 0.25, 0, s * 0.65);
      ctx.quadraticCurveTo(s * 0.25, s * 0.1, s * 0.62, -s * 0.62);
      ctx.lineTo(s * 0.32, -s * 0.56);
      ctx.quadraticCurveTo(s * 0.08, 0, -s * 0.02, s * 0.28);
      ctx.quadraticCurveTo(-s * 0.16, -s * 0.08, -s * 0.34, -s * 0.52);
      ctx.closePath();
      ctx.fill();
      break;

    case 'sifr':
      ctx.beginPath();
      ctx.moveTo(-s * 0.85, -s * 0.15);
      ctx.quadraticCurveTo(0, s * 0.75, s * 0.85, -s * 0.22);
      ctx.quadraticCurveTo(0, s * 0.35, -s * 0.85, -s * 0.15);
      ctx.closePath();
      ctx.fill();
      break;

    case 'kaf-mark':
      ctx.beginPath();
      ctx.moveTo(s * 0.48, -s * 0.55);
      ctx.lineTo(-s * 0.35, -s * 0.08);
      ctx.lineTo(s * 0.38, s * 0.06);
      ctx.lineTo(-s * 0.55, s * 0.58);
      ctx.lineWidth = Math.max(2, s * 0.22);
      ctx.stroke();
      break;

    case 'heart-orn':
      ctx.beginPath();
      ctx.moveTo(0, s * 0.65);
      ctx.bezierCurveTo(-s * 0.95, s * 0.05, -s * 0.92, -s * 0.78, 0, -s * 0.25);
      ctx.bezierCurveTo(s * 0.92, -s * 0.78, s * 0.95, s * 0.05, 0, s * 0.65);
      ctx.closePath();
      ctx.fill();
      break;

    default:
      drawDiamond(ctx, 0, 0, s * 0.5, s * 0.5, 0);
  }
  ctx.restore();
}

function drawDiamond(ctx, cx, cy, rx, ry, rotDeg = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((rotDeg * Math.PI) / 180);
  ctx.beginPath();
  ctx.moveTo(0, -ry);
  ctx.lineTo(rx, 0);
  ctx.lineTo(0, ry);
  ctx.lineTo(-rx, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draws an Arabic Calligraphic Letterform Stamp (حروفيات)
 */
export function drawLetterStamp(ctx, letter, style, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontMap = {
    thuluth: `700 ${Math.round(size * 2.1)}px "Traditional Arabic", "Amiri", "Sakkal Majalla", serif`,
    diwani: `italic 700 ${Math.round(size * 2.1)}px "Andalus", "Traditional Arabic", serif`,
    farsi: `italic 600 ${Math.round(size * 2.0)}px "IranNastaliq", "Traditional Arabic", serif`,
    kufic: `800 ${Math.round(size * 1.9)}px "Tahoma", "Segoe UI", sans-serif`,
    freehand: `700 ${Math.round(size * 2.0)}px "Simplified Arabic", "Segoe UI", sans-serif`,
  };
  ctx.font = fontMap[style] || fontMap.thuluth;
  ctx.fillText(letter, 0, 0);
  ctx.restore();
}
