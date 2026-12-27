import { describe, expect, it } from 'vitest';
import { ref } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useLabel } from '../composables/useLabel';

describe('useLabel (logic)', () => {
  it('follows for; prevents only a repeated, not yet prevented mousedown', () => {
    const target = ref<string>();
    const { result, stop } = runComposable(() => useLabel({ for: target }));
    const root = result.parts.root;
    expect(root.value.for).toBeUndefined();
    target.value = 'name';
    expect(root.value.for).toBe('name');

    const down = (detail: number, prevented = false) => {
      let calls = 0;
      (root.value.onMousedown as (event: MouseEvent) => void)({ detail, defaultPrevented: prevented, preventDefault: () => calls++ } as unknown as MouseEvent);
      return calls;
    };
    expect(down(1)).toBe(0);
    expect(down(2)).toBe(1);
    expect(down(3, true)).toBe(0);
    stop();
  });
});
