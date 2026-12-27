import type { HSVA } from '../../../internal/color';
import { describe, expect, it } from 'vitest';
import { nextTick, shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { provideAppConfig } from '../../../utilities/config-provider';
import { useHueSlider } from '../index';

describe('useHueSlider (logic)', () => {
  it('manages standalone HSVA state, preserves s/v/a channels, clamps [0, 360], supports cancel(), reset(), and ConfigProvider dir', async () => {
    const controlled = shallowRef<HSVA>({ h: 100, s: 0.4, v: 0.6, a: 0.8 });
    let block = false;

    const { result, stop } = runComposable(
      () =>
        useHueSlider({
          modelValue: controlled,
          defaultValue: { h: 30, s: 0.4, v: 0.6, a: 0.8 },
          step: 5,
          largeStep: 10,
          onBeforeChange: (_val, details) => {
            if (block)
              details.cancel();
          },
        }),
      [{ install: app => provideAppConfig(app, { dir: 'rtl' }) }],
    );

    expect(result.dir.value).toBe('rtl');
    expect(result.flipped.value).toBe(true);
    expect(result.hue.value).toBe(100);

    // Step and preserve s, v, a
    result.stepBy(2);
    expect(controlled.value).toEqual({ h: 110, s: 0.4, v: 0.6, a: 0.8 });

    // Clamp to [0, 360]
    result.setHue(420);
    expect(result.hue.value).toBe(360);
    result.setHue(-25);
    expect(result.hue.value).toBe(0);

    // Veto via onBeforeChange cancel()
    block = true;
    expect(result.setHue(180)).toBe(false);
    expect(result.hue.value).toBe(0);
    block = false;

    // External controlled mutation
    controlled.value = { h: 210, s: 0.5, v: 0.9, a: 1 };
    await nextTick();
    expect(result.hue.value).toBe(210);
    expect(result.percent.value).toBeCloseTo((210 / 360) * 100, 4);

    // Reset restores initial seed
    result.reset();
    expect(result.hue.value).toBe(30);

    stop();
  });
});
