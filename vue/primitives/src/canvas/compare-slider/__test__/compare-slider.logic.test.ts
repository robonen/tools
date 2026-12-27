import { describe, expect, it } from 'vitest';
import { nextTick, shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { provideAppConfig } from '../../../utilities/config-provider';
import { useCompareSlider, useCompareSliderAfter } from '../index';

describe('useCompareSlider (logic)', () => {
  it('clamps position [0, 100], computes flip and clipPath, supports cancel(), reset(), and ConfigProvider dir', async () => {
    const controlled = shallowRef<number | undefined>(30);
    let block = false;

    const { result, stop } = runComposable(
      () => {
        const slider = useCompareSlider({
          position: controlled,
          defaultPosition: 50,
          onBeforeChange: (_pos, details) => {
            if (block)
              details.cancel();
          },
        });
        const after = useCompareSliderAfter({ slider });
        return { slider, after };
      },
      [{ install: app => provideAppConfig(app, { dir: 'rtl' }) }],
    );

    expect(result.slider.direction.value).toBe('rtl');
    expect(result.slider.flip.value).toBe(true);
    expect(result.slider.position.value).toBe(30);
    expect(result.after.clipPath.value).toBe('inset(0% 0% 0% 70%)');

    result.slider.stepBy(15);
    expect(controlled.value).toBe(45);

    result.slider.setPosition(150);
    expect(result.slider.position.value).toBe(100);
    result.slider.setPosition(-20);
    expect(result.slider.position.value).toBe(0);

    block = true;
    expect(result.slider.setPosition(60)).toBe(false);
    expect(result.slider.position.value).toBe(0);
    block = false;

    controlled.value = 80;
    await nextTick();
    expect(result.slider.position.value).toBe(80);

    result.slider.reset();
    expect(result.slider.position.value).toBe(50);

    stop();
  });
});
