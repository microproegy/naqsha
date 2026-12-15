/**
 * Reactive Lightweight State Store (Zero External Dependencies)
 */
export function createStore(initialState) {
  const state = { ...initialState };
  const listeners = new Map();

  function get(key) {
    return key ? state[key] : state;
  }

  function set(partial) {
    const changedKeys = [];
    for (const [k, v] of Object.entries(partial)) {
      if (state[k] !== v) {
        state[k] = v;
        changedKeys.push(k);
      }
    }
    if (changedKeys.length === 0) return;
    const notified = new Set();
    for (const k of changedKeys) {
      const setForKey = listeners.get(k);
      if (setForKey) {
        for (const fn of setForKey) {
          if (!notified.has(fn)) {
            notified.add(fn);
            fn(state, changedKeys);
          }
        }
      }
    }
    const wildcard = listeners.get('*');
    if (wildcard) {
      for (const fn of wildcard) {
        if (!notified.has(fn)) {
          notified.add(fn);
          fn(state, changedKeys);
        }
      }
    }
  }

  function subscribe(keys, fn) {
    const keyList = Array.isArray(keys) ? keys : [keys];
    for (const k of keyList) {
      if (!listeners.has(k)) listeners.set(k, new Set());
      listeners.get(k).add(fn);
    }
    return () => {
      for (const k of keyList) {
        listeners.get(k)?.delete(fn);
      }
    };
  }

  return { get, set, subscribe, state };
}

export const DEFAULT_PALETTES = [
  {
    id: 'royal-gold',
    name: 'الخط الذهبي والملكي — Royal Gold',
    colors: ['#F7E08B', '#E5B84B', '#C9962B', '#9D6D16', '#5E3D08', '#0D4B63', '#093040', '#131317', '#F5EFE0', '#FFFFFF'],
  },
  {
    id: 'classic-ink',
    name: 'حبر ومخطوطات — Classic Ink',
    colors: ['#0A0A0C', '#1D1D22', '#2E2620', '#4E3524', '#7B2D26', '#163B50', '#1E4D3A', '#D9C7A7', '#F2E8D5', '#FAF6EE'],
  },
  {
    id: 'watercolor-soft',
    name: 'أكواريل ناعم — Watercolor',
    colors: ['#9FD8F0', '#5EBCE6', '#2D8FD1', '#FFB570', '#FF8E6E', '#FFD859', '#C3D966', '#D5A6E6', '#2A1D14', '#FFFFFF'],
  },
  {
    id: 'tatreez-kufic',
    name: 'كوفي وتطريز — Kufic & Tatreez',
    colors: ['#8F1D24', '#C42832', '#E54B53', '#191416', '#2E2225', '#EFE9DF', '#D4A84B', '#255B45', '#1B3A5C', '#F8F5EE'],
  },
  {
    id: 'sky-clouds',
    name: 'سماء وسحاب — Sky & Clouds',
    colors: ['#0066CC', '#0D7CE0', '#2E95EB', '#6BB9F5', '#A7D7FA', '#D6ECFD', '#EEF6FC', '#FFFFFF', '#98B4D4', '#6E8DB5'],
  },
  {
    id: '3d-neon',
    name: 'ثري دي ونيون — 3D & Neon',
    colors: ['#FFFFFF', '#D1D5DB', '#9CA3AF', '#0A84FF', '#5E5CE6', '#BF5AF2', '#FF375F', '#FF9F0A', '#30D158', '#000000'],
  },
];

export const CANVAS_PRESETS = [
  { id: 'screen', name: 'حجم الشاشة — Screen Size', width: 1600, height: 1100, dpi: 300, bg: '#ffffff' },
  { id: 'calligraphy-classic', name: 'لوحة خط عربي كلاسيك (أبيض)', width: 1600, height: 1200, dpi: 300, bg: '#f7f5f0', guide: 'calligraphy' },
  { id: 'calligraphy-gold', name: 'مخطوطة ذهبية على أسود (ثلث/ديواني)', width: 1600, height: 1200, dpi: 300, bg: '#08080a', guide: 'calligraphy' },
  { id: 'calligraphy-teal', name: 'لوحة ديواني بترولي (مثل iPad)', width: 1400, height: 1600, dpi: 300, bg: '#0b4a61', guide: 'calligraphy' },
  { id: 'kufic-grid', name: 'الخط الكوفي المربع (مع شبكة)', width: 1400, height: 1400, dpi: 300, bg: '#1a1113', guide: 'grid' },
  { id: 'square', name: 'مربع — Square (Instagram)', width: 1500, height: 1500, dpi: 300, bg: '#ffffff' },
  { id: 'story', name: 'ستوري / ريلز — Portrait 9:16', width: 1080, height: 1920, dpi: 300, bg: '#ffffff' },
  { id: 'hd', name: '4K / عرضي سينمائي', width: 2048, height: 1152, dpi: 300, bg: '#101216' },
];
