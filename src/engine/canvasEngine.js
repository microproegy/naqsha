/**
 * Procreate Multi-Layer Canvas Engine
 * Features:
 * - Multi-layer stack with Blend Modes, Opacity, Alpha Lock, Clipping Masks, Reference Layer
 * - Smooth Viewport (Pan, Zoom, Rotate) + exact screen-to-canvas inverse matrix
 * - Procreate StreamLine stabilization & QuickShape (hold to snap line/ellipse)
 * - Symmetry drawing assist
 * - Selection mask & Transform bounding box
 * - Undo/Redo stack + Time-lapse frame recorder
 */

import { drawBrushSegment } from '../brushes/brushRenderer.js';
import { getSymmetryMirrors, renderDrawingGuides, DEFAULT_GUIDE_CONFIG } from './drawingGuides.js';
import { performColorDrop } from './colorDrop.js';

export const BLEND_MODES = [
  { id: 'source-over', code: 'N', label: 'Normal — عادي' },
  { id: 'multiply', code: 'M', label: 'Multiply — ضرب' },
  { id: 'screen', code: 'S', label: 'Screen — شاشة' },
  { id: 'overlay', code: 'O', label: 'Overlay — تراكب' },
  { id: 'darken', code: 'Dk', label: 'Darken — تغميق' },
  { id: 'lighten', code: 'Lt', label: 'Lighten — تفتيح' },
  { id: 'color-dodge', code: 'CD', label: 'Color Dodge — تفتيح لوني' },
  { id: 'color-burn', code: 'CB', label: 'Color Burn — حرق لوني' },
  { id: 'hard-light', code: 'HL', label: 'Hard Light — ضوء قوي' },
  { id: 'soft-light', code: 'SL', label: 'Soft Light — ضوء ناعم' },
  { id: 'difference', code: 'Df', label: 'Difference — فرق' },
  { id: 'hue', code: 'H', label: 'Hue — درجة اللون' },
  { id: 'color', code: 'C', label: 'Color — لون' },
  { id: 'luminosity', code: 'Lu', label: 'Luminosity — سطوع' },
];

export class CanvasEngine {
  constructor(elements, callbacks = {}) {
    this.viewportEl = elements.viewport;
    this.stageEl = elements.stage;
    this.checkerCanvas = elements.checkerCanvas;
    this.displayCanvas = elements.displayCanvas;
    this.guideCanvas = elements.guideCanvas;
    this.overlayCanvas = elements.overlayCanvas;
    this.callbacks = callbacks;

    this.width = 1600;
    this.height = 1200;
    this.dpi = 300;
    this.projectId = null;
    this.projectName = 'لوحة خط عربي';
    this.backgroundColor = '#ffffff';
    this.backgroundVisible = true;

    this.layers = [];
    this.activeLayerIndex = 0;

    // Viewport transform
    this.zoom = 0.65;
    this.panX = 0;
    this.panY = 0;
    this.rotation = 0; // radians

    // Drawing Guide
    this.guideConfig = { ...DEFAULT_GUIDE_CONFIG };

    // Stroke state
    this.isDrawing = false;
    this.strokePoints = [];
    this.rawStrokePoints = [];
    this.strokeStartTime = 0;
    this.smoothedPoint = null;
    this.strokeCounter = 0;
    this.quickShapeTimer = null;
    this.delayedSmoothTimer = null;
    this.quickShapeSnapped = false;
    this.preStrokeSnapshot = null;
    this.smudgeBuffer = null;

    // Auto-Smoothing Full Control + >5s Delayed Smart Smoothing
    this.smoothingConfig = {
      enabled: true,             // Master Auto-Smoothing ON/OFF
      delayedEnabled: true,      // Apply smoothing ONLY when stroke lasts > delaySeconds (5s)
      delaySeconds: 5,           // 5-second threshold requested by user
      smoothStrength: 70,        // 0..100% curve refinement strength
      liveStreamline: false,     // Optional live smoothing during stroke (false = delayed only!)
    };

    // Selection & Transform
    this.selectionPath = null; // Array of {x, y} in canvas coords
    this.selectionInverted = false;
    this.transformState = null; // { canvasCopy, x, y, scaleX, scaleY, rotation }

    // Undo / Redo history
    this.history = [];
    this.historyIndex = -1;
    this.maxHistory = 36;

    // Time-lapse snapshots (downscaled dataURLs kept in memory locally)
    this.timelapseFrames = [];
    this.timelapseEnabled = true;

    // Animation Assist
    this.animationAssist = false;
    this.animationFrameIndex = 0;
    this.onionSkinOpacity = 0.35;

    // Temporary scratch canvas for Clipping Masks & Alpha Lock
    this._tempCanvas = document.createElement('canvas');
    this._clipCanvas = document.createElement('canvas');
  }

  initCanvas(width, height, bgColor = '#ffffff', options = {}) {
    this.width = width;
    this.height = height;
    this.dpi = options.dpi || 300;
    this.projectId = options.id || `proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    this.projectName = options.name || 'لوحة خط عربي';
    this.backgroundColor = bgColor;
    this.backgroundVisible = options.backgroundVisible !== false;

    for (const c of [this.checkerCanvas, this.displayCanvas, this.guideCanvas, this.overlayCanvas, this._tempCanvas, this._clipCanvas]) {
      c.width = width;
      c.height = height;
    }
    this.stageEl.style.width = `${width}px`;
    this.stageEl.style.height = `${height}px`;

    this._drawCheckerboard();

    this.layers = [];
    this.addLayer('الطبقة 1', false);
    this.activeLayerIndex = 0;

    this.history = [];
    this.historyIndex = -1;
    this.timelapseFrames = [];
    this.selectionPath = null;
    this.transformState = null;

    if (options.guideType) {
      this.guideConfig.enabled = true;
      this.guideConfig.type = options.guideType;
    }

    this.fitToViewport();
    this.renderGuides();
    this.render();
    this.pushHistory('إنشاء اللوحة');
    this.captureTimelapseFrame();
  }

  _drawCheckerboard() {
    const ctx = this.checkerCanvas.getContext('2d');
    const sq = 20;
    ctx.fillStyle = '#2a2a2e';
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.fillStyle = '#36363c';
    for (let y = 0; y < this.height; y += sq) {
      for (let x = ((y / sq) % 2) * sq; x < this.width; x += sq * 2) {
        ctx.fillRect(x, y, sq, sq);
      }
    }
  }

  createBlankLayer(name) {
    const canvas = document.createElement('canvas');
    canvas.width = this.width;
    canvas.height = this.height;
    return {
      id: `layer_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: name || `طبقة ${this.layers.length + 1}`,
      canvas,
      visible: true,
      opacity: 1,
      blendMode: 'source-over',
      alphaLock: false,
      clippingMask: false,
      reference: false,
      locked: false,
    };
  }

  addLayer(name, recordHistory = true) {
    const layer = this.createBlankLayer(name);
    const insertIdx = Math.min(this.layers.length, this.activeLayerIndex + 1);
    this.layers.splice(insertIdx, 0, layer);
    this.activeLayerIndex = insertIdx;
    this.render();
    if (recordHistory) this.pushHistory('طبقة جديدة');
    this.callbacks.onLayersChanged?.();
    return layer;
  }

  duplicateLayer(idx = this.activeLayerIndex) {
    const src = this.layers[idx];
    if (!src) return;
    const copy = this.createBlankLayer(`${src.name} (نسخة)`);
    copy.canvas.getContext('2d').drawImage(src.canvas, 0, 0);
    copy.opacity = src.opacity;
    copy.blendMode = src.blendMode;
    copy.visible = src.visible;
    this.layers.splice(idx + 1, 0, copy);
    this.activeLayerIndex = idx + 1;
    this.render();
    this.pushHistory('تكرار طبقة');
    this.callbacks.onLayersChanged?.();
  }

  deleteLayer(idx = this.activeLayerIndex) {
    if (this.layers.length <= 1) {
      this.clearLayer(idx);
      return;
    }
    this.layers.splice(idx, 1);
    this.activeLayerIndex = Math.max(0, Math.min(this.layers.length - 1, idx));
    this.render();
    this.pushHistory('حذف طبقة');
    this.callbacks.onLayersChanged?.();
  }

  clearLayer(idx = this.activeLayerIndex) {
    const layer = this.layers[idx];
    if (!layer || layer.locked) return;
    layer.canvas.getContext('2d').clearRect(0, 0, this.width, this.height);
    this.render();
    this.pushHistory('مسح الطبقة');
    this.callbacks.onLayersChanged?.();
  }

  fillLayer(color, idx = this.activeLayerIndex) {
    const layer = this.layers[idx];
    if (!layer || layer.locked) return;
    const ctx = layer.canvas.getContext('2d');
    ctx.save();
    if (layer.alphaLock) ctx.globalCompositeOperation = 'source-atop';
    if (this.selectionPath) this._applySelectionClip(ctx);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.restore();
    this.render();
    this.pushHistory('ملء الطبقة');
    this.callbacks.onLayersChanged?.();
  }

  mergeDown(idx = this.activeLayerIndex) {
    if (idx <= 0 || !this.layers[idx] || !this.layers[idx - 1]) return;
    const upper = this.layers[idx];
    const lower = this.layers[idx - 1];
    const ctx = lower.canvas.getContext('2d');
    ctx.save();
    ctx.globalAlpha = upper.opacity;
    ctx.globalCompositeOperation = upper.blendMode;
    ctx.drawImage(upper.canvas, 0, 0);
    ctx.restore();
    this.layers.splice(idx, 1);
    this.activeLayerIndex = idx - 1;
    this.render();
    this.pushHistory('دمج الطبقة للأسفل');
    this.callbacks.onLayersChanged?.();
  }

  moveLayer(fromIdx, toIdx) {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= this.layers.length || toIdx >= this.layers.length) return;
    const [item] = this.layers.splice(fromIdx, 1);
    this.layers.splice(toIdx, 0, item);
    this.activeLayerIndex = toIdx;
    this.render();
    this.pushHistory('إعادة ترتيب الطبقات');
    this.callbacks.onLayersChanged?.();
  }

  getActiveLayer() {
    return this.layers[this.activeLayerIndex] || this.layers[0];
  }

  getReferenceLayer() {
    return this.layers.find((l) => l.reference) || null;
  }

  /**
   * Composites all visible layers (respecting Clipping Masks, Blend Modes, Animation Assist Onion Skin).
   */
  render() {
    const ctx = this.displayCanvas.getContext('2d');
    ctx.clearRect(0, 0, this.width, this.height);

    if (this.backgroundVisible) {
      ctx.fillStyle = this.backgroundColor;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    if (this.animationAssist) {
      const idx = Math.max(0, Math.min(this.layers.length - 1, this.animationFrameIndex));
      // Draw Onion Skin (previous frame tinted subtly, next frame tinted subtly)
      if (this.onionSkinOpacity > 0) {
        if (idx > 0) {
          ctx.save();
          ctx.globalAlpha = this.onionSkinOpacity * 0.65;
          ctx.drawImage(this.layers[idx - 1].canvas, 0, 0);
          ctx.restore();
        }
        if (idx < this.layers.length - 1) {
          ctx.save();
          ctx.globalAlpha = this.onionSkinOpacity * 0.4;
          ctx.drawImage(this.layers[idx + 1].canvas, 0, 0);
          ctx.restore();
        }
      }
      const cur = this.layers[idx];
      if (cur) {
        ctx.save();
        ctx.globalAlpha = cur.opacity;
        ctx.drawImage(cur.canvas, 0, 0);
        ctx.restore();
      }
    } else {
      let i = 0;
      while (i < this.layers.length) {
        const base = this.layers[i];
        // Gather any clipping masks stacked directly above `base`
        const clipped = [];
        let j = i + 1;
        while (j < this.layers.length && this.layers[j].clippingMask) {
          clipped.push(this.layers[j]);
          j++;
        }

        if (base.visible) {
          if (clipped.length === 0) {
            ctx.save();
            ctx.globalAlpha = base.opacity;
            ctx.globalCompositeOperation = base.blendMode;
            ctx.drawImage(base.canvas, 0, 0);
            ctx.restore();
          } else {
            const cCtx = this._clipCanvas.getContext('2d');
            cCtx.clearRect(0, 0, this.width, this.height);
            cCtx.globalCompositeOperation = 'source-over';
            cCtx.globalAlpha = 1;
            cCtx.drawImage(base.canvas, 0, 0);
            for (const cl of clipped) {
              if (!cl.visible) continue;
              cCtx.save();
              cCtx.globalCompositeOperation = 'source-atop';
              cCtx.globalAlpha = cl.opacity;
              cCtx.drawImage(cl.canvas, 0, 0);
              cCtx.restore();
            }
            ctx.save();
            ctx.globalAlpha = base.opacity;
            ctx.globalCompositeOperation = base.blendMode;
            ctx.drawImage(this._clipCanvas, 0, 0);
            ctx.restore();
          }
        }
        i = j;
      }
    }

    // Draw live Transform preview if active
    if (this.transformState) {
      this._renderTransformOverlay();
    } else if (this.selectionPath) {
      this._renderSelectionOverlay();
    }

    this.callbacks.onCanvasRendered?.(this.displayCanvas);
  }

  renderGuides() {
    renderDrawingGuides(this.guideCanvas, this.guideConfig);
  }

  // ==================== VIEWPORT (ZOOM / PAN / ROTATE) ====================
  fitToViewport() {
    const rect = this.viewportEl.getBoundingClientRect();
    const padX = 130;
    const padY = 120;
    const availW = Math.max(200, rect.width - padX);
    const availH = Math.max(200, rect.height - padY);
    this.zoom = Math.min(availW / this.width, availH / this.height, 1);
    this.rotation = 0;
    this.panX = (rect.width - this.width * this.zoom) * 0.5;
    this.panY = (rect.height - this.height * this.zoom) * 0.5;
    this.updateStageTransform();
  }

  updateStageTransform() {
    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    const deg = (this.rotation * 180) / Math.PI;
    this.stageEl.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.zoom}) translate(${cx}px, ${cy}px) rotate(${deg}deg) translate(${-cx}px, ${-cy}px)`;
    this.callbacks.onViewportChanged?.(this.zoom, this.rotation);
  }

  zoomAt(factor, clientX, clientY) {
    const rect = this.viewportEl.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    const oldZoom = this.zoom;
    const newZoom = Math.max(0.12, Math.min(12, oldZoom * factor));
    const ratio = newZoom / oldZoom;
    this.panX = mx - (mx - this.panX) * ratio;
    this.panY = my - (my - this.panY) * ratio;
    this.zoom = newZoom;
    this.updateStageTransform();
  }

  screenToCanvas(clientX, clientY) {
    const rect = this.viewportEl.getBoundingClientRect();
    const vx = clientX - rect.left;
    const vy = clientY - rect.top;
    let x = (vx - this.panX) / this.zoom;
    let y = (vy - this.panY) / this.zoom;
    if (this.rotation !== 0) {
      const cx = this.width * 0.5;
      const cy = this.height * 0.5;
      const dx = x - cx;
      const dy = y - cy;
      const cos = Math.cos(-this.rotation);
      const sin = Math.sin(-this.rotation);
      x = cx + dx * cos - dy * sin;
      y = cy + dx * sin + dy * cos;
    }
    return { x, y };
  }

  // ==================== STROKE DRAWING WITH STREAMLINE & QUICKSHAPE ====================
  beginStroke(pt, drawOpts) {
    const layer = this.getActiveLayer();
    if (!layer || layer.locked) {
      this.callbacks.onToast?.('الطبقة مقفلة — افتح القفل من قائمة الطبقات');
      return;
    }
    if (!layer.visible) {
      layer.visible = true;
      this.callbacks.onLayersChanged?.();
    }

    this.isDrawing = true;
    this.quickShapeSnapped = false;
    this.strokeCounter++;
    this._currentDrawOpts = drawOpts;
    this.strokeStartTime = performance.now();
    clearTimeout(this.delayedSmoothTimer);

    // Save layer snapshot for QuickShape & Delayed Auto-Smoothing re-render
    const snap = document.createElement('canvas');
    snap.width = this.width;
    snap.height = this.height;
    snap.getContext('2d').drawImage(layer.canvas, 0, 0);
    this.preStrokeSnapshot = snap;

    if (drawOpts.isSmudge) {
      this.smudgeBuffer = document.createElement('canvas');
      this.smudgeBuffer.width = this.width;
      this.smudgeBuffer.height = this.height;
      this.smudgeBuffer.getContext('2d').drawImage(this.displayCanvas, 0, 0);
    } else {
      this.smudgeBuffer = null;
    }

    const startPt = {
      x: pt.x,
      y: pt.y,
      pressure: pt.pressure > 0 && pt.pressure !== 0.5 ? pt.pressure : 0.88,
      nibAngle: typeof pt.nibAngle === 'number' ? pt.nibAngle : drawOpts.nibAngleOverride,
      size: typeof pt.size === 'number' ? pt.size : drawOpts.size,
      time: this.strokeStartTime,
    };
    this.strokePoints = [startPt];
    this.rawStrokePoints = [startPt];
    this.smoothedPoint = { ...startPt };

    this._renderSegmentToLayer(layer, startPt, startPt, drawOpts);
    this.render();
  }

  continueStroke(pt) {
    if (!this.isDrawing) return;
    const layer = this.getActiveLayer();
    if (!layer) return;

    const opts = this._currentDrawOpts;
    const sc = this.smoothingConfig;

    // Respect Master Auto-Smoothing ON/OFF and Live StreamLine toggle!
    let liveStreamline = 0;
    if (sc.enabled && sc.liveStreamline) {
      liveStreamline = Math.max(0, Math.min(100, opts.streamline ?? opts.brush.streamline ?? 40));
    } else if (sc.enabled && !sc.delayedEnabled) {
      liveStreamline = Math.max(0, Math.min(100, opts.streamline ?? opts.brush.streamline ?? 40));
    }
    const alpha = liveStreamline > 0 ? (1 - (liveStreamline / 100) * 0.82) : 1;

    const now = performance.now();
    const prev = this.smoothedPoint;
    const nx = prev.x + (pt.x - prev.x) * alpha;
    const ny = prev.y + (pt.y - prev.y) * alpha;

    // Estimate velocity-based natural calligraphic pressure when using mouse (pressure == 0.5)
    const dt = Math.max(1, now - prev.time);
    const speed = Math.hypot(nx - prev.x, ny - prev.y) / dt;
    let pressure = pt.pressure;
    if (!pressure || pressure === 0.5) {
      const targetP = Math.max(0.32, Math.min(1.0, 1.0 - speed * 0.22));
      pressure = prev.pressure * 0.72 + targetP * 0.28;
    }

    const nextPt = {
      x: nx,
      y: ny,
      pressure,
      nibAngle: typeof pt.nibAngle === 'number' ? pt.nibAngle : opts.nibAngleOverride,
      size: typeof pt.size === 'number' ? pt.size : opts.size,
      time: now,
    };
    this.strokePoints.push(nextPt);
    this.rawStrokePoints.push({ ...nextPt, x: pt.x, y: pt.y });

    // Notify live stroke elapsed seconds when delayed smoothing > 5s is enabled
    const elapsedSec = (now - this.strokeStartTime) / 1000;
    this.callbacks.onStrokeProgress?.(elapsedSec, sc);

    // Reset QuickShape hold timer when moving significantly
    if (Math.hypot(nx - prev.x, ny - prev.y) > 2.2) {
      this._resetQuickShapeTimer();
    }

    if (!this.quickShapeSnapped) {
      this._renderSegmentToLayer(layer, prev, nextPt, opts);
      this.smoothedPoint = nextPt;
      this.render();
    }
  }

  endStroke() {
    if (!this.isDrawing) return;
    clearTimeout(this.quickShapeTimer);
    this.isDrawing = false;
    this.callbacks.onStrokeProgress?.(0, this.smoothingConfig);

    const strokeDurationMs = performance.now() - this.strokeStartTime;
    const sc = this.smoothingConfig;
    const thresholdMs = (sc.delaySeconds ?? 5) * 1000;
    const canDelayedSmooth =
      sc.enabled &&
      sc.delayedEnabled &&
      !this.quickShapeSnapped &&
      strokeDurationMs >= thresholdMs &&
      this.strokePoints.length >= 6 &&
      this.preStrokeSnapshot &&
      this._currentDrawOpts &&
      !this._currentDrawOpts.isSmudge &&
      this._currentDrawOpts.brush?.engine !== 'stamp-tashkeel' &&
      this._currentDrawOpts.brush?.engine !== 'stamp-harf';

    if (canDelayedSmooth) {
      // Wait a brief graceful pause (550ms) then execute multi-pass calligraphic curve smoothing!
      const layer = this.getActiveLayer();
      const snapshotCopy = this.preStrokeSnapshot;
      const ptsCopy = this.strokePoints.map((p) => ({ ...p }));
      const optsCopy = { ...this._currentDrawOpts };
      const strength = sc.smoothStrength ?? 70;

      this.preStrokeSnapshot = null;
      this.smudgeBuffer = null;

      this.callbacks.onToast?.(`تجاوزت الكتابة ${sc.delaySeconds} ثوانٍ — جارٍ تنفيذ التنعيم التلقائي...`);

      this.delayedSmoothTimer = setTimeout(() => {
        if (!layer || !snapshotCopy) return;
        const smoothed = smoothCalligraphyPath(ptsCopy, strength);
        const lctx = layer.canvas.getContext('2d');
        lctx.clearRect(0, 0, this.width, this.height);
        lctx.drawImage(snapshotCopy, 0, 0);
        for (let i = 1; i < smoothed.length; i++) {
          this._renderSegmentToLayer(layer, smoothed[i - 1], smoothed[i], optsCopy);
        }
        this.render();
        this.pushHistory('رسم (تنعيم تلقائي متأخر)');
        this.captureTimelapseFrame();
        this.callbacks.onLayersChanged?.();
        this.callbacks.onToast?.('✨ تم تطبيق التنعيم التلقائي للخط بنجاح');
      }, 550);
      return;
    }

    this.preStrokeSnapshot = null;
    this.smudgeBuffer = null;

    this.pushHistory('رسم');
    this.captureTimelapseFrame();
    this.callbacks.onLayersChanged?.();
  }

  _resetQuickShapeTimer() {
    clearTimeout(this.quickShapeTimer);
    if (this.strokePoints.length < 10) return;
    const engine = this._currentDrawOpts?.brush?.engine;
    if (engine === 'stamp-tashkeel' || engine === 'stamp-harf' || engine === 'kufic-square' || engine === 'tatreez') return;

    this.quickShapeTimer = setTimeout(() => {
      if (!this.isDrawing || this.strokePoints.length < 10) return;
      this._snapToQuickShape();
    }, 520);
  }

  _snapToQuickShape() {
    const pts = this.strokePoints;
    const first = pts[0];
    const last = pts[pts.length - 1];
    const endDist = Math.hypot(last.x - first.x, last.y - first.y);
    let totalLen = 0;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = 1; i < pts.length; i++) {
      totalLen += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      minX = Math.min(minX, pts[i].x);
      maxX = Math.max(maxX, pts[i].x);
      minY = Math.min(minY, pts[i].y);
      maxY = Math.max(maxY, pts[i].y);
    }
    if (totalLen < 30) return;

    const layer = this.getActiveLayer();
    if (!layer || !this.preStrokeSnapshot) return;

    // Restore pre-stroke state before drawing crisp QuickShape
    const lCtx = layer.canvas.getContext('2d');
    lCtx.clearRect(0, 0, this.width, this.height);
    lCtx.drawImage(this.preStrokeSnapshot, 0, 0);

    let shapePts = [];
    let label = '';

    if (endDist / totalLen > 0.78) {
      // Straight Line QuickShape!
      label = 'QuickShape: خط مستقيم';
      const steps = Math.max(12, Math.ceil(endDist / 4));
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        shapePts.push({
          x: first.x + (last.x - first.x) * t,
          y: first.y + (last.y - first.y) * t,
          pressure: 0.9,
        });
      }
    } else if (endDist < Math.max(maxX - minX, maxY - minY) * 0.42) {
      // Closed Ellipse / Circle QuickShape!
      label = 'QuickShape: دائرة / بيضاوي';
      const cx = (minX + maxX) * 0.5;
      const cy = (minY + maxY) * 0.5;
      let rx = Math.max(8, (maxX - minX) * 0.5);
      let ry = Math.max(8, (maxY - minY) * 0.5);
      if (Math.abs(rx - ry) / Math.max(rx, ry) < 0.16) {
        const r = (rx + ry) * 0.5;
        rx = r; ry = r;
      }
      const steps = 72;
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        shapePts.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry, pressure: 0.9 });
      }
    } else {
      // Smooth Quadratic Arc
      label = 'QuickShape: قوس ناعم';
      const mid = pts[Math.floor(pts.length * 0.5)];
      const steps = 40;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const omt = 1 - t;
        shapePts.push({
          x: omt * omt * first.x + 2 * omt * t * mid.x + t * t * last.x,
          y: omt * omt * first.y + 2 * omt * t * mid.y + t * t * last.y,
          pressure: 0.9,
        });
      }
    }

    this.quickShapeSnapped = true;
    for (let i = 1; i < shapePts.length; i++) {
      this._renderSegmentToLayer(layer, shapePts[i - 1], shapePts[i], this._currentDrawOpts);
    }
    this.render();
    this.callbacks.onToast?.(label);
  }

  _renderSegmentToLayer(layer, p0, p1, opts) {
    const ctx = layer.canvas.getContext('2d');
    const m0 = getSymmetryMirrors(p0, this.width, this.height, this.guideConfig);
    const m1 = getSymmetryMirrors(p1, this.width, this.height, this.guideConfig);

    ctx.save();
    if (this.selectionPath) {
      this._applySelectionClip(ctx);
    }
    if (layer.alphaLock && !opts.isEraser) {
      ctx.globalCompositeOperation = 'source-atop';
    }

    for (let i = 0; i < m0.length; i++) {
      drawBrushSegment(ctx, m0[i], m1[i], {
        ...opts,
        gridSize: this.guideConfig.gridSize || 44,
        smudgeSourceCanvas: this.smudgeBuffer,
        strokeIndex: this.strokeCounter + this.strokePoints.length,
      });
    }
    ctx.restore();

    // Update smudge source buffer progressively for responsive blending
    if (opts.isSmudge && this.smudgeBuffer) {
      this.smudgeBuffer.getContext('2d').drawImage(layer.canvas, 0, 0);
    }
  }

  // ==================== COLORDROP & EYEDROPPER ====================
  colorDropAt(canvasX, canvasY, hexColor, tolerance = 42) {
    const layer = this.getActiveLayer();
    if (!layer || layer.locked) return false;
    const refLayer = this.getReferenceLayer();
    const ok = performColorDrop(layer.canvas, refLayer ? refLayer.canvas : null, canvasX, canvasY, hexColor, tolerance);
    if (ok) {
      this.render();
      this.pushHistory('ColorDrop تعبئة');
      this.captureTimelapseFrame();
      this.callbacks.onLayersChanged?.();
    }
    return ok;
  }

  pickColorAt(canvasX, canvasY) {
    const x = Math.max(0, Math.min(this.width - 1, Math.floor(canvasX)));
    const y = Math.max(0, Math.min(this.height - 1, Math.floor(canvasY)));
    const px = this.displayCanvas.getContext('2d', { willReadFrequently: true }).getImageData(x, y, 1, 1).data;
    const hex = '#' + [px[0], px[1], px[2]].map((v) => v.toString(16).padStart(2, '0')).join('');
    return hex;
  }

  // ==================== CANVAS OPERATIONS ====================
  flipCanvas(horizontal = true) {
    for (const layer of this.layers) {
      const tmp = document.createElement('canvas');
      tmp.width = this.width;
      tmp.height = this.height;
      const tctx = tmp.getContext('2d');
      tctx.save();
      if (horizontal) {
        tctx.translate(this.width, 0);
        tctx.scale(-1, 1);
      } else {
        tctx.translate(0, this.height);
        tctx.scale(1, -1);
      }
      tctx.drawImage(layer.canvas, 0, 0);
      tctx.restore();
      const lctx = layer.canvas.getContext('2d');
      lctx.clearRect(0, 0, this.width, this.height);
      lctx.drawImage(tmp, 0, 0);
    }
    this.render();
    this.pushHistory(horizontal ? 'قلب أفقي' : 'قلب عمودي');
    this.callbacks.onLayersChanged?.();
  }

  resizeCanvas(newW, newH, resample = true) {
    const w = Math.max(256, Math.min(4096, Math.round(newW)));
    const h = Math.max(256, Math.min(4096, Math.round(newH)));
    for (const layer of this.layers) {
      const old = layer.canvas;
      const next = document.createElement('canvas');
      next.width = w;
      next.height = h;
      const ctx = next.getContext('2d');
      if (resample) {
        ctx.drawImage(old, 0, 0, w, h);
      } else {
        ctx.drawImage(old, Math.round((w - this.width) * 0.5), Math.round((h - this.height) * 0.5));
      }
      layer.canvas = next;
    }
    this.width = w;
    this.height = h;
    for (const c of [this.checkerCanvas, this.displayCanvas, this.guideCanvas, this.overlayCanvas, this._tempCanvas, this._clipCanvas]) {
      c.width = w;
      c.height = h;
    }
    this.stageEl.style.width = `${w}px`;
    this.stageEl.style.height = `${h}px`;
    this._drawCheckerboard();
    this.fitToViewport();
    this.renderGuides();
    this.render();
    this.pushHistory('تغيير حجم اللوحة');
    this.callbacks.onLayersChanged?.();
  }

  insertImageOnNewLayer(img, name = 'صورة مستوردة') {
    const layer = this.addLayer(name, false);
    const ctx = layer.canvas.getContext('2d');
    const scale = Math.min(this.width / img.width, this.height / img.height, 1);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, (this.width - dw) * 0.5, (this.height - dh) * 0.5, dw, dh);
    this.render();
    this.pushHistory('إدراج صورة');
    this.captureTimelapseFrame();
    this.callbacks.onLayersChanged?.();
  }

  // ==================== SELECTION & TRANSFORM ====================
  setSelection(points, inverted = false) {
    this.selectionPath = points && points.length >= 3 ? points : null;
    this.selectionInverted = inverted;
    this._renderSelectionOverlay();
  }

  clearSelection() {
    this.selectionPath = null;
    this.selectionInverted = false;
    this.overlayCanvas.getContext('2d').clearRect(0, 0, this.width, this.height);
  }

  _applySelectionClip(ctx) {
    if (!this.selectionPath || this.selectionPath.length < 3) return;
    ctx.beginPath();
    if (this.selectionInverted) {
      ctx.rect(0, 0, this.width, this.height);
    }
    ctx.moveTo(this.selectionPath[0].x, this.selectionPath[0].y);
    for (let i = 1; i < this.selectionPath.length; i++) {
      ctx.lineTo(this.selectionPath[i].x, this.selectionPath[i].y);
    }
    ctx.closePath();
    ctx.clip(this.selectionInverted ? 'evenodd' : 'nonzero');
  }

  clearSelectedPixels() {
    const layer = this.getActiveLayer();
    if (!layer || layer.locked || !this.selectionPath) return;
    const ctx = layer.canvas.getContext('2d');
    ctx.save();
    this._applySelectionClip(ctx);
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.restore();
    this.render();
    this.pushHistory('مسح التحديد');
    this.callbacks.onLayersChanged?.();
  }

  _renderSelectionOverlay() {
    const ctx = this.overlayCanvas.getContext('2d');
    ctx.clearRect(0, 0, this.width, this.height);
    if (!this.selectionPath || this.selectionPath.length < 2) return;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(this.selectionPath[0].x, this.selectionPath[0].y);
    for (let i = 1; i < this.selectionPath.length; i++) {
      ctx.lineTo(this.selectionPath[i].x, this.selectionPath[i].y);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(10, 132, 255, 0.12)';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2 / this.zoom;
    ctx.setLineDash([8 / this.zoom, 6 / this.zoom]);
    ctx.stroke();
    ctx.strokeStyle = '#0a84ff';
    ctx.lineDashOffset = 7 / this.zoom;
    ctx.stroke();
    ctx.restore();
  }

  beginTransform() {
    const layer = this.getActiveLayer();
    if (!layer || layer.locked) return false;
    const copy = document.createElement('canvas');
    copy.width = this.width;
    copy.height = this.height;
    copy.getContext('2d').drawImage(layer.canvas, 0, 0);
    this.transformState = {
      source: copy,
      tx: 0,
      ty: 0,
      scaleX: 1,
      scaleY: 1,
      rotation: 0,
    };
    this._applyTransformPreview();
    return true;
  }

  updateTransform(delta) {
    if (!this.transformState) return;
    Object.assign(this.transformState, delta);
    this._applyTransformPreview();
  }

  _applyTransformPreview() {
    if (!this.transformState) return;
    const layer = this.getActiveLayer();
    if (!layer) return;
    const t = this.transformState;
    const ctx = layer.canvas.getContext('2d');
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.save();
    ctx.translate(this.width * 0.5 + t.tx, this.height * 0.5 + t.ty);
    ctx.rotate(t.rotation);
    ctx.scale(t.scaleX, t.scaleY);
    ctx.drawImage(t.source, -this.width * 0.5, -this.height * 0.5);
    ctx.restore();
    this.render();
  }

  _renderTransformOverlay() {
    const ctx = this.overlayCanvas.getContext('2d');
    ctx.clearRect(0, 0, this.width, this.height);
    const t = this.transformState;
    if (!t) return;
    const pad = 40;
    const bw = (this.width - pad * 2) * Math.abs(t.scaleX);
    const bh = (this.height - pad * 2) * Math.abs(t.scaleY);
    ctx.save();
    ctx.translate(this.width * 0.5 + t.tx, this.height * 0.5 + t.ty);
    ctx.rotate(t.rotation);
    ctx.strokeStyle = '#0a84ff';
    ctx.lineWidth = 2.5 / this.zoom;
    ctx.setLineDash([8 / this.zoom, 5 / this.zoom]);
    ctx.strokeRect(-bw * 0.5, -bh * 0.5, bw, bh);

    // Corner handles
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffffff';
    const hr = 8 / this.zoom;
    for (const [hx, hy] of [[-bw * 0.5, -bh * 0.5], [bw * 0.5, -bh * 0.5], [bw * 0.5, bh * 0.5], [-bw * 0.5, bh * 0.5]]) {
      ctx.beginPath();
      ctx.arc(hx, hy, hr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  commitTransform() {
    if (!this.transformState) return;
    this.transformState = null;
    this.overlayCanvas.getContext('2d').clearRect(0, 0, this.width, this.height);
    this.render();
    this.pushHistory('تحويل الطبقة');
    this.callbacks.onLayersChanged?.();
  }

  cancelTransform() {
    if (!this.transformState) return;
    const layer = this.getActiveLayer();
    if (layer) {
      const ctx = layer.canvas.getContext('2d');
      ctx.clearRect(0, 0, this.width, this.height);
      ctx.drawImage(this.transformState.source, 0, 0);
    }
    this.transformState = null;
    this.overlayCanvas.getContext('2d').clearRect(0, 0, this.width, this.height);
    this.render();
  }

  // ==================== HISTORY (UNDO / REDO) ====================
  pushHistory(label = '') {
    // Discard redo tail
    if (this.historyIndex < this.history.length - 1) {
      this.history = this.history.slice(0, this.historyIndex + 1);
    }
    const snapshot = {
      label,
      activeLayerIndex: this.activeLayerIndex,
      backgroundColor: this.backgroundColor,
      backgroundVisible: this.backgroundVisible,
      layers: this.layers.map((l) => {
        const c = document.createElement('canvas');
        c.width = this.width;
        c.height = this.height;
        c.getContext('2d').drawImage(l.canvas, 0, 0);
        return { ...l, canvas: c };
      }),
    };
    this.history.push(snapshot);
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }
    this.historyIndex = this.history.length - 1;
    this.callbacks.onHistoryChanged?.(this.canUndo(), this.canRedo());
  }

  canUndo() { return this.historyIndex > 0; }
  canRedo() { return this.historyIndex < this.history.length - 1; }

  undo() {
    if (!this.canUndo()) return false;
    this.historyIndex--;
    this._restoreHistorySnapshot(this.history[this.historyIndex]);
    return true;
  }

  redo() {
    if (!this.canRedo()) return false;
    this.historyIndex++;
    this._restoreHistorySnapshot(this.history[this.historyIndex]);
    return true;
  }

  _restoreHistorySnapshot(snap) {
    this.activeLayerIndex = Math.min(snap.activeLayerIndex, snap.layers.length - 1);
    this.backgroundColor = snap.backgroundColor;
    this.backgroundVisible = snap.backgroundVisible;
    this.layers = snap.layers.map((l) => {
      const c = document.createElement('canvas');
      c.width = this.width;
      c.height = this.height;
      c.getContext('2d').drawImage(l.canvas, 0, 0);
      return { ...l, canvas: c };
    });
    this.render();
    this.callbacks.onLayersChanged?.();
    this.callbacks.onHistoryChanged?.(this.canUndo(), this.canRedo());
  }

  // ==================== TIME-LAPSE RECORDER ====================
  captureTimelapseFrame() {
    if (!this.timelapseEnabled) return;
    const maxW = 540;
    const scale = Math.min(1, maxW / this.width);
    const tc = document.createElement('canvas');
    tc.width = Math.round(this.width * scale);
    tc.height = Math.round(this.height * scale);
    const ctx = tc.getContext('2d');
    ctx.drawImage(this.displayCanvas, 0, 0, tc.width, tc.height);
    this.timelapseFrames.push(tc.toDataURL('image/jpeg', 0.78));
    if (this.timelapseFrames.length > 180) {
      // Keep start + evenly decimated frames
      this.timelapseFrames.splice(1, 1);
    }
  }

  // ==================== SERIALIZATION (LOCAL INDEXEDDB) ====================
  exportProjectData() {
    const thumbCanvas = document.createElement('canvas');
    const tw = 420;
    const th = Math.round((this.height / this.width) * tw);
    thumbCanvas.width = tw;
    thumbCanvas.height = th;
    thumbCanvas.getContext('2d').drawImage(this.displayCanvas, 0, 0, tw, th);

    return {
      id: this.projectId,
      name: this.projectName,
      width: this.width,
      height: this.height,
      dpi: this.dpi,
      backgroundColor: this.backgroundColor,
      backgroundVisible: this.backgroundVisible,
      activeLayerIndex: this.activeLayerIndex,
      guideConfig: { ...this.guideConfig },
      thumbnail: thumbCanvas.toDataURL('image/jpeg', 0.85),
      layers: this.layers.map((l) => ({
        id: l.id,
        name: l.name,
        visible: l.visible,
        opacity: l.opacity,
        blendMode: l.blendMode,
        alphaLock: l.alphaLock,
        clippingMask: l.clippingMask,
        reference: l.reference,
        locked: l.locked,
        dataUrl: l.canvas.toDataURL('image/png'),
      })),
    };
  }

  async loadProjectData(proj) {
    this.width = proj.width || 1600;
    this.height = proj.height || 1200;
    this.dpi = proj.dpi || 300;
    this.projectId = proj.id;
    this.projectName = proj.name || 'لوحة خط عربي';
    this.backgroundColor = proj.backgroundColor || '#ffffff';
    this.backgroundVisible = proj.backgroundVisible !== false;
    this.guideConfig = { ...DEFAULT_GUIDE_CONFIG, ...(proj.guideConfig || {}) };

    for (const c of [this.checkerCanvas, this.displayCanvas, this.guideCanvas, this.overlayCanvas, this._tempCanvas, this._clipCanvas]) {
      c.width = this.width;
      c.height = this.height;
    }
    this.stageEl.style.width = `${this.width}px`;
    this.stageEl.style.height = `${this.height}px`;
    this._drawCheckerboard();

    this.layers = [];
    for (const lData of proj.layers || []) {
      const layer = this.createBlankLayer(lData.name);
      layer.id = lData.id || layer.id;
      layer.visible = lData.visible !== false;
      layer.opacity = lData.opacity ?? 1;
      layer.blendMode = lData.blendMode || 'source-over';
      layer.alphaLock = !!lData.alphaLock;
      layer.clippingMask = !!lData.clippingMask;
      layer.reference = !!lData.reference;
      layer.locked = !!lData.locked;
      if (lData.dataUrl) {
        await new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
            layer.canvas.getContext('2d').drawImage(img, 0, 0);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = lData.dataUrl;
        });
      }
      this.layers.push(layer);
    }
    if (this.layers.length === 0) {
      this.addLayer('الطبقة 1', false);
    }
    this.activeLayerIndex = Math.max(0, Math.min(this.layers.length - 1, proj.activeLayerIndex || 0));

    this.history = [];
    this.historyIndex = -1;
    this.timelapseFrames = [];
    this.selectionPath = null;
    this.transformState = null;

    this.fitToViewport();
    this.renderGuides();
    this.render();
    this.pushHistory('فتح المشروع');
    this.captureTimelapseFrame();
    this.callbacks.onLayersChanged?.();
  }
}

/**
 * Multi-pass Chaikin + Weighted Moving Average Calligraphic Curve Smoother
 * Preserves endpoints, S-Pen dynamic nibAngle, pressure, and brush size cleanly.
 */
export function smoothCalligraphyPath(points, strength = 70) {
  if (!points || points.length < 4) return points || [];
  const passes = Math.max(1, Math.min(6, Math.round((strength / 100) * 5)));
  let curr = points.map((p) => ({ ...p }));

  for (let pass = 0; pass < passes; pass++) {
    const next = [curr[0]];
    for (let i = 1; i < curr.length - 1; i++) {
      const a = curr[i - 1];
      const b = curr[i];
      const c = curr[i + 1];
      next.push({
        x: a.x * 0.25 + b.x * 0.5 + c.x * 0.25,
        y: a.y * 0.25 + b.y * 0.5 + c.y * 0.25,
        pressure: (a.pressure ?? 0.85) * 0.25 + (b.pressure ?? 0.85) * 0.5 + (c.pressure ?? 0.85) * 0.25,
        nibAngle: typeof b.nibAngle === 'number' ? (a.nibAngle ?? b.nibAngle) * 0.25 + b.nibAngle * 0.5 + (c.nibAngle ?? b.nibAngle) * 0.25 : b.nibAngle,
        size: typeof b.size === 'number' ? (a.size ?? b.size) * 0.25 + b.size * 0.5 + (c.size ?? b.size) * 0.25 : b.size,
        time: b.time,
      });
    }
    next.push(curr[curr.length - 1]);
    curr = next;
  }
  return curr;
}

