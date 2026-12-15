/**
 * Smart Image Processor Modal UI (100% Local Offline)
 * Opens whenever a user imports/uploads an image from Gallery or Studio.
 * Lets the user optionally:
 *  - Keep original image ready to write over
 *  - Smartly remove written calligraphy text
 *  - Smartly remove or fade background calligraphy patterns (نقوش)
 *  - Tap preview to pick a specific ink color to remove
 *  - Automatically create a dedicated Writing Layer above the image
 */

import { processCalligraphyImageData } from '../engine/imageProcessor.js';

export function initImageProcessorUI({ i18n, onApplyToCurrentCanvas, onOpenAsNewCanvas }) {
  const modal = document.getElementById('image-processor-modal');
  const previewCanvas = document.getElementById('img-proc-canvas');
  const chkRemoveText = document.getElementById('ip-remove-text');
  const slTextSens = document.getElementById('ip-text-sens');
  const chkRemoveBg = document.getElementById('ip-remove-bg');
  const slBgSens = document.getElementById('ip-bg-sens');
  const slBgFade = document.getElementById('ip-bg-fade');
  const chkWriteLayer = document.getElementById('ip-write-layer');
  const pickedDot = document.getElementById('ip-picked-color');
  const resetColorBtn = document.getElementById('ip-reset-color');
  const statusEl = document.getElementById('ip-status');

  let sourceImage = null;
  let sourceName = 'صورة';
  let previewSrcData = null;
  let customTextColor = null;
  let debounceTimer = null;

  function open(img, name = 'صورة') {
    sourceImage = img;
    sourceName = name;
    customTextColor = null;
    pickedDot.style.background = 'transparent';

    // Reset controls to clean defaults (optional toggles OFF so user chooses freely!)
    chkRemoveText.checked = false;
    chkRemoveBg.checked = false;
    slTextSens.value = 58;
    slBgSens.value = 56;
    slBgFade.value = 0;
    chkWriteLayer.checked = true;

    // Fit preview canvas cleanly up to 520px max edge for instant live preview
    const maxPreview = 520;
    const scale = Math.min(1, maxPreview / Math.max(img.width, img.height));
    previewCanvas.width = Math.max(64, Math.round(img.width * scale));
    previewCanvas.height = Math.max(64, Math.round(img.height * scale));
    const pctx = previewCanvas.getContext('2d', { willReadFrequently: true });
    pctx.drawImage(img, 0, 0, previewCanvas.width, previewCanvas.height);
    previewSrcData = pctx.getImageData(0, 0, previewCanvas.width, previewCanvas.height);

    modal.classList.remove('hidden');
    schedulePreviewUpdate();
  }

  function getOptions() {
    return {
      removeText: chkRemoveText.checked,
      textSensitivity: Number(slTextSens.value),
      removeBgPatterns: chkRemoveBg.checked,
      bgSensitivity: Number(slBgSens.value),
      bgFade: Number(slBgFade.value),
      customTextColor,
      addWritingLayer: chkWriteLayer.checked,
    };
  }

  function schedulePreviewUpdate() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      if (!previewSrcData) return;
      const opts = getOptions();
      const pctx = previewCanvas.getContext('2d', { willReadFrequently: true });
      if (!opts.removeText && !opts.removeBgPatterns && opts.bgFade === 0) {
        pctx.putImageData(previewSrcData, 0, 0);
        statusEl.textContent = '';
        return;
      }
      statusEl.textContent = i18n.t('imgProcProcessing');
      const res = processCalligraphyImageData(previewSrcData, opts);
      const outImg = new ImageData(res.data, res.width, res.height);
      pctx.putImageData(outImg, 0, 0);
      statusEl.textContent = '';
    }, 30);
  }

  function renderFullResolutionCanvas() {
    const opts = getOptions();
    const maxEdge = 1600;
    const scale = Math.min(1, maxEdge / Math.max(sourceImage.width, sourceImage.height));
    const fullW = Math.max(64, Math.round(sourceImage.width * scale));
    const fullH = Math.max(64, Math.round(sourceImage.height * scale));
    const outCanvas = document.createElement('canvas');
    outCanvas.width = fullW;
    outCanvas.height = fullH;
    const ctx = outCanvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(sourceImage, 0, 0, fullW, fullH);

    if (opts.removeText || opts.removeBgPatterns || opts.bgFade > 0) {
      const fullSrc = ctx.getImageData(0, 0, fullW, fullH);
      const res = processCalligraphyImageData(fullSrc, opts);
      ctx.putImageData(new ImageData(res.data, res.width, res.height), 0, 0);
    }
    return { canvas: outCanvas, options: opts, name: sourceName };
  }

  // Tap preview canvas to target a specific ink color for smart text removal
  previewCanvas.addEventListener('click', (e) => {
    if (!previewSrcData) return;
    const r = previewCanvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(previewCanvas.width - 1, Math.floor(((e.clientX - r.left) / r.width) * previewCanvas.width)));
    const y = Math.max(0, Math.min(previewCanvas.height - 1, Math.floor(((e.clientY - r.top) / r.height) * previewCanvas.height)));
    const i = (y * previewCanvas.width + x) * 4;
    customTextColor = {
      r: previewSrcData.data[i],
      g: previewSrcData.data[i + 1],
      b: previewSrcData.data[i + 2],
    };
    pickedDot.style.background = `rgb(${customTextColor.r},${customTextColor.g},${customTextColor.b})`;
    chkRemoveText.checked = true;
    schedulePreviewUpdate();
  });

  resetColorBtn.addEventListener('click', () => {
    customTextColor = null;
    pickedDot.style.background = 'transparent';
    schedulePreviewUpdate();
  });

  for (const el of [chkRemoveText, slTextSens, chkRemoveBg, slBgSens, slBgFade]) {
    el.addEventListener('input', schedulePreviewUpdate);
    el.addEventListener('change', schedulePreviewUpdate);
  }

  document.getElementById('btn-ip-cancel').addEventListener('click', () => {
    modal.classList.add('hidden');
  });

  document.getElementById('btn-ip-insert').addEventListener('click', () => {
    if (!sourceImage) return;
    const result = renderFullResolutionCanvas();
    modal.classList.add('hidden');
    onApplyToCurrentCanvas(result);
  });

  document.getElementById('btn-ip-new-canvas').addEventListener('click', () => {
    if (!sourceImage) return;
    const result = renderFullResolutionCanvas();
    modal.classList.add('hidden');
    onOpenAsNewCanvas(result);
  });

  return { open };
}
