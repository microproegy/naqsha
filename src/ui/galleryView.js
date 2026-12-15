/**
 * Naqsha Gallery Screen
 * Features:
 *  - Select, Select All / Deselect All, Duplicate, Export, Permanent Delete / Delete All
 *  - Deleted artworks NEVER return after deletion or reload (persistent startersSeeded flag)
 *  - Full Arabic / English bilingual labels
 */

import { CANVAS_PRESETS } from '../state/store.js';
import { listProjects, saveProject, deleteProject, getProject, loadSetting, saveSetting } from '../state/storage.js';
import { drawTashkeelStamp } from '../brushes/tashkeelVectors.js';
import { exportProjectJson } from '../engine/exporter.js';

export function buildStarterArtworks() {
  return [
    createStarterCalligraphyWhite(),
    createStarterGoldManuscript(),
    createStarterKuficTatreez(),
    createStarterCloudPainting(),
  ];
}

function makeThumb(canvas) {
  const tc = document.createElement('canvas');
  tc.width = 420;
  tc.height = Math.round((canvas.height / canvas.width) * 420);
  tc.getContext('2d').drawImage(canvas, 0, 0, tc.width, tc.height);
  return tc.toDataURL('image/jpeg', 0.88);
}

function createStarterCalligraphyWhite() {
  const w = 1400, h = 1000;
  const layerC = document.createElement('canvas');
  layerC.width = w; layerC.height = h;
  const ctx = layerC.getContext('2d');

  ctx.save();
  ctx.strokeStyle = 'rgba(20,20,24,0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(140, 590);
  ctx.lineTo(1260, 590);
  ctx.stroke();

  ctx.fillStyle = '#0e0e11';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.font = '700 220px "Amiri", "Noto Naskh Arabic", "Traditional Arabic", serif';
  ctx.fillText('ليلة القدر', w * 0.5, h * 0.48);

  drawTashkeelStamp(ctx, 'fatha', w * 0.68, h * 0.31, 24, '#0e0e11', -10);
  drawTashkeelStamp(ctx, 'sukoon', w * 0.58, h * 0.32, 20, '#0e0e11', 0);
  drawTashkeelStamp(ctx, 'mizan-v', w * 0.37, h * 0.31, 22, '#0e0e11', 0);
  drawTashkeelStamp(ctx, 'sifr', w * 0.5, h * 0.65, 30, '#0e0e11', 0);
  drawTashkeelStamp(ctx, 'dot2', w * 0.64, h * 0.62, 22, '#0e0e11', 0);
  ctx.restore();

  const preview = document.createElement('canvas');
  preview.width = w; preview.height = h;
  const pctx = preview.getContext('2d');
  pctx.fillStyle = '#f5f4f0';
  pctx.fillRect(0, 0, w, h);
  pctx.drawImage(layerC, 0, 0);

  return {
    id: 'starter_laylat_alqadr',
    name: 'ليلة القدر',
    width: w,
    height: h,
    dpi: 300,
    backgroundColor: '#f5f4f0',
    backgroundVisible: true,
    activeLayerIndex: 0,
    guideConfig: { enabled: true, type: 'calligraphy', lineHeight: 160, color: '#0a84ff', opacity: 0.3 },
    thumbnail: makeThumb(preview),
    updatedAt: Date.now(),
    layers: [{
      id: 'l_starter_1',
      name: 'الطبقة 1',
      visible: true,
      opacity: 1,
      blendMode: 'source-over',
      alphaLock: false,
      clippingMask: false,
      reference: false,
      locked: false,
      dataUrl: layerC.toDataURL('image/png'),
    }],
  };
}

function createStarterGoldManuscript() {
  const w = 1400, h = 1000;
  const layerC = document.createElement('canvas');
  layerC.width = w; layerC.height = h;
  const ctx = layerC.getContext('2d');

  const grad = ctx.createLinearGradient(250, 200, 1150, 820);
  grad.addColorStop(0, '#fff0a8');
  grad.addColorStop(0.28, '#e8b948');
  grad.addColorStop(0.55, '#b67d1b');
  grad.addColorStop(0.8, '#f7dc7a');
  grad.addColorStop(1, '#8c5a0d');

  ctx.save();
  ctx.strokeStyle = grad;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.5, 360, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.5, 378, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = grad;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.font = 'italic 700 210px "Amiri", "Andalus", "Traditional Arabic", serif';
  ctx.fillText('بسم الله', w * 0.5, h * 0.44);
  ctx.font = '700 120px "Amiri", "Traditional Arabic", serif';
  ctx.fillText('الرحمن الرحيم', w * 0.5, h * 0.62);

  drawTashkeelStamp(ctx, 'shadda', w * 0.42, h * 0.28, 28, '#f5d46e', 0);
  drawTashkeelStamp(ctx, 'madda', w * 0.58, h * 0.28, 34, '#e5b84b', 0);
  drawTashkeelStamp(ctx, 'sifr', w * 0.5, h * 0.74, 34, '#e5b84b', 0);
  ctx.restore();

  const preview = document.createElement('canvas');
  preview.width = w; preview.height = h;
  const pctx = preview.getContext('2d');
  pctx.fillStyle = '#09090b';
  pctx.fillRect(0, 0, w, h);
  pctx.drawImage(layerC, 0, 0);

  return {
    id: 'starter_gold_manuscript',
    name: 'مخطوطة ذهبية',
    width: w,
    height: h,
    dpi: 300,
    backgroundColor: '#09090b',
    backgroundVisible: true,
    activeLayerIndex: 0,
    guideConfig: { enabled: false, type: 'calligraphy', lineHeight: 160, color: '#e5b84b', opacity: 0.25 },
    thumbnail: makeThumb(preview),
    updatedAt: Date.now() - 1000,
    layers: [{
      id: 'l_starter_2',
      name: 'الطبقة 1',
      visible: true,
      opacity: 1,
      blendMode: 'source-over',
      alphaLock: false,
      clippingMask: false,
      reference: false,
      locked: false,
      dataUrl: layerC.toDataURL('image/png'),
    }],
  };
}

function createStarterKuficTatreez() {
  const w = 1200, h = 1200;
  const bgLayer = document.createElement('canvas');
  bgLayer.width = w; bgLayer.height = h;
  const bctx = bgLayer.getContext('2d');

  const tile = 150;
  bctx.strokeStyle = 'rgba(185, 34, 46, 0.34)';
  bctx.lineWidth = 4;
  for (let y = 0; y < h; y += tile) {
    for (let x = 0; x < w; x += tile) {
      const cx = x + tile * 0.5;
      const cy = y + tile * 0.5;
      bctx.beginPath();
      bctx.moveTo(cx, y + 12);
      bctx.lineTo(x + tile - 12, cy);
      bctx.lineTo(cx, y + tile - 12);
      bctx.lineTo(x + 12, cy);
      bctx.closePath();
      bctx.stroke();
      bctx.fillStyle = 'rgba(185, 34, 46, 0.28)';
      bctx.fillRect(cx - 10, cy - 10, 20, 20);
    }
  }

  const kuficLayer = document.createElement('canvas');
  kuficLayer.width = w; kuficLayer.height = h;
  const kctx = kuficLayer.getContext('2d');
  const cell = 48;
  const ox = 360, oy = 336;
  const blocks = [
    [0,0],[1,0],[2,0],[3,0],[4,0],[5,0],[6,0],[7,0],[8,0],
    [0,1],[8,1],
    [0,2],[2,2],[3,2],[4,2],[5,2],[6,2],[8,2],
    [0,3],[2,3],[6,3],[8,3],
    [0,4],[2,4],[4,4],[6,4],[8,4],
    [0,5],[2,5],[6,5],[8,5],
    [0,6],[2,6],[3,6],[4,6],[5,6],[6,6],[8,6],
    [0,7],[8,7],
    [0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[6,8],[7,8],[8,8],
  ];
  kctx.fillStyle = '#efe9df';
  for (const [bx, by] of blocks) {
    kctx.fillRect(ox + bx * cell, oy + by * cell, cell, cell);
  }

  const preview = document.createElement('canvas');
  preview.width = w; preview.height = h;
  const pctx = preview.getContext('2d');
  pctx.fillStyle = '#181012';
  pctx.fillRect(0, 0, w, h);
  pctx.drawImage(bgLayer, 0, 0);
  pctx.drawImage(kuficLayer, 0, 0);

  return {
    id: 'starter_kufic_grid',
    name: 'كوفي مربع',
    width: w,
    height: h,
    dpi: 300,
    backgroundColor: '#181012',
    backgroundVisible: true,
    activeLayerIndex: 1,
    guideConfig: { enabled: true, type: 'grid', gridSize: 48, color: '#e54b53', opacity: 0.28 },
    thumbnail: makeThumb(preview),
    updatedAt: Date.now() - 2000,
    layers: [
      { id: 'l_kuf_bg', name: 'الخلفية', visible: true, opacity: 1, blendMode: 'source-over', alphaLock: false, clippingMask: false, reference: false, locked: false, dataUrl: bgLayer.toDataURL('image/png') },
      { id: 'l_kuf_main', name: 'الخط الكوفي', visible: true, opacity: 1, blendMode: 'source-over', alphaLock: false, clippingMask: false, reference: false, locked: false, dataUrl: kuficLayer.toDataURL('image/png') },
    ],
  };
}

function createStarterCloudPainting() {
  const w = 1400, h = 1000;
  const layerC = document.createElement('canvas');
  layerC.width = w; layerC.height = h;
  const ctx = layerC.getContext('2d');

  const puffs = [
    [620, 420, 210, '#ffffff'],
    [770, 450, 230, '#f3f8ff'],
    [520, 560, 200, '#e3effc'],
    [690, 590, 240, '#ffffff'],
    [880, 580, 195, '#d7e8fb'],
    [600, 700, 210, '#b5d4f7'],
    [780, 710, 220, '#c6dff9'],
    [480, 680, 160, '#cbe2fa'],
    [700, 490, 180, '#ffffff'],
  ];
  for (const [cx, cy, r, col] of puffs) {
    const g = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.2, r * 0.1, cx, cy, r);
    g.addColorStop(0, col);
    g.addColorStop(0.65, col + 'cc');
    g.addColorStop(1, col + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const preview = document.createElement('canvas');
  preview.width = w; preview.height = h;
  const pctx = preview.getContext('2d');
  pctx.fillStyle = '#0d74d6';
  pctx.fillRect(0, 0, w, h);
  pctx.drawImage(layerC, 0, 0);

  return {
    id: 'starter_clouds',
    name: 'سحاب وسماء',
    width: w,
    height: h,
    dpi: 300,
    backgroundColor: '#0d74d6',
    backgroundVisible: true,
    activeLayerIndex: 0,
    guideConfig: { enabled: false, type: 'grid', gridSize: 44, color: '#ffffff', opacity: 0.25 },
    thumbnail: makeThumb(preview),
    updatedAt: Date.now() - 3000,
    layers: [{
      id: 'l_cloud_1',
      name: 'الطبقة 1',
      visible: true,
      opacity: 1,
      blendMode: 'source-over',
      alphaLock: false,
      clippingMask: false,
      reference: false,
      locked: false,
      dataUrl: layerC.toDataURL('image/png'),
    }],
  };
}

export function initGalleryView({ i18n, onOpenProject, onCreateCanvas, onImportFile, onToggleTheme, onToggleLang, onDeletedProjects, onToast }) {
  const galleryScreen = document.getElementById('gallery-screen');
  const gridEl = document.getElementById('gallery-grid');
  const selectBar = document.getElementById('gallery-select-bar');
  const selectCount = document.getElementById('gallery-select-count');
  const selectAllBtn = document.getElementById('btn-gal-select-all');
  const searchInput = document.getElementById('gallery-search-input');
  const newPopover = document.getElementById('new-canvas-popover');
  const presetsList = document.getElementById('canvas-presets-list');
  const customForm = document.getElementById('custom-canvas-form');

  let selectMode = false;
  let searchQuery = '';
  const selectedIds = new Set();
  let projectsCache = [];

  searchInput?.addEventListener('input', (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    renderGrid();
  });

  document.querySelectorAll('.qs-pill[data-qpreset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = CANVAS_PRESETS.find((p) => p.id === btn.dataset.qpreset);
      if (preset) onCreateCanvas(preset);
    });
  });

  document.getElementById('btn-qs-import')?.addEventListener('click', () => {
    document.getElementById('file-import-project').click();
  });

  presetsList.innerHTML = '';
  for (const preset of CANVAS_PRESETS) {
    const btn = document.createElement('button');
    btn.className = 'canvas-preset-item';
    btn.innerHTML = `
      <div>
        <div class="preset-name">${preset.name}</div>
        <div class="preset-sub">${preset.width} × ${preset.height} px • ${preset.dpi} DPI</div>
      </div>
      <span class="preset-swatch" style="background:${preset.bg}"></span>
    `;
    btn.addEventListener('click', () => {
      newPopover.classList.add('hidden');
      onCreateCanvas(preset);
    });
    presetsList.appendChild(btn);
  }

  document.getElementById('btn-gallery-new').addEventListener('click', (e) => {
    e.stopPropagation();
    newPopover.classList.toggle('hidden');
    customForm.classList.add('hidden');
    presetsList.classList.remove('hidden');
  });

  document.getElementById('btn-custom-canvas-toggle').addEventListener('click', () => {
    customForm.classList.toggle('hidden');
    presetsList.classList.toggle('hidden');
  });

  document.getElementById('btn-create-custom-canvas').addEventListener('click', () => {
    const name = document.getElementById('cc-name').value.trim() || i18n.t('newCanvas');
    const width = Number(document.getElementById('cc-width').value) || 1600;
    const height = Number(document.getElementById('cc-height').value) || 1200;
    const dpi = Number(document.getElementById('cc-dpi').value) || 300;
    const bg = document.getElementById('cc-bg').value || '#ffffff';
    newPopover.classList.add('hidden');
    onCreateCanvas({ name, width, height, dpi, bg });
  });

  document.getElementById('btn-gallery-theme').addEventListener('click', onToggleTheme);
  document.getElementById('btn-gallery-lang').addEventListener('click', onToggleLang);

  document.getElementById('btn-gallery-select').addEventListener('click', () => {
    selectMode = !selectMode;
    selectedIds.clear();
    selectBar.classList.toggle('hidden', !selectMode);
    renderGrid();
  });

  selectAllBtn.addEventListener('click', () => {
    if (selectedIds.size === projectsCache.length && projectsCache.length > 0) {
      selectedIds.clear();
    } else {
      projectsCache.forEach((p) => selectedIds.add(p.id));
    }
    renderGrid();
  });

  document.getElementById('btn-gal-done').addEventListener('click', () => {
    selectMode = false;
    selectedIds.clear();
    selectBar.classList.add('hidden');
    renderGrid();
  });

  document.getElementById('btn-gal-dup').addEventListener('click', async () => {
    for (const id of selectedIds) {
      const p = await getProject(id);
      if (p) {
        await saveProject({ ...p, id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, name: `${p.name} (2)` });
      }
    }
    selectedIds.clear();
    await refresh();
  });

  document.getElementById('btn-gal-export').addEventListener('click', async () => {
    for (const id of selectedIds) {
      const p = await getProject(id);
      if (p) exportProjectJson(p);
    }
  });

  document.getElementById('btn-gal-delete').addEventListener('click', async () => {
    if (selectedIds.size === 0) return;
    const deletedList = Array.from(selectedIds);
    // Mark seeded flag permanently true so deleted artworks NEVER regenerate
    await saveSetting('startersSeeded', true);
    for (const id of deletedList) {
      await deleteProject(id);
    }
    selectedIds.clear();
    onDeletedProjects?.(deletedList);
    await refresh();
    if (projectsCache.length === 0) {
      selectMode = false;
      selectBar.classList.add('hidden');
      renderGrid();
    }
    onToast(i18n.getLang() === 'en' ? 'Deleted permanently' : 'تم الحذف نهائياً');
  });

  document.getElementById('btn-gallery-import').addEventListener('click', () => {
    document.getElementById('file-import-project').click();
  });
  document.getElementById('btn-gallery-photo').addEventListener('click', () => {
    document.getElementById('file-import-project').click();
  });

  document.getElementById('file-import-project').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) onImportFile(file);
    e.target.value = '';
  });

  galleryScreen.addEventListener('click', (e) => {
    if (!newPopover.contains(e.target) && e.target.id !== 'btn-gallery-new') {
      newPopover.classList.add('hidden');
    }
  });

  function renderGrid() {
    const visibleProjects = searchQuery
      ? projectsCache.filter((p) => (p.name || '').toLowerCase().includes(searchQuery))
      : projectsCache;

    selectCount.textContent = i18n.t('selectedCount', selectedIds.size);
    const allSelected = visibleProjects.length > 0 && selectedIds.size === visibleProjects.length;
    selectAllBtn.textContent = allSelected ? i18n.t('deselectAll') : i18n.t('selectAll');

    gridEl.innerHTML = '';
    if (visibleProjects.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'gallery-empty-state';
      empty.innerHTML = `
        <img src="./assets/logo-naqsha.png" alt="Naqsha" class="empty-logo" />
        <p>${i18n.t('galleryEmpty')}</p>
        <button class="pro-primary-btn" id="btn-empty-create">+ ${i18n.t('newCanvas')}</button>
      `;
      empty.querySelector('#btn-empty-create').addEventListener('click', () => {
        onCreateCanvas(CANVAS_PRESETS[1]);
      });
      gridEl.appendChild(empty);
      return;
    }

    for (const proj of visibleProjects) {
      const card = document.createElement('div');
      card.className = `artwork-card${selectedIds.has(proj.id) ? ' selected' : ''}`;
      const layerCount = (proj.layers || []).length || 1;
      card.innerHTML = `
        <div class="artwork-thumb-wrap">
          <img src="${proj.thumbnail}" alt="${proj.name}" />
          ${selectMode
            ? `<span class="artwork-select-check">${selectedIds.has(proj.id) ? '✓' : ''}</span>`
            : `<div class="artwork-card-quick">
                <button class="card-mini-btn" data-act="dup" title="${i18n.t('duplicate')}">⧉</button>
                <button class="card-mini-btn danger" data-act="del" title="${i18n.t('delete')}">✕</button>
              </div>`}
        </div>
        <div class="artwork-meta">
          <div class="artwork-title">${proj.name}</div>
          <div class="artwork-dims">${proj.width} × ${proj.height} px • ${layerCount}L</div>
        </div>
      `;

      card.querySelector('[data-act="dup"]')?.addEventListener('click', async (e) => {
        e.stopPropagation();
        await saveProject({ ...proj, id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, name: `${proj.name} (2)` });
        await refresh();
      });

      card.querySelector('[data-act="del"]')?.addEventListener('click', async (e) => {
        e.stopPropagation();
        await saveSetting('startersSeeded', true);
        await deleteProject(proj.id);
        onDeletedProjects?.([proj.id]);
        await refresh();
      });

      card.addEventListener('click', () => {
        if (selectMode) {
          if (selectedIds.has(proj.id)) selectedIds.delete(proj.id);
          else selectedIds.add(proj.id);
          renderGrid();
        } else {
          onOpenProject(proj);
        }
      });
      gridEl.appendChild(card);
    }
  }

  async function refresh() {
    projectsCache = await listProjects();
    const alreadySeeded = await loadSetting('startersSeeded', false);
    if (projectsCache.length === 0 && !alreadySeeded) {
      const starters = buildStarterArtworks();
      for (let i = starters.length - 1; i >= 0; i--) {
        await saveProject(starters[i]);
      }
      await saveSetting('startersSeeded', true);
      projectsCache = await listProjects();
    }
    renderGrid();
    return projectsCache;
  }

  return { refresh, renderGrid };
}
