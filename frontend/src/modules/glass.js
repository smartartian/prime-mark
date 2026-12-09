// 玻璃材质：参数定义、钳制与运行时落地（docs/ui-system.md §3）。
// 参数只写 CSS 变量，不重建 DOM，滑杆拖动即可连续生效。

export const GLASS_LIMITS = {
  blur: { min: 0, max: 40 },
  tint: { min: 45, max: 100 },
  saturate: { min: 100, max: 200 },
  noise: { min: 0, max: 8 },
};

export const GLASS_PRESETS = {
  clear: { blur: 12, tint: 40, saturate: 120, noise: 2 },
  standard: { blur: 24, tint: 62, saturate: 150, noise: 3 },
  frosted: { blur: 36, tint: 86, saturate: 170, noise: 5 },
  off: { blur: 0, tint: 100, saturate: 100, noise: 0 },
};

export const GLASS_PRESET_ORDER = ['clear', 'standard', 'frosted', 'off'];

// tint 的预设值低于下限（通透 40%）时按守卫条款兜到 45%：宁可变厚一点，也不能让字糊掉。
export const DEFAULT_GLASS = {
  enabled: true,
  mode: 'simulated',
  nativeMaterial: 'regular',
  dimOnBlur: false,
  ...GLASS_PRESETS.standard,
};

function clampNumber(value, { min, max }, fallback) {
  // 旧配置里可能是 null 或空串，这类“没填”的情况回落默认值，而不是被 Number(null)=0 钳到下限。
  if (value === null || value === undefined || value === '') return fallback;
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

export function clampGlass(glass = {}) {
  const source = { ...DEFAULT_GLASS, ...(glass || {}) };
  return {
    enabled: Boolean(source.enabled),
    mode: source.mode === 'native' ? 'native' : 'simulated',
    nativeMaterial: ['off', 'thin', 'regular', 'thick'].includes(source.nativeMaterial)
      ? source.nativeMaterial
      : 'regular',
    dimOnBlur: Boolean(source.dimOnBlur),
    blur: Math.round(clampNumber(source.blur, GLASS_LIMITS.blur, DEFAULT_GLASS.blur)),
    tint: Math.round(clampNumber(source.tint, GLASS_LIMITS.tint, DEFAULT_GLASS.tint)),
    saturate: Math.round(clampNumber(source.saturate, GLASS_LIMITS.saturate, DEFAULT_GLASS.saturate)),
    noise: Math.round(clampNumber(source.noise, GLASS_LIMITS.noise, DEFAULT_GLASS.noise) * 2) / 2,
  };
}

const GLASS_FIELDS = ['blur', 'tint', 'saturate', 'noise'];

// 当前参数正好等于某个预设时返回该预设 id，设置界面据此点亮胶囊。
export function matchGlassPreset(glass) {
  const current = clampGlass(glass);
  return GLASS_PRESET_ORDER.find((key) => {
    const preset = clampGlass({ ...current, ...GLASS_PRESETS[key] });
    return GLASS_FIELDS.every(field => preset[field] === current[field]);
  }) || '';
}

export function applyGlass(glass, element = document.documentElement) {
  if (!element || !element.style) return clampGlass(glass);
  const value = clampGlass(glass);
  element.dataset.glass = value.enabled ? 'on' : 'off';
  element.dataset.glassMode = value.mode;
  const style = element.style;
  // 关闭时把模糊与噪点归零，避免关掉开关还留着半透明残影。
  const blur = value.enabled ? value.blur : 0;
  const noise = value.enabled ? value.noise : 0;
  style.setProperty('--glass-blur', `${blur}px`);
  style.setProperty('--glass-tint', `${value.enabled ? value.tint : 100}%`);
  style.setProperty('--glass-saturate', `${value.enabled ? value.saturate : 100}%`);
  style.setProperty('--glass-noise', String(noise / 100));
  style.setProperty('--glass-noise-opacity', String(noise / 100));
  return value;
}