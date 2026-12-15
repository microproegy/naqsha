/**
 * Procreate Actions Popover (Add, Canvas, Share, Video, Prefs, Help),
 * Adjustments Menu + Live Bar, Drawing Guide Editor, Animation Assist,
 * Reference Window & Time-lapse Replay.
 * Full Arabic / English bilingual support via i18n.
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

export function initActionsAndStudioModals({ store, engine, i18n, onToggleTheme, onToggleLang, onImageFilePicked, onToast, onOpenMashq }) {
  const actionsTabsEl = document.getElementById('actions-tabs');
  const actionsContentEl = document.getElementById('actions-tab-content');
  const adjListEl = document.getElementById('adjustments-list');
  const adjLiveBar = document.getElementById('adjustment-live-bar');
  const adjLiveTitle = document.getElementById('adj-live-title');
  const adjLiveControls = document.getElementById('adj-live-controls');

  let activeActionsTab = 'canvas';
  let adjSourceSnapshot = null;
  let adjValues = {};

  const TABS = [
    { id: 'add', key: 'add', icon: ICONS.add },
    { id: 'canvas', key: 'canvas', icon: ICONS.canvas },
    { id: 'share', key: 'share', icon: ICONS.share },
    { id: 'video', key: 'video', icon: ICONS.video },
    { id: 'prefs', key: 'prefs', icon: ICONS.prefs },
    { id: 'help', key: 'help', icon: ICONS.help },
    { id: 'about', key: 'about', icon: ICONS.about },
  ];

  function renderActionsTabs() {
    actionsTabsEl.innerHTML = '';
    for (const t of TABS) {
      const btn = document.createElement('button');
      btn.className = `actions-tab-btn${t.id === activeActionsTab ? ' active' : ''}`;
      btn.innerHTML = `${t.icon}<span>${i18n.t(t.key)}</span>`;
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
      addActionRow(i18n.t('insertPhoto'), '🖼', () => {
        document.getElementById('popover-actions').classList.add('hidden');
        document.getElementById('file-import-image').click();
      });
      addActionRow(i18n.t('addText'), 'أ', () => {
        document.getElementById('popover-actions').classList.add('hidden');
        onOpenMashq();
      });
      addActionRow(i18n.t('copyCanvas'), '📋', async () => {
        try {
          const blob = await new Promise((res) => engine.displayCanvas.toBlob(res, 'image/png'));
          if (navigator.clipboard && window.ClipboardItem) {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
            onToast(i18n.getLang() === 'en' ? 'Copied' : 'تم النسخ');
          }
        } catch {
          // ignore
        }
      });
      addActionRow(i18n.t('clearLayer'), '🧹', () => {
        engine.clearLayer();
      });
    } else if (activeActionsTab === 'canvas') {
      addActionRow(i18n.t('cropResize'), '⬚', () => openCropModal());
      addToggleRow(i18n.t('animationAssist'), engine.animationAssist, (checked) => {
        engine.animationAssist = checked;
        document.getElementById('animation-bar').classList.toggle('hidden', !checked);
        engine.render();
        renderAnimationFrames();
      });
      addToggleRow(i18n.t('drawingGuide'), engine.guideConfig.enabled, (checked) => {
        engine.guideConfig.enabled = checked;
        engine.renderGuides();
        document.getElementById('btn-dock-guide').classList.toggle('active', checked);
      });
      addActionRow(i18n.t('editGuide'), '✎', () => openGuideEditor());
      addToggleRow(i18n.t('reference'), !document.getElementById('reference-window').classList.contains('hidden'), (checked) => {
        document.getElementById('reference-window').classList.toggle('hidden', !checked);
        updateReferenceCanvas();
      });
      addActionRow(i18n.t('flipH'), '⇄', () => engine.flipCanvas(true));
      addActionRow(i18n.t('flipV'), '⇅', () => engine.flipCanvas(false));
      addActionRow(i18n.t('canvasInfo'), 'ℹ', () => {
        onToast(`${engine.width}×${engine.height}px • ${engine.dpi}DPI • ${engine.layers.length}L`);
      });
    } else if (activeActionsTab === 'share') {
      addSectionLabel(i18n.t('shareImage'));
      addActionRow('Naqsha Project (.json)', '📦', () => exportProjectJson(engine.exportProjectData()));
      addActionRow('PSD', 'Ps', () => exportPsd(engine.displayCanvas, engine.projectName));
      addActionRow('PDF', 'PDF', () => exportPdf(engine.displayCanvas, engine.projectName));
      addActionRow('JPEG', 'JPG', () => exportImage(engine.displayCanvas, 'jpeg', engine.projectName));
      addActionRow('PNG', 'PNG', () => exportImage(engine.displayCanvas, 'png', engine.projectName));
      addActionRow('WEBP', 'WEBP', () => exportImage(engine.displayCanvas, 'webp', engine.projectName));

      addSectionLabel(i18n.t('shareLayers'));
      addActionRow('PNG Files', '🗂', () => exportAllLayersPng(engine));
      addActionRow('Animated GIF', 'GIF', () => exportAnimatedGif(engine, animFps, engine.projectName));
    } else if (activeActionsTab === 'video') {
      addToggleRow('Time-lapse', engine.timelapseEnabled, (checked) => {
        engine.timelapseEnabled = checked;
      });
      addActionRow(`Replay (${engine.timelapseFrames.length})`, '▶', () => openTimelapseModal());
    } else if (activeActionsTab === 'prefs') {
      addActionRow(i18n.t('language'), i18n.getLang() === 'ar' ? 'English' : 'العربية', () => {
        onToggleLang();
        renderActionsTabs();
        renderActionsBody();
      });
      addToggleRow(i18n.t('lightInterface'), store.get('theme') === 'light', () => onToggleTheme());
      addToggleRow(i18n.t('rightHand'), store.get('rightHand') === true, (checked) => {
        store.set({ rightHand: checked });
        const sb = document.getElementById('studio-sidebar');
        sb.classList.toggle('right-hand', checked);
        sb.classList.toggle('left-hand', !checked);
      });
      addToggleRow(i18n.t('brushCursor'), store.get('showCursor') !== false, (checked) => {
        store.set({ showCursor: checked });
      });
      addToggleRow(i18n.t('quickBar'), !document.getElementById('calligraphy-dock').classList.contains('hidden'), (checked) => {
        document.getElementById('calligraphy-dock').classList.toggle('hidden', !checked);
      });
    } else if (activeActionsTab === 'help') {
      const box = document.createElement('div');
      const isEn = i18n.getLang() === 'en';
      box.style.cssText = `padding:8px;font-size:12px;line-height:1.85;color:var(--text-secondary);direction:${isEn ? 'ltr' : 'rtl'};text-align:${isEn ? 'left' : 'right'};`;
      box.innerHTML = isEn
        ? `<b>B</b> Brush • <b>S</b> Smudge • <b>E</b> Eraser • <b>I</b> Eyedropper • <b>L</b> Layers<br/><b>[ / ]</b> Size • <b>Ctrl+Z</b> Undo • <b>Ctrl+Shift+Z</b> Redo<br/><b>Space+Drag</b> Pan • <b>Wheel</b> Zoom • <b>R+Drag</b> Rotate`
        : `<b>B</b> فرشاة • <b>S</b> دمج • <b>E</b> ممحاة • <b>I</b> قطارة • <b>L</b> طبقات<br/><b>[ / ]</b> الحجم • <b>Ctrl+Z</b> تراجع • <b>Ctrl+Shift+Z</b> إعادة<br/><b>Space+سحب</b> تحريك • <b>العجلة</b> تكبير • <b>R+سحب</b> تدوير`;
      actionsContentEl.appendChild(box);
    } else if (activeActionsTab === 'about') {
      renderAboutContent(actionsContentEl, i18n);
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
    btn.innerHTML = `<span>${label}</span><span style="opacity:0.75;font-weight:700">${iconText}</span>`;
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

  // Insert local photo -> open Smart Image Processor!
  document.getElementById('file-import-image').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) onImageFilePicked?.(file);
    e.target.value = '';
  });

  // ==================== ADJUSTMENTS ====================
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
    if (!layer || layer.locked) return;
    document.getElementById('popover-adjustments').classList.add('hidden');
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
    adjLiveBar.classList.add('hidden');
  });

  document.getElementById('btn-adj-apply').addEventListener('click', () => {
    adjSourceSnapshot = null;
    adjLiveBar.classList.add('hidden');
    engine.pushHistory('Adjustment');
    engine.captureTimelapseFrame();
  });

  // ==================== DRAWING GUIDE EDITOR ====================
  const guideModal = document.getElementById('guide-editor-modal');
  const guideBody = document.getElementById('guide-editor-body');

  function openGuideEditor() {
    document.getElementById('popover-actions').classList.add('hidden');
    const g = engine.guideConfig;
    guideBody.innerHTML = `
      <div class="form-row">
        <label>Type</label>
        <select id="ge-type">
          <option value="calligraphy" ${g.type === 'calligraphy' ? 'selected' : ''}>Calligraphy Lines — أسطر الخط العربي</option>
          <option value="grid" ${g.type === 'grid' ? 'selected' : ''}>2D Grid — شبكة كوفي</option>
          <option value="isometric" ${g.type === 'isometric' ? 'selected' : ''}>Isometric — أيزومتريك</option>
          <option value="perspective" ${g.type === 'perspective' ? 'selected' : ''}>Perspective — منظور</option>
          <option value="symmetry" ${g.type === 'symmetry' ? 'selected' : ''}>Symmetry — تناظر</option>
        </select>
      </div>
      <div class="form-row">
        <label>Symmetry</label>
        <select id="ge-sym">
          <option value="vertical" ${g.symmetryMode === 'vertical' ? 'selected' : ''}>Vertical</option>
          <option value="horizontal" ${g.symmetryMode === 'horizontal' ? 'selected' : ''}>Horizontal</option>
          <option value="quadrant" ${g.symmetryMode === 'quadrant' ? 'selected' : ''}>Quadrant</option>
          <option value="radial8" ${g.symmetryMode === 'radial8' ? 'selected' : ''}>Radial 8</option>
        </select>
      </div>
      <div class="form-row two-col">
        <div>
          <label>Line (<span id="ge-lh-v">${g.lineHeight}</span>px)</label>
          <input id="ge-lh" type="range" min="70" max="320" value="${g.lineHeight}" />
        </div>
        <div>
          <label>Grid (<span id="ge-gs-v">${g.gridSize}</span>px)</label>
          <input id="ge-gs" type="range" min="16" max="120" value="${g.gridSize}" />
        </div>
      </div>
      <label class="toggle-row">
        <span>Slant Guides</span>
        <input id="ge-slant" type="checkbox" class="pro-switch" ${g.showSlant ? 'checked' : ''} />
      </label>
      <div class="form-row two-col">
        <div><label>Color</label><input id="ge-color" type="color" value="${g.color}" /></div>
        <div><label>Opacity (<span id="ge-op-v">${Math.round(g.opacity * 100)}</span>%)</label><input id="ge-op" type="range" min="10" max="90" value="${Math.round(g.opacity * 100)}" /></div>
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
  document.getElementById('btn-guide-done').addEventListener('click', () => guideModal.classList.add('hidden'));

  // ==================== ANIMATION ASSIST ====================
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
    engine.addLayer(`Frame ${engine.layers.length + 1}`);
    engine.animationFrameIndex = engine.activeLayerIndex;
    engine.render();
    renderAnimationFrames();
  });

  document.getElementById('btn-anim-settings').addEventListener('click', () => animSettingsPop.classList.toggle('hidden'));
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
    reader.onload = () => { refImg.src = reader.result; refImg.classList.remove('hidden'); };
    reader.readAsDataURL(file);
    e.target.value = '';
  });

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

  // ==================== CROP & RESIZE ====================
  const cropModal = document.getElementById('crop-modal');
  function openCropModal() {
    document.getElementById('popover-actions').classList.add('hidden');
    document.getElementById('crop-w').value = engine.width;
    document.getElementById('crop-h').value = engine.height;
    cropModal.classList.remove('hidden');
  }
  document.getElementById('btn-crop-cancel').addEventListener('click', () => cropModal.classList.add('hidden'));
  document.getElementById('btn-crop-apply').addEventListener('click', () => {
    engine.resizeCanvas(Number(document.getElementById('crop-w').value), Number(document.getElementById('crop-h').value), document.getElementById('crop-resample').checked);
    cropModal.classList.add('hidden');
  });

  // ==================== TIME-LAPSE REPLAY ====================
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
    if (tlTimer) { clearInterval(tlTimer); tlTimer = null; return; }
    tlTimer = setInterval(() => {
      if (tlIndex >= engine.timelapseFrames.length - 1) tlIndex = -1;
      drawTlFrame(tlIndex + 1);
    }, 220);
  });
  tlScrubber.addEventListener('input', (e) => drawTlFrame(Number(e.target.value)));
  document.getElementById('btn-tl-close').addEventListener('click', () => { clearInterval(tlTimer); tlTimer = null; tlModal.classList.add('hidden'); });
  document.getElementById('btn-tl-export').addEventListener('click', () => {
    if (typeof MediaRecorder === 'undefined' || !tlCanvas.captureStream) return;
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
    };
    recorder.start();
    let idx = 0;
    const iv = setInterval(() => {
      drawTlFrame(idx);
      idx++;
      if (idx >= engine.timelapseFrames.length) { clearInterval(iv); setTimeout(() => recorder.stop(), 250); }
    }, 180);
  });

  renderActionsTabs();
  renderActionsBody();

  return {
    refreshActions() { renderActionsTabs(); renderActionsBody(); },
    updateReferenceCanvas,
    renderAnimationFrames,
  };
}

export function renderAboutContent(container, i18n) {
  const isEn = i18n.getLang() === 'en';
  const dir = isEn ? 'ltr' : 'rtl';
  const align = isEn ? 'left' : 'right';
  container.innerHTML = `
    <div class="about-card-wrap" style="direction:${dir};text-align:${align};">
      <div class="about-hero">
        <img src="./assets/logo-naqsha.png" alt="Naqsha" class="about-logo" />
        <div class="about-hero-text">
          <div class="about-title">${i18n.t('appName')} — Naqsha</div>
          <div class="about-tagline">${i18n.t('aboutTagline')}</div>
          <span class="about-ver-pill">${i18n.t('aboutVersion')}</span>
        </div>
      </div>

      <p class="about-desc">${i18n.t('aboutDesc')}</p>

      <div class="about-features-list">
        <div class="about-feat-item">
          <div class="about-feat-title">${i18n.t('aboutFeat1Title')}</div>
          <div class="about-feat-desc">${i18n.t('aboutFeat1Desc')}</div>
        </div>
        <div class="about-feat-item">
          <div class="about-feat-title">${i18n.t('aboutFeat2Title')}</div>
          <div class="about-feat-desc">${i18n.t('aboutFeat2Desc')}</div>
        </div>
        <div class="about-feat-item">
          <div class="about-feat-title">${i18n.t('aboutFeat3Title')}</div>
          <div class="about-feat-desc">${i18n.t('aboutFeat3Desc')}</div>
        </div>
      </div>

      <div class="about-privacy-pill">${i18n.t('aboutPrivacy')}</div>

      <div class="about-credits-box">
        <div class="about-dev-name" dir="ltr">${i18n.t('aboutDeveloper')}</div>
        <div class="about-copyright">${i18n.t('aboutCopyright')}</div>
      </div>
    </div>
  `;
}
