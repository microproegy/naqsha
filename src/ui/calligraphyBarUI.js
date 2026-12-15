/**
 * Naqsha Arabic Calligraphy Quick Dock, S-Pen Qalam Radial Dial,
 * One-Tap Tashkeel Strip & Mashq (Tracing/Text) Panel.
 */

import { TASHKEEL_ITEMS } from '../brushes/tashkeelVectors.js';
import { getArabicFontSpec } from '../engine/drawingGuides.js';

const SCRIPT_PRESETS = {
  thuluth: { brushId: 'end-thuluth-1', angle: 70, guide: 'calligraphy', toast: 'خط الثلث الكلاسيكي — زاوية القصب 70°' },
  naskh: { brushId: 'end-naskh-1', angle: 65, guide: 'calligraphy', toast: 'خط النسخ الأصيل — زاوية القصب 65°' },
  ruqah: { brushId: 'end-ruqah', angle: 52, guide: 'calligraphy', toast: 'خط الرقعة — زاوية القصب 52°' },
  diwani: { brushId: 'end-diwani-1', angle: 60, guide: 'calligraphy', toast: 'الخط الديواني — زاوية القصب 60°' },
  farsi: { brushId: 'end-farsi', angle: 76, guide: 'calligraphy', toast: 'الخط الفارسي (النستعليق) — زاوية 76°' },
  sunbuli: { brushId: 'end-sunbuli', angle: 74, guide: 'calligraphy', toast: 'الخط السنبلي — زاوية القصب 74°' },
  kufic: { brushId: 'kufic-square', angle: 0, guide: 'grid', toast: 'الخط الكوفي المربع — تم تفعيل الشبكة الهندسية' },
  freehand: { brushId: 'brush-3d-inflated', angle: 0, guide: null, toast: 'الخط الحر ثلاثي الأبعاد 3D' },
};

export function initCalligraphyBarUI({ store, engine, onSelectBrushById, onSyncSliders, onToast }) {
  const dock = document.getElementById('calligraphy-dock');
  const angleSlider = document.getElementById('dock-angle-slider');
  const angleVal = document.getElementById('dock-angle-val');
  const topBrushLabel = document.getElementById('active-brush-label');
  const topAngleLabel = document.getElementById('active-angle-label');
  const tashkeelStrip = document.getElementById('tashkeel-strip');
  const mashqPanel = document.getElementById('mashq-panel');

  // S-Pen Quick Radial Dial
  const spenDial = document.getElementById('spen-quick-dial');
  const spenDialBlade = document.getElementById('spen-dial-blade');
  const spenDialReadout = document.getElementById('spen-dial-readout');
  const spenDialAngle = document.getElementById('spen-dial-angle');
  const spenDialSize = document.getElementById('spen-dial-size');
  const spenSpinBtn = document.getElementById('btn-spen-spin-mode');

  function updateSpenDialVisuals() {
    const ang = store.get('nibAngle');
    const sz = store.get('brushSize');
    spenDialBlade.style.transform = `rotate(${-ang}deg)`;
    spenDialBlade.style.width = `${Math.max(16, Math.min(84, sz * 1.15))}px`;
    spenDialReadout.textContent = `${Math.round(ang)}° • ${Math.round(sz)}px`;
    spenDialAngle.value = Math.round(ang);
    spenDialSize.value = Math.round(sz);
  }

  function openSpenDialAt(x, y) {
    updateSpenDialVisuals();
    spenDial.classList.remove('hidden');
    const left = Math.max(12, Math.min(window.innerWidth - 270, x - 128));
    const top = Math.max(56, Math.min(window.innerHeight - 290, y - 130));
    spenDial.style.left = `${left}px`;
    spenDial.style.top = `${top}px`;
  }

  spenSpinBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = spenDial.classList.contains('hidden');
    if (isHidden) {
      openSpenDialAt(window.innerWidth * 0.5, window.innerHeight * 0.6);
      spenSpinBtn.classList.add('active');
    } else {
      spenDial.classList.add('hidden');
      spenSpinBtn.classList.remove('active');
    }
  });

  document.getElementById('btn-close-spen-dial').addEventListener('click', () => {
    spenDial.classList.add('hidden');
    spenSpinBtn.classList.remove('active');
  });

  spenDial.querySelectorAll('.spen-dial-angles button').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ang = Number(btn.dataset.ang);
      store.set({ nibAngle: ang });
      updateSpenDialVisuals();
      onToast(`زاوية سن القصب: ${ang}°`);
    });
  });

  spenDialAngle.addEventListener('input', (e) => {
    store.set({ nibAngle: Number(e.target.value) });
    updateSpenDialVisuals();
  });
  spenDialSize.addEventListener('input', (e) => {
    store.set({ brushSize: Number(e.target.value) });
    onSyncSliders?.();
    updateSpenDialVisuals();
  });

  // Toggle dock from top center status pill
  document.getElementById('btn-calligraphy-pill').addEventListener('click', () => {
    dock.classList.toggle('hidden');
  });

  angleSlider.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    store.set({ nibAngle: val });
    angleVal.textContent = `${val}°`;
    topAngleLabel.textContent = `${val}°`;
  });

  // Quick Script Presets
  dock.querySelectorAll('.dock-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = SCRIPT_PRESETS[btn.dataset.script];
      if (!preset) return;
      dock.querySelectorAll('.dock-chip').forEach((b) => b.classList.toggle('active', b === btn));
      onSelectBrushById(preset.brushId);
      store.set({ nibAngle: preset.angle });
      if (preset.guide) {
        engine.guideConfig.enabled = true;
        engine.guideConfig.type = preset.guide;
        engine.renderGuides();
        document.getElementById('btn-dock-guide').classList.add('active');
      }
      onToast(preset.toast);
    });
  });

  // Toggle Calligraphy Ruled Lines / Grid
  const guideBtn = document.getElementById('btn-dock-guide');
  guideBtn.classList.toggle('active', engine.guideConfig.enabled);
  guideBtn.addEventListener('click', () => {
    engine.guideConfig.enabled = !engine.guideConfig.enabled;
    engine.renderGuides();
    guideBtn.classList.toggle('active', engine.guideConfig.enabled);
    onToast(engine.guideConfig.enabled ? 'تم إظهار دليل الخط والأسطر' : 'تم إخفاء دليل الخط');
  });

  // Populate Quick Tashkeel Stamps Strip
  tashkeelStrip.innerHTML = '';
  for (const item of TASHKEEL_ITEMS) {
    const btn = document.createElement('button');
    btn.className = 'tashkeel-stamp-btn';
    btn.title = item.name;
    btn.innerHTML = `<span class="tashkeel-glyph">${item.glyph}</span><span class="tashkeel-lbl">${item.label}</span>`;
    btn.addEventListener('click', () => {
      const brushes = store.get('brushes');
      const existing = brushes.find((b) => b.engine === 'stamp-tashkeel' && b.stampId === item.id);
      if (existing) {
        onSelectBrushById(existing.id);
      } else {
        const tempStamp = {
          id: `quick_stamp_${item.id}`,
          category: 'tashkeel-classic',
          name: item.name,
          engine: 'stamp-tashkeel',
          stampId: item.id,
          sizeDefault: 28,
          spacing: 1.5,
          tag: 'تشكيل',
        };
        store.set({ brushes: [...brushes, tempStamp] });
        onSelectBrushById(tempStamp.id);
      }
      tashkeelStrip.querySelectorAll('.tashkeel-stamp-btn').forEach((b) => b.classList.toggle('active', b === btn));
      onToast(`ختم التشكيل: ${item.name} — انقر على اللوحة للطباعة`);
    });
    tashkeelStrip.appendChild(btn);
  }

  const tashBtn = document.getElementById('btn-dock-tashkeel');
  tashBtn.addEventListener('click', () => {
    tashkeelStrip.classList.toggle('hidden');
    tashBtn.classList.toggle('active', !tashkeelStrip.classList.contains('hidden'));
  });

  // ==================== MASHQ / ARABIC TEXT TRACER ====================
  const mashqBtn = document.getElementById('btn-dock-mashq');
  const mashqInput = document.getElementById('mashq-text-input');
  const mashqStyle = document.getElementById('mashq-font-style');
  const mashqSize = document.getElementById('mashq-size-slider');
  const mashqSizeVal = document.getElementById('mashq-size-val');
  const mashqOpacity = document.getElementById('mashq-opacity-slider');
  const mashqOpacityVal = document.getElementById('mashq-opacity-val');

  mashqBtn.addEventListener('click', () => {
    mashqPanel.classList.toggle('hidden');
    mashqBtn.classList.toggle('active', !mashqPanel.classList.contains('hidden'));
  });
  document.getElementById('btn-close-mashq').addEventListener('click', () => {
    mashqPanel.classList.add('hidden');
    mashqBtn.classList.remove('active');
  });

  function syncMashqGuide() {
    engine.guideConfig.mashqText = mashqInput.value;
    engine.guideConfig.mashqStyle = mashqStyle.value;
    engine.guideConfig.mashqSize = Number(mashqSize.value);
    engine.guideConfig.mashqOpacity = Number(mashqOpacity.value) / 100;
    engine.renderGuides();
  }

  mashqInput.addEventListener('input', syncMashqGuide);
  mashqStyle.addEventListener('change', syncMashqGuide);
  mashqSize.addEventListener('input', () => {
    mashqSizeVal.textContent = mashqSize.value;
    syncMashqGuide();
  });
  mashqOpacity.addEventListener('input', () => {
    mashqOpacityVal.textContent = mashqOpacity.value;
    syncMashqGuide();
  });

  mashqPanel.querySelectorAll('.mashq-sample').forEach((btn) => {
    btn.addEventListener('click', () => {
      mashqInput.value = btn.dataset.text;
      engine.guideConfig.mashqEnabled = true;
      syncMashqGuide();
      onToast(`دليل المشق: "${btn.dataset.text}"`);
    });
  });

  document.getElementById('btn-mashq-toggle-guide').addEventListener('click', () => {
    engine.guideConfig.mashqEnabled = !engine.guideConfig.mashqEnabled;
    syncMashqGuide();
    onToast(engine.guideConfig.mashqEnabled ? 'تم تفعيل دليل المشق الشفاف — اكتب فوقه بالقصب!' : 'تم إخفاء دليل المشق');
  });

  document.getElementById('btn-mashq-stamp-layer').addEventListener('click', () => {
    const text = mashqInput.value.trim();
    if (!text) return;
    const layer = engine.addLayer(`نص: ${text.slice(0, 14)}`, false);
    const ctx = layer.canvas.getContext('2d');
    ctx.save();
    ctx.fillStyle = store.get('color');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    ctx.font = getArabicFontSpec(mashqStyle.value, Number(mashqSize.value));
    ctx.fillText(text, engine.width * 0.5, engine.height * 0.5);
    ctx.restore();
    engine.render();
    engine.pushHistory('إدراج نص عربي');
    engine.captureTimelapseFrame();
    mashqPanel.classList.add('hidden');
    mashqBtn.classList.remove('active');
    onToast('تم إدراج النص العربي على طبقة مستقلة');
  });

  // Sync UI on store updates
  store.subscribe(['activeBrushId', 'nibAngle', 'brushSize'], () => {
    const brushes = store.get('brushes');
    const b = brushes.find((x) => x.id === store.get('activeBrushId')) || brushes[0];
    topBrushLabel.textContent = b.name.split('—')[0].trim();
    const ang = Math.round(store.get('nibAngle'));
    angleSlider.value = ang;
    angleVal.textContent = `${ang}°`;
    topAngleLabel.textContent = `${ang}°`;
    const miniBar = document.getElementById('dock-nib-bar');
    if (miniBar) miniBar.style.transform = `rotate(${-ang}deg)`;
    if (!spenDial.classList.contains('hidden')) updateSpenDialVisuals();
  });

  return { openSpenDialAt, updateSpenDialVisuals };
}
