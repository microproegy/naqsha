/**
 * Procreate Actions Popover (Add, Canvas, Share, Video, Prefs, Help — exact Images 12 & 13),
 * Adjustments Menu + Live Adjustment Bar, Drawing Guide Editor, Animation Assist Bar,
 * Reference Floating Window & Time-lapse Replay Modal.
 */

import { ICONS } from './icons.js';
import { ADJUSTMENT_DEFS, applyAdjustment } from '../engine/adjustments.js';
import {
  exportImage,
  exportPdf,
  exportPsd,
  exportProjectJson,
  exportAnimatedGif,
  exportAllLayersPng,
} from '../engine/exporter.js';

export function initActionsAndStudioModals({ store, engine, onToggleTheme, onToast, onOpenMashq }) {
  const actionsTabsEl = document.getElementById('actions-tabs');
  const actionsContentEl = document.getElementById('actions-tab-content');
  const adjListEl = document.getElementById('adjustments-list');
  const adjLiveBar = document.getElementById('adjustment-live-bar');
  const adjLiveTitle = document.getElementById('adj-live-title');
  const adjLiveControls = document.getElementById('adj-live-controls');

  let activeActionsTab = 'canvas';
  let adjSourceSnapshot = null;
  let activeAdjDef = null;
  let adjValues = {};

  // ==================== ACTIONS TABS (Add, Canvas, Share, Video, Prefs, Help) ====================
  const TABS = [
    { id: 'add', label: 'Add', icon: ICONS.add },
    { id: 'canvas', label: 'Canvas', icon: ICONS.canvas },
    { id: 'share', label: 'Share', icon: ICONS.share },
    { id: 'video', label: 'Video', icon: ICONS.video },
    { id: 'prefs', label: 'Prefs', icon: ICONS.prefs },
    { id: 'help', label: 'Help', icon: ICONS.help },
  ];

  function renderActionsTabs() {
    actionsTabsEl.innerHTML = '';
    for (const t of TABS) {
      const btn = document.createElement('button');
      btn.className = `actions-tab-btn${t.id === activeActionsTab ? ' active' : ''}`;
      btn.innerHTML = `${t.icon}<span>${t.label}</span>`;
      btn.addEventListener('click', () => {
        activeActionsTab = t.id;
        renderActionsTabs();
        renderActionsBody();
      });
      actionsTabsEl.appendChild(btn);
    }
  }

  function renderActionsBody() {
    actionsContentEl.innerHTML = '';

    if (activeActionsTab === 'add') {
      addActionRow('Insert a photo — إدراج صورة محلية', '🖼', () => document.getElementById('file-import-image').click());
      addActionRow('Add Arabic Text — إدراج نص عربي', 'أ', () => {
        document.getElementById('popover-actions').classList.add('hidden');
        onOpenMashq();
      });
      addActionRow('Copy Canvas — نسخ اللوحة كاملة', '📋', async () => {
        try {
          const blob = await new Promise((res) => engine.displayCanvas.toBlob(res, 'image/png'));
          if (navigator.clipboard && window.ClipboardItem) {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
            onToast('تم نسخ اللوحة للحافظة');
          } else {
            onToast('تم تجهيز نسخة اللوحة');
          }
        } catch {
          onToast('استخدم Share -> PNG للتصدير المباشر');
        }
      });
      addActionRow('Clear Active Layer — مسح الطبقة النشطة', '🧹', () => {
        engine.clearLayer();
        onToast('تم مسح الطبقة النشطة');
      });
    } else if (activeActionsTab === 'canvas') {
      // Exact Image 13 Canvas tab!
      addActionRow('Crop & Resize — قص وتغيير الحجم', '⬚', () => openCropModal());
      addToggleRow('Animation Assist — مساعد التحريك', engine.animationAssist, (checked) => {
        engine.animationAssist = checked;
        document.getElementById('animation-bar').classList.toggle('hidden', !checked);
        engine.render();
        renderAnimationFrames();
      });
      addToggleRow('Drawing Guide — دليل الرسم والخط', engine.guideConfig.enabled, (checked) => {
        engine.guideConfig.enabled = checked;
        engine.renderGuides();
        document.getElementById('btn-dock-guide').classList.toggle('active', checked);
      });
      addActionRow('Edit Drawing Guide — تعديل الدليل والأسطر', '✎', () => openGuideEditor());
      addToggleRow('Reference — نافذة المرجع العائمة', !document.getElementById('reference-window').classList.contains('hidden'), (checked) => {
        document.getElementById('reference-window').classList.toggle('hidden', !checked);
        updateReferenceCanvas();
      });
      addActionRow('Flip horizontal — قلب أفقي', '⇄', () => engine.flipCanvas(true));
      addActionRow('Flip vertical — قلب عمودي', '⇅', () => engine.flipCanvas(false));
      addActionRow('Canvas information — معلومات اللوحة', 'ℹ', () => {
        onToast(`${engine.projectName}: ${engine.width}×${engine.height}px • ${engine.dpi}DPI • ${engine.layers.length} طبقات • تخزين محلي 100%`);
      });
    } else if (activeActionsTab === 'share') {
      // Exact Image 12 Share tab!
      addSectionLabel('Share Image — تصدير اللوحة محلياً');
      addActionRow('Procreate Studio (.procreate-studio.json)', '📦', () => {
        exportProjectJson(engine.exportProjectData());
        onToast('تم حفظ ملف المشروع بكل طبقاته محلياً');
      });
      addActionRow('PSD (Photoshop Document)', 'Ps', () => {
        exportPsd(engine.displayCanvas, engine.projectName);
        onToast('تم تصدير ملف PSD حقيقي محلياً');
      });
      addActionRow('PDF (Print Ready 300 DPI)', 'PDF', () => {
        exportPdf(engine.displayCanvas, engine.projectName);
        onToast('تم تصدير ملف PDF بنجاح');
      });
      addActionRow('JPEG', 'JPG', () => {
        exportImage(engine.displayCanvas, 'jpeg', engine.projectName);
        onToast('تم تصدير صورة JPEG');
      });
      addActionRow('PNG (جودة كاملة)', 'PNG', () => {
        exportImage(engine.displayCanvas, 'png', engine.projectName);
        onToast('تم تصدير صورة PNG');
      });
      addActionRow('WEBP', 'WEBP', () => {
        exportImage(engine.displayCanvas, 'webp', engine.projectName);
        onToast('تم تصدير صورة WEBP');
      });

      addSectionLabel('Share Layers — تصدير الطبقات والحركة');
      addActionRow('PNG Files (كل طبقة في ملف مستقل)', '🗂', () => {
        exportAllLayersPng(engine);
        onToast('جارٍ تنزيل جميع الطبقات كملفات PNG');
      });
      addActionRow('Animated GIF (من طبقات التحريك)', 'GIF', () => {
        exportAnimatedGif(engine, animFps, engine.projectName);
        onToast('تم تصدير صورة متحركة GIF89a محلياً');
      });
    } else if (activeActionsTab === 'video') {
      addToggleRow('Time-lapse Recording — تسجيل الخطوات', engine.timelapseEnabled, (checked) => {
        engine.timelapseEnabled = checked;
      });
      addActionRow(`Time-lapse Replay (${engine.timelapseFrames.length} لقطة)`, '▶', () => openTimelapseModal());
      addActionRow('Capture Frame Now — التقاط لقطة الآن', '📷', () => {
        engine.captureTimelapseFrame();
        renderActionsBody();
        onToast('تم تسجيل لقطة في العرض السريع');
      });
    } else if (activeActionsTab === 'prefs') {
      addToggleRow('Light Interface — الواجهة الفاتحة', store.get('theme') === 'light', () => {
        onToggleTheme();
      });
      addToggleRow('Right-hand Interface — شريط جانبي يمين', store.get('rightHand') === true, (checked) => {
        store.set({ rightHand: checked });
        const sb = document.getElementById('studio-sidebar');
        sb.classList.toggle('right-hand', checked);
        sb.classList.toggle('left-hand', !checked);
      });
      addToggleRow('Brush Cursor — إظهار حلقة الفرشاة', store.get('showCursor') !== false, (checked) => {
        store.set({ showCursor: checked });
      });
      addToggleRow('Calligraphy Quick Bar — شريط الخط السريع', !document.getElementById('calligraphy-dock').classList.contains('hidden'), (checked) => {
        document.getElementById('calligraphy-dock').classList.toggle('hidden', !checked);
      });
    } else if (activeActionsTab === 'help') {
      const helpBox = document.createElement('div');
      helpBox.style.cssText = 'padding:8px;font-size:12px;line-height:1.8;color:var(--text-secondary);direction:rtl;text-align:right;';
      helpBox.innerHTML = `
        <strong>اختصارات وإيماءات Procreate:</strong><br/>
        • <b>اسحب دائرة اللون</b> أعلى اليمين وأفلتها داخل أي شكل لتنفيذ <b>ColorDrop</b>.<br/>
        • <b>توقف نصف ثانية</b> بنهاية الخط لتفعيل <b>QuickShape</b> (خط مستقيم/دائرة/قوس).<br/>
        • <b>B</b> فرشاة • <b>S</b> دمج • <b>E</b> ممحاة • <b>I</b> القطارة • <b>L</b> الطبقات.<br/>
        • <b>[ و ]</b> تصغير وتكبير الفرشاة • <b>Ctrl+Z</b> تراجع • <b>Ctrl+Shift+Z</b> إعادة.<br/>
        • <b>مسطرة Space + سحب</b> لتحريك اللوحة • <b>عجلة الفأرة</b> للتكبير • <b>R + سحب</b> لتدوير اللوحة.<br/>
        • <b>أمان وخصوصية 100%:</b> يعمل التطبيق بالكامل محلياً بدون أي API أو إنترنت أو توكنز.
      `;
      actionsContentEl.appendChild(helpBox);
    }
  }

  function addSectionLabel(text) {
    const el = document.createElement('div');
    el.className = 'action-section-label';
    el.textContent = text;
    actionsContentEl.appendChild(el);
  }

  function addActionRow(label, iconText, onClick) {
    const btn = document.createElement('button');
    btn.className = 'action-row-btn';
    btn.innerHTML = `<span>${label}</span><span style="opacity:0.7;font-weight:700">${iconText}</span>`;
    btn.addEventListener('click', onClick);
    actionsContentEl.appendChild(btn);
  }

  function addToggleRow(label, checked, onChange) {
    const row = document.createElement('label');
    row.className = 'toggle-row';
    row.innerHTML = `<span>${label}</span><input type="checkbox" class="pro-switch" ${checked ? 'checked' : ''} />`;
    row.querySelector('input').addEventListener('change', (e) => onChange(e.target.checked));
    actionsContentEl.appendChild(row);
  }

  // Insert local image handler
  document.getElementById('file-import-image').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        engine.insertImageOnNewLayer(img, file.name.slice(0, 18));
        onToast('تم إدراج الصورة على طبقة جديدة');
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  });

  // ==================== ADJUSTMENTS MENU & LIVE BAR ====================
  adjListEl.innerHTML = '';
  for (const def of ADJUSTMENT_DEFS) {
    const btn = document.createElement('button');
    btn.className = 'action-row-btn';
    btn.innerHTML = `<span>${def.name}</span><span>›</span>`;
    btn.addEventListener('click', () => startLiveAdjustment(def));
    adjListEl.appendChild(btn);
  }

  function startLiveAdjustment(def) {
    const layer = engine.getActiveLayer();
    if (!layer || layer.locked) {
      onToast('الطبقة مقفلة');
      return;
    }
    document.getElementById('popover-adjustments').classList.add('hidden');
    activeAdjDef = def;
    adjSourceSnapshot = document.createElement('canvas');
    adjSourceSnapshot.width = engine.width;
    adjSourceSnapshot.height = engine.height;
    adjSourceSnapshot.getContext('2d').drawImage(layer.canvas, 0, 0);

    adjValues = {};
    adjLiveTitle.textContent = def.name.split('—')[0].trim();
    adjLiveControls.innerHTML = '';

    for (const p of def.params) {
      adjValues[p.key] = p.default;
      const item = document.createElement('div');
      item.className = 'adj-slider-item';
      item.innerHTML = `<label>${p.label}</label><input type="range" min="${p.min}" max="${p.max}" value="${p.default}" style="width:90px" />`;
      item.querySelector('input').addEventListener('input', (e) => {
        adjValues[p.key] = Number(e.target.value);
        applyAdjustment(adjSourceSnapshot, layer.canvas, def.id, adjValues);
        engine.render();
      });
      adjLiveControls.appendChild(item);
    }

    applyAdjustment(adjSourceSnapshot, layer.canvas, def.id, adjValues);
    engine.render();
    adjLiveBar.classList.remove('hidden');
  }

  document.getElementById('btn-adj-cancel').addEventListener('click', () => {
    const layer = engine.getActiveLayer();
    if (layer && adjSourceSnapshot) {
      const ctx = layer.canvas.getContext('2d');
      ctx.clearRect(0, 0, engine.width, engine.height);
      ctx.drawImage(adjSourceSnapshot, 0, 0);
      engine.render();
    }
    adjSourceSnapshot = null;
    activeAdjDef = null;
    adjLiveBar.classList.add('hidden');
  });

  document.getElementById('btn-adj-apply').addEventListener('click', () => {
    adjSourceSnapshot = null;
    activeAdjDef = null;
    adjLiveBar.classList.add('hidden');
    engine.pushHistory('تعديل لوني/فلتر');
    engine.captureTimelapseFrame();
    onToast('تم تطبيق التعديل');
  });

  // ==================== DRAWING GUIDE EDITOR MODAL ====================
  const guideModal = document.getElementById('guide-editor-modal');
  const guideBody = document.getElementById('guide-editor-body');

  function openGuideEditor() {
    document.getElementById('popover-actions').classList.add('hidden');
    const g = engine.guideConfig;
    guideBody.innerHTML = `
      <div class="form-row">
        <label>نوع الدليل — Guide Type</label>
        <select id="ge-type">
          <option value="calligraphy" ${g.type === 'calligraphy' ? 'selected' : ''}>أسطر الخط العربي (Baseline + Ascender + Slant)</option>
          <option value="grid" ${g.type === 'grid' ? 'selected' : ''}>شبكة مربعة 2D (للكوفي المربع والتطريز)</option>
          <option value="isometric" ${g.type === 'isometric' ? 'selected' : ''}>شبكة أيزومتريك ثلاثية الأبعاد (Isometric)</option>
          <option value="perspective" ${g.type === 'perspective' ? 'selected' : ''}>منظور هندسي (Perspective)</option>
          <option value="symmetry" ${g.type === 'symmetry' ? 'selected' : ''}>تناظر وزخرفة إسلامية (Symmetry / Mandala)</option>
        </select>
      </div>
      <div class="form-row">
        <label>نمط التناظر (عند اختيار Symmetry)</label>
        <select id="ge-sym">
          <option value="vertical" ${g.symmetryMode === 'vertical' ? 'selected' : ''}>عمودي — Vertical Mirror</option>
          <option value="horizontal" ${g.symmetryMode === 'horizontal' ? 'selected' : ''}>أفقي — Horizontal Mirror</option>
          <option value="quadrant" ${g.symmetryMode === 'quadrant' ? 'selected' : ''}>رباعي — Quadrant</option>
          <option value="radial8" ${g.symmetryMode === 'radial8' ? 'selected' : ''}>زخرفة ثمانية دائرية — Radial 8-Fold</option>
        </select>
      </div>
      <div class="form-row two-col">
        <div>
          <label>ارتفاع سطر الخط (<span id="ge-lh-v">${g.lineHeight}</span>px)</label>
          <input id="ge-lh" type="range" min="70" max="320" value="${g.lineHeight}" />
        </div>
        <div>
          <label>حجم مربع الشبكة (<span id="ge-gs-v">${g.gridSize}</span>px)</label>
          <input id="ge-gs" type="range" min="16" max="120" value="${g.gridSize}" />
        </div>
      </div>
      <label class="toggle-row">
        <span>إظهار خطوط زاوية الميل (Slant Guidelines)</span>
        <input id="ge-slant" type="checkbox" class="pro-switch" ${g.showSlant ? 'checked' : ''} />
      </label>
      <div class="form-row two-col">
        <div>
          <label>لون الدليل</label>
          <input id="ge-color" type="color" value="${g.color}" />
        </div>
        <div>
          <label>شفافية الدليل (<span id="ge-op-v">${Math.round(g.opacity * 100)}</span>%)</label>
          <input id="ge-op" type="range" min="10" max="90" value="${Math.round(g.opacity * 100)}" />
        </div>
      </div>
    `;

    const liveUpdate = () => {
      g.enabled = true;
      g.type = guideBody.querySelector('#ge-type').value;
      g.symmetryMode = guideBody.querySelector('#ge-sym').value;
      g.lineHeight = Number(guideBody.querySelector('#ge-lh').value);
      g.gridSize = Number(guideBody.querySelector('#ge-gs').value);
      g.showSlant = guideBody.querySelector('#ge-slant').checked;
      g.color = guideBody.querySelector('#ge-color').value;
      g.opacity = Number(guideBody.querySelector('#ge-op').value) / 100;
      guideBody.querySelector('#ge-lh-v').textContent = g.lineHeight;
      guideBody.querySelector('#ge-gs-v').textContent = g.gridSize;
      guideBody.querySelector('#ge-op-v').textContent = Math.round(g.opacity * 100);
      engine.renderGuides();
    };
    guideBody.querySelectorAll('input, select').forEach((el) => el.addEventListener('input', liveUpdate));
    guideModal.classList.remove('hidden');
  }

  document.getElementById('btn-guide-cancel').addEventListener('click', () => guideModal.classList.add('hidden'));
  document.getElementById('btn-guide-done').addEventListener('click', () => {
    guideModal.classList.add('hidden');
    onToast('تم تحديث دليل الرسم والخط');
  });

  // ==================== ANIMATION ASSIST BAR (Exact Image 13) ====================
  const animStrip = document.getElementById('anim-frames-strip');
  const animPlayBtn = document.getElementById('btn-anim-play');
  const animSettingsPop = document.getElementById('anim-settings-popover');
  let animPlaying = false;
  let animTimer = null;
  let animFps = 8;
  let animDir = 1;

  function renderAnimationFrames() {
    if (!engine.animationAssist) return;
    animStrip.innerHTML = '';
    engine.layers.forEach((layer, idx) => {
      const thumb = document.createElement('button');
      thumb.className = `anim-frame-thumb${idx === engine.animationFrameIndex ? ' active' : ''}`;
      thumb.innerHTML = `<img src="${layer.canvas.toDataURL('image/png')}" alt="Frame ${idx + 1}" />`;
      thumb.addEventListener('click', () => {
        engine.animationFrameIndex = idx;
        engine.activeLayerIndex = idx;
        engine.render();
        renderAnimationFrames();
      });
      animStrip.appendChild(thumb);
    });
  }

  animPlayBtn.addEventListener('click', () => {
    animPlaying = !animPlaying;
    animPlayBtn.textContent = animPlaying ? 'Pause' : 'Play';
    if (animPlaying) {
      const mode = document.getElementById('anim-mode-select').value;
      animTimer = setInterval(() => {
        if (engine.layers.length <= 1) return;
        let next = engine.animationFrameIndex + animDir;
        if (mode === 'pingpong') {
          if (next >= engine.layers.length || next < 0) {
            animDir *= -1;
            next = Math.max(0, Math.min(engine.layers.length - 1, engine.animationFrameIndex + animDir));
          }
        } else if (mode === 'oneshot') {
          if (next >= engine.layers.length) {
            clearInterval(animTimer);
            animPlaying = false;
            animPlayBtn.textContent = 'Play';
            return;
          }
        } else {
          next = (engine.animationFrameIndex + 1) % engine.layers.length;
        }
        engine.animationFrameIndex = next;
        engine.render();
        renderAnimationFrames();
      }, 1000 / animFps);
    } else {
      clearInterval(animTimer);
    }
  });

  document.getElementById('btn-anim-add-frame').addEventListener('click', () => {
    engine.addLayer(`إطار ${engine.layers.length + 1}`);
    engine.animationFrameIndex = engine.activeLayerIndex;
    engine.render();
    renderAnimationFrames();
  });

  document.getElementById('btn-anim-settings').addEventListener('click', () => {
    animSettingsPop.classList.toggle('hidden');
  });

  document.getElementById('anim-fps-slider').addEventListener('input', (e) => {
    animFps = Number(e.target.value);
    document.getElementById('anim-fps-val').textContent = animFps;
  });
  document.getElementById('anim-onion-slider').addEventListener('input', (e) => {
    engine.onionSkinOpacity = Number(e.target.value) / 100;
    document.getElementById('anim-onion-val').textContent = e.target.value;
    engine.render();
  });

  // ==================== REFERENCE FLOATING WINDOW ====================
  const refWin = document.getElementById('reference-window');
  const refHeader = document.getElementById('reference-header');
  const refCanvas = document.getElementById('reference-canvas');
  const refImgBox = document.getElementById('reference-image-box');
  const refImg = document.getElementById('reference-img');

  function updateReferenceCanvas() {
    if (refWin.classList.contains('hidden')) return;
    const ctx = refCanvas.getContext('2d');
    ctx.clearRect(0, 0, refCanvas.width, refCanvas.height);
    ctx.drawImage(engine.displayCanvas, 0, 0, refCanvas.width, refCanvas.height);
  }

  refWin.querySelectorAll('.ref-tab').forEach((t) => {
    t.addEventListener('click', () => {
      refWin.querySelectorAll('.ref-tab').forEach((x) => x.classList.toggle('active', x === t));
      const isImg = t.dataset.ref === 'image';
      refCanvas.classList.toggle('hidden', isImg);
      refImgBox.classList.toggle('hidden', !isImg);
    });
  });

  document.getElementById('btn-close-ref').addEventListener('click', () => refWin.classList.add('hidden'));
  document.getElementById('btn-load-ref-image').addEventListener('click', () => document.getElementById('file-import-ref').click());
  document.getElementById('file-import-ref').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      refImg.src = reader.result;
      refImg.classList.remove('hidden');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  });

  // Draggable Reference Window
  let refDrag = null;
  refHeader.addEventListener('pointerdown', (e) => {
    if (e.target.tagName === 'BUTTON') return;
    refHeader.setPointerCapture(e.pointerId);
    const rect = refWin.getBoundingClientRect();
    refDrag = { ox: e.clientX - rect.left, oy: e.clientY - rect.top };
  });
  refHeader.addEventListener('pointermove', (e) => {
    if (!refDrag) return;
    refWin.style.left = `${Math.max(8, e.clientX - refDrag.ox)}px`;
    refWin.style.top = `${Math.max(52, e.clientY - refDrag.oy)}px`;
  });
  refHeader.addEventListener('pointerup', () => { refDrag = null; });

  // ==================== CROP & RESIZE MODAL ====================
  const cropModal = document.getElementById('crop-modal');
  function openCropModal() {
    document.getElementById('popover-actions').classList.add('hidden');
    document.getElementById('crop-w').value = engine.width;
    document.getElementById('crop-h').value = engine.height;
    cropModal.classList.remove('hidden');
  }
  document.getElementById('btn-crop-cancel').addEventListener('click', () => cropModal.classList.add('hidden'));
  document.getElementById('btn-crop-apply').addEventListener('click', () => {
    const w = Number(document.getElementById('crop-w').value);
    const h = Number(document.getElementById('crop-h').value);
    const resample = document.getElementById('crop-resample').checked;
    engine.resizeCanvas(w, h, resample);
    cropModal.classList.add('hidden');
    onToast(`تم تغيير حجم اللوحة إلى ${engine.width}×${engine.height}px`);
  });

  // ==================== TIME-LAPSE REPLAY MODAL ====================
  const tlModal = document.getElementById('timelapse-modal');
  const tlCanvas = document.getElementById('tl-canvas');
  const tlScrubber = document.getElementById('tl-scrubber');
  const tlInfo = document.getElementById('tl-frame-info');
  let tlTimer = null;
  let tlIndex = 0;

  function drawTlFrame(idx) {
    const frames = engine.timelapseFrames;
    if (frames.length === 0) return;
    tlIndex = Math.max(0, Math.min(frames.length - 1, idx));
    tlScrubber.value = tlIndex;
    tlInfo.textContent = `${tlIndex + 1} / ${frames.length}`;
    const img = new Image();
    img.onload = () => {
      const ctx = tlCanvas.getContext('2d');
      ctx.clearRect(0, 0, tlCanvas.width, tlCanvas.height);
      const scale = Math.min(tlCanvas.width / img.width, tlCanvas.height / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (tlCanvas.width - dw) * 0.5, (tlCanvas.height - dh) * 0.5, dw, dh);
    };
    img.src = frames[tlIndex];
  }

  function openTimelapseModal() {
    document.getElementById('popover-actions').classList.add('hidden');
    tlScrubber.max = Math.max(0, engine.timelapseFrames.length - 1);
    tlModal.classList.remove('hidden');
    drawTlFrame(0);
  }

  document.getElementById('btn-tl-play').addEventListener('click', () => {
    if (tlTimer) {
      clearInterval(tlTimer);
      tlTimer = null;
      return;
    }
    tlTimer = setInterval(() => {
      if (tlIndex >= engine.timelapseFrames.length - 1) tlIndex = -1;
      drawTlFrame(tlIndex + 1);
    }, 220);
  });
  tlScrubber.addEventListener('input', (e) => drawTlFrame(Number(e.target.value)));
  document.getElementById('btn-tl-close').addEventListener('click', () => {
    clearInterval(tlTimer);
    tlTimer = null;
    tlModal.classList.add('hidden');
  });

  document.getElementById('btn-tl-export').addEventListener('click', () => {
    if (typeof MediaRecorder === 'undefined' || !tlCanvas.captureStream) {
      onToast('تصدير GIF متاح من Share -> Animated GIF');
      return;
    }
    const stream = tlCanvas.captureStream(15);
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
    const chunks = [];
    recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${engine.projectName || 'timelapse'}.webm`;
      a.click();
      onToast('تم تصدير فيديو Time-lapse WebM محلياً');
    };
    recorder.start();
    let idx = 0;
    const iv = setInterval(() => {
      drawTlFrame(idx);
      idx++;
      if (idx >= engine.timelapseFrames.length) {
        clearInterval(iv);
        setTimeout(() => recorder.stop(), 250);
      }
    }, 180);
  });

  renderActionsTabs();
  renderActionsBody();

  return {
    refreshActions() { renderActionsBody(); },
    updateReferenceCanvas,
    renderAnimationFrames,
  };
}
