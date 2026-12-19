import test from 'node:test';
import assert from 'node:assert/strict';

import {
  applyGlass,
  clampGlass,
  DEFAULT_GLASS,
  GLASS_LIMITS,
  GLASS_PRESETS,
  matchGlassPreset,
} from '../../modules/glass.js';

function fakeRoot() {
  const properties = new Map();
  return {
    dataset: {},
    style: {
      setProperty(name, value) {
        properties.set(name, value);
      },
    },
    properties,
  };
}

test('clampGlass 把底色浓度钳在下限之上，保证正文对比度', () => {
  const clamped = clampGlass({ ...DEFAULT_GLASS, tint: 10 });
  assert.equal(clamped.tint, GLASS_LIMITS.tint.min);
  assert.equal(clampGlass({ ...DEFAULT_GLASS, tint: 10 }).tint, 45);
});

test('clampGlass 把越界的模糊、饱和度、噪点收回区间', () => {
  const clamped = clampGlass({ blur: 200, saturate: 10, noise: 99 });
  assert.equal(clamped.blur, GLASS_LIMITS.blur.max);
  assert.equal(clamped.saturate, GLASS_LIMITS.saturate.min);
  assert.equal(clamped.noise, GLASS_LIMITS.noise.max);
});

test('clampGlass 新增的浓度/纹理/主色/高光/描边按区间钳制', () => {
  const clamped = clampGlass({
    wash: 200,
    textureStrength: -10,
    accent: 150,
    sheen: 90,
    stroke: 60,
    textureStyle: 'dots',
    mode: 'native',
    nativeMaterial: 'thick',
  });
  assert.equal(clamped.wash, GLASS_LIMITS.wash.max);
  assert.equal(clamped.textureStrength, GLASS_LIMITS.textureStrength.min);
  assert.equal(clamped.accent, GLASS_LIMITS.accent.max);
  assert.equal(clamped.sheen, GLASS_LIMITS.sheen.max);
  assert.equal(clamped.stroke, GLASS_LIMITS.stroke.max);
  assert.equal(clamped.textureStyle, 'dots');
  assert.equal(clamped.mode, 'native');
  assert.equal(clamped.nativeMaterial, 'thick');
});

test('clampGlass 非法纹理样式回退斜纹', () => {
  assert.equal(clampGlass({ textureStyle: 'waves' }).textureStyle, 'stripe');
});

test('clampGlass 旧配置没有 wash 时按 tint 反推，升级后观感不变', () => {
  assert.equal(clampGlass({ tint: 86 }).wash, 22);
  assert.equal(clampGlass({ tint: 62 }).wash, 61);
  assert.equal(clampGlass({ tint: 62, wash: 90 }).wash, 90);
});

test('clampGlass 遇到非法值回落默认值', () => {
  const clamped = clampGlass({ blur: 'big', tint: null, mode: 'weird' });
  assert.equal(clamped.blur, DEFAULT_GLASS.blur);
  assert.equal(clamped.tint, DEFAULT_GLASS.tint);
  assert.equal(clamped.mode, 'simulated');
});

test('matchGlassPreset 能识别标准预设，改一个参数就不再命中', () => {
  assert.equal(matchGlassPreset(GLASS_PRESETS.standard), 'standard');
  assert.equal(matchGlassPreset({ ...GLASS_PRESETS.standard, blur: 31 }), '');
});

test('matchGlassPreset 容差 1 仍点亮预设', () => {
  assert.equal(matchGlassPreset({ ...GLASS_PRESETS.frosted, blur: 37 }), 'frosted');
  assert.equal(matchGlassPreset({ ...GLASS_PRESETS.frosted, textureStyle: 'stripe' }), '');
});

test('applyGlass 写入 CSS 变量并按开关归零', () => {
  const root = fakeRoot();
  applyGlass({ ...GLASS_PRESETS.standard }, root);
  assert.equal(root.dataset.glass, 'on');
  assert.equal(root.dataset.glassMode, 'simulated');
  assert.equal(root.dataset.glassTexture, 'stripe');
  assert.equal(root.properties.get('--glass-blur'), '24px');
  assert.equal(root.properties.get('--glass-tint'), '62%');
  assert.equal(root.properties.get('--glass-wash'), '0.6');
  assert.equal(root.properties.get('--glass-accent'), '1');
  assert.equal(root.properties.get('--glass-sheen'), '0.5');
  assert.equal(root.properties.get('--glass-stroke-strength'), '12%');
  assert.equal(
    root.properties.get('--material-ink'),
    'color-mix(in srgb, var(--fg-1) 5%, transparent)',
  );

  applyGlass({ ...GLASS_PRESETS.standard, enabled: false }, root);
  assert.equal(root.dataset.glass, 'off');
  assert.equal(root.dataset.glassTexture, 'none');
  assert.equal(root.properties.get('--glass-blur'), '0px');
  assert.equal(root.properties.get('--glass-tint'), '100%');
  assert.equal(root.properties.get('--glass-wash'), '0');
  assert.equal(
    root.properties.get('--material-ink'),
    'color-mix(in srgb, var(--fg-1) 0%, transparent)',
  );
});