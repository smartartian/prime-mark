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

test('applyGlass 写入 CSS 变量并按开关归零', () => {
  const root = fakeRoot();
  applyGlass({ ...GLASS_PRESETS.standard }, root);
  assert.equal(root.dataset.glass, 'on');
  assert.equal(root.properties.get('--glass-blur'), '24px');
  assert.equal(root.properties.get('--glass-tint'), '62%');

  applyGlass({ ...GLASS_PRESETS.standard, enabled: false }, root);
  assert.equal(root.dataset.glass, 'off');
  assert.equal(root.properties.get('--glass-blur'), '0px');
  assert.equal(root.properties.get('--glass-tint'), '100%');
});