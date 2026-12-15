/**
 * Procreate Layers Panel UI
 * Features: Background Color layer, Visibility toggle, Opacity slider, Blend Modes,
 * Alpha Lock, Clipping Mask, Reference Layer, Lock, Duplicate, Merge Down, Clear, Fill, Reorder.
 */

import { BLEND_MODES } from '../engine/canvasEngine.js';

export function initLayersUI({ engine, store, onToast }) {
  const listEl = document.getElementById('layers-list');
  const drawerEl = document.getElementById('layer-options-drawer');
  const addBtn = document.getElementById('btn-add-layer');

  let expandedLayerIdx = null;

  addBtn.addEventListener('click', () => {
    engine.addLayer();
    expandedLayerIdx = engine.activeLayerIndex;
    render();
  });

  function render() {
    listEl.innerHTML = '';

    // Layers rendered top-to-bottom (highest index first, just like Procreate!)
    for (let i = engine.layers.length - 1; i >= 0; i--) {
      const layer = engine.layers[i];
      const isActive = i === engine.activeLayerIndex;
      const blendMeta = BLEND_MODES.find((m) => m.id === layer.blendMode) || BLEND_MODES[0];

      const row = document.createElement('div');
      row.className = `layer-row${isActive ? ' active' : ''}${layer.clippingMask ? ' clipped' : ''}`;

      const badges = [];
      if (layer.alphaLock) badges.push('Alpha Lock');
      if (layer.clippingMask) badges.push('Clipping');
      if (layer.reference) badges.push('Reference');
      if (layer.locked) badges.push('🔒');
      if (layer.opacity < 1) badges.push(`${Math.round(layer.opacity * 100)}%`);

      row.innerHTML = `
        <div class="layer-thumb"><img src="${layer.canvas.toDataURL('image/png')}" alt="" /></div>
        <div class="layer-info">
          <div class="layer-name">${layer.name}</div>
          <div class="layer-badges">${badges.join(' • ') || 'طبقة رسم'}</div>
        </div>
        <button class="layer-blend-btn" title="نمط الدمج والشفافية">${blendMeta.code}</button>
        <input class="layer-vis-check" type="checkbox" ${layer.visible ? 'checked' : ''} title="إظهار/إخفاء الطبقة" />
      `;

      row.addEventListener('click', (e) => {
        if (e.target.classList.contains('layer-vis-check')) return;
        if (isActive) {
          expandedLayerIdx = expandedLayerIdx === i ? null : i;
        } else {
          engine.activeLayerIndex = i;
          if (engine.animationAssist) engine.animationFrameIndex = i;
          expandedLayerIdx = i;
          engine.render();
        }
        render();
      });

      row.querySelector('.layer-blend-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        engine.activeLayerIndex = i;
        expandedLayerIdx = i;
        render();
      });

      row.querySelector('.layer-vis-check').addEventListener('change', (e) => {
        e.stopPropagation();
        layer.visible = e.target.checked;
        engine.render();
      });

      listEl.appendChild(row);
    }

    // Background Color Row (always at bottom, exact Procreate behavior!)
    const bgRow = document.createElement('div');
    bgRow.className = 'layer-row';
    bgRow.innerHTML = `
      <div class="layer-thumb" style="background:${engine.backgroundColor}"></div>
      <div class="layer-info">
        <div class="layer-name">Background color — لون الخلفية</div>
        <div class="layer-badges">${engine.backgroundColor.toUpperCase()}</div>
      </div>
      <input type="color" class="bg-color-picker" value="${engine.backgroundColor}" title="تغيير لون الخلفية" style="width:26px;height:24px;border:none;background:none;cursor:pointer" />
      <input class="layer-vis-check" type="checkbox" ${engine.backgroundVisible ? 'checked' : ''} title="خلفية شفافة/ملونة" />
    `;
    bgRow.querySelector('.bg-color-picker').addEventListener('input', (e) => {
      engine.backgroundColor = e.target.value;
      engine.backgroundVisible = true;
      engine.render();
      render();
    });
    bgRow.querySelector('.layer-vis-check').addEventListener('change', (e) => {
      engine.backgroundVisible = e.target.checked;
      engine.render();
    });
    listEl.appendChild(bgRow);

    renderDrawer();
  }

  function renderDrawer() {
    const idx = expandedLayerIdx !== null ? expandedLayerIdx : engine.activeLayerIndex;
    const layer = engine.layers[idx];
    if (!layer) {
      drawerEl.classList.add('hidden');
      return;
    }
    drawerEl.classList.remove('hidden');
    drawerEl.innerHTML = `
      <div class="form-row">
        <label>الشفافية — Opacity (<span id="lo-op-val">${Math.round(layer.opacity * 100)}</span>%)</label>
        <input id="lo-opacity" type="range" min="0" max="100" value="${Math.round(layer.opacity * 100)}" />
      </div>
      <div class="form-row">
        <label>نمط الدمج — Blend Mode</label>
        <select id="lo-blend">
          ${BLEND_MODES.map((m) => `<option value="${m.id}" ${m.id === layer.blendMode ? 'selected' : ''}>${m.label}</option>`).join('')}
        </select>
      </div>
      <div class="layer-opts-grid">
        <button class="layer-opt-btn${layer.alphaLock ? ' active' : ''}" id="lo-alpha">Alpha Lock</button>
        <button class="layer-opt-btn${layer.clippingMask ? ' active' : ''}" id="lo-clip">Clipping Mask</button>
        <button class="layer-opt-btn${layer.reference ? ' active' : ''}" id="lo-ref">Reference</button>
        <button class="layer-opt-btn" id="lo-fill">ملء باللون</button>
        <button class="layer-opt-btn" id="lo-dup">تكرار</button>
        <button class="layer-opt-btn" id="lo-merge">دمج للأسفل</button>
        <button class="layer-opt-btn" id="lo-up">▲ للأعلى</button>
        <button class="layer-opt-btn" id="lo-down">▼ للأسفل</button>
        <button class="layer-opt-btn${layer.locked ? ' active' : ''}" id="lo-lock">${layer.locked ? 'فتح القفل' : 'قفل'}</button>
        <button class="layer-opt-btn" id="lo-rename">تسمية</button>
        <button class="layer-opt-btn" id="lo-clear">مسح</button>
        <button class="layer-opt-btn danger" id="lo-delete">حذف</button>
      </div>
    `;

    drawerEl.querySelector('#lo-opacity').addEventListener('input', (e) => {
      layer.opacity = Number(e.target.value) / 100;
      drawerEl.querySelector('#lo-op-val').textContent = e.target.value;
      engine.render();
    });
    drawerEl.querySelector('#lo-blend').addEventListener('change', (e) => {
      layer.blendMode = e.target.value;
      engine.render();
      render();
    });
    drawerEl.querySelector('#lo-alpha').addEventListener('click', () => {
      layer.alphaLock = !layer.alphaLock;
      onToast(layer.alphaLock ? 'Alpha Lock مفعّل — الرسم داخل الحروف فقط' : 'تم إيقاف Alpha Lock');
      render();
    });
    drawerEl.querySelector('#lo-clip').addEventListener('click', () => {
      if (idx === 0) {
        onToast('لا يمكن جعل الطبقة السفلية Clipping Mask');
        return;
      }
      layer.clippingMask = !layer.clippingMask;
      engine.render();
      render();
    });
    drawerEl.querySelector('#lo-ref').addEventListener('click', () => {
      const next = !layer.reference;
      engine.layers.forEach((l) => { l.reference = false; });
      layer.reference = next;
      onToast(next ? 'تم تعيين الطبقة كـ Reference للتعبئة السريعة ColorDrop' : 'تم إلغاء Reference');
      render();
    });
    drawerEl.querySelector('#lo-fill').addEventListener('click', () => {
      engine.fillLayer(store.get('color'), idx);
      render();
    });
    drawerEl.querySelector('#lo-dup').addEventListener('click', () => {
      engine.duplicateLayer(idx);
      expandedLayerIdx = engine.activeLayerIndex;
      render();
    });
    drawerEl.querySelector('#lo-merge').addEventListener('click', () => {
      engine.mergeDown(idx);
      expandedLayerIdx = engine.activeLayerIndex;
      render();
    });
    drawerEl.querySelector('#lo-up').addEventListener('click', () => {
      engine.moveLayer(idx, Math.min(engine.layers.length - 1, idx + 1));
      expandedLayerIdx = engine.activeLayerIndex;
      render();
    });
    drawerEl.querySelector('#lo-down').addEventListener('click', () => {
      engine.moveLayer(idx, Math.max(0, idx - 1));
      expandedLayerIdx = engine.activeLayerIndex;
      render();
    });
    drawerEl.querySelector('#lo-lock').addEventListener('click', () => {
      layer.locked = !layer.locked;
      render();
    });
    drawerEl.querySelector('#lo-rename').addEventListener('click', () => {
      const nextName = prompt('اسم الطبقة:', layer.name);
      if (nextName && nextName.trim()) {
        layer.name = nextName.trim();
        render();
      }
    });
    drawerEl.querySelector('#lo-clear').addEventListener('click', () => {
      engine.clearLayer(idx);
      render();
    });
    drawerEl.querySelector('#lo-delete').addEventListener('click', () => {
      engine.deleteLayer(idx);
      expandedLayerIdx = engine.activeLayerIndex;
      render();
    });
  }

  render();
  return { render };
}
