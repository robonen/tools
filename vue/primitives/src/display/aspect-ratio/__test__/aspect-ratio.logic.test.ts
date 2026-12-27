import { describe, expect, it } from 'vitest';
import { shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useAspectRatio } from '../composables/useAspectRatio';

describe('useAspectRatio (logic)', () => {
  it('defaults to 1:1 (100%) and derives wrapper padding-bottom reactively', () => {
    const ratio = shallowRef<number | undefined>();
    const { result, stop } = runComposable(() => useAspectRatio({ ratio }));

    expect(result.ratio.value).toBe(1);
    expect(result.aspect.value).toBe(100);
    expect(result.parts.wrapper.value.style).toEqual({
      position: 'relative',
      width: '100%',
      paddingBottom: '100%',
    });
    expect(result.parts.content.value['data-aspect-ratio']).toBe('true');
    expect(result.parts.content.value.style).toEqual({
      position: 'absolute',
      inset: 0,
    });

    ratio.value = 16 / 9;
    expect(result.ratio.value).toBeCloseTo(16 / 9);
    expect(result.aspect.value).toBeCloseTo(56.25);
    expect((result.parts.wrapper.value.style as Record<string, unknown>)['paddingBottom']).toBe('56.25%');

    ratio.value = 1 / 4;
    expect((result.parts.wrapper.value.style as Record<string, unknown>)['paddingBottom']).toBe('400%');

    ratio.value = 100;
    expect((result.parts.wrapper.value.style as Record<string, unknown>)['paddingBottom']).toBe('1%');

    stop();
  });

  it('falls back to 1:1 when ratio is zero, negative, or NaN', () => {
    const ratio = shallowRef<number>(0);
    const { result, stop } = runComposable(() => useAspectRatio({ ratio }));

    expect(result.ratio.value).toBe(1);
    expect(result.aspect.value).toBe(100);

    ratio.value = -2;
    expect(result.ratio.value).toBe(1);

    ratio.value = Number.NaN;
    expect(result.ratio.value).toBe(1);

    ratio.value = Number.POSITIVE_INFINITY;
    expect(result.ratio.value).toBe(1);

    stop();
  });
});
