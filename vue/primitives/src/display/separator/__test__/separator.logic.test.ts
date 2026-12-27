import type { SeparatorOrientation } from '../composables/useSeparator';
import { describe, expect, it } from 'vitest';
import { shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useSeparator } from '../composables/useSeparator';

describe('useSeparator (logic)', () => {
  it('defaults to horizontal role="separator", emits aria-orientation only when vertical and non-decorative, and normalizes invalid tokens', () => {
    const orientation = shallowRef<SeparatorOrientation | undefined>();
    const decorative = shallowRef<boolean>(false);

    const { result, stop } = runComposable(() => useSeparator({ orientation, decorative }));

    expect(result.orientation.value).toBe('horizontal');
    expect(result.parts.root.value.role).toBe('separator');
    expect(result.parts.root.value['aria-orientation']).toBeUndefined();
    expect(result.parts.root.value['data-orientation']).toBe('horizontal');

    orientation.value = 'vertical';
    expect(result.parts.root.value['aria-orientation']).toBe('vertical');
    expect(result.parts.root.value['data-orientation']).toBe('vertical');

    decorative.value = true;
    expect(result.parts.root.value.role).toBe('none');
    expect(result.parts.root.value['aria-orientation']).toBeUndefined();
    expect(result.parts.root.value['data-orientation']).toBe('vertical');

    // Unexpected runtime string normalizes back to horizontal
    orientation.value = 'diagonal' as never;
    decorative.value = false;
    expect(result.orientation.value).toBe('horizontal');
    expect(result.parts.root.value['data-orientation']).toBe('horizontal');
    expect(result.parts.root.value['aria-orientation']).toBeUndefined();

    stop();
  });
});
