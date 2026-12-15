/**
 * نقشة (Naqsha) — Main Application Controller
 * Direct instant launch (no splash screen), Bilingual AR/EN,
 * Smart Offline Image Processor, Samsung S-Pen Support, Permanent Gallery Deletion.
 */

import { createStore, DEFAULT_PALETTES } from './state/store.js';
import { createI18n } from './state/i18n.js';
import { saveProject, loadSetting, saveSetting } from './state/storage.js';
import { DEFAULT_BRUSHES, getBrushById } from './brushes/brushCatalog.js';
import { CanvasEngine } from './engine/canvasEngine.js';
import { ICONS } from './ui/icons.js';
import { initGalleryView } from './ui/galleryView.js';
import { initBrushLibraryUI } from './ui/brushLibraryUI.js';
import { initLayersUI } from './ui/layersUI.js';
import { initColorStudioUI } from './ui/colorStudioUI.js';
import { initCalligraphyBarUI } from './ui/calligraphyBarUI.js';
import { initActionsAndStudioModals, renderAboutContent } from './ui/actionsUI.js';
import { initImageProcessorUI } from './ui/imageProcessorUI.js';

const i18n = createI18n('ar');

const store = createStore({
  screen: 'studio',
  theme: 'dark',
  lang: 'ar',
  rightHand: false,
  showCursor: true,
  palmRejection: false,
  tool: 'brush',
  selectionMode: 'freehand',
  brushes: DEFAULT_BRUSHES.map((b) => ({ ...b })),
  activeBrushId: 'end-thuluth-1',
  recentBrushIds: ['end-thuluth-1', 'end-diwani-1', 'end-ruqah', 'end-naskh-1', 'end-farsi', 'brush-3d-inflated', 'metallic-gold-qalam'],
  favoriteBrushIds: ['end-thuluth-1', 'end-diwani-1', 'brush-3d-inflated', 'metallic-gold-qalam'],
  brushSize: 36,
  brushOpacity: 100,
  nibAngle: 70,
  streamline: 72,
  color: '#0e0e11',
  previousColor: '#e5b84b',
  colorHistory: ['#0e0e11', '#e5b84b', '#0a84ff', '#ffffff', '#8f1d24', '#0d4b63', '#2e95eb', '#ff9f0a'],
  palettes: DEFAULT_PALETTES.map((p) => ({ ...p, colors: [...p.colors] })),
});

// Track whether current studio project is active (prevents auto-save from resurrecting deleted projects!)
let studioProjectDeleted = false;

// Inject Procreate Icons
document.getElementById('btn-tool-actions').innerHTML = ICONS.wrench;
document.getElementById('btn-tool-adjustments').innerHTML = ICONS.wand;
document.getElementById('btn-tool-selection').innerHTML = ICONS.selection;
document.getElementById('btn-tool-transform').innerHTML = ICONS.transform;
document.getElementById('btn-tool-brush').innerHTML = ICONS.brush;
document.getElementById('btn-tool-smudge').innerHTML = ICONS.smudge;
document.getElementById('btn-tool-eraser').innerHTML = ICONS.eraser;
document.getElementById('btn-tool-layers').innerHTML = `${ICONS.layers}<span id="layer-count-badge" class="layer-count-badge">1</span>`;
document.getElementById('btn-undo').innerHTML = ICONS.undo;
document.getElementById('btn-redo').innerHTML = ICONS.redo;

const hudToast = document.getElementById('hud-toast');
const strokeTimerPill = document.getElementById('stroke-timer-pill');
let toastTimer = null;

function showToast(msg) {
  hudToast.textContent = msg;
  hudToast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => hudToast.classList.add('hidden'), 1600);
}

let layersUI = null;
let actionsUI = null;
let galleryUI = null;

const engine = new CanvasEngine(
  {
    viewport: document.getElementById('canvas-viewport'),
    stage: document.getElementById('canvas-stage'),
    checkerCanvas: document.getElementById('canvas-checker'),
    displayCanvas: document.getElementById('canvas-display'),
    guideCanvas: document.getElementById('canvas-guide'),
    overlayCanvas: document.getElementById('canvas-overlay'),
  },
  {
    onToast: showToast,
    onLayersChanged: () => {
      layersUI?.render();
      actionsUI?.renderAnimationFrames();
      const badge = document.getElementById('layer-count-badge');
      if (badge) badge.textContent = String(engine.layers.length);
    },
    onHistoryChanged: (canUndo, canRedo) => {
      document.getElementById('btn-undo').disabled = !canUndo;
      document.getElementById('btn-redo').disabled = !canRedo;
    },
    onViewportChanged: (zoom) => {
      document.getElementById('btn-zoom-reset').textContent = `${Math.round(zoom * 100)}%`;
    },
    onCanvasRendered: () => {
      actionsUI?.updateReferenceCanvas();
    },
    onStrokeProgress: (elapsedSec, sc) => {
      if (!sc.enabled || !sc.delayedEnabled || elapsedSec <= 0.6) {
        strokeTimerPill.classList.add('hidden');
        strokeTimerPill.classList.remove('armed');
        return;
      }
      strokeTimerPill.classList.remove('hidden');
      const limit = sc.delaySeconds || 5;
      strokeTimerPill.classList.toggle('armed', elapsedSec >= limit);
      strokeTimerPill.textContent = `${elapsedSec.toFixed(1)}s / ${limit}s`;
    },
  }
);

// ==================== POPOVER MANAGER ====================
const POPOVER_IDS = ['popover-brush', 'popover-layers', 'popover-color', 'popover-actions', 'popover-adjustments', 'popover-smoothing'];
function closeAllPopovers(exceptId = null) {
  for (const id of POPOVER_IDS) {
    if (id !== exceptId) document.getElementById(id).classList.add('hidden');
  }
  document.querySelectorAll('.topbar-icon-btn').forEach((b) => {
    if (!exceptId || `popover-${b.dataset.popover}` !== exceptId) {
      b.classList.remove('open-pop');
    }
  });
}

function togglePopover(popoverId, triggerBtn) {
  const el = document.getElementById(popoverId);
  const wasOpen = !el.classList.contains('hidden');
  closeAllPopovers();
  if (!wasOpen) {
    el.classList.remove('hidden');
    triggerBtn?.classList.add('open-pop');
    if (popoverId === 'popover-layers') layersUI?.render();
    if (popoverId === 'popover-actions') actionsUI?.refreshActions();
  }
}

// ==================== BILINGUAL AR / EN SWITCHER ====================
function applyLanguage(lang) {
  i18n.setLang(lang);
  store.set({ lang });
  saveSetting('lang', lang);
  document.querySelectorAll('.lang-toggle-btn').forEach((btn) => {
    btn.textContent = lang === 'ar' ? 'EN' : 'عربي';
  });
  syncSmoothingUI();
  actionsUI?.refreshActions();
  galleryUI?.renderGrid();
  const aboutModal = document.getElementById('about-app-modal');
  if (aboutModal && !aboutModal.classList.contains('hidden')) {
    renderAboutContent(document.getElementById('about-modal-body'), i18n);
  }
}

function toggleLanguage() {
  applyLanguage(i18n.getLang() === 'ar' ? 'en' : 'ar');
}

document.getElementById('btn-studio-lang').addEventListener('click', toggleLanguage);

// ==================== ABOUT APP MODAL (GALLERY BUTTON) ====================
const aboutModalEl = document.getElementById('about-app-modal');
const aboutModalBody = document.getElementById('about-modal-body');

document.getElementById('btn-gallery-about')?.addEventListener('click', () => {
  renderAboutContent(aboutModalBody, i18n);
  aboutModalEl.classList.remove('hidden');
});
document.getElementById('btn-about-close')?.addEventListener('click', () => {
  aboutModalEl.classList.add('hidden');
});
aboutModalEl?.addEventListener('click', (e) => {
  if (e.target === aboutModalEl) aboutModalEl.classList.add('hidden');
});

// ==================== QUICKMENU & FOCUS MODE ====================
const quickMenuEl = document.getElementById('quickmenu-wheel');
const exitFocusBtn = document.getElementById('btn-exit-focus');

function toggleFocusMode(forceState) {
  const next = typeof forceState === 'boolean' ? forceState : !studioScreen.classList.contains('focus-mode');
  studioScreen.classList.toggle('focus-mode', next);
  exitFocusBtn.classList.toggle('hidden', !next);
  if (next) closeAllPopovers();
  setTimeout(() => engine.fitToViewport(), 210);
}

document.getElementById('btn-focus-mode').addEventListener('click', () => toggleFocusMode());
exitFocusBtn.addEventListener('click', () => toggleFocusMode(false));

document.getElementById('btn-quickmenu').addEventListener('click', (e) => {
  e.stopPropagation();
  closeAllPopovers();
  quickMenuEl.classList.toggle('hidden');
});
document.getElementById('btn-close-qm').addEventListener('click', () => quickMenuEl.classList.add('hidden'));

quickMenuEl.querySelectorAll('.qm-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const act = btn.dataset.qm;
    quickMenuEl.classList.add('hidden');
    if (act === 'new-layer') engine.addLayer();
    else if (act === 'clear-layer') engine.clearLayer();
    else if (act === 'flip-h') engine.flipCanvas(true);
    else if (act === 'toggle-guide') {
      engine.guideConfig.enabled = !engine.guideConfig.enabled;
      engine.renderGuides();
      document.getElementById('btn-dock-guide').classList.toggle('active', engine.guideConfig.enabled);
    } else if (act === 'import-photo') {
      document.getElementById('file-import-image').click();
    } else if (act === 'fit-screen') {
      engine.fitToViewport();
    }
  });
});

// ==================== AUTO-SMOOTHING CONTROL ====================
const smoothPanelBtn = document.getElementById('btn-smooth-panel');
const smoothStatusLabel = document.getElementById('smooth-status-label');
const smMaster = document.getElementById('sm-master-toggle');
const smDelayed = document.getElementById('sm-delayed-toggle');
const smDelaySlider = document.getElementById('sm-delay-slider');
const smDelayVal = document.getElementById('sm-delay-val');
const smStrengthSlider = document.getElementById('sm-strength-slider');
const smStrengthVal = document.getElementById('sm-strength-val');
const smLive = document.getElementById('sm-live-toggle');

function syncSmoothingUI() {
  const sc = engine.smoothingConfig;
  smMaster.checked = sc.enabled;
  smDelayed.checked = sc.delayedEnabled;
  smDelaySlider.value = sc.delaySeconds;
  smDelayVal.textContent = sc.delaySeconds;
  smStrengthSlider.value = sc.smoothStrength;
  smStrengthVal.textContent = sc.smoothStrength;
  smLive.checked = sc.liveStreamline;

  smoothPanelBtn.classList.toggle('active', sc.enabled);
  if (!sc.enabled) {
    smoothStatusLabel.textContent = i18n.t('smoothOff');
  } else if (sc.delayedEnabled) {
    smoothStatusLabel.textContent = i18n.t('smoothDelayed', sc.delaySeconds);
  } else {
    smoothStatusLabel.textContent = i18n.t('smoothLive');
  }
  saveSetting('smoothingConfig', sc);
}

smoothPanelBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  togglePopover('popover-smoothing');
});
document.getElementById('btn-close-smoothing').addEventListener('click', () => {
  document.getElementById('popover-smoothing').classList.add('hidden');
});

smMaster.addEventListener('change', () => {
  engine.smoothingConfig.enabled = smMaster.checked;
  syncSmoothingUI();
});
smDelayed.addEventListener('change', () => {
  engine.smoothingConfig.delayedEnabled = smDelayed.checked;
  syncSmoothingUI();
});
smDelaySlider.addEventListener('input', () => {
  engine.smoothingConfig.delaySeconds = Number(smDelaySlider.value);
  syncSmoothingUI();
});
smStrengthSlider.addEventListener('input', () => {
  engine.smoothingConfig.smoothStrength = Number(smStrengthSlider.value);
  syncSmoothingUI();
});
smLive.addEventListener('change', () => {
  engine.smoothingConfig.liveStreamline = smLive.checked;
  syncSmoothingUI();
});

// ==================== TABLET PALM REJECTION ====================
const palmBtn = document.getElementById('btn-palm-reject');
palmBtn.addEventListener('click', () => {
  const next = !store.get('palmRejection');
  store.set({ palmRejection: next });
  palmBtn.classList.toggle('active', next);
});

// ==================== THEME & COLOR HELPERS ====================
function toggleTheme() {
  const next = store.get('theme') === 'dark' ? 'light' : 'dark';
  store.set({ theme: next });
  document.documentElement.setAttribute('data-theme', next);
  saveSetting('theme', next);
}

function setActiveColor(hex, commitHistory = true) {
  const current = store.get('color');
  const swatch = document.getElementById('topbar-color-swatch');
  swatch.style.background = hex;
  if (commitHistory && hex.toLowerCase() !== current.toLowerCase()) {
    const hist = [hex, ...(store.get('colorHistory') || []).filter((c) => c.toLowerCase() !== hex.toLowerCase())].slice(0, 12);
    store.set({ previousColor: current, color: hex, colorHistory: hist });
  } else {
    store.set({ color: hex });
  }
}

function selectBrushById(id) {
  const brush = getBrushById(store.get('brushes'), id);
  if (!brush) return;
  const recent = [brush.id, ...(store.get('recentBrushIds') || []).filter((x) => x !== brush.id)].slice(0, 14);
  const updates = {
    activeBrushId: brush.id,
    recentBrushIds: recent,
    brushSize: brush.sizeDefault || store.get('brushSize'),
  };
  if (typeof brush.nibAngle === 'number') updates.nibAngle = brush.nibAngle;
  if (typeof brush.streamline === 'number') updates.streamline = brush.streamline;
  store.set(updates);
  setTool('brush', false);
  syncSidebarSliders();
}

function setTool(toolName, openBrushPopIfAlreadyActive = false) {
  const prevTool = store.get('tool');
  if (prevTool === 'transform' && toolName !== 'transform') {
    engine.commitTransform();
    document.getElementById('transform-bar').classList.add('hidden');
  }
  if (prevTool === 'selection' && toolName !== 'selection') {
    document.getElementById('selection-bar').classList.add('hidden');
  }

  if (openBrushPopIfAlreadyActive && prevTool === toolName && (toolName === 'brush' || toolName === 'smudge' || toolName === 'eraser')) {
    togglePopover('popover-brush', document.getElementById(`btn-tool-${toolName}`));
    return;
  }

  store.set({ tool: toolName });
  document.querySelectorAll('.topbar-icon-btn[data-tool]').forEach((b) => {
    b.classList.toggle('active', b.dataset.tool === toolName);
  });
  document.getElementById('btn-eyedropper').classList.toggle('active', toolName === 'eyedropper');

  if (toolName === 'selection') {
    closeAllPopovers();
    document.getElementById('selection-bar').classList.remove('hidden');
  } else if (toolName === 'transform') {
    closeAllPopovers();
    if (engine.beginTransform()) {
      document.getElementById('transform-bar').classList.remove('hidden');
    }
  }
}

// ==================== SMART IMAGE PROCESSOR INTEGRATION ====================
const galleryScreen = document.getElementById('gallery-screen');
const studioScreen = document.getElementById('studio-screen');

const imageProcessorUI = initImageProcessorUI({
  i18n,
  onApplyToCurrentCanvas: ({ canvas, options, name }) => {
    galleryScreen.classList.add('hidden');
    studioScreen.classList.remove('hidden');
    store.set({ screen: 'studio' });
    studioProjectDeleted = false;
    engine.insertImageOnNewLayer(canvas, name.slice(0, 18));
    if (options.addWritingLayer) {
      engine.addLayer(i18n.getLang() === 'en' ? 'Calligraphy Layer' : 'طبقة الكتابة');
    }
    saveProject(engine.exportProjectData()).catch(() => {});
  },
  onOpenAsNewCanvas: async ({ canvas, options, name }) => {
    galleryScreen.classList.add('hidden');
    studioScreen.classList.remove('hidden');
    store.set({ screen: 'studio' });
    studioProjectDeleted = false;
    engine.initCanvas(canvas.width, canvas.height, '#ffffff', { name: name.slice(0, 28), dpi: 300 });
    const baseLayer = engine.getActiveLayer();
    baseLayer.name = i18n.getLang() === 'en' ? 'Image' : 'الصورة';
    baseLayer.canvas.getContext('2d').drawImage(canvas, 0, 0);
    if (options.addWritingLayer) {
      baseLayer.locked = true;
      engine.addLayer(i18n.getLang() === 'en' ? 'Calligraphy Layer' : 'طبقة الكتابة', false);
    }
    engine.render();
    engine.pushHistory('Image');
    engine.captureTimelapseFrame();
    await saveProject(engine.exportProjectData());
  },
});

function openImageFileInProcessor(file) {
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      imageProcessorUI.open(img, file.name.replace(/\.[^.]+$/, ''));
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

// ==================== INITIALIZE ALL UI MODULES ====================
const brushUI = initBrushLibraryUI({
  store,
  onBrushSelected: (brush) => selectBrushById(brush.id),
  onCreateCustomBrush: (newBrush) => {
    store.set({ brushes: [...store.get('brushes'), newBrush] });
    selectBrushById(newBrush.id);
  },
  onBrushUpdated: (updated) => {
    const nextList = store.get('brushes').map((b) => (b.id === updated.id ? { ...updated } : b));
    store.set({ brushes: nextList });
    if (updated.id === store.get('activeBrushId')) {
      store.set({
        nibAngle: updated.nibAngle ?? store.get('nibAngle'),
        streamline: updated.streamline ?? store.get('streamline'),
      });
    }
  },
});

layersUI = initLayersUI({ engine, store, onToast: showToast });
initColorStudioUI({ store, onColorChange: setActiveColor });
const calligraphyBarUI = initCalligraphyBarUI({
  store,
  engine,
  onSelectBrushById: selectBrushById,
  onSyncSliders: () => syncSidebarSliders(),
  onToast: showToast,
});
actionsUI = initActionsAndStudioModals({
  store,
  engine,
  i18n,
  onToggleTheme: toggleTheme,
  onToggleLang: toggleLanguage,
  onImageFilePicked: openImageFileInProcessor,
  onToast: showToast,
  onOpenMashq: () => {
    document.getElementById('mashq-panel').classList.remove('hidden');
    document.getElementById('btn-dock-mashq').classList.add('active');
  },
});

// ==================== GALLERY <-> STUDIO ROUTING ====================
async function openProjectInStudio(proj) {
  galleryScreen.classList.add('hidden');
  studioScreen.classList.remove('hidden');
  store.set({ screen: 'studio' });
  studioProjectDeleted = false;
  await engine.loadProjectData(proj);
  document.getElementById('btn-dock-guide').classList.toggle('active', engine.guideConfig.enabled);
}

galleryUI = initGalleryView({
  i18n,
  onOpenProject: openProjectInStudio,
  onCreateCanvas: async (preset) => {
    galleryScreen.classList.add('hidden');
    studioScreen.classList.remove('hidden');
    store.set({ screen: 'studio' });
    studioProjectDeleted = false;
    engine.initCanvas(preset.width, preset.height, preset.bg || '#ffffff', {
      name: preset.name,
      dpi: preset.dpi || 300,
      guideType: preset.guide || 'calligraphy',
    });
    setActiveColor(isColorDark(preset.bg || '#ffffff') ? '#e5b84b' : '#0e0e11', true);
    await saveProject(engine.exportProjectData());
  },
  onImportFile: (file) => {
    if (file.name.endsWith('.json') || file.name.endsWith('.procreate-studio')) {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const parsed = JSON.parse(reader.result);
          parsed.id = `imp_${Date.now()}`;
          await saveProject(parsed);
          await galleryUI.refresh();
          await openProjectInStudio(parsed);
        } catch {
          // ignore
        }
      };
      reader.readAsText(file);
    } else {
      openImageFileInProcessor(file);
    }
  },
  onToggleTheme: toggleTheme,
  onToggleLang: toggleLanguage,
  onDeletedProjects: (deletedIds) => {
    if (engine.projectId && deletedIds.includes(engine.projectId)) {
      studioProjectDeleted = true;
      engine.projectId = null;
    }
  },
  onToast: showToast,
});

document.getElementById('btn-open-gallery').addEventListener('click', async () => {
  closeAllPopovers();
  if (!studioProjectDeleted && engine.projectId) {
    await saveProject(engine.exportProjectData());
  }
  await galleryUI.refresh();
  studioScreen.classList.add('hidden');
  galleryScreen.classList.remove('hidden');
  store.set({ screen: 'gallery' });
});

// ==================== TOP BAR BUTTONS ====================
document.getElementById('btn-tool-actions').addEventListener('click', (e) => { e.stopPropagation(); togglePopover('popover-actions', e.currentTarget); });
document.getElementById('btn-tool-adjustments').addEventListener('click', (e) => { e.stopPropagation(); togglePopover('popover-adjustments', e.currentTarget); });
document.getElementById('btn-tool-layers').addEventListener('click', (e) => { e.stopPropagation(); togglePopover('popover-layers', e.currentTarget); });
document.getElementById('btn-tool-selection').addEventListener('click', () => setTool('selection'));
document.getElementById('btn-tool-transform').addEventListener('click', () => setTool('transform'));
document.getElementById('btn-tool-brush').addEventListener('click', (e) => { e.stopPropagation(); setTool('brush', true); });
document.getElementById('btn-tool-smudge').addEventListener('click', (e) => { e.stopPropagation(); setTool('smudge', true); });
document.getElementById('btn-tool-eraser').addEventListener('click', (e) => { e.stopPropagation(); setTool('eraser', true); });
document.getElementById('btn-eyedropper').addEventListener('click', () => setTool(store.get('tool') === 'eyedropper' ? 'brush' : 'eyedropper'));
document.getElementById('btn-undo').addEventListener('click', () => { if (engine.undo()) showToast(i18n.getLang() === 'en' ? 'Undo' : 'تراجع'); });
document.getElementById('btn-redo').addEventListener('click', () => { if (engine.redo()) showToast(i18n.getLang() === 'en' ? 'Redo' : 'إعادة'); });
document.getElementById('btn-zoom-reset').addEventListener('click', () => engine.fitToViewport());

// ==================== COLOR CIRCLE & COLORDROP ====================
const colorBtn = document.getElementById('btn-tool-color');
const dropGhost = document.getElementById('colordrop-ghost');
let colorDragStart = null;
let colorDragging = false;

colorBtn.addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  colorBtn.setPointerCapture(e.pointerId);
  colorDragStart = { x: e.clientX, y: e.clientY };
  colorDragging = false;
});
colorBtn.addEventListener('pointermove', (e) => {
  if (!colorDragStart) return;
  if (Math.hypot(e.clientX - colorDragStart.x, e.clientY - colorDragStart.y) > 14) {
    colorDragging = true;
    closeAllPopovers();
    dropGhost.classList.remove('hidden');
    dropGhost.style.background = store.get('color');
    dropGhost.style.left = `${e.clientX}px`;
    dropGhost.style.top = `${e.clientY}px`;
  }
});
colorBtn.addEventListener('pointerup', (e) => {
  if (!colorDragStart) return;
  if (colorDragging) {
    dropGhost.classList.add('hidden');
    const pt = engine.screenToCanvas(e.clientX, e.clientY);
    if (pt.x >= 0 && pt.y >= 0 && pt.x < engine.width && pt.y < engine.height) {
      engine.colorDropAt(pt.x, pt.y, store.get('color'), 44);
    }
  } else {
    togglePopover('popover-color', colorBtn);
  }
  colorDragStart = null;
  colorDragging = false;
});

// ==================== VERTICAL SIDEBAR SLIDERS ====================
function bindVerticalSlider(trackId, fillId, thumbId, miniId, onChange) {
  const track = document.getElementById(trackId);
  const fill = document.getElementById(fillId);
  const thumb = document.getElementById(thumbId);
  const mini = document.getElementById(miniId);

  function setPercent(pct) {
    const clamped = Math.max(1, Math.min(100, Math.round(pct)));
    fill.style.height = `${clamped}%`;
    thumb.style.bottom = `calc(${clamped}% - 5px)`;
    mini.textContent = `${clamped}%`;
    track.setAttribute('aria-valuenow', String(clamped));
    return clamped;
  }

  function updateFromEvent(e) {
    const r = track.getBoundingClientRect();
    const frac = 1 - (e.clientY - r.top) / r.height;
    onChange(setPercent(frac * 100));
  }

  track.addEventListener('pointerdown', (e) => { e.stopPropagation(); track.setPointerCapture(e.pointerId); updateFromEvent(e); });
  track.addEventListener('pointermove', (e) => { if (e.buttons) updateFromEvent(e); });
  return { setPercent };
}

const sizeSliderCtrl = bindVerticalSlider('size-slider-track', 'size-slider-fill', 'size-slider-thumb', 'size-mini-val', (pct) => {
  const px = Math.round(2 + Math.pow(pct / 100, 1.55) * 178);
  store.set({ brushSize: px });
});

const opacitySliderCtrl = bindVerticalSlider('opacity-slider-track', 'opacity-slider-fill', 'opacity-slider-thumb', 'opacity-mini-val', (pct) => {
  store.set({ brushOpacity: pct });
});

function syncSidebarSliders() {
  const px = store.get('brushSize');
  const pct = Math.max(1, Math.min(100, Math.round(Math.pow(Math.max(0, (px - 2) / 178), 1 / 1.55) * 100)));
  sizeSliderCtrl.setPercent(pct);
  opacitySliderCtrl.setPercent(store.get('brushOpacity'));
}

// ==================== SELECTION & TRANSFORM BARS ====================
document.querySelectorAll('#selection-bar .ctx-btn[data-sel]').forEach((b) => {
  b.addEventListener('click', () => {
    store.set({ selectionMode: b.dataset.sel });
    document.querySelectorAll('#selection-bar .ctx-btn[data-sel]').forEach((x) => x.classList.toggle('active', x === b));
  });
});
document.getElementById('btn-sel-invert').addEventListener('click', () => {
  if (engine.selectionPath) engine.setSelection(engine.selectionPath, !engine.selectionInverted);
});
document.getElementById('btn-sel-fill').addEventListener('click', () => engine.fillLayer(store.get('color')));
document.getElementById('btn-sel-clear').addEventListener('click', () => engine.clearSelectedPixels());
document.getElementById('btn-sel-deselect').addEventListener('click', () => { engine.clearSelection(); setTool('brush'); });

document.getElementById('btn-tr-flip-h').addEventListener('click', () => { if (engine.transformState) engine.updateTransform({ scaleX: -engine.transformState.scaleX }); });
document.getElementById('btn-tr-flip-v').addEventListener('click', () => { if (engine.transformState) engine.updateTransform({ scaleY: -engine.transformState.scaleY }); });
document.getElementById('btn-tr-rot45').addEventListener('click', () => { if (engine.transformState) engine.updateTransform({ rotation: engine.transformState.rotation + Math.PI / 4 }); });
document.getElementById('btn-tr-fit').addEventListener('click', () => { if (engine.transformState) engine.updateTransform({ tx: 0, ty: 0, scaleX: 1, scaleY: 1, rotation: 0 }); });
document.getElementById('btn-tr-reset').addEventListener('click', () => { if (engine.transformState) engine.updateTransform({ tx: 0, ty: 0, scaleX: 1, scaleY: 1, rotation: 0 }); });
document.getElementById('btn-tr-apply').addEventListener('click', () => { engine.commitTransform(); document.getElementById('transform-bar').classList.add('hidden'); setTool('brush'); });

// ==================== S-PEN & CANVAS POINTER GESTURES ====================
const viewport = document.getElementById('canvas-viewport');
const cursorRing = document.getElementById('brush-cursor-ring');
const qalamBladeLine = document.getElementById('qalam-blade-line');
const spenRotBadge = document.getElementById('spen-rot-badge');
const loupeEl = document.getElementById('eyedropper-loupe');

viewport.addEventListener('contextmenu', (e) => e.preventDefault());

let spacePressed = false;
let rKeyPressed = false;
let panDrag = null;
let rotDrag = null;
let selectionDraft = null;
let transformDrag = null;
let activePointers = new Map();
let pinchStart = null;
let multiTapTracker = { maxFingers: 0, startTime: 0, moved: false };
let spenAdjustState = null;

function isSpenBarrelEvent(e) {
  const isPenSecondary = e.pointerType === 'pen' && ((e.buttons & 2) !== 0 || (e.buttons & 32) !== 0 || e.button === 2 || e.button === 5);
  const isMouseRight = e.pointerType === 'mouse' && ((e.buttons & 2) !== 0 || e.button === 2);
  return isPenSecondary || isMouseRight;
}

function updateQalamCursorVisual(clientX, clientY, spinning = false) {
  if (!store.get('showCursor') && !spinning) {
    cursorRing.classList.add('hidden');
    return;
  }
  const tool = store.get('tool');
  if (!spinning && tool !== 'brush' && tool !== 'eraser' && tool !== 'smudge') {
    cursorRing.classList.add('hidden');
    return;
  }
  const sizePx = store.get('brushSize');
  const ang = store.get('nibAngle');
  const d = Math.max(16, sizePx * engine.zoom);
  cursorRing.classList.remove('hidden');
  cursorRing.classList.toggle('spen-spinning', spinning);
  cursorRing.style.width = `${d}px`;
  cursorRing.style.height = `${d}px`;
  cursorRing.style.left = `${clientX}px`;
  cursorRing.style.top = `${clientY}px`;

  const brush = getBrushById(store.get('brushes'), store.get('activeBrushId'));
  const isQalam = brush.engine === 'qalam' || brush.engine === 'qalam-split' || brush.engine === 'metallic' || brush.bevelMode === 'qalam-3d' || spinning;
  qalamBladeLine.classList.toggle('hidden', !isQalam);
  qalamBladeLine.style.transform = `rotate(${-ang}deg)`;

  spenRotBadge.classList.toggle('hidden', !spinning);
  if (spinning) {
    spenRotBadge.textContent = `${Math.round(ang)}° • ${Math.round(sizePx)}px`;
  }
}

viewport.addEventListener('pointerdown', (e) => {
  closeAllPopovers();
  document.getElementById('spen-quick-dial').classList.add('hidden');
  document.getElementById('btn-spen-spin-mode').classList.remove('active');
  viewport.setPointerCapture(e.pointerId);
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });

  if (e.pointerType === 'touch') {
    if (activePointers.size === 1) {
      multiTapTracker = { maxFingers: 1, startTime: performance.now(), moved: false };
    } else {
      multiTapTracker.maxFingers = Math.max(multiTapTracker.maxFingers, activePointers.size);
    }
  }

  if (activePointers.size === 2) {
    if (engine.isDrawing) engine.endStroke();
    const pts = Array.from(activePointers.values());
    pinchStart = {
      dist: Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y),
      angle: Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x),
      midX: (pts[0].x + pts[1].x) * 0.5,
      midY: (pts[0].y + pts[1].y) * 0.5,
      zoom: engine.zoom,
      rotation: engine.rotation,
      panX: engine.panX,
      panY: engine.panY,
    };
    return;
  }

  if (isSpenBarrelEvent(e)) {
    spenAdjustState = {
      sx: e.clientX,
      sy: e.clientY,
      baseAngle: store.get('nibAngle'),
      baseSize: store.get('brushSize'),
      startTime: performance.now(),
      moved: false,
    };
    updateQalamCursorVisual(e.clientX, e.clientY, true);
    return;
  }

  if (store.get('palmRejection') && e.pointerType === 'touch') {
    panDrag = { sx: e.clientX, sy: e.clientY, px: engine.panX, py: engine.panY };
    return;
  }

  if (spacePressed || e.button === 1) {
    panDrag = { sx: e.clientX, sy: e.clientY, px: engine.panX, py: engine.panY };
    return;
  }

  if (rKeyPressed) {
    rotDrag = { sx: e.clientX, baseRot: engine.rotation };
    return;
  }

  const tool = e.altKey ? 'eyedropper' : store.get('tool');
  const canvasPt = engine.screenToCanvas(e.clientX, e.clientY);

  if (tool === 'eyedropper') {
    updateEyedropperLoupe(e.clientX, e.clientY, canvasPt);
    return;
  }
  if (tool === 'selection') {
    selectionDraft = { mode: store.get('selectionMode'), start: canvasPt, points: [canvasPt] };
    return;
  }
  if (tool === 'transform' && engine.transformState) {
    transformDrag = { sx: canvasPt.x, sy: canvasPt.y, tx: engine.transformState.tx, ty: engine.transformState.ty };
    return;
  }

  const brush = getBrushById(store.get('brushes'), store.get('activeBrushId'));
  engine.beginStroke(
    { x: canvasPt.x, y: canvasPt.y, pressure: e.pressure, nibAngle: store.get('nibAngle'), size: store.get('brushSize') },
    {
      brush,
      size: store.get('brushSize'),
      opacity: store.get('brushOpacity') / 100,
      color: store.get('color'),
      nibAngleOverride: store.get('nibAngle'),
      streamline: store.get('streamline'),
      isEraser: tool === 'eraser',
      isSmudge: tool === 'smudge',
    }
  );
});

viewport.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'pen' && !engine.isDrawing && ((e.buttons & 2) !== 0 || (e.buttons & 32) !== 0)) {
    if (!spenAdjustState) {
      spenAdjustState = {
        sx: e.clientX,
        sy: e.clientY,
        baseAngle: store.get('nibAngle'),
        baseSize: store.get('brushSize'),
        startTime: performance.now(),
        moved: false,
      };
    }
  }

  if (spenAdjustState) {
    const dx = e.clientX - spenAdjustState.sx;
    const dy = e.clientY - spenAdjustState.sy;
    if (Math.hypot(dx, dy) > 6) spenAdjustState.moved = true;
    const nextAngle = ((spenAdjustState.baseAngle + dx * 0.65) % 180 + 180) % 180;
    const nextSize = Math.max(4, Math.min(160, Math.round(spenAdjustState.baseSize - dy * 0.45)));
    store.set({ nibAngle: Math.round(nextAngle), brushSize: nextSize });
    syncSidebarSliders();
    updateQalamCursorVisual(e.clientX, e.clientY, true);
    return;
  }

  updateQalamCursorVisual(e.clientX, e.clientY, false);

  if (activePointers.has(e.pointerId)) {
    const prev = activePointers.get(e.pointerId);
    if (Math.hypot(e.clientX - prev.x, e.clientY - prev.y) > 10) multiTapTracker.moved = true;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
  }

  if (activePointers.size === 2 && pinchStart) {
    const pts = Array.from(activePointers.values());
    const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    const curAngle = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
    const midX = (pts[0].x + pts[1].x) * 0.5;
    const midY = (pts[0].y + pts[1].y) * 0.5;
    const scale = dist / Math.max(10, pinchStart.dist);
    engine.zoom = Math.max(0.15, Math.min(10, pinchStart.zoom * scale));
    engine.rotation = pinchStart.rotation + (curAngle - pinchStart.angle);
    engine.panX = pinchStart.panX + (midX - pinchStart.midX);
    engine.panY = pinchStart.panY + (midY - pinchStart.midY);
    engine.updateStageTransform();
    return;
  }

  if (panDrag) {
    engine.panX = panDrag.px + (e.clientX - panDrag.sx);
    engine.panY = panDrag.py + (e.clientY - panDrag.sy);
    engine.updateStageTransform();
    return;
  }

  if (rotDrag) {
    engine.rotation = rotDrag.baseRot + (e.clientX - rotDrag.sx) * 0.008;
    engine.updateStageTransform();
    return;
  }

  const canvasPt = engine.screenToCanvas(e.clientX, e.clientY);

  if (!loupeEl.classList.contains('hidden')) {
    updateEyedropperLoupe(e.clientX, e.clientY, canvasPt);
    return;
  }

  if (selectionDraft) {
    if (selectionDraft.mode === 'rect') {
      const s = selectionDraft.start;
      selectionDraft.points = [s, { x: canvasPt.x, y: s.y }, canvasPt, { x: s.x, y: canvasPt.y }];
    } else if (selectionDraft.mode === 'ellipse') {
      const s = selectionDraft.start;
      const cx = (s.x + canvasPt.x) * 0.5;
      const cy = (s.y + canvasPt.y) * 0.5;
      const rx = Math.abs(canvasPt.x - s.x) * 0.5;
      const ry = Math.abs(canvasPt.y - s.y) * 0.5;
      const pts = [];
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        pts.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry });
      }
      selectionDraft.points = pts;
    } else {
      selectionDraft.points.push(canvasPt);
    }
    engine.setSelection(selectionDraft.points, false);
    return;
  }

  if (transformDrag && engine.transformState) {
    engine.updateTransform({ tx: transformDrag.tx + (canvasPt.x - transformDrag.sx), ty: transformDrag.ty + (canvasPt.y - transformDrag.sy) });
    return;
  }

  if (engine.isDrawing) {
    const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ce of events) {
      const cpt = engine.screenToCanvas(ce.clientX, ce.clientY);
      let dynamicAngle = store.get('nibAngle');
      let dynamicSize = store.get('brushSize');

      const barrelHeldWhileWriting = ce.pointerType === 'pen' && ((ce.buttons & 2) !== 0 || (ce.buttons & 32) !== 0);
      if (barrelHeldWhileWriting) {
        const tiltDelta = (ce.tiltX || 0) * 1.1;
        const twistVal = ce.twist || 0;
        dynamicAngle = ((store.get('nibAngle') + tiltDelta + twistVal) % 180 + 180) % 180;
        dynamicSize = Math.max(4, Math.min(160, store.get('brushSize') * (0.55 + (ce.pressure || 0.7) * 0.75)));
        updateQalamCursorVisual(ce.clientX, ce.clientY, true);
      } else if (ce.pointerType === 'pen' && typeof ce.twist === 'number' && ce.twist > 0) {
        dynamicAngle = ce.twist % 180;
      }

      engine.continueStroke({ x: cpt.x, y: cpt.y, pressure: ce.pressure, nibAngle: dynamicAngle, size: dynamicSize });
    }
  }
});

viewport.addEventListener('pointerup', (e) => {
  activePointers.delete(e.pointerId);

  if (e.pointerType === 'touch' && activePointers.size === 0 && !multiTapTracker.moved) {
    const dt = performance.now() - multiTapTracker.startTime;
    if (dt < 280) {
      if (multiTapTracker.maxFingers === 2) engine.undo();
      else if (multiTapTracker.maxFingers >= 3) engine.redo();
    }
    multiTapTracker.maxFingers = 0;
  }

  if (activePointers.size < 2) pinchStart = null;

  if (spenAdjustState) {
    const dt = performance.now() - spenAdjustState.startTime;
    const wasQuickTap = !spenAdjustState.moved && dt < 260;
    spenAdjustState = null;
    updateQalamCursorVisual(e.clientX, e.clientY, false);
    if (wasQuickTap) calligraphyBarUI.openSpenDialAt(e.clientX, e.clientY);
    return;
  }

  if (panDrag) { panDrag = null; return; }
  if (rotDrag) { rotDrag = null; return; }

  if (!loupeEl.classList.contains('hidden')) {
    const picked = loupeEl.dataset.hex;
    loupeEl.classList.add('hidden');
    if (picked) setActiveColor(picked, true);
    if (store.get('tool') === 'eyedropper') setTool('brush');
    return;
  }

  if (selectionDraft) {
    if (selectionDraft.points.length >= 3) engine.setSelection(selectionDraft.points, false);
    selectionDraft = null;
    return;
  }
  if (transformDrag) { transformDrag = null; return; }
  if (engine.isDrawing) engine.endStroke();
});

viewport.addEventListener('pointerleave', () => {
  cursorRing.classList.add('hidden');
  spenAdjustState = null;
});

viewport.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (store.get('tool') === 'transform' && engine.transformState) {
    const factor = e.deltaY < 0 ? 1.06 : 0.94;
    engine.updateTransform({ scaleX: engine.transformState.scaleX * factor, scaleY: engine.transformState.scaleY * factor });
    return;
  }
  engine.zoomAt(e.deltaY < 0 ? 1.12 : 0.89, e.clientX, e.clientY);
}, { passive: false });

function updateEyedropperLoupe(clientX, clientY, canvasPt) {
  const hex = engine.pickColorAt(canvasPt.x, canvasPt.y);
  loupeEl.classList.remove('hidden');
  loupeEl.style.left = `${clientX}px`;
  loupeEl.style.top = `${clientY}px`;
  loupeEl.dataset.hex = hex;
  loupeEl.querySelector('.loupe-ring-top').style.background = hex;
  loupeEl.querySelector('.loupe-ring-bottom').style.background = store.get('color');
  loupeEl.querySelector('.loupe-hex').textContent = hex.toUpperCase();
}

window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
  if (e.code === 'Space') { spacePressed = true; viewport.style.cursor = 'grab'; e.preventDefault(); }
  if (e.key === 'r' || e.key === 'R') rKeyPressed = true;

  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    if (e.shiftKey) engine.redo();
    else engine.undo();
    return;
  }
  if (e.key.toLowerCase() === 'b') setTool('brush');
  if (e.key.toLowerCase() === 's') setTool('smudge');
  if (e.key.toLowerCase() === 'e') setTool('eraser');
  if (e.key.toLowerCase() === 'i') setTool('eyedropper');
  if (e.key.toLowerCase() === 'l') togglePopover('popover-layers', document.getElementById('btn-tool-layers'));
  if (e.key === '[') { store.set({ brushSize: Math.max(2, store.get('brushSize') - 4) }); syncSidebarSliders(); }
  if (e.key === ']') { store.set({ brushSize: Math.min(180, store.get('brushSize') + 4) }); syncSidebarSliders(); }
  if (e.key.toLowerCase() === 'q') { closeAllPopovers(); quickMenuEl.classList.toggle('hidden'); }
  if (e.key === 'Tab') { e.preventDefault(); toggleFocusMode(); }
  if (e.key === '0') engine.fitToViewport();
  if (e.key === 'Escape') {
    closeAllPopovers();
    quickMenuEl.classList.add('hidden');
    if (studioScreen.classList.contains('focus-mode')) toggleFocusMode(false);
    document.getElementById('spen-quick-dial').classList.add('hidden');
    engine.clearSelection();
    if (engine.transformState) {
      engine.cancelTransform();
      document.getElementById('transform-bar').classList.add('hidden');
      setTool('brush');
    }
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') { spacePressed = false; viewport.style.cursor = 'crosshair'; }
  if (e.key === 'r' || e.key === 'R') rKeyPressed = false;
});

window.addEventListener('resize', () => {
  if (store.get('screen') === 'studio') engine.fitToViewport();
});

function isColorDark(hex) {
  const clean = (hex || '#ffffff').replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16) || 0;
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) < 120;
}

if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

// ==================== DIRECT INSTANT BOOT (NO SPLASH SCREEN) ====================
async function boot() {
  const savedTheme = await loadSetting('theme', 'dark');
  store.set({ theme: savedTheme });
  document.documentElement.setAttribute('data-theme', savedTheme);

  const savedLang = await loadSetting('lang', 'ar');
  applyLanguage(savedLang);

  const savedSmooth = await loadSetting('smoothingConfig', null);
  if (savedSmooth) Object.assign(engine.smoothingConfig, savedSmooth);
  syncSmoothingUI();

  const projects = await galleryUI.refresh();
  const initialProj = projects[0];
  if (initialProj) {
    await openProjectInStudio(initialProj);
  } else {
    // Gallery was intentionally emptied by user -> open cleanly on Gallery empty state
    studioScreen.classList.add('hidden');
    galleryScreen.classList.remove('hidden');
    store.set({ screen: 'gallery' });
    studioProjectDeleted = true;
  }

  setActiveColor(isColorDark(engine.backgroundColor) ? '#e5b84b' : '#0e0e11', false);
  selectBrushById('end-thuluth-1');
  syncSidebarSliders();
  brushUI.refresh();

  setInterval(() => {
    if (store.get('screen') === 'studio' && !studioProjectDeleted && engine.projectId) {
      saveProject(engine.exportProjectData()).catch(() => {});
    }
  }, 25000);
}

boot();
