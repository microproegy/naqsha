/**
 * Naqsha Professional Animated Launch Splash Screen
 * Displays on EVERY launch:
 *  - Curved high-res golden Naqsha logo
 *  - Authentic Thuluth verse from Reference Image 3 ("بسم الله الرحمن الرحيم — اقرأ باسم ربك الذي خلق • خلق الإنسان من علق")
 *    revealed progressively right-to-left in rich luminous metallic gold on obsidian
 *  - Realistic animated hand-carved bamboo Qalam reed pen gliding across every stroke
 *    with sparkling gold ink particles
 *  - Loud Oriental Islamic Qanun (آلة القانون) Maqam Hijaz accompaniment
 */

import { QanunPlayer } from '../audio/qanunPlayer.js';

export function runNaqshaSplash({ onComplete } = {}) {
  const splashEl = document.getElementById('naqsha-splash');
  const canvas = document.getElementById('splash-calligraphy-canvas');
  const progressFill = document.getElementById('splash-progress-fill');
  const audioBtn = document.getElementById('splash-audio-btn');
  const skipBtn = document.getElementById('splash-skip-btn');

  if (!splashEl || !canvas) {
    onComplete?.();
    return;
  }

  splashEl.classList.remove('hidden', 'fade-out');
  const qanun = new QanunPlayer();
  let rafId = null;
  let finished = false;
  let audioUnlocked = false;

  async function tryStartQanun() {
    if (audioUnlocked) return;
    const ok = await qanun.playMelody();
    if (ok) {
      audioUnlocked = true;
      audioBtn.textContent = '🔊 عزف القانون الشرقي يعمل';
      audioBtn.classList.add('playing');
    } else {
      audioBtn.textContent = '🔊 اضغط لسماع عزف القانون بصوت عالي';
      audioBtn.classList.remove('playing');
    }
  }

  // Try autoplay immediately on launch + unlock instantly on any touch/click/key
  tryStartQanun();
  const unlockHandler = () => { tryStartQanun(); };
  splashEl.addEventListener('pointerdown', unlockHandler);
  audioBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    tryStartQanun();
  });

  function finishSplash() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(rafId);
    splashEl.removeEventListener('pointerdown', unlockHandler);
    splashEl.classList.add('fade-out');
    setTimeout(() => {
      splashEl.classList.add('hidden');
      onComplete?.();
    }, 520);
    // Let final Qanun resonance ring naturally then fade out gently
    setTimeout(() => qanun.stop(), 1600);
  }

  skipBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    finishSplash();
  });

  // Load authentic Thuluth verse image (Image 3) & convert dark ink into luminous metallic gold
  const verseImg = new Image();
  verseImg.src = './assets/verse-iqra.jpg';

  const goldOffscreen = document.createElement('canvas');
  let goldReady = false;

  verseImg.onload = () => {
    const gw = canvas.width;
    const gh = canvas.height;
    goldOffscreen.width = gw;
    goldOffscreen.height = gh;
    const gctx = goldOffscreen.getContext('2d', { willReadFrequently: true });

    // Fit image centered cleanly
    const padX = 28;
    const padY = 18;
    const scale = Math.min((gw - padX * 2) / verseImg.width, (gh - padY * 2) / verseImg.height);
    const dw = verseImg.width * scale;
    const dh = verseImg.height * scale;
    const ox = (gw - dw) * 0.5;
    const oy = (gh - dh) * 0.5;

    gctx.fillStyle = '#ffffff';
    gctx.fillRect(0, 0, gw, gh);
    gctx.drawImage(verseImg, ox, oy, dw, dh);

    // Extract dark calligraphy ink pixels -> metallic gold gradient alpha mask!
    const imgData = gctx.getImageData(0, 0, gw, gh);
    const d = imgData.data;
    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) {
        const i = (y * gw + x) * 4;
        const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        // Darkness strength (paper is ~235, ink is < 150)
        const ink = Math.max(0, Math.min(1, (215 - lum) / 155));
        if (ink <= 0.04) {
          d[i + 3] = 0;
        } else {
          // Metallic gold shimmer gradient across the Thuluth composition
          const sheen = 0.5 + 0.5 * Math.sin((x / gw) * Math.PI * 2.2 + (y / gh) * 1.6);
          d[i] = Math.round(212 + sheen * 43);      // R: 212..255
          d[i + 1] = Math.round(160 + sheen * 64);  // G: 160..224
          d[i + 2] = Math.round(52 + sheen * 78);   // B: 52..130
          d[i + 3] = Math.round(Math.pow(ink, 0.72) * 255);
        }
      }
    }
    gctx.putImageData(imgData, 0, 0);
    goldReady = true;
  };

  // Multi-stage calligraphic reed pen writing path matching Image 3 layout:
  // Stage 1 (0.00 - 0.34): Top Basmalah ("بسم الله الرحمن الرحيم") right -> left
  // Stage 2 (0.34 - 0.80): Main Thuluth verse ("اقرأ باسم ربك الذي خلق") right -> left
  // Stage 3 (0.80 - 1.00): Left nested cluster ("خلق الإنسان من علق") + diacritic flourish
  const TOTAL_MS = 5600;
  const startTime = performance.now();
  const particles = [];

  const revealMask = document.createElement('canvas');
  revealMask.width = canvas.width;
  revealMask.height = canvas.height;
  const mctx = revealMask.getContext('2d');
  mctx.clearRect(0, 0, revealMask.width, revealMask.height);

  let prevPenX = null;
  let prevPenY = null;

  function drawBambooQalam(ctx, tipX, tipY, tiltOffset = 0) {
    ctx.save();
    ctx.translate(tipX, tipY);
    // Natural right-handed Arabic calligrapher reed tilt (~-34deg)
    ctx.rotate((-34 + tiltOffset) * (Math.PI / 180));

    // Glowing gold ink drop at the chisel tip
    const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 22);
    glow.addColorStop(0, 'rgba(255, 240, 175, 0.95)');
    glow.addColorStop(0.45, 'rgba(229, 184, 75, 0.45)');
    glow.addColorStop(1, 'rgba(229, 184, 75, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();

    // Carved chisel nib (سن البوصة المشطوفة)
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(14, -6);
    ctx.lineTo(36, -11);
    ctx.lineTo(36, 9);
    ctx.lineTo(12, 6);
    ctx.closePath();
    const nibGrad = ctx.createLinearGradient(0, -10, 36, 10);
    nibGrad.addColorStop(0, '#5a3a18');
    nibGrad.addColorStop(0.45, '#b8823c');
    nibGrad.addColorStop(1, '#7c4e21');
    ctx.fillStyle = nibGrad;
    ctx.fill();

    // Center ink slit (شق القصب)
    ctx.strokeStyle = '#1b1108';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.lineTo(24, 0);
    ctx.stroke();

    // Bamboo reed shaft (بوصة القصب الطبيعية)
    const shaftGrad = ctx.createLinearGradient(36, -13, 36, 13);
    shaftGrad.addColorStop(0, '#9c6c34');
    shaftGrad.addColorStop(0.35, '#e0b76d');
    shaftGrad.addColorStop(0.7, '#b57e39');
    shaftGrad.addColorStop(1, '#5e3c18');
    ctx.fillStyle = shaftGrad;
    ctx.beginPath();
    ctx.roundRect(34, -12, 160, 22, 5);
    ctx.fill();

    // Bamboo reed node rings (عقدة البوص)
    ctx.strokeStyle = 'rgba(72, 42, 14, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(95, -12); ctx.lineTo(95, 10);
    ctx.moveTo(100, -12); ctx.lineTo(100, 10);
    ctx.stroke();

    // Gold decorative ferrule ring
    ctx.fillStyle = '#f5d26b';
    ctx.fillRect(34, -12, 5, 22);

    ctx.restore();
  }

  function frame(now) {
    if (finished) return;
    const elapsed = now - startTime;
    const p = Math.min(1, elapsed / TOTAL_MS);
    progressFill.style.width = `${Math.round(p * 100)}%`;

    const w = canvas.width;
    const h = canvas.height;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    // Compute calligraphy reed position along the 3 authentic Thuluth lines
    let penX, penY, bandH, tiltOsc;
    if (p < 0.34) {
      // Stage 1: Top Basmalah (right -> left)
      const u = p / 0.34;
      penX = w * (0.85 - u * 0.68);
      penY = h * 0.21 + Math.sin(u * Math.PI * 10) * 16;
      bandH = h * 0.34;
      tiltOsc = Math.sin(u * Math.PI * 12) * 5;
    } else if (p < 0.80) {
      // Stage 2: Main monumental Thuluth line ("اقرأ باسم ربك الذي خلق") right -> left
      const u = (p - 0.34) / 0.46;
      penX = w * (0.94 - u * 0.78);
      penY = h * 0.64 + Math.sin(u * Math.PI * 14) * 34;
      bandH = h * 0.58;
      tiltOsc = Math.sin(u * Math.PI * 16) * 7;
    } else {
      // Stage 3: Left nested cluster ("خلق الإنسان من علق") + final golden reveal
      const u = (p - 0.80) / 0.20;
      penX = w * (0.20 - u * 0.14);
      penY = h * (0.48 + Math.sin(u * Math.PI * 6) * 0.16);
      bandH = h * 0.62;
      tiltOsc = Math.sin(u * Math.PI * 8) * 6;
    }

    // Paint soft reveal stroke onto mask canvas right behind the Qalam tip
    mctx.save();
    mctx.fillStyle = '#ffffff';
    mctx.beginPath();
    mctx.ellipse(penX, penY, 44, bandH * 0.55, 0, 0, Math.PI * 2);
    mctx.fill();
    if (prevPenX !== null && Math.hypot(penX - prevPenX, penY - prevPenY) < 160) {
      mctx.strokeStyle = '#ffffff';
      mctx.lineWidth = bandH * 0.92;
      mctx.lineCap = 'round';
      mctx.beginPath();
      mctx.moveTo(prevPenX, prevPenY);
      mctx.lineTo(penX, penY);
      mctx.stroke();
    }
    if (p > 0.94) {
      mctx.globalAlpha = (p - 0.94) / 0.06;
      mctx.fillRect(0, 0, w, h);
    }
    mctx.restore();

    prevPenX = penX;
    prevPenY = penY;

    // Composite revealed golden Thuluth calligraphy
    if (goldReady) {
      const comp = document.createElement('canvas');
      comp.width = w; comp.height = h;
      const cctx = comp.getContext('2d');
      cctx.drawImage(revealMask, 0, 0);
      cctx.globalCompositeOperation = 'source-in';
      cctx.drawImage(goldOffscreen, 0, 0);

      // Soft warm golden calligraphy glow
      ctx.save();
      ctx.shadowColor = 'rgba(229, 184, 75, 0.35)';
      ctx.shadowBlur = 14;
      ctx.drawImage(comp, 0, 0);
      ctx.restore();
    } else {
      // Instant fallback while image decodes
      ctx.save();
      ctx.fillStyle = '#e5b84b';
      ctx.font = '700 58px "Traditional Arabic", serif';
      ctx.textAlign = 'center';
      ctx.direction = 'rtl';
      ctx.fillText('اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ', w * 0.5, h * 0.55);
      ctx.restore();
    }

    // Emit golden ink sparkles from the moving Qalam tip
    if (p < 0.96 && Math.random() < 0.72) {
      particles.push({
        x: penX + (Math.random() - 0.5) * 14,
        y: penY + (Math.random() - 0.5) * 18,
        vx: (Math.random() - 0.5) * 1.4,
        vy: -0.4 - Math.random() * 1.2,
        life: 1,
        r: 1.4 + Math.random() * 2.4,
      });
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.life -= 0.032;
      if (pt.life <= 0) {
        particles.splice(i, 1);
      } else {
        ctx.save();
        ctx.globalAlpha = pt.life;
        ctx.fillStyle = '#ffe999';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Draw the animated bamboo Qalam writing pen
    if (p < 0.98) {
      drawBambooQalam(ctx, penX, penY, tiltOsc);
    }

    if (p >= 1) {
      setTimeout(() => finishSplash(), 650);
    } else {
      rafId = requestAnimationFrame(frame);
    }
  }

  rafId = requestAnimationFrame(frame);
}
