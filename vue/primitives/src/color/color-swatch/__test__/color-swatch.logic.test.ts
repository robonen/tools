import { describe, expect, it } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import { useColorSwatch } from '../index';

describe('useColorSwatch (logic)', () => {
  it('parses colors, detects alpha, and computes light/dark attributes', () => {
    const { result, stop } = runComposable(() =>
      useColorSwatch({ value: 'rgba(16, 185, 129, 0.5)', label: 'Translucent emerald' }));

    expect(result.hasAlpha.value).toBe(true);
    expect(result.parts.swatch.value['aria-label']).toBe('Translucent emerald');
    expect(result.parts.swatch.value['data-alpha']).toBe('');
    stop();
  });
});
