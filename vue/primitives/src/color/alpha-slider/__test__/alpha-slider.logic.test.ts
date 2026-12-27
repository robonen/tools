import type { HSVA } from '../../../internal/color';
import { describe, expect, it } from 'vitest';
import { nextTick, shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { provideAppConfig } from '../../../utilities/config-provider';
import { useAlphaSlider } from '../index';

describe('useAlphaSlider (logic)', () => {
  it('manages standalone HSVA alpha without floating-point drift, preserves h/s/v, clamps [0, 1], supports cancel(), reset(), and ConfigProvider dir', async () => {
    const controlled = shallowRef<HSVA>({ h: 100, s: 0.4, v: 0.6, a: 0.5 });
    let block = false;

    const { result, stop } = runComposable(
      () =>
        useAlphaSlider({
          modelValue: controlled,
          defaultValue: { h: 100, s: 0.4, v: 0.6, a: 0.2 },
          step: 0.1,
          largeStep: 2,
          onBeforeChange: (_val, details) => {
            if (block)
              details.cancel();
          },
        }),
      [{ install: app => provideAppConfig(app, { dir: 'rtl' }) }],
    );

    expect(result.dir.value).toBe('rtl');
    expect(result.flipped.value).toBe(true);
    expect(result.alpha.value).toBe(0.5);

    // Step without floating-point drift (0.5 + 0.1 === 0.6)
    result.stepBy(1);
    expect(controlled.value).toEqual({ h: 100, s: 0.4, v: 0.6, a: 0.6 });

    // Clamp [0, 1]
    result.setAlpha(1.5);
    expect(result.alpha.value).toBe(1);
    result.setAlpha(-0.4);
    expect(result.alpha.value).toBe(0);

    // Veto via cancel()
    block = true;
    expect(result.setAlpha(0.75)).toBe(false);
    expect(result.alpha.value).toBe(0);
    block = false;

    // External update
    controlled.value = { h: 200, s: 0.8, v: 0.9, a: 0.35 };
    await nextTick();
    expect(result.alpha.value).toBe(0.35);
    expect(result.percent.value).toBe(35);

    // Reset restores initial seed
    result.reset();
    expect(result.alpha.value).toBe(0.2);

    stop();
  });
});
