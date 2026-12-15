/**
 * Naqsha Complete Procreate + Arabic Calligraphy Brush Library
 * Faithfully preserves the exact visual & digital fingerprint of Reference Image 2:
 *  - Recent
 *  - كاليجرافي كلاسيك 3 (نهايات كلاسيكية: ديواني، ديواني ٢، رقعة، سنبلي، ثلث، ثلث ٢، نسخ، نسخ ٢، فارسي)
 *  - حروفيات ديواني ◆ / حروفيات فارسي ◆ / حروفيات سنبلي ◆ / حروفيات ثلث ◆ / حروفيات حر ◆
 *  - الخط الكلاسيكي الشامل (جميع الخطوط العربية: ثلث، نسخ، رقعة، ديواني، فارسي، سنبلي، إجازة، مغربي، وسام)
 *  - الخط الكوفي والهندسي (كوفي مربع، فاطمي، مصحفي، قيرواني، تطريز)
 *  - الخط الحر والمودرن
 *  - تشكيل نسخ وثلث / تشكيل رقعة وديواني
 *  - فرش 3D والظل والضوء
 *  - Metallica (ذهبي، فضي، برونزي، نحاسي)
 *  - Paper Brushes / Fabric Brushes / BLENDER BRUSHES / Sketching / Airbrushing /
 *    Inking / Drawing / Calligraphy / Painting / Artistic / Watercolors / Charcoals / Textures / Abstract / Luminance
 */

export const BRUSH_CATEGORIES = [
  { id: 'recent', name: 'Recent — الحديث', dot: '#0a84ff', group: 'meta' },
  { id: 'favorites', name: 'Favorites — المفضلة', dot: '#ffd60a', group: 'meta' },

  // Exact Image 2 Top Arabic Calligraphy Sets
  { id: 'classic-endings', name: 'كاليجرافي كلاسيك 3', dot: '#0a84ff', banner: 'نهايات كلاسيكية', bannerStyle: 'blue', ribbonPreview: true, group: 'arabic' },
  { id: 'arabic-classic', name: 'جميع الخطوط العربية', dot: '#e5b84b', banner: 'ثلث • نسخ • ديواني • فارسي', bannerStyle: 'gold', group: 'arabic' },
  { id: 'harfiyat-diwani', name: 'حروفيات ديواني ◆', dot: '#ff9f0a', banner: 'حروفيات ديواني', bannerStyle: 'gold', group: 'arabic' },
  { id: 'harfiyat-farsi', name: 'حروفيات فارسي ◆', dot: '#ff9f0a', banner: 'حروفيات فارسي', bannerStyle: 'gold', group: 'arabic' },
  { id: 'harfiyat-sunbuli', name: 'حروفيات سنبلي ◆', dot: '#ff9f0a', banner: 'حروفيات سنبلي', bannerStyle: 'gold', group: 'arabic' },
  { id: 'harfiyat-thuluth', name: 'حروفيات ثلث ◆', dot: '#ff9f0a', banner: 'حروفيات ثلث', bannerStyle: 'gold', group: 'arabic' },
  { id: 'harfiyat-free', name: 'حروفيات حر ◆', dot: '#ff9f0a', banner: 'حروفيات خط حر', bannerStyle: 'blue', group: 'arabic' },

  { id: 'arabic-kufic', name: 'الخط الكوفي والهندسي', dot: '#ff453a', banner: 'الكوفي المربع والفاطمي', bannerStyle: 'gold', group: 'arabic' },
  { id: 'arabic-freehand', name: 'الخط الحر والمودرن', dot: '#38bdf8', banner: 'الخط الحر العصري', bannerStyle: 'blue', group: 'arabic' },
  { id: 'tashkeel-classic', name: 'تشكيل نسخ وثلث ◆', dot: '#e5b84b', banner: 'تشكيل ونقاط كلاسيك', bannerStyle: 'gold', group: 'arabic' },
  { id: 'tashkeel-ruqah', name: 'تشكيل رقعة وديواني ◆', dot: '#30d158', banner: 'تشكيل رقعة وديواني', bannerStyle: 'blue', group: 'arabic' },
  { id: 'arabic-3d', name: 'فرش 3D والظل والضوء', dot: '#5e5ce6', banner: 'فرش 3D وزجاجية', bannerStyle: 'blue', group: 'arabic' },
  { id: 'arabic-metallic', name: 'Metallica — ذهبي', dot: '#ffd60a', banner: 'Metallica — تذهيب ملكي', bannerStyle: 'gold', group: 'arabic' },

  // Exact Image 2 Procreate Painting & Texture Libraries
  { id: 'sketching', name: 'Sketching — تخطيط', dot: '#9ca3af', group: 'procreate' },
  { id: 'airbrushing', name: 'Airbrushing & Clouds', dot: '#38bdf8', group: 'procreate' },
  { id: 'paper-brushes', name: 'Paper Brushes — ورق', dot: '#d6c6a8', group: 'procreate' },
  { id: 'fabric-brushes', name: 'Fabric Brushes — نسيج', dot: '#c084fc', group: 'procreate' },
  { id: 'blender-brushes', name: 'BLENDER BRUSHES', dot: '#67e8f9', group: 'procreate' },
  { id: 'inking', name: 'Inking — تحبير', dot: '#60a5fa', group: 'procreate' },
  { id: 'drawing', name: 'Drawing — رسم', dot: '#a3e635', group: 'procreate' },
  { id: 'painting', name: 'Painting & Oils — زيتي', dot: '#f97316', group: 'procreate' },
  { id: 'watercolors', name: 'Watercolors — مائي', dot: '#2dd4bf', group: 'procreate' },
  { id: 'artistic', name: 'Artistic & Charcoals', dot: '#f472b6', group: 'procreate' },
  { id: 'textures', name: 'Textures & Abstract', dot: '#a78bfa', group: 'procreate' },
  { id: 'luminance', name: 'Luminance — إضاءة', dot: '#fde047', group: 'procreate' },
];

export const DEFAULT_BRUSHES = [
  // ==================== 1. كاليجرافي كلاسيك 3 — نهايات كلاسيكية (Exact Image 2!) ====================
  { id: 'end-diwani-1', category: 'classic-endings', name: 'ديواني', engine: 'qalam', nibAngle: 60, nibAspect: 0.16, streamline: 76, spacing: 0.025, taperStart: 0.04, taperEnd: 0.25, sizeDefault: 40, ribbonPreview: true, tag: 'قصب 60°' },
  { id: 'end-diwani-2', category: 'classic-endings', name: 'ديواني ٢', engine: 'qalam', nibAngle: 64, nibAspect: 0.14, streamline: 80, spacing: 0.025, taperStart: 0.08, taperEnd: 0.34, sizeDefault: 36, ribbonPreview: true, tag: 'قصب 64°' },
  { id: 'end-ruqah', category: 'classic-endings', name: 'رقعة', engine: 'qalam', nibAngle: 52, nibAspect: 0.24, streamline: 58, spacing: 0.028, taperStart: 0.0, taperEnd: 0.04, sizeDefault: 36, ribbonPreview: true, tag: 'قطة 52°' },
  { id: 'end-sunbuli', category: 'classic-endings', name: 'سنبلي', engine: 'qalam', nibAngle: 74, nibAspect: 0.12, streamline: 84, spacing: 0.025, taperStart: 0.2, taperEnd: 0.42, sizeDefault: 34, ribbonPreview: true, tag: 'سنبلي 74°' },
  { id: 'end-thuluth-1', category: 'classic-endings', name: 'ثلث', engine: 'qalam', nibAngle: 70, nibAspect: 0.15, streamline: 72, spacing: 0.025, taperStart: 0.06, taperEnd: 0.18, sizeDefault: 44, ribbonPreview: true, tag: 'ثلث 70°' },
  { id: 'end-thuluth-2', category: 'classic-endings', name: 'ثلث ٢', engine: 'qalam', nibAngle: 72, nibAspect: 0.13, streamline: 76, spacing: 0.025, taperStart: 0.1, taperEnd: 0.26, sizeDefault: 38, ribbonPreview: true, tag: 'ثلث جلي 72°' },
  { id: 'end-naskh-1', category: 'classic-endings', name: 'نسخ', engine: 'qalam', nibAngle: 65, nibAspect: 0.18, streamline: 68, spacing: 0.025, taperStart: 0.05, taperEnd: 0.14, sizeDefault: 26, ribbonPreview: true, tag: 'نسخ 65°' },
  { id: 'end-naskh-2', category: 'classic-endings', name: 'نسخ ٢', engine: 'qalam', nibAngle: 67, nibAspect: 0.16, streamline: 70, spacing: 0.025, taperStart: 0.06, taperEnd: 0.16, sizeDefault: 22, ribbonPreview: true, tag: 'مصحفي 67°' },
  { id: 'end-farsi', category: 'classic-endings', name: 'فارسي', engine: 'qalam', nibAngle: 76, nibAspect: 0.13, streamline: 84, spacing: 0.025, taperStart: 0.14, taperEnd: 0.36, sizeDefault: 38, ribbonPreview: true, tag: 'نستعليق 76°' },

  // ==================== 2. جميع الخطوط العربية الكلاسيكية ====================
  { id: 'thuluth-classic', category: 'arabic-classic', name: 'ثلث كلاسيكي — Thuluth Reed', engine: 'qalam', nibAngle: 70, nibAspect: 0.16, streamline: 72, spacing: 0.028, sizeDefault: 34, tag: 'قصب ثلث 70°' },
  { id: 'thuluth-jali', category: 'arabic-classic', name: 'ثلث جلي مركّب — Jali Thuluth', engine: 'qalam', nibAngle: 71, nibAspect: 0.14, streamline: 78, spacing: 0.025, sizeDefault: 48, tag: 'ثلث جلي' },
  { id: 'thuluth-split', category: 'arabic-classic', name: 'خط الثلث - قصب مشقوق', engine: 'qalam-split', nibAngle: 68, nibAspect: 0.18, streamline: 70, spacing: 0.028, sizeDefault: 38, splitGap: 0.22, tag: 'قصب مشقوق' },
  { id: 'naskh-classic', category: 'arabic-classic', name: 'نسخ أصيل — Naskh Qalam', engine: 'qalam', nibAngle: 65, nibAspect: 0.18, streamline: 68, spacing: 0.028, sizeDefault: 22, tag: 'نسخ 65°' },
  { id: 'ruqah-classic', category: 'arabic-classic', name: 'رقعة كلاسيكي — Ruqah Nib', engine: 'qalam', nibAngle: 55, nibAspect: 0.24, streamline: 60, spacing: 0.028, sizeDefault: 28, tag: 'رقعة 55°' },
  { id: 'diwani-classic', category: 'arabic-classic', name: 'ديواني — Diwani Curved', engine: 'qalam', nibAngle: 62, nibAspect: 0.15, streamline: 82, spacing: 0.025, sizeDefault: 30, tag: 'ديواني 62°' },
  { id: 'diwani-jali', category: 'arabic-classic', name: 'ديواني جلي — Diwani Jali', engine: 'qalam', nibAngle: 64, nibAspect: 0.14, streamline: 85, spacing: 0.025, sizeDefault: 36, tag: 'ديواني جلي' },
  { id: 'farsi-nastaliq', category: 'arabic-classic', name: 'فارسي / نستعليق — Nastaliq', engine: 'qalam', nibAngle: 76, nibAspect: 0.14, streamline: 84, spacing: 0.025, sizeDefault: 32, tag: 'فارسي 76°' },
  { id: 'sunbuli-brush', category: 'arabic-classic', name: 'خط سنبلي — Sunbuli', engine: 'qalam', nibAngle: 72, nibAspect: 0.12, streamline: 86, spacing: 0.025, sizeDefault: 28, tag: 'سنبلي ناعم' },
  { id: 'ijaza-tawqi', category: 'arabic-classic', name: 'خط الإجازة والتوقيع — Ijaza', engine: 'qalam', nibAngle: 67, nibAspect: 0.16, streamline: 76, spacing: 0.025, sizeDefault: 26, tag: 'إجازة 67°' },
  { id: 'maghribi-brush', category: 'arabic-classic', name: 'خط مغربي أندلسي — Maghribi', engine: 'qalam', nibAngle: 42, nibAspect: 0.42, streamline: 74, spacing: 0.028, sizeDefault: 24, tag: 'مغربي 42°' },
  { id: 'wisam-brush', category: 'arabic-classic', name: 'خط الوسام — Wisam Modern', engine: 'qalam', nibAngle: 58, nibAspect: 0.2, streamline: 78, spacing: 0.026, sizeDefault: 32, tag: 'وسام 58°' },

  // ==================== 3. حروفيات ديواني / فارسي / سنبلي / ثلث / حر (Exact Image 2!) ====================
  { id: 'hd-alif', category: 'harfiyat-diwani', name: 'حرف الألف (ا) — ديواني', engine: 'stamp-harf', letter: 'ا', letterStyle: 'diwani', sizeDefault: 60, spacing: 2.0, tag: 'ديواني' },
  { id: 'hd-ha', category: 'harfiyat-diwani', name: 'حرف الهاء (هـ) — ديواني', engine: 'stamp-harf', letter: 'ه', letterStyle: 'diwani', sizeDefault: 60, spacing: 2.0, tag: 'ديواني' },
  { id: 'hd-ain', category: 'harfiyat-diwani', name: 'حرف العين (ع) — ديواني', engine: 'stamp-harf', letter: 'ع', letterStyle: 'diwani', sizeDefault: 60, spacing: 2.0, tag: 'ديواني' },
  { id: 'hd-waw', category: 'harfiyat-diwani', name: 'حرف الواو (و) — ديواني', engine: 'stamp-harf', letter: 'و', letterStyle: 'diwani', sizeDefault: 60, spacing: 2.0, tag: 'ديواني' },
  { id: 'hd-noon', category: 'harfiyat-diwani', name: 'حرف النون (ن) — ديواني', engine: 'stamp-harf', letter: 'ن', letterStyle: 'diwani', sizeDefault: 60, spacing: 2.0, tag: 'ديواني' },

  { id: 'hf-seen', category: 'harfiyat-farsi', name: 'حرف السين (س) — فارسي', engine: 'stamp-harf', letter: 'س', letterStyle: 'farsi', sizeDefault: 60, spacing: 2.0, tag: 'فارسي' },
  { id: 'hf-ya', category: 'harfiyat-farsi', name: 'حرف الياء (ي) — فارسي', engine: 'stamp-harf', letter: 'ي', letterStyle: 'farsi', sizeDefault: 60, spacing: 2.0, tag: 'فارسي' },
  { id: 'hf-meem', category: 'harfiyat-farsi', name: 'حرف الميم (م) — فارسي', engine: 'stamp-harf', letter: 'م', letterStyle: 'farsi', sizeDefault: 60, spacing: 2.0, tag: 'فارسي' },
  { id: 'hf-kaf', category: 'harfiyat-farsi', name: 'حرف الكاف (ك) — فارسي', engine: 'stamp-harf', letter: 'ك', letterStyle: 'farsi', sizeDefault: 60, spacing: 2.0, tag: 'فارسي' },

  { id: 'hs-ba', category: 'harfiyat-sunbuli', name: 'حرف الباء (ب) — سنبلي', engine: 'stamp-harf', letter: 'ب', letterStyle: 'diwani', sizeDefault: 58, spacing: 2.0, tag: 'سنبلي' },
  { id: 'hs-dal', category: 'harfiyat-sunbuli', name: 'حرف الدال (د) — سنبلي', engine: 'stamp-harf', letter: 'د', letterStyle: 'diwani', sizeDefault: 58, spacing: 2.0, tag: 'سنبلي' },
  { id: 'hs-ra', category: 'harfiyat-sunbuli', name: 'حرف الراء (ر) — سنبلي', engine: 'stamp-harf', letter: 'ر', letterStyle: 'diwani', sizeDefault: 58, spacing: 2.0, tag: 'سنبلي' },

  { id: 'ht-alif', category: 'harfiyat-thuluth', name: 'حرف الألف (ا) — ثلث', engine: 'stamp-harf', letter: 'ا', letterStyle: 'thuluth', sizeDefault: 62, spacing: 2.0, tag: 'ثلث' },
  { id: 'ht-qaf', category: 'harfiyat-thuluth', name: 'حرف القاف (ق) — ثلث', engine: 'stamp-harf', letter: 'ق', letterStyle: 'thuluth', sizeDefault: 62, spacing: 2.0, tag: 'ثلث' },
  { id: 'ht-lamalif', category: 'harfiyat-thuluth', name: 'لام ألف (لا) — ثلث', engine: 'stamp-harf', letter: 'لا', letterStyle: 'thuluth', sizeDefault: 64, spacing: 2.0, tag: 'ثلث' },
  { id: 'ht-waw', category: 'harfiyat-thuluth', name: 'حرف الواو (و) — ثلث', engine: 'stamp-harf', letter: 'و', letterStyle: 'thuluth', sizeDefault: 62, spacing: 2.0, tag: 'ثلث' },
  { id: 'ht-sad', category: 'harfiyat-thuluth', name: 'حرف الصاد (ص) — ثلث', engine: 'stamp-harf', letter: 'ص', letterStyle: 'thuluth', sizeDefault: 62, spacing: 2.0, tag: 'ثلث' },

  { id: 'hfr-ha', category: 'harfiyat-free', name: 'حرف الهاء (هـ) — خط حر', engine: 'stamp-harf', letter: 'ه', letterStyle: 'freehand', sizeDefault: 58, spacing: 2.0, tag: 'خط حر' },
  { id: 'hfr-ya', category: 'harfiyat-free', name: 'حرف الياء (ي) — خط حر', engine: 'stamp-harf', letter: 'ي', letterStyle: 'freehand', sizeDefault: 58, spacing: 2.0, tag: 'خط حر' },
  { id: 'hfr-meem', category: 'harfiyat-free', name: 'حرف الميم (م) — خط حر', engine: 'stamp-harf', letter: 'م', letterStyle: 'freehand', sizeDefault: 58, spacing: 2.0, tag: 'خط حر' },

  // ==================== 4. الخط الكوفي والهندسي ====================
  { id: 'kufic-square', category: 'arabic-kufic', name: 'كوفي مربع شبكي — Square Kufic', engine: 'kufic-square', nibAngle: 0, nibAspect: 1, streamline: 15, spacing: 0.06, gridSnap: true, sizeDefault: 38, tag: 'يلتقط الشبكة' },
  { id: 'kufic-fatimid', category: 'arabic-kufic', name: 'كوفي فاطمي مزخرف — Fatimid', engine: 'qalam', nibAngle: 88, nibAspect: 0.22, streamline: 78, spacing: 0.028, sizeDefault: 32, tag: 'فاطمي 88°' },
  { id: 'kufic-mushafi', category: 'arabic-kufic', name: 'كوفي مصحفي قديم — Mushafi', engine: 'qalam', nibAngle: 82, nibAspect: 0.26, streamline: 72, spacing: 0.028, sizeDefault: 28, tag: 'مصحفي 82°' },
  { id: 'kufic-qayrawani', category: 'arabic-kufic', name: 'كوفي قيرواني — Qayrawani', engine: 'qalam', nibAngle: 78, nibAspect: 0.28, streamline: 74, spacing: 0.028, sizeDefault: 30, tag: 'قيرواني' },
  { id: 'kufic-tatreez-pixel', category: 'arabic-kufic', name: 'غرزة تطريز — Tatreez Stitch', engine: 'tatreez', nibAngle: 0, nibAspect: 1, streamline: 0, spacing: 0.85, gridSnap: true, sizeDefault: 22, tag: 'غرزة X تراثية' },

  // ==================== 5. الخط الحر والمودرن ====================
  { id: 'freehand-monoline', category: 'arabic-freehand', name: 'خط حر مستدير — Bold Monoline', engine: 'monoline', nibAngle: 0, nibAspect: 1, streamline: 82, spacing: 0.04, sizeDefault: 32, pressureWidth: 0.15, tag: 'مستدير ناعم' },
  { id: 'freehand-pressure', category: 'arabic-freehand', name: 'خط حر مرن — Pressure Brush', engine: 'monoline', nibAngle: 0, nibAspect: 1, streamline: 78, spacing: 0.035, sizeDefault: 34, pressureWidth: 0.85, tag: 'تباين سماكة' },
  { id: 'freehand-tapered', category: 'arabic-freehand', name: 'خط حر مسحوب — Tapered Modern', engine: 'monoline', nibAngle: 0, nibAspect: 1, streamline: 86, spacing: 0.03, sizeDefault: 28, pressureWidth: 0.9, tag: 'سحبات حادة' },
  { id: 'freehand-outline-highlight', category: 'arabic-freehand', name: 'خط حر بلمعة بيضاء — Glossy', engine: '3d-bevel', bevelMode: 'glossy', nibAngle: 0, nibAspect: 1, streamline: 82, spacing: 0.035, sizeDefault: 36, tag: 'لمعة وإضاءة' },
  { id: 'freehand-thin-signature', category: 'arabic-freehand', name: 'قلم التوقيع الدقيق', engine: 'monoline', nibAngle: 0, nibAspect: 1, streamline: 76, spacing: 0.04, sizeDefault: 9, pressureWidth: 0.6, tag: 'توقيع' },

  // ==================== 6. تشكيل نسخ وثلث + تشكيل رقعة وديواني ====================
  { id: 'stamp-dot1', category: 'tashkeel-classic', name: 'نقطة مفردة معينة ◆', engine: 'stamp-tashkeel', stampId: 'dot1', sizeDefault: 26, spacing: 1.4, tag: 'ختم نقرة' },
  { id: 'stamp-dot2', category: 'tashkeel-classic', name: 'نقطتان كلاسيك ◆◆', engine: 'stamp-tashkeel', stampId: 'dot2', sizeDefault: 28, spacing: 1.6, tag: 'ختم نقرة' },
  { id: 'stamp-dot3', category: 'tashkeel-classic', name: 'ثلاث نقاط ثلث/نسخ ▲', engine: 'stamp-tashkeel', stampId: 'dot3', sizeDefault: 30, spacing: 1.6, tag: 'ختم نقرة' },
  { id: 'stamp-fatha', category: 'tashkeel-classic', name: 'فتحة كلاسيكية', engine: 'stamp-tashkeel', stampId: 'fatha', sizeDefault: 28, spacing: 1.5, tag: 'تشكيل' },
  { id: 'stamp-damma', category: 'tashkeel-classic', name: 'ضمة ثلث/نسخ', engine: 'stamp-tashkeel', stampId: 'damma', sizeDefault: 28, spacing: 1.5, tag: 'تشكيل' },
  { id: 'stamp-shadda', category: 'tashkeel-classic', name: 'شدة مزخرفة', engine: 'stamp-tashkeel', stampId: 'shadda', sizeDefault: 28, spacing: 1.5, tag: 'تشكيل' },
  { id: 'stamp-sukoon', category: 'tashkeel-classic', name: 'سكون دائري', engine: 'stamp-tashkeel', stampId: 'sukoon', sizeDefault: 24, spacing: 1.5, tag: 'تشكيل' },
  { id: 'stamp-madda', category: 'tashkeel-classic', name: 'مدة ثلث طويلة', engine: 'stamp-tashkeel', stampId: 'madda', sizeDefault: 36, spacing: 1.6, tag: 'تشكيل' },
  { id: 'stamp-hamza', category: 'tashkeel-classic', name: 'همزة قطع', engine: 'stamp-tashkeel', stampId: 'hamza', sizeDefault: 26, spacing: 1.5, tag: 'تشكيل' },
  { id: 'stamp-tanween', category: 'tashkeel-classic', name: 'تنوين فتح/كسر', engine: 'stamp-tashkeel', stampId: 'tanween', sizeDefault: 28, spacing: 1.5, tag: 'تشكيل' },

  { id: 'stamp-ruqah-2', category: 'tashkeel-ruqah', name: 'نقطتان رقعة (شرطة)', engine: 'stamp-tashkeel', stampId: 'dot-ruqah-2', sizeDefault: 28, spacing: 1.5, tag: 'رقعة' },
  { id: 'stamp-ruqah-3', category: 'tashkeel-ruqah', name: 'ثلاث نقاط رقعة (٨)', engine: 'stamp-tashkeel', stampId: 'dot-ruqah-3', sizeDefault: 30, spacing: 1.5, tag: 'رقعة' },
  { id: 'stamp-round-dot', category: 'tashkeel-ruqah', name: 'نقطة دائرية (خط حر)', engine: 'stamp-tashkeel', stampId: 'dot-round', sizeDefault: 24, spacing: 1.4, tag: 'خط حر' },
  { id: 'stamp-mizan-v', category: 'tashkeel-ruqah', name: 'زخرفة ميزان (٧)', engine: 'stamp-tashkeel', stampId: 'mizan-v', sizeDefault: 26, spacing: 1.5, tag: 'حلية ديواني' },
  { id: 'stamp-sifr', category: 'tashkeel-ruqah', name: 'قوس زخرفي (حلية)', engine: 'stamp-tashkeel', stampId: 'sifr', sizeDefault: 32, spacing: 1.5, tag: 'حلية' },
  { id: 'stamp-kaf-mark', category: 'tashkeel-ruqah', name: 'شارة الكاف', engine: 'stamp-tashkeel', stampId: 'kaf-mark', sizeDefault: 26, spacing: 1.5, tag: 'إضافات' },
  { id: 'stamp-heart', category: 'tashkeel-ruqah', name: 'إضافة قلب زخرفي', engine: 'stamp-tashkeel', stampId: 'heart-orn', sizeDefault: 30, spacing: 1.6, tag: 'إضافات' },

  // ==================== 7. فرش 3D والظل والضوء ====================
  { id: 'brush-3d-inflated', category: 'arabic-3d', name: 'خط حر - منتفخ 3D (Inflated)', engine: '3d-bevel', bevelMode: 'inflated', nibAngle: 0, nibAspect: 1, streamline: 82, spacing: 0.03, sizeDefault: 48, tag: 'مجسم منتفخ' },
  { id: 'brush-3d-thuluth', category: 'arabic-3d', name: 'خط الثلث - 3D ظل وعمق', engine: '3d-bevel', bevelMode: 'qalam-3d', nibAngle: 68, nibAspect: 0.26, streamline: 76, spacing: 0.03, sizeDefault: 44, tag: 'ثلث مجسم' },
  { id: 'brush-3d-glass', category: 'arabic-3d', name: 'فرشاة زجاجية شفافة — Glass 3D', engine: '3d-bevel', bevelMode: 'glass', nibAngle: 0, nibAspect: 1, streamline: 80, spacing: 0.035, sizeDefault: 42, tag: 'زجاجي' },
  { id: 'brush-light-diwani', category: 'arabic-3d', name: 'خطوط الضوء — Light Diwani', engine: '3d-bevel', bevelMode: 'light-ribbon', nibAngle: 62, nibAspect: 0.2, streamline: 82, spacing: 0.03, sizeDefault: 38, tag: 'ضوء ديواني' },
  { id: 'brush-shadow-diwani', category: 'arabic-3d', name: 'خطوط الظل — Shadow Diwani', engine: '3d-bevel', bevelMode: 'shadow-ribbon', nibAngle: 62, nibAspect: 0.22, streamline: 80, spacing: 0.03, sizeDefault: 40, tag: 'ظل ديواني' },

  // ==================== 8. Metallica — ذهبي ومعدني ====================
  { id: 'metallic-gold-qalam', category: 'arabic-metallic', name: 'قصب ذهبي ملكي — Royal Gold', engine: 'metallic', metallicStops: ['#fff2b2', '#e8b948', '#b77f1d', '#f7dc7a', '#8c5a0d'], nibAngle: 68, nibAspect: 0.17, streamline: 78, spacing: 0.028, sizeDefault: 38, tag: 'ذهب لامع' },
  { id: 'metallic-silver-qalam', category: 'arabic-metallic', name: 'قصب فضي مصقول — Silver', engine: 'metallic', metallicStops: ['#ffffff', '#cbd5e1', '#64748b', '#e2e8f0', '#475569'], nibAngle: 68, nibAspect: 0.17, streamline: 78, spacing: 0.028, sizeDefault: 36, tag: 'فضي' },
  { id: 'metallic-copper-qalam', category: 'arabic-metallic', name: 'نحاسي وبرونزي — Copper Foil', engine: 'metallic', metallicStops: ['#ffd9be', '#d97742', '#7c2d12', '#f3a678', '#5c1f0c'], nibAngle: 64, nibAspect: 0.18, streamline: 76, spacing: 0.028, sizeDefault: 36, tag: 'برونزي' },
  { id: 'metallic-gold-freehand', category: 'arabic-metallic', name: 'خط حر ذهبي — Gold Monoline', engine: 'metallic', metallicStops: ['#fff3b8', '#eab841', '#a66e14', '#fae184', '#7a4d09'], nibAngle: 0, nibAspect: 1, streamline: 82, spacing: 0.035, sizeDefault: 30, tag: 'حر ذهبي' },

  // ==================== 9. Procreate Painting & Texture Sets (Image 2) ====================
  { id: 'pencil-6b', category: 'sketching', name: '6B Pencil — رصاص 6B', engine: 'pencil', grain: 0.65, streamline: 20, spacing: 0.08, sizeDefault: 12, tag: 'تخطيط' },
  { id: 'pencil-hb', category: 'sketching', name: 'HB Pencil — رصاص HB', engine: 'pencil', grain: 0.45, streamline: 22, spacing: 0.07, sizeDefault: 8, tag: 'دقيق' },
  { id: 'pencil-technical', category: 'sketching', name: 'Technical Pencil', engine: 'pencil', grain: 0.3, streamline: 30, spacing: 0.06, sizeDefault: 6, tag: 'هندسي' },
  { id: 'pencil-narinder', category: 'sketching', name: 'Narinder Pencil', engine: 'pencil', grain: 0.72, streamline: 18, spacing: 0.09, sizeDefault: 16, tag: 'خشن' },

  { id: 'air-soft', category: 'airbrushing', name: 'Soft Brush — بخاخ ناعم', engine: 'airbrush', softness: 0.95, streamline: 30, spacing: 0.1, sizeDefault: 68, tag: 'تدرج ناعم' },
  { id: 'air-medium', category: 'airbrushing', name: 'Medium Airbrush', engine: 'airbrush', softness: 0.65, streamline: 30, spacing: 0.08, sizeDefault: 44, tag: 'تظليل' },
  { id: 'air-cloud-fluffy', category: 'airbrushing', name: 'Fluffy Cloud — فرشاة سحاب', engine: 'cloud', puffs: 7, streamline: 20, spacing: 0.18, sizeDefault: 92, tag: 'سحاب' },
  { id: 'air-cloud-cumulus', category: 'airbrushing', name: 'Cumulus Detail', engine: 'cloud', puffs: 11, streamline: 20, spacing: 0.14, sizeDefault: 58, tag: 'غيوم' },

  { id: 'paper-parchment', category: 'paper-brushes', name: 'ملمس ورق مقهّر — Ahar Paper', engine: 'charcoal', grain: 0.8, streamline: 20, spacing: 0.12, sizeDefault: 72, tag: 'ورق خط' },
  { id: 'paper-cotton', category: 'paper-brushes', name: 'Cotton Grain — ورق قطني', engine: 'charcoal', grain: 0.7, streamline: 25, spacing: 0.11, sizeDefault: 60, tag: 'خامة ورق' },

  { id: 'fabric-linen', category: 'fabric-brushes', name: 'Linen Weave — كتان', engine: 'oil', bristles: 18, flat: true, streamline: 25, spacing: 0.08, sizeDefault: 46, tag: 'نسيج' },
  { id: 'fabric-canvas', category: 'fabric-brushes', name: 'Canvas Texture — قماش لوحة', engine: 'charcoal', grain: 0.75, streamline: 22, spacing: 0.1, sizeDefault: 56, tag: 'قماش' },

  { id: 'blend-soft', category: 'blender-brushes', name: 'Soft Blender — دمج ناعم', engine: 'airbrush', softness: 0.96, streamline: 35, spacing: 0.09, sizeDefault: 54, tag: 'للمزج والدمج' },
  { id: 'blend-oil', category: 'blender-brushes', name: 'Oil Smudge Blender', engine: 'oil', bristles: 14, streamline: 30, spacing: 0.08, sizeDefault: 44, tag: 'دمج زيتي' },

  { id: 'ink-studio', category: 'inking', name: 'Studio Pen — قلم استوديو', engine: 'monoline', streamline: 65, spacing: 0.03, pressureWidth: 0.75, sizeDefault: 14, tag: 'تحبير' },
  { id: 'ink-technical', category: 'inking', name: 'Technical Pen', engine: 'monoline', streamline: 50, spacing: 0.03, pressureWidth: 0.1, sizeDefault: 8, tag: 'ثابت السمك' },
  { id: 'ink-syrup', category: 'inking', name: 'Syrup — حبر انسيابي', engine: 'monoline', streamline: 78, spacing: 0.03, pressureWidth: 0.85, sizeDefault: 18, tag: 'ناعم' },
  { id: 'ink-dry', category: 'inking', name: 'Dry Ink — حبر جاف', engine: 'charcoal', grain: 0.55, streamline: 45, spacing: 0.08, sizeDefault: 18, tag: 'جاف' },
  { id: 'ink-jaegar', category: 'inking', name: 'Jaegar — تحبير حديث', engine: 'monoline', streamline: 72, spacing: 0.03, pressureWidth: 0.78, sizeDefault: 16, tag: 'Procreate' },

  { id: 'draw-oberon', category: 'drawing', name: 'Oberon — رسم فني', engine: 'charcoal', grain: 0.62, streamline: 30, spacing: 0.08, sizeDefault: 26, tag: 'رسم' },
  { id: 'draw-blackburn', category: 'drawing', name: 'Blackburn — فحم رسامين', engine: 'pencil', grain: 0.7, streamline: 25, spacing: 0.08, sizeDefault: 22, tag: 'تظليل' },

  { id: 'paint-round', category: 'painting', name: 'Round Brush — دائرية', engine: 'oil', bristles: 10, streamline: 35, spacing: 0.07, sizeDefault: 36, tag: 'زيتي' },
  { id: 'paint-flat', category: 'painting', name: 'Flat Brush — مسطحة', engine: 'oil', bristles: 16, flat: true, streamline: 30, spacing: 0.06, sizeDefault: 48, tag: 'عريضة' },
  { id: 'paint-gouache', category: 'painting', name: 'Gouache — جواش', engine: 'oil', bristles: 14, streamline: 40, spacing: 0.07, sizeDefault: 42, tag: 'تغطية' },
  { id: 'paint-nikko', category: 'painting', name: 'Nikko Rull', engine: 'oil', bristles: 22, streamline: 25, spacing: 0.09, sizeDefault: 52, tag: 'شعيرات' },

  { id: 'wc-wet-wash', category: 'watercolors', name: 'Wet Wash — غسيل مائي', engine: 'watercolor', wetEdge: 0.6, streamline: 35, spacing: 0.14, sizeDefault: 76, tag: 'مائي' },
  { id: 'wc-bloom', category: 'watercolors', name: 'Watercolor Bloom', engine: 'watercolor', wetEdge: 0.85, streamline: 30, spacing: 0.18, sizeDefault: 64, tag: 'تفتح مائي' },
  { id: 'wc-splatter', category: 'watercolors', name: 'Watercolor Splatter', engine: 'spray', density: 12, dotScale: 0.25, streamline: 10, spacing: 0.35, sizeDefault: 70, tag: 'رذاذ' },

  { id: 'char-vine', category: 'artistic', name: 'Vine Charcoal — فحم طبيعي', engine: 'charcoal', grain: 0.78, streamline: 20, spacing: 0.09, sizeDefault: 32, tag: 'فحم' },
  { id: 'char-pastel', category: 'artistic', name: 'Soft Pastel — باستيل', engine: 'charcoal', grain: 0.6, streamline: 25, spacing: 0.08, sizeDefault: 44, tag: 'باستيل' },
  { id: 'char-chalk', category: 'artistic', name: 'Trevallyn Chalk', engine: 'charcoal', grain: 0.85, streamline: 20, spacing: 0.1, sizeDefault: 38, tag: 'طباشير' },

  { id: 'tex-spray', category: 'textures', name: 'Medium Nozzle — بخاخ', engine: 'spray', density: 28, dotScale: 0.08, streamline: 15, spacing: 0.12, sizeDefault: 64, tag: 'رذاذ' },
  { id: 'tex-flicks', category: 'textures', name: 'Flicks — تناثر حبر', engine: 'spray', density: 10, dotScale: 0.22, streamline: 10, spacing: 0.4, sizeDefault: 80, tag: 'تناثر' },
  { id: 'tex-mintbush', category: 'textures', name: 'Mintbush Grain', engine: 'charcoal', grain: 0.72, streamline: 22, spacing: 0.11, sizeDefault: 54, tag: 'محبب' },

  { id: 'lum-lightpen', category: 'luminance', name: 'Lightpen — نيون مضيء', engine: 'luminance', glow: 1.0, streamline: 70, spacing: 0.04, sizeDefault: 20, tag: 'نيون' },
  { id: 'lum-glimmer', category: 'luminance', name: 'Glimmer — بريق ونجوم', engine: 'glimmer', streamline: 10, spacing: 0.55, sizeDefault: 34, tag: 'لمعان' },
];

export function getBrushById(brushes, id) {
  return brushes.find((b) => b.id === id) || brushes[0];
}
