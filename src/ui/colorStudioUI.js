/**
 * Procreate 5-Tab Color Studio (Disc, Classic, Harmony, Value, Palettes)
 * Exact visual match to Image 10 + Drag-to-ColorDrop from the top-right color circle!
 */

import { hsvToRgb, rgbToHsv, rgbToHex, hexToRgbTuple } from '../engine/adjustments.js';

export function initColorStudioUI({ store, onColorChange }) {
  const tabContent = document.getElementById('color-tab-content');
  const historyBar = document.getElementById('color-history-bar');
  const tabsNav = document.getElementById('color-bottom-tabs');
  const prevSwatch = document.getElementById('color-prev-swatch');
  const currSwatch = document.getElementById('color-curr-swatch');

  let activeTab = 'disc';
  let harmonyType = 'complementary';
  let h = 210, s = 0.85, v = 0.12;

  function syncFromHex(hex) {
    const [r, g, b] = hexToRgbTuple(hex);
    const [nh, ns, nv] = rgbToHsv(r, g, b);
    if (ns > 0.001) h = nh;
    s = ns;
    v = nv;
  }

  function applyHSV(nh, ns, nv, commitHistory = false) {
    h = ((nh % 360) + 360) % 360;
    s = Math.max(0, Math.min(1, ns));
    v = Math.max(0, Math.min(1, nv));
    const [r, g, b] = hsvToRgb(h, s, v);
    const hex = rgbToHex(r, g, b);
    onColorChange(hex, commitHistory);
  }

  prevSwatch.addEventListener('click', () => {
    const prev = store.get('previousColor');
    if (prev) {
      syncFromHex(prev);
      onColorChange(prev, true);
      render();
    }
  });

  tabsNav.querySelectorAll('.color-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.ctab;
      tabsNav.querySelectorAll('.color-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
      render();
    });
  });

  function renderHistory() {
    const hist = store.get('colorHistory') || [];
    historyBar.innerHTML = '';
    for (const c of hist) {
      const sw = document.createElement('button');
      sw.className = 'history-swatch';
      sw.style.background = c;
      sw.title = c;
      sw.addEventListener('click', () => {
        syncFromHex(c);
        onColorChange(c, false);
        render();
      });
      historyBar.appendChild(sw);
    }
  }

  function render() {
    const currHex = store.get('color');
    const prevHex = store.get('previousColor');
    currSwatch.style.background = currHex;
    prevSwatch.style.background = prevHex;
    renderHistory();

    tabContent.innerHTML = '';
    if (activeTab === 'disc') renderDiscTab();
    else if (activeTab === 'classic') renderClassicTab();
    else if (activeTab === 'harmony') renderHarmonyTab();
    else if (activeTab === 'value') renderValueTab();
    else if (activeTab === 'palettes') renderPalettesTab();
  }

  // ==================== 1. PROCREATE DISC ====================
  function renderDiscTab() {
    const canvas = document.createElement('canvas');
    canvas.className = 'color-disc-canvas';
    canvas.width = 236;
    canvas.height = 236;
    tabContent.appendChild(canvas);

    const cx = 118, cy = 118, outerR = 112, innerR = 86, discR = 78;

    function drawDisc() {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, 236, 236);

      // Outer Hue Ring
      for (let deg = 0; deg < 360; deg += 1) {
        const a0 = ((deg - 1) * Math.PI) / 180;
        const a1 = ((deg + 1.5) * Math.PI) / 180;
        ctx.beginPath();
        ctx.arc(cx, cy, (outerR + innerR) * 0.5, a0, a1);
        ctx.strokeStyle = `hsl(${deg}, 100%, 50%)`;
        ctx.lineWidth = outerR - innerR;
        ctx.stroke();
      }

      // Inner SV Circle clipped
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, discR, 0, Math.PI * 2);
      ctx.clip();

      const [hr, hg, hb] = hsvToRgb(h, 1, 1);
      ctx.fillStyle = rgbToHex(hr, hg, hb);
      ctx.fillRect(cx - discR, cy - discR, discR * 2, discR * 2);

      const whiteGrad = ctx.createLinearGradient(cx - discR, cy, cx + discR, cy);
      whiteGrad.addColorStop(0, '#ffffff');
      whiteGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = whiteGrad;
      ctx.fillRect(cx - discR, cy - discR, discR * 2, discR * 2);

      const blackGrad = ctx.createLinearGradient(cx, cy - discR, cx, cy + discR);
      blackGrad.addColorStop(0, 'rgba(0,0,0,0)');
      blackGrad.addColorStop(1, '#000000');
      ctx.fillStyle = blackGrad;
      ctx.fillRect(cx - discR, cy - discR, discR * 2, discR * 2);
      ctx.restore();

      // Hue knob
      const hRad = (h * Math.PI) / 180;
      const hx = cx + Math.cos(hRad) * ((outerR + innerR) * 0.5);
      const hy = cy + Math.sin(hRad) * ((outerR + innerR) * 0.5);
      drawKnob(ctx, hx, hy, 9, `hsl(${h},100%,50%)`);

      // SV knob inside disc
      const svx = cx - discR + s * (discR * 2);
      const svy = cy - discR + (1 - v) * (discR * 2);
      // Clamp visually to circle
      const ddx = svx - cx, ddy = svy - cy;
      const dd = Math.hypot(ddx, ddy);
      const clampScale = dd > discR - 5 ? (discR - 5) / dd : 1;
      drawKnob(ctx, cx + ddx * clampScale, cy + ddy * clampScale, 8, store.get('color'));
    }

    let mode = null;
    function handlePtr(e, commit = false) {
      const r = canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 236;
      const y = ((e.clientY - r.top) / r.height) * 236;
      const dx = x - cx, dy = y - cy;
      const dist = Math.hypot(dx, dy);
      if (!mode) mode = dist >= innerR - 2 ? 'hue' : 'sv';

      if (mode === 'hue') {
        const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
        applyHSV(ang, s, v, commit);
      } else {
        const ns = (x - (cx - discR)) / (discR * 2);
        const nv = 1 - (y - (cy - discR)) / (discR * 2);
        applyHSV(h, ns, nv, commit);
      }
      drawDisc();
    }

    canvas.addEventListener('pointerdown', (e) => {
      mode = null;
      canvas.setPointerCapture(e.pointerId);
      handlePtr(e, false);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.buttons) handlePtr(e, false);
    });
    canvas.addEventListener('pointerup', (e) => {
      handlePtr(e, true);
      mode = null;
    });

    drawDisc();
  }

  // ==================== 2. PROCREATE CLASSIC (Exact Image 10!) ====================
  function renderClassicTab() {
    const svCanvas = document.createElement('canvas');
    svCanvas.className = 'color-classic-sv';
    svCanvas.width = 284;
    svCanvas.height = 156;
    tabContent.appendChild(svCanvas);

    const slidersWrap = document.createElement('div');
    slidersWrap.style.cssText = 'width:100%;display:flex;flex-direction:column;gap:8px;';
    slidersWrap.innerHTML = `
      <input id="cls-hue" type="range" min="0" max="360" value="${Math.round(h)}" style="width:100%;height:10px;background:linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)" />
      <input id="cls-sat" type="range" min="0" max="100" value="${Math.round(s * 100)}" style="width:100%;height:8px" />
      <input id="cls-val" type="range" min="0" max="100" value="${Math.round(v * 100)}" style="width:100%;height:8px" />
    `;
    tabContent.appendChild(slidersWrap);

    function drawSV() {
      const ctx = svCanvas.getContext('2d');
      const [hr, hg, hb] = hsvToRgb(h, 1, 1);
      ctx.fillStyle = rgbToHex(hr, hg, hb);
      ctx.fillRect(0, 0, 284, 156);
      const wg = ctx.createLinearGradient(0, 0, 284, 0);
      wg.addColorStop(0, '#fff'); wg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = wg; ctx.fillRect(0, 0, 284, 156);
      const bg = ctx.createLinearGradient(0, 0, 0, 156);
      bg.addColorStop(0, 'rgba(0,0,0,0)'); bg.addColorStop(1, '#000');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 284, 156);
      drawKnob(ctx, s * 284, (1 - v) * 156, 8, store.get('color'));
    }

    function pickSV(e, commit = false) {
      const r = svCanvas.getBoundingClientRect();
      const ns = (e.clientX - r.left) / r.width;
      const nv = 1 - (e.clientY - r.top) / r.height;
      applyHSV(h, ns, nv, commit);
      slidersWrap.querySelector('#cls-sat').value = Math.round(s * 100);
      slidersWrap.querySelector('#cls-val').value = Math.round(v * 100);
      drawSV();
    }

    svCanvas.addEventListener('pointerdown', (e) => { svCanvas.setPointerCapture(e.pointerId); pickSV(e); });
    svCanvas.addEventListener('pointermove', (e) => { if (e.buttons) pickSV(e); });
    svCanvas.addEventListener('pointerup', (e) => pickSV(e, true));

    slidersWrap.querySelector('#cls-hue').addEventListener('input', (e) => { applyHSV(Number(e.target.value), s, v); drawSV(); });
    slidersWrap.querySelector('#cls-sat').addEventListener('input', (e) => { applyHSV(h, Number(e.target.value) / 100, v); drawSV(); });
    slidersWrap.querySelector('#cls-val').addEventListener('input', (e) => { applyHSV(h, s, Number(e.target.value) / 100); drawSV(); });

    drawSV();
  }

  // ==================== 3. HARMONY ====================
  function renderHarmonyTab() {
    const sel = document.createElement('select');
    sel.style.cssText = 'width:100%;padding:6px 10px;border-radius:8px;background:var(--bg-input);border:1px solid var(--border-subtle);';
    sel.innerHTML = `
      <option value="complementary" ${harmonyType === 'complementary' ? 'selected' : ''}>Complementary — متكامل</option>
      <option value="analogous" ${harmonyType === 'analogous' ? 'selected' : ''}>Analogous — متجاور</option>
      <option value="triadic" ${harmonyType === 'triadic' ? 'selected' : ''}>Triadic — ثلاثي</option>
      <option value="tetradic" ${harmonyType === 'tetradic' ? 'selected' : ''}>Tetradic — رباعي</option>
    `;
    sel.addEventListener('change', (e) => { harmonyType = e.target.value; render(); });
    tabContent.appendChild(sel);

    const offsets = {
      complementary: [0, 180],
      analogous: [-30, 0, 30],
      triadic: [0, 120, 240],
      tetradic: [0, 90, 180, 270],
    }[harmonyType];

    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:8px;width:100%;margin-top:10px;';
    for (const off of offsets) {
      const [r, g, b] = hsvToRgb((h + off + 360) % 360, Math.max(0.25, s), Math.max(0.35, v));
      const hx = rgbToHex(r, g, b);
      const tile = document.createElement('button');
      tile.style.cssText = `flex:1;height:120px;border-radius:12px;background:${hx};border:1px solid rgba(255,255,255,0.2);display:flex;align-items:flex-end;justify-content:center;padding:8px;font-size:10px;font-weight:700;color:#fff;text-shadow:0 1px 3px #000;`;
      tile.textContent = hx.toUpperCase();
      tile.addEventListener('click', () => {
        syncFromHex(hx);
        onColorChange(hx, true);
        render();
      });
      row.appendChild(tile);
    }
    tabContent.appendChild(row);
  }

  // ==================== 4. VALUE (HSB / RGB / HEX) ====================
  function renderValueTab() {
    const [r, g, b] = hsvToRgb(h, s, v);
    const hex = rgbToHex(r, g, b);
    const wrap = document.createElement('div');
    wrap.style.cssText = 'width:100%;display:flex;flex-direction:column;gap:8px;';
    wrap.innerHTML = `
      <div class="form-row"><label>HEX</label><input id="val-hex" type="text" value="${hex.toUpperCase()}" /></div>
      <div class="form-row"><label>R (${r})</label><input id="val-r" type="range" min="0" max="255" value="${r}" /></div>
      <div class="form-row"><label>G (${g})</label><input id="val-g" type="range" min="0" max="255" value="${g}" /></div>
      <div class="form-row"><label>B (${b})</label><input id="val-b" type="range" min="0" max="255" value="${b}" /></div>
    `;
    tabContent.appendChild(wrap);

    const updateRgb = () => {
      const nr = Number(wrap.querySelector('#val-r').value);
      const ng = Number(wrap.querySelector('#val-g').value);
      const nb = Number(wrap.querySelector('#val-b').value);
      const nextHex = rgbToHex(nr, ng, nb);
      syncFromHex(nextHex);
      onColorChange(nextHex, true);
      render();
    };
    wrap.querySelector('#val-r').addEventListener('change', updateRgb);
    wrap.querySelector('#val-g').addEventListener('change', updateRgb);
    wrap.querySelector('#val-b').addEventListener('change', updateRgb);
    wrap.querySelector('#val-hex').addEventListener('change', (e) => {
      const raw = e.target.value.trim();
      if (/^#?[0-9a-fA-F]{6}$/.test(raw)) {
        const clean = raw.startsWith('#') ? raw : `#${raw}`;
        syncFromHex(clean);
        onColorChange(clean, true);
        render();
      }
    });
  }

  // ==================== 5. PALETTES ====================
  function renderPalettesTab() {
    const list = document.createElement('div');
    list.style.cssText = 'width:100%;max-height:240px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;';
    const palettes = store.get('palettes') || [];
    for (const pal of palettes) {
      const card = document.createElement('div');
      card.className = 'palette-card';
      card.innerHTML = `<div class="palette-card-header"><span>${pal.name}</span><button class="pal-add" title="إضافة اللون الحالي للوحة">+</button></div>`;
      const swGrid = document.createElement('div');
      swGrid.className = 'palette-swatches';
      for (const col of pal.colors) {
        const sw = document.createElement('button');
        sw.className = 'palette-swatch';
        sw.style.background = col;
        sw.title = col;
        sw.addEventListener('click', () => {
          syncFromHex(col);
          onColorChange(col, true);
          render();
        });
        swGrid.appendChild(sw);
      }
      card.querySelector('.pal-add').addEventListener('click', () => {
        pal.colors.push(store.get('color'));
        store.set({ palettes: [...palettes] });
        render();
      });
      card.appendChild(swGrid);
      list.appendChild(card);
    }
    tabContent.appendChild(list);
  }

  function drawKnob(ctx, x, y, r, fill) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.stroke();
    ctx.restore();
  }

  syncFromHex(store.get('color'));
  store.subscribe(['color', 'colorHistory'], () => {
    syncFromHex(store.get('color'));
    if (!document.getElementById('popover-color').classList.contains('hidden')) {
      render();
    }
  });

  render();
  return { render };
}
