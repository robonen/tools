import type { HSVA } from '../../../internal/color';
import { describe, expect, it } from 'vitest';
import { nextTick, shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { provideAppConfig } from '../../../utilities/config-provider';
import { useColorArea } from '../index';

describe('useColorArea (logic)', () => {
  it('updates saturation & brightness, preserves hue across s=0 and v=0 grey corners, clamps [0, 1], supports cancel(), reset(), and ConfigProvider dir', async () => {
    const controlled = shallowRef<HSVA>({ h: 215, s: 0.5, v: 0.7, a: 0.9 });
    let block = false;

    const { result, stop } = runComposable(
      () =>
        useColorArea({
          modelValue: controlled,
          defaultValue: { h: 215, s: 0.5, v: 0.7, a: 0.9 },
          onBeforeChange: (_val, details) => {
            if (block)
              details.cancel();
          },
        }),
      [{ install: app => provideAppConfig(app, { dir: 'rtl' }) }],
    );

    expect(result.dir.value).toBe('rtl');
    expect(result.hue.value).toBe(215);

    // Collapse to grey (s = 0, v = 0) and restore: hue 215 must survive!
    result.setSaturationValue(0, 0);
    expect(controlled.value).toEqual({ h: 215, s: 0, v: 0, a: 0.9 });
    result.setSaturationValue(0.8, 0.9);
    expect(controlled.value).toEqual({ h: 215, s: 0.8, v: 0.9, a: 0.9 });

    // Clamp out-of-range inputs
    result.setSaturation(1.4);
    result.setValue(-0.3);
    expect(controlled.value).toEqual({ h: 215, s: 1, v: 0, a: 0.9 });

    // Veto via cancel()
    block = true;
    expect(result.setSaturationValue(0.3, 0.3)).toBe(false);
    expect(result.saturation.value).toBe(1);
    block = false;

    // External update
    controlled.value = { h: 40, s: 0.25, v: 0.5, a: 1 };
    await nextTick();
    expect(result.hue.value).toBe(40);
    expect(result.saturation.value).toBe(0.25);

    // Reset restores initial defaultValue
    result.reset();
    expect(controlled.value).toEqual({ h: 215, s: 0.5, v: 0.7, a: 0.9 });

    stop();
  });
});
