// 玻璃材质：参数定义、钳制与运行时落地（docs/ui-system.md §3）。
// 参数只写 CSS 变量，不重建 DOM，滑杆拖动即可连续生效。

export const GLASS_LIMITS = {
  blur: { min: 0, max: 40 },
  tint: { min: 45, max: 100 },
  saturate: { min: 100, max: 200 },
  noise: { min: 0, max: 8 },
  wash: { min: 0, max: 100 },
  textureStrength: { min: 0, max: 100 },
  accent: { min: 0, max: 100 },
  sheen: { min: 0, max: 60 },
  stroke: { min: 0, max: 30 },
};

// 底纹纹理：无 / 斜纹 / 点阵。模糊滑杆靠纹理才有肉眼可见的落点。
export const GLASS_TEXTURES = ['none', 'stripe', 'dots'];

// 原生材质档位（仅 macOS）：薄 / 标准 / 厚。
export const GLASS_NATIVE_MATERIALS = ['thin', 'regular', 'thick'];

export const GLASS_PRESETS = {
  clear: {
    blur: 12,
    tint: 45,
    saturate: 120,
    noise: 2,
    wash: 100,
    textureStyle: 'stripe',
    textureStrength: 80,
    accent: 100,
    sheen: 50,
    stroke: 12,
  },
  standard: {
    blur: 24,
    tint: 62,
    saturate: 150,
    noise: 3,
    wash: 60,
    textureStyle: 'stripe',
    textureStrength: 40,
    accent: 100,
    sheen: 50,
    stroke: 12,
  },
  frosted: {
    blur: 36,
    tint: 86,
    saturate: 170,
    noise: 5,
    wash: 15,
    textureStyle: 'dots',
    textureStrength: 70,
    accent: 100,
    sheen: 50,
    stroke: 12,
  },
  off: {
    blur: 0,
    tint: 100,
    saturate: 100,
    noise: 0,
    wash: 0,
    textureStyle: 'none',
    textureStrength: 0,
    accent: 100,
    sheen: 0,
    stroke: 0,
  },
};

export const GLASS_PRESET_ORDER = ['clear', 'standard', 'frosted', 'off'];

// 通透预设的 tint 直接取 45%：低于这个下限会被钳制，预设值必须与之一致。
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
  const input = glass || {};
  const source = { ...DEFAULT_GLASS, ...input };
  const tint = Math.round(clampNumber(source.tint, GLASS_LIMITS.tint, DEFAULT_GLASS.tint));
  // 旧配置没有 wash 字段：按旧公式从 tint 反推底纹强度，升级后观感不变。
  const hasWash = input.wash !== null && input.wash !== undefined && input.wash !== '';
  const legacyWash = Math.min(100, Math.max(0, Math.round((100 - tint) * 1.6)));
  return {
    enabled: Boolean(source.enabled),
    mode: source.mode === 'native' ? 'native' : 'simulated',
    nativeMaterial: GLASS_NATIVE_MATERIALS.includes(source.nativeMaterial)
      ? source.nativeMaterial
      : 'regular',
    dimOnBlur: Boolean(source.dimOnBlur),
    blur: Math.round(clampNumber(source.blur, GLASS_LIMITS.blur, DEFAULT_GLASS.blur)),
    tint,
    saturate: Math.round(clampNumber(source.saturate, GLASS_LIMITS.saturate, DEFAULT_GLASS.saturate)),
    noise: Math.round(clampNumber(source.noise, GLASS_LIMITS.noise, DEFAULT_GLASS.noise) * 2) / 2,
    wash: Math.round(clampNumber(hasWash ? source.wash : legacyWash, GLASS_LIMITS.wash, DEFAULT_GLASS.wash)),
    textureStyle: GLASS_TEXTURES.includes(source.textureStyle)
      ? source.textureStyle
      : DEFAULT_GLASS.textureStyle,
    textureStrength: Math.round(clampNumber(
      source.textureStrength,
      GLASS_LIMITS.textureStrength,
      DEFAULT_GLASS.textureStrength,
    )),
    accent: Math.round(clampNumber(source.accent, GLASS_LIMITS.accent, DEFAULT_GLASS.accent)),
    sheen: Math.round(clampNumber(source.sheen, GLASS_LIMITS.sheen, DEFAULT_GLASS.sheen)),
    stroke: Math.round(clampNumber(source.stroke, GLASS_LIMITS.stroke, DEFAULT_GLASS.stroke)),
  };
}

const GLASS_NUMERIC_FIELDS = [
  'blur',
  'tint',
  'saturate',
  'noise',
  'wash',
  'textureStrength',
  'accent',
  'sheen',
  'stroke',
];
// 滑杆吸到整数后，离预设只差 1 也仍视为该预设；差 1 就不亮会让人以为预设没生效。
const GLASS_MATCH_TOLERANCE = 1;

// 当前参数正好等于（或只差 1 个单位）某个预设时返回该预设 id，设置界面据此点亮胶囊。
export function matchGlassPreset(glass) {
  const current = clampGlass(glass);
  return GLASS_PRESET_ORDER.find((key) => {
    const preset = clampGlass({ ...current, ...GLASS_PRESETS[key] });
    if (preset.textureStyle !== current.textureStyle) return false;
    return GLASS_NUMERIC_FIELDS.every(
      field => Math.abs(preset[field] - current[field]) <= GLASS_MATCH_TOLERANCE,
    );
  }) || '';
}

export function applyGlass(glass, element = document.documentElement) {
  if (!element || !element.style) return clampGlass(glass);
  const value = clampGlass(glass);
  element.dataset.glass = value.enabled ? 'on' : 'off';
  element.dataset.glassMode = value.mode;
  element.dataset.glassTexture = value.enabled ? value.textureStyle : 'none';
  const style = element.style;
  // 关闭时把模糊与噪点归零，避免关掉开关还留着半透明残影。
  const blur = value.enabled ? value.blur : 0;
  const noise = value.enabled ? value.noise : 0;
  style.setProperty('--glass-blur', `${blur}px`);
  style.setProperty('--glass-tint', `${value.enabled ? value.tint : 100}%`);
  style.setProperty('--glass-saturate', `${value.enabled ? value.saturate : 100}%`);
  style.setProperty('--glass-noise-opacity', String(noise / 100));
  // 以下比例是 0–1 的数，CSS 直接拿去做透明度与滤镜强度。
  style.setProperty('--glass-wash', String((value.enabled ? value.wash : 0) / 100));
  style.setProperty('--glass-accent', String((value.enabled ? value.accent : 0) / 100));
  style.setProperty('--glass-sheen', String((value.enabled ? value.sheen : 0) / 100));
  style.setProperty('--glass-stroke-strength', `${value.enabled ? value.stroke : 0}%`);
  // 纹理颜色直接算好具体的 color-mix 百分比，避免在 color-mix 里再套 calc。
  const textureInk = Math.round((value.enabled ? value.textureStrength : 0) * 0.125 * 10) / 10;
  style.setProperty(
    '--material-ink',
    `color-mix(in srgb, var(--fg-1) ${textureInk}%, transparent)`,
  );
  return value;
}
