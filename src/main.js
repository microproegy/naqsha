/**
 * نقشة (Naqsha) — Procreate Arabic Calligraphy & Tablet Digital Painting Studio
 * Features:
 *  - Animated Thuluth Splash Screen + Loud Oriental Qanun Music on EVERY launch
 *  - Samsung Galaxy Tab S6 S-Pen Side Button -> Rotating Qalam Nib Angle & Stroke Thickness Control
 *  - Full Control Over Auto-Smoothing (ON/OFF) + Smart Delayed Auto-Smoothing after >5 Seconds
 *  - Tablet-First Palm Rejection (S-Pen Only Mode) + Multi-Touch Gestures (2-Finger Undo, 3-Finger Redo, Pinch/Rotate)
 *  - 100% Local Offline PWA (Zero APIs, Zero External Requests)
 */

import { createStore, DEFAULT_PALETTES } from './state/store.js';
import { saveProject, loadSetting, saveSetting } from './state/storage.js';
import { DEFAULT_BRUSHES, getBrushById } from './brushes/brushCatalog.js';
import { CanvasEngine } from './engine/canvasEngine.js';
import { ICONS } from './ui/icons.js';
import { runNaqshaSplash } from './ui/splashScreen.js';
import { initGalleryView } from './ui/galleryView.js';
import { initBrushLibraryUI } from './ui/brushLibraryUI.js';
import { initLayersUI } from './ui/layersUI.js';
import { initColorStudioUI } from './ui/colorStudioUI.js';
import { initCalligraphyBarUI } from './ui/calligraphyBarUI.js';
import { initActionsAndStudioModals } from './ui/actionsUI.js';

// ==================== INITIAL STATE ====================
const store = createStore({
  screen: 'studio',
  theme: 'dark',
  rightHand: false,
  showCursor: true,
  palmRejection: false, // Tablet S-Pen Only mode (fingers pan/zoom, S-Pen draws!)
  tool: 'brush',
  selectionMode: 'freehand',
  brushes: DEFAULT_BRUSHES.map((b) => ({ ...b })),
  activeBrushId: 'end-thuluth-1',
  recentBrushIds: ['end-thuluth-1', 'end-diwani-1', 'end-ruqah', 'end-naskh-1', 'end-farsi', 'brush-3d-inflated', 'metallic-gold-qalam'],
  favoriteBrushIds: ['end-thuluth-1', 'end-diwani-1', 'brush-3d-inflated', 'metallic-gold-qalam'],
  brushSize: 36,
  brushOpacity: 100,
  nibAngle: 70, // 0..180 deg (rotatable live via Samsung Tab S6 S-Pen button!)
  streamline: 72,
  color: '#0e0e11',
  previousColor: '#e5b84b',
  colorHistory: ['#0e0e11', '#e5b84b', '#0a84ff', '#ffffff', '#8f1d24', '#0d4b63', '#2e95eb', '#ff9f0a'],
  palettes: DEFAULT_PALETTES.map((p) => ({ ...p, colors: [...p.colors] })),
});

// ==================== INJECT EXACT PROCREATE ICONS ====================
document.getElementById('btn-tool-actions').innerHTML = ICONS.wrench;
document.getElementById('btn-tool-adjustments').innerHTML = ICONS.wand;
document.getElementById('btn-tool-selection').innerHTML = ICONS.selection;
document.getElementById('btn-tool-transform').innerHTML = ICONS.transform;
document.getElementById('btn-tool-brush').innerHTML = ICONS.brush;
document.getElementById('btn-tool-smudge').innerHTML = ICONS.smudge;
document.getElementById('btn-tool-eraser').innerHTML = ICONS.eraser;
document.getElementById('btn-tool-layers').innerHTML = ICONS.layers;
document.getElementById('btn-undo').innerHTML = ICONS.undo;
document.getElementById('btn-redo').innerHTML = ICONS.redo;

// ==================== TOAST HUD & STROKE TIMER ====================
const hudToast = document.getElementById('hud-toast');
const strokeTimerPill = document.getElementById('stroke-timer-pill');
let toastTimer = null;

function showToast(msg) {
  hudToast.textContent = msg;
  hudToast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => hudToast.classList.add('hidden'), 2100);
}

// ==================== CANVAS ENGINE ====================
let layersUI = null;
let actionsUI = null;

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
      if (elapsedSec >= limit) {
        strokeTimerPill.classList.add('armed');
        strokeTimerPill.textContent = `✨ ${elapsedSec.toFixed(1)}ث — التنعيم المتأخر جاهز`;
      } else {
        strokeTimerPill.classList.remove('armed');
        strokeTimerPill.textContent = `⏱ ${elapsedSec.toFixed(1)}ث / ${limit}ث للتنعيم`;
      }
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

// ==================== AUTO-SMOOTHING FULL CONTROL (>5s DELAYED) ====================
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
    smoothStatusLabel.textContent = 'تنعيم: مغلق';
  } else if (sc.delayedEnabled) {
    smoothStatusLabel.textContent = `تنعيم >${sc.delaySeconds}ث`;
  } else {
    smoothStatusLabel.textContent = 'تنعيم فوري';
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
  showToast(smMaster.checked ? 'تم تفعيل التنعيم التلقائي' : 'تم إغلاق التنعيم التلقائي بالكامل (قلم خام 100%)');
});
smDelayed.addEventListener('change', () => {
  engine.smoothingConfig.delayedEnabled = smDelayed.checked;
  syncSmoothingUI();
  showToast(smDelayed.checked ? `تنعيم متأخر بعد > ${engine.smoothingConfig.delaySeconds} ثوانٍ` : 'تم إيقاف التأخير — تنعيم فوري');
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

// ==================== TABLET PALM REJECTION (S-PEN ONLY MODE) ====================
const palmBtn = document.getElementById('btn-palm-reject');
palmBtn.addEventListener('click', () => {
  const next = !store.get('palmRejection');
  store.set({ palmRejection: next });
  palmBtn.classList.toggle('active', next);
  showToast(next ? 'وضع قلم سامسونج S-Pen فقط مفعّل (رفض لمسة راحة اليد)' : 'الكتابة بالقلم والإصبع معاً');
});

// ==================== THEME & COLOR HELPERS ====================
function toggleTheme() {
  const next = store.get('theme') === 'dark' ? 'light' : 'dark';
  store.set({ theme: next });
  document.documentElement.setAttribute('data-theme', next);
  saveSetting('theme', next);
  showToast(next === 'light' ? 'الواجهة الفاتحة (نقشة Light)' : 'الواجهة الداكنة (نقشة Dark)');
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

// ==================== TOOL SWITCHING ====================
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
    showToast('أداة التحديد — ارسم منطقة التحديد على اللوحة');
  } else if (toolName === 'transform') {
    closeAllPopovers();
    if (engine.beginTransform()) {
      document.getElementById('transform-bar').classList.remove('hidden');
      showToast('أداة التحويل — اسحب للتحريك، عجلة الفأرة للتكبير');
    }
  }
}

// ==================== INITIALIZE ALL UI MODULES ====================
const brushUI = initBrushLibraryUI({
  store,
  onBrushSelected: (brush) => {
    selectBrushById(brush.id);
    showToast(`فرشاة: ${brush.name}`);
  },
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
    showToast(`تم حفظ إعدادات الفرشاة: ${updated.name}`);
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
  onToggleTheme: toggleTheme,
  onToast: showToast,
  onOpenMashq: () => {
    document.getElementById('mashq-panel').classList.remove('hidden');
    document.getElementById('btn-dock-mashq').classList.add('active');
  },
});

// ==================== GALLERY <-> STUDIO ROUTING ====================
const galleryScreen = document.getElementById('gallery-screen');
const studioScreen = document.getElementById('studio-screen');

async function openProjectInStudio(proj) {
  galleryScreen.classList.add('hidden');
  studioScreen.classList.remove('hidden');
  store.set({ screen: 'studio' });
  await engine.loadProjectData(proj);
  document.getElementById('btn-dock-guide').classList.toggle('active', engine.guideConfig.enabled);
  showToast(`تم فتح: ${proj.name}`);
}

const galleryUI = initGalleryView({
  onOpenProject: openProjectInStudio,
  onCreateCanvas: async (preset) => {
    galleryScreen.classList.add('hidden');
    studioScreen.classList.remove('hidden');
    store.set({ screen: 'studio' });
    engine.initCanvas(preset.width, preset.height, preset.bg || '#ffffff', {
      name: preset.name,
      dpi: preset.dpi || 300,
      guideType: preset.guide || 'calligraphy',
    });
    const isDarkBg = isColorDark(preset.bg || '#ffffff');
    setActiveColor(isDarkBg ? '#e5b84b' : '#0e0e11', true);
    await saveProject(engine.exportProjectData());
    showToast(`لوحة جديدة: ${preset.width}×${preset.height}px`);
  },
  onImportFile: (file) => {
    const reader = new FileReader();
    if (file.name.endsWith('.json') || file.name.endsWith('.procreate-studio')) {
      reader.onload = async () => {
        try {
          const parsed = JSON.parse(reader.result);
          parsed.id = `imp_${Date.now()}`;
          await saveProject(parsed);
          await galleryUI.refresh();
          await openProjectInStudio(parsed);
        } catch {
          showToast('تعذر قراءة ملف المشروع');
        }
      };
      reader.readAsText(file);
    } else {
      reader.onload = () => {
        const img = new Image();
        img.onload = async () => {
          galleryScreen.classList.add('hidden');
          studioScreen.classList.remove('hidden');
          engine.initCanvas(Math.min(2048, Math.max(800, img.width)), Math.min(2048, Math.max(600, img.height)), '#ffffff', { name: file.name.replace(/\.[^.]+$/, '') });
          engine.insertImageOnNewLayer(img, 'الصورة المستوردة');
          await saveProject(engine.exportProjectData());
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    }
  },
  onToggleTheme: toggleTheme,
  onToast: showToast,
});

document.getElementById('btn-open-gallery').addEventListener('click', async () => {
  closeAllPopovers();
  await saveProject(engine.exportProjectData());
  await galleryUI.refresh();
  studioScreen.classList.add('hidden');
  galleryScreen.classList.remove('hidden');
  store.set({ screen: 'gallery' });
});

document.getElementById('btn-replay-splash')?.addEventListener('click', () => {
  runNaqshaSplash();
});

// ==================== TOP BAR BUTTONS ====================
document.getElementById('btn-tool-actions').addEventListener('click', (e) => {
  e.stopPropagation();
  togglePopover('popover-actions', e.currentTarget);
});
document.getElementById('btn-tool-adjustments').addEventListener('click', (e) => {
  e.stopPropagation();
  togglePopover('popover-adjustments', e.currentTarget);
});
document.getElementById('btn-tool-layers').addEventListener('click', (e) => {
  e.stopPropagation();
  togglePopover('popover-layers', e.currentTarget);
});
document.getElementById('btn-tool-selection').addEventListener('click', () => setTool('selection'));
document.getElementById('btn-tool-transform').addEventListener('click', () => setTool('transform'));
document.getElementById('btn-tool-brush').addEventListener('click', (e) => { e.stopPropagation(); setTool('brush', true); });
document.getElementById('btn-tool-smudge').addEventListener('click', (e) => { e.stopPropagation(); setTool('smudge', true); });
document.getElementById('btn-tool-eraser').addEventListener('click', (e) => { e.stopPropagation(); setTool('eraser', true); });
document.getElementById('btn-eyedropper').addEventListener('click', () => setTool(store.get('tool') === 'eyedropper' ? 'brush' : 'eyedropper'));
document.getElementById('btn-undo').addEventListener('click', () => { if (engine.undo()) showToast('تراجع — Undo'); });
document.getElementById('btn-redo').addEventListener('click', () => { if (engine.redo()) showToast('إعادة — Redo'); });
document.getElementById('btn-zoom-reset').addEventListener('click', () => engine.fitToViewport());

// ==================== COLOR CIRCLE: TAP OR DRAG FOR COLORDROP ====================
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
  const dist = Math.hypot(e.clientX - colorDragStart.x, e.clientY - colorDragStart.y);
  if (dist > 14) {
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
      const ok = engine.colorDropAt(pt.x, pt.y, store.get('color'), 44);
      showToast(ok ? 'ColorDrop: تم التعبئة السريعة!' : 'لم تتغير المنطقة');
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
    const pct = setPercent(frac * 100);
    onChange(pct);
  }

  track.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    track.setPointerCapture(e.pointerId);
    updateFromEvent(e);
  });
  track.addEventListener('pointermove', (e) => {
    if (e.buttons) updateFromEvent(e);
  });

  return { setPercent };
}

const sizeSliderCtrl = bindVerticalSlider('size-slider-track', 'size-slider-fill', 'size-slider-thumb', 'size-mini-val', (pct) => {
  const px = Math.round(2 + Math.pow(pct / 100, 1.55) * 178);
  store.set({ brushSize: px });
  showToast(`حجم الفرشاة: ${pct}% (${px}px)`);
});

const opacitySliderCtrl = bindVerticalSlider('opacity-slider-track', 'opacity-slider-fill', 'opacity-slider-thumb', 'opacity-mini-val', (pct) => {
  store.set({ brushOpacity: pct });
  showToast(`الشفافية: ${pct}%`);
});

function syncSidebarSliders() {
  const px = store.get('brushSize');
  const pct = Math.max(1, Math.min(100, Math.round(Math.pow(Math.max(0, (px - 2) / 178), 1 / 1.55) * 100)));
  sizeSliderCtrl.setPercent(pct);
  opacitySliderCtrl.setPercent(store.get('brushOpacity'));
}

// ==================== SELECTION & TRANSFORM CONTEXT BARS ====================
document.querySelectorAll('#selection-bar .ctx-btn[data-sel]').forEach((b) => {
  b.addEventListener('click', () => {
    store.set({ selectionMode: b.dataset.sel });
    document.querySelectorAll('#selection-bar .ctx-btn[data-sel]').forEach((x) => x.classList.toggle('active', x === b));
  });
});
document.getElementById('btn-sel-invert').addEventListener('click', () => {
  if (engine.selectionPath) {
    engine.setSelection(engine.selectionPath, !engine.selectionInverted);
    showToast('تم عكس التحديد');
  }
});
document.getElementById('btn-sel-fill').addEventListener('click', () => {
  engine.fillLayer(store.get('color'));
  showToast('تم ملء منطقة التحديد');
});
document.getElementById('btn-sel-clear').addEventListener('click', () => {
  engine.clearSelectedPixels();
  showToast('تم مسح محتوى التحديد');
});
document.getElementById('btn-sel-deselect').addEventListener('click', () => {
  engine.clearSelection();
  setTool('brush');
});

document.getElementById('btn-tr-flip-h').addEventListener('click', () => {
  if (engine.transformState) engine.updateTransform({ scaleX: -engine.transformState.scaleX });
});
document.getElementById('btn-tr-flip-v').addEventListener('click', () => {
  if (engine.transformState) engine.updateTransform({ scaleY: -engine.transformState.scaleY });
});
document.getElementById('btn-tr-rot45').addEventListener('click', () => {
  if (engine.transformState) engine.updateTransform({ rotation: engine.transformState.rotation + Math.PI / 4 });
});
document.getElementById('btn-tr-fit').addEventListener('click', () => {
  if (engine.transformState) engine.updateTransform({ tx: 0, ty: 0, scaleX: 1, scaleY: 1, rotation: 0 });
});
document.getElementById('btn-tr-reset').addEventListener('click', () => {
  if (engine.transformState) engine.updateTransform({ tx: 0, ty: 0, scaleX: 1, scaleY: 1, rotation: 0 });
});
document.getElementById('btn-tr-apply').addEventListener('click', () => {
  engine.commitTransform();
  document.getElementById('transform-bar').classList.add('hidden');
  setTool('brush');
  showToast('تم تطبيق التحويل');
});

// ==================== SAMSUNG TAB S6 S-PEN SIDE BUTTON & CANVAS GESTURES ====================
const viewport = document.getElementById('canvas-viewport');
const cursorRing = document.getElementById('brush-cursor-ring');
const qalamBladeLine = document.getElementById('qalam-blade-line');
const spenRotBadge = document.getElementById('spen-rot-badge');
const loupeEl = document.getElementById('eyedropper-loupe');

// Suppress Android/browser right-click menu so Samsung S-Pen barrel button NEVER triggers a menu!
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

// Samsung Tab S6 S-Pen Barrel Button State:
// - Hover + barrel button pressed OR Right-Click drag -> Live Qalam Nib Rotation & Thickness Spin!
// - Quick click (<220ms, minimal move) of S-Pen side button -> Opens Floating Qalam Quick Dial!
// - Holding S-Pen side button WHILE WRITING -> Dynamically twists Qalam angle & thickness mid-stroke!
let spenAdjustState = null;

function isSpenBarrelEvent(e) {
  // Samsung S-Pen barrel button reports button 2 or 5, or buttons mask 2 (secondary) / 32 (eraser-barrel)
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
    spenRotBadge.textContent = `⟳ قصب ${Math.round(ang)}° • سمك ${Math.round(sizePx)}px`;
  }
}

viewport.addEventListener('pointerdown', (e) => {
  closeAllPopovers();
  document.getElementById('spen-quick-dial').classList.add('hidden');
  document.getElementById('btn-spen-spin-mode').classList.remove('active');
  viewport.setPointerCapture(e.pointerId);
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });

  // Auto-hint S-Pen detected on Samsung Tab S6
  if (e.pointerType === 'pen' && !window._spenDetectedOnce) {
    window._spenDetectedOnce = true;
    showToast('تم التعرف على قلم التابلت S-Pen — اضغط الزر الجانبي لتدوير سن القصب والسمك');
  }

  // Multi-touch Tracking (2-finger Undo / 3-finger Redo / Pinch Zoom & Rotate!)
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

  // Samsung Tab S6 S-Pen Barrel Button Pressed -> Rotate Qalam Nib & Control Thickness!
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

  // Tablet Palm Rejection: when S-Pen Only is active, single finger pans safely without drawing!
  if (store.get('palmRejection') && e.pointerType === 'touch') {
    panDrag = { sx: e.clientX, sy: e.clientY, px: engine.panX, py: engine.panY };
    return;
  }

  // Panning (Space + Drag or Middle Mouse Button)
  if (spacePressed || e.button === 1) {
    panDrag = { sx: e.clientX, sy: e.clientY, px: engine.panX, py: engine.panY };
    return;
  }

  // Canvas Rotation (R + Drag)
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
    transformDrag = {
      sx: canvasPt.x,
      sy: canvasPt.y,
      tx: engine.transformState.tx,
      ty: engine.transformState.ty,
    };
    return;
  }

  // Paint / Smudge / Eraser
  const brush = getBrushById(store.get('brushes'), store.get('activeBrushId'));
  engine.beginStroke(
    {
      x: canvasPt.x,
      y: canvasPt.y,
      pressure: e.pressure,
      nibAngle: store.get('nibAngle'),
      size: store.get('brushSize'),
    },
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
  // Samsung S-Pen Hover + Side Button Pressed (adjusts Qalam angle & thickness even while hovering!)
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

  // Live S-Pen Qalam Nib Rotation & Thickness Control!
  if (spenAdjustState) {
    const dx = e.clientX - spenAdjustState.sx;
    const dy = e.clientY - spenAdjustState.sy;
    if (Math.hypot(dx, dy) > 6) spenAdjustState.moved = true;

    // Horizontal motion rotates Qalam angle (0°..180°), Vertical motion scales stroke thickness (4..160px)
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
    engine.updateTransform({
      tx: transformDrag.tx + (canvasPt.x - transformDrag.sx),
      ty: transformDrag.ty + (canvasPt.y - transformDrag.sy),
    });
    return;
  }

  if (engine.isDrawing) {
    const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ce of events) {
      const cpt = engine.screenToCanvas(ce.clientX, ce.clientY);
      let dynamicAngle = store.get('nibAngle');
      let dynamicSize = store.get('brushSize');

      // If user holds Samsung S-Pen side button WHILE WRITING, dynamically rotate Qalam nib using pen tilt/twist!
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

      engine.continueStroke({
        x: cpt.x,
        y: cpt.y,
        pressure: ce.pressure,
        nibAngle: dynamicAngle,
        size: dynamicSize,
      });
    }
  }
});

viewport.addEventListener('pointerup', (e) => {
  activePointers.delete(e.pointerId);

  // Two-finger Tap = Undo, Three-finger Tap = Redo (Exact Procreate Tablet Gestures!)
  if (e.pointerType === 'touch' && activePointers.size === 0 && !multiTapTracker.moved) {
    const dt = performance.now() - multiTapTracker.startTime;
    if (dt < 280) {
      if (multiTapTracker.maxFingers === 2) {
        if (engine.undo()) showToast('تراجع بإصبعين — Undo');
      } else if (multiTapTracker.maxFingers >= 3) {
        if (engine.redo()) showToast('إعادة بـ 3 أصابع — Redo');
      }
    }
    multiTapTracker.maxFingers = 0;
  }

  if (activePointers.size < 2) pinchStart = null;

  // Release S-Pen Barrel Adjustment Mode
  if (spenAdjustState) {
    const dt = performance.now() - spenAdjustState.startTime;
    const wasQuickTap = !spenAdjustState.moved && dt < 260;
    spenAdjustState = null;
    updateQalamCursorVisual(e.clientX, e.clientY, false);
    if (wasQuickTap) {
      calligraphyBarUI.openSpenDialAt(e.clientX, e.clientY);
    } else {
      showToast(`قصب ${Math.round(store.get('nibAngle'))}° • سمك ${Math.round(store.get('brushSize'))}px`);
    }
    return;
  }

  if (panDrag) { panDrag = null; return; }
  if (rotDrag) { rotDrag = null; return; }

  if (!loupeEl.classList.contains('hidden')) {
    const picked = loupeEl.dataset.hex;
    loupeEl.classList.add('hidden');
    if (picked) {
      setActiveColor(picked, true);
      showToast(`تم التقاط اللون ${picked.toUpperCase()}`);
    }
    if (store.get('tool') === 'eyedropper') setTool('brush');
    return;
  }

  if (selectionDraft) {
    if (selectionDraft.points.length >= 3) {
      engine.setSelection(selectionDraft.points, false);
    }
    selectionDraft = null;
    return;
  }

  if (transformDrag) {
    transformDrag = null;
    return;
  }

  if (engine.isDrawing) {
    engine.endStroke();
  }
});

viewport.addEventListener('pointerleave', () => {
  cursorRing.classList.add('hidden');
  spenAdjustState = null;
});

viewport.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (store.get('tool') === 'transform' && engine.transformState) {
    const factor = e.deltaY < 0 ? 1.06 : 0.94;
    engine.updateTransform({
      scaleX: engine.transformState.scaleX * factor,
      scaleY: engine.transformState.scaleY * factor,
    });
    return;
  }
  const factor = e.deltaY < 0 ? 1.12 : 0.89;
  engine.zoomAt(factor, e.clientX, e.clientY);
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

// ==================== KEYBOARD SHORTCUTS ====================
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
  if (e.code === 'Space') { spacePressed = true; viewport.style.cursor = 'grab'; e.preventDefault(); }
  if (e.key === 'r' || e.key === 'R') { rKeyPressed = true; }

  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    if (e.shiftKey) { if (engine.redo()) showToast('إعادة — Redo'); }
    else { if (engine.undo()) showToast('تراجع — Undo'); }
    return;
  }
  if (e.key.toLowerCase() === 'b') setTool('brush');
  if (e.key.toLowerCase() === 's') setTool('smudge');
  if (e.key.toLowerCase() === 'e') setTool('eraser');
  if (e.key.toLowerCase() === 'i') setTool('eyedropper');
  if (e.key.toLowerCase() === 'l') togglePopover('popover-layers', document.getElementById('btn-tool-layers'));
  if (e.key === '[') { store.set({ brushSize: Math.max(2, store.get('brushSize') - 4) }); syncSidebarSliders(); }
  if (e.key === ']') { store.set({ brushSize: Math.min(180, store.get('brushSize') + 4) }); syncSidebarSliders(); }
  if (e.key === '0') engine.fitToViewport();
  if (e.key === 'Escape') {
    closeAllPopovers();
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
  if (e.key === 'r' || e.key === 'R') { rKeyPressed = false; }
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

// ==================== REGISTER OFFLINE PWA SERVICE WORKER ====================
if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

// ==================== BOOTSTRAP APPLICATION ====================
async function boot() {
  // Play professional animated Thuluth splash screen + loud Oriental Qanun music on EVERY launch!
  runNaqshaSplash();

  const savedTheme = await loadSetting('theme', 'dark');
  store.set({ theme: savedTheme });
  document.documentElement.setAttribute('data-theme', savedTheme);

  const savedSmooth = await loadSetting('smoothingConfig', null);
  if (savedSmooth) {
    Object.assign(engine.smoothingConfig, savedSmooth);
  }
  syncSmoothingUI();

  const projects = await galleryUI.refresh();
  const initialProj = projects[0];
  if (initialProj) {
    await openProjectInStudio(initialProj);
  } else {
    engine.initCanvas(1400, 1000, '#f5f4f0', { name: 'ليلة القدر', guideType: 'calligraphy' });
  }

  setActiveColor(isColorDark(engine.backgroundColor) ? '#e5b84b' : '#0e0e11', false);
  selectBrushById('end-thuluth-1');
  syncSidebarSliders();
  brushUI.refresh();

  setInterval(() => {
    if (store.get('screen') === 'studio' && engine.projectId) {
      saveProject(engine.exportProjectData()).catch(() => {});
    }
  }, 25000);
}

boot();
