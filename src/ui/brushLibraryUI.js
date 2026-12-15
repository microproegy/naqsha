/**
 * Procreate 2-Column Brush Library Popover & Interactive Brush Studio Modal
 * Reproduces exact UI seen in Images 1, 3, 6, 7, 11, 14, 15.
 */

import { BRUSH_CATEGORIES } from '../brushes/brushCatalog.js';
import { renderBrushPreview, drawBrushSegment } from '../brushes/brushRenderer.js';

export function initBrushLibraryUI({ store, onBrushSelected, onCreateCustomBrush, onBrushUpdated }) {
  const catCol = document.getElementById('brush-categories-col');
  const itemsCol = document.getElementById('brush-items-col');
  const searchInput = document.getElementById('brush-search-input');

  // Brush Studio Modal
  const studioModal = document.getElementById('brush-studio-modal');
  const bsNameEl = document.getElementById('bs-brush-name');
  const bsControlsEl = document.getElementById('bs-controls');
  const bsPad = document.getElementById('bs-scratch-canvas');

  let activeCategory = 'classic-endings';
  let activeGroupFilter = 'all';
  let searchQuery = '';
  let editingBrushDraft = null;

  document.querySelectorAll('#brush-filter-tabs .brush-filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeGroupFilter = btn.dataset.bfilter;
      document.querySelectorAll('#brush-filter-tabs .brush-filter-btn').forEach((b) => b.classList.toggle('active', b === btn));
      const matchingCats = getFilteredCategories();
      if (matchingCats.length > 0 && !matchingCats.some((c) => c.id === activeCategory)) {
        activeCategory = matchingCats[0].id;
      }
      renderCategories();
      renderBrushes();
    });
  });

  function getFilteredCategories() {
    if (activeGroupFilter === 'all') return BRUSH_CATEGORIES;
    return BRUSH_CATEGORIES.filter((c) => c.group === 'meta' || c.group === activeGroupFilter);
  }

  function renderCategories() {
    catCol.innerHTML = '';
    for (const cat of getFilteredCategories()) {
      const btn = document.createElement('button');
      btn.className = `brush-cat-btn${cat.id === activeCategory && !searchQuery ? ' active' : ''}`;
      btn.innerHTML = `<span class="cat-dot" style="background:${cat.dot}"></span><span class="cat-name">${cat.name}</span>`;
      btn.addEventListener('click', () => {
        activeCategory = cat.id;
        searchQuery = '';
        searchInput.value = '';
        renderCategories();
        renderBrushes();
      });
      catCol.appendChild(btn);
    }
  }

  function getVisibleBrushes() {
    const all = store.get('brushes');
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      return all.filter((b) => (b.name || '').toLowerCase().includes(q) || (b.tag || '').toLowerCase().includes(q));
    }
    if (activeCategory === 'recent') {
      const recentIds = store.get('recentBrushIds') || [];
      return recentIds.map((id) => all.find((b) => b.id === id)).filter(Boolean);
    }
    if (activeCategory === 'favorites') {
      const favIds = new Set(store.get('favoriteBrushIds') || []);
      return all.filter((b) => favIds.has(b.id));
    }
    return all.filter((b) => b.category === activeCategory);
  }

  function renderBrushes() {
    itemsCol.innerHTML = '';
    const activeBrushId = store.get('activeBrushId');
    const favSet = new Set(store.get('favoriteBrushIds') || []);
    const isLight = store.get('theme') === 'light';

    const catDef = BRUSH_CATEGORIES.find((c) => c.id === activeCategory);
    if (!searchQuery && catDef?.banner) {
      const banner = document.createElement('div');
      banner.className = `brush-section-banner${catDef.bannerStyle === 'gold' ? ' gold' : ''}`;
      banner.innerHTML = `<span>${catDef.banner}</span><span class="sub">Procreate Calligraphy</span>`;
      itemsCol.appendChild(banner);
    }

    const list = getVisibleBrushes();
    if (list.length === 0) {
      const empty = document.createElement('div');
      empty.style.cssText = 'padding:24px;text-align:center;color:var(--text-muted);font-size:12px;';
      empty.textContent = 'لا توجد فرش في هذا القسم بعد';
      itemsCol.appendChild(empty);
      return;
    }

    for (const brush of list) {
      const card = document.createElement('div');
      const isActive = brush.id === activeBrushId;
      card.className = `brush-card${isActive ? ' active' : ''}`;

      const top = document.createElement('div');
      top.className = 'brush-card-top';
      top.innerHTML = `
        <span>${brush.name}</span>
        <div style="display:flex;align-items:center;gap:4px">
          <span class="brush-card-tags">${brush.tag || ''}</span>
          <button class="brush-fav-btn${favSet.has(brush.id) ? ' faved' : ''}" title="تثبيت في المفضلة">★</button>
        </div>
      `;

      const favBtn = top.querySelector('.brush-fav-btn');
      favBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const curr = new Set(store.get('favoriteBrushIds') || []);
        if (curr.has(brush.id)) curr.delete(brush.id);
        else curr.add(brush.id);
        store.set({ favoriteBrushIds: Array.from(curr) });
        renderBrushes();
      });

      const canvas = document.createElement('canvas');
      canvas.className = 'brush-preview-canvas';
      canvas.width = 230;
      canvas.height = 38;
      renderBrushPreview(canvas, brush, isLight && !isActive);

      card.appendChild(top);
      card.appendChild(canvas);

      card.addEventListener('click', () => {
        if (isActive) {
          openBrushStudio(brush);
        } else {
          onBrushSelected(brush);
          renderBrushes();
        }
      });

      itemsCol.appendChild(card);
    }
  }

  // ==================== BRUSH STUDIO MODAL ====================
  function openBrushStudio(brush) {
    editingBrushDraft = { ...brush };
    bsNameEl.textContent = `Brush Studio — ${brush.name}`;
    studioModal.classList.remove('hidden');
    renderStudioControls();
    clearScratchPad();
  }

  function renderStudioControls() {
    const b = editingBrushDraft;
    bsControlsEl.innerHTML = `
      <div class="form-row">
        <label>اسم الفرشاة</label>
        <input id="bs-inp-name" type="text" value="${b.name}" />
      </div>
      <div class="form-row">
        <label>محرك الفرشاة (Engine)</label>
        <select id="bs-inp-engine">
          <option value="qalam" ${b.engine === 'qalam' ? 'selected' : ''}>قصب خط عربي (Qalam Flat Reed)</option>
          <option value="qalam-split" ${b.engine === 'qalam-split' ? 'selected' : ''}>قصب مشقوق (Split Qalam)</option>
          <option value="monoline" ${b.engine === 'monoline' ? 'selected' : ''}>خط حر مستدير (Monoline)</option>
          <option value="3d-bevel" ${b.engine === '3d-bevel' ? 'selected' : ''}>ثلاثي الأبعاد 3D (Inflated / Bevel)</option>
          <option value="metallic" ${b.engine === 'metallic' ? 'selected' : ''}>معدني ذهبي / فضي (Metallic)</option>
          <option value="kufic-square" ${b.engine === 'kufic-square' ? 'selected' : ''}>كوفي مربع شبكي (Square Kufic)</option>
          <option value="cloud" ${b.engine === 'cloud' ? 'selected' : ''}>سحاب وبخاخ (Fluffy Cloud)</option>
          <option value="watercolor" ${b.engine === 'watercolor' ? 'selected' : ''}>ألوان مائية (Watercolor)</option>
          <option value="oil" ${b.engine === 'oil' ? 'selected' : ''}>زيتي وشعيرات (Oil Bristles)</option>
          <option value="pencil" ${b.engine === 'pencil' ? 'selected' : ''}>قلم رصاص (Pencil Grain)</option>
          <option value="charcoal" ${b.engine === 'charcoal' ? 'selected' : ''}>فحم وباستيل (Charcoal)</option>
          <option value="luminance" ${b.engine === 'luminance' ? 'selected' : ''}>قلم نيون مضيء (Luminance)</option>
        </select>
      </div>
      <div class="form-row">
        <label>زاوية القصب — Nib Angle (<span id="bs-val-angle">${b.nibAngle ?? 68}</span>°)</label>
        <input id="bs-inp-angle" type="range" min="0" max="90" value="${b.nibAngle ?? 68}" />
      </div>
      <div class="form-row">
        <label>سماكة سن القصب — Nib Aspect (<span id="bs-val-aspect">${Math.round((b.nibAspect ?? 0.16) * 100)}</span>%)</label>
        <input id="bs-inp-aspect" type="range" min="8" max="100" value="${Math.round((b.nibAspect ?? 0.16) * 100)}" />
      </div>
      <div class="form-row">
        <label>تنعيم الخط — StreamLine (<span id="bs-val-stream">${b.streamline ?? 65}</span>%)</label>
        <input id="bs-inp-stream" type="range" min="0" max="100" value="${b.streamline ?? 65}" />
      </div>
      <div class="form-row">
        <label>استجابة الضغط — Pressure Taper (<span id="bs-val-press">${Math.round((b.pressureWidth ?? 0.5) * 100)}</span>%)</label>
        <input id="bs-inp-press" type="range" min="0" max="100" value="${Math.round((b.pressureWidth ?? 0.5) * 100)}" />
      </div>
      <div class="form-row">
        <label>الحجم الافتراضي (<span id="bs-val-size">${b.sizeDefault ?? 30}</span>px)</label>
        <input id="bs-inp-size" type="range" min="4" max="120" value="${b.sizeDefault ?? 30}" />
      </div>
    `;

    bsControlsEl.querySelector('#bs-inp-name').addEventListener('input', (e) => { editingBrushDraft.name = e.target.value; });
    bsControlsEl.querySelector('#bs-inp-engine').addEventListener('change', (e) => { editingBrushDraft.engine = e.target.value; });
    bsControlsEl.querySelector('#bs-inp-angle').addEventListener('input', (e) => {
      editingBrushDraft.nibAngle = Number(e.target.value);
      bsControlsEl.querySelector('#bs-val-angle').textContent = e.target.value;
    });
    bsControlsEl.querySelector('#bs-inp-aspect').addEventListener('input', (e) => {
      editingBrushDraft.nibAspect = Number(e.target.value) / 100;
      bsControlsEl.querySelector('#bs-val-aspect').textContent = e.target.value;
    });
    bsControlsEl.querySelector('#bs-inp-stream').addEventListener('input', (e) => {
      editingBrushDraft.streamline = Number(e.target.value);
      bsControlsEl.querySelector('#bs-val-stream').textContent = e.target.value;
    });
    bsControlsEl.querySelector('#bs-inp-press').addEventListener('input', (e) => {
      editingBrushDraft.pressureWidth = Number(e.target.value) / 100;
      bsControlsEl.querySelector('#bs-val-press').textContent = e.target.value;
    });
    bsControlsEl.querySelector('#bs-inp-size').addEventListener('input', (e) => {
      editingBrushDraft.sizeDefault = Number(e.target.value);
      bsControlsEl.querySelector('#bs-val-size').textContent = e.target.value;
    });
  }

  function clearScratchPad() {
    const ctx = bsPad.getContext('2d');
    ctx.clearRect(0, 0, bsPad.width, bsPad.height);
    // Faint baseline on drawing pad
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.moveTo(20, bsPad.height * 0.6);
    ctx.lineTo(bsPad.width - 20, bsPad.height * 0.6);
    ctx.stroke();
  }

  // Interactive Scratch Pad drawing inside Brush Studio
  let padDown = false;
  let padPrev = null;
  let padIdx = 0;

  bsPad.addEventListener('pointerdown', (e) => {
    padDown = true;
    bsPad.setPointerCapture(e.pointerId);
    const r = bsPad.getBoundingClientRect();
    const pt = {
      x: ((e.clientX - r.left) / r.width) * bsPad.width,
      y: ((e.clientY - r.top) / r.height) * bsPad.height,
      pressure: e.pressure && e.pressure !== 0.5 ? e.pressure : 0.85,
    };
    padPrev = pt;
    padIdx++;
    if (editingBrushDraft) {
      drawBrushSegment(bsPad.getContext('2d'), pt, pt, {
        brush: editingBrushDraft,
        size: editingBrushDraft.sizeDefault || 28,
        opacity: 1,
        color: '#f5f5f7',
        strokeIndex: padIdx,
      });
    }
  });
  bsPad.addEventListener('pointermove', (e) => {
    if (!padDown || !padPrev || !editingBrushDraft) return;
    const r = bsPad.getBoundingClientRect();
    const rawX = ((e.clientX - r.left) / r.width) * bsPad.width;
    const rawY = ((e.clientY - r.top) / r.height) * bsPad.height;
    const alpha = 1 - ((editingBrushDraft.streamline ?? 50) / 100) * 0.75;
    const pt = {
      x: padPrev.x + (rawX - padPrev.x) * alpha,
      y: padPrev.y + (rawY - padPrev.y) * alpha,
      pressure: e.pressure && e.pressure !== 0.5 ? e.pressure : 0.85,
    };
    padIdx++;
    drawBrushSegment(bsPad.getContext('2d'), padPrev, pt, {
      brush: editingBrushDraft,
      size: editingBrushDraft.sizeDefault || 28,
      opacity: 1,
      color: '#f5f5f7',
      strokeIndex: padIdx,
    });
    padPrev = pt;
  });
  bsPad.addEventListener('pointerup', () => { padDown = false; padPrev = null; });

  document.getElementById('btn-bs-clear-pad').addEventListener('click', clearScratchPad);
  document.getElementById('btn-bs-cancel').addEventListener('click', () => studioModal.classList.add('hidden'));
  document.getElementById('btn-bs-done').addEventListener('click', () => {
    if (editingBrushDraft) {
      onBrushUpdated(editingBrushDraft);
      renderBrushes();
    }
    studioModal.classList.add('hidden');
  });

  document.getElementById('btn-brush-studio').addEventListener('click', () => {
    const brushes = store.get('brushes');
    const cur = brushes.find((b) => b.id === store.get('activeBrushId')) || brushes[0];
    openBrushStudio(cur);
  });

  document.getElementById('btn-new-brush').addEventListener('click', () => {
    const newB = {
      id: `custom_${Date.now()}`,
      category: activeCategory === 'recent' || activeCategory === 'favorites' ? 'arabic-classic' : activeCategory,
      name: 'فرشاة خط مخصصة جديدة',
      engine: 'qalam',
      nibAngle: 68,
      nibAspect: 0.16,
      streamline: 74,
      spacing: 0.03,
      sizeDefault: 32,
      tag: 'مخصصة',
    };
    onCreateCustomBrush(newB);
    renderBrushes();
    openBrushStudio(newB);
  });

  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderCategories();
    renderBrushes();
  });

  store.subscribe(['activeBrushId', 'theme'], () => {
    renderBrushes();
  });

  renderCategories();
  renderBrushes();

  return {
    selectCategory(catId) {
      activeCategory = catId;
      searchQuery = '';
      searchInput.value = '';
      renderCategories();
      renderBrushes();
    },
    refresh() {
      renderCategories();
      renderBrushes();
    },
  };
}
