import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, shallowRef } from 'vue';
import { axeViolations, mountFixture, unmountAll } from '../../../../test/kit';
import { ProgressIndicator, ProgressRoot } from '../index';

describe('Progress (VDOM component API)', () => {
  afterEach(unmountAll);

  it('supports custom getValueLabel / getValueText, function accessibleLabel, reactive max, and overshoot clamping', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const value = shallowRef<number | null>(15);
    const max = shallowRef(30);

    const Host = defineComponent({
      setup() {
        return () =>
          h(
            ProgressRoot,
            {
              modelValue: value.value,
              max: max.value,
              accessibleLabel: (v, m) => `Step ${v ?? 0} of ${m}`,
              getValueText: (v, m) => (v === null ? undefined : `${v}/${m} files`),
            },
            { default: () => h(ProgressIndicator) },
          );
      },
    });

    const { el } = await mountFixture(Host);
    const bar = el.querySelector<HTMLElement>('[role="progressbar"]')!;

    expect(bar.getAttribute('aria-label')).toBe('Step 15 of 30');
    expect(bar.getAttribute('aria-valuetext')).toBe('15/30 files');
    expect(await axeViolations(el)).toEqual([]);

    max.value = 60;
    await nextTick();
    expect(bar.getAttribute('aria-valuemax')).toBe('60');
    expect(bar.getAttribute('aria-valuetext')).toBe('15/60 files');

    // Overshoot clamps to max and reports complete
    value.value = 120;
    await nextTick();
    expect(bar.getAttribute('aria-valuenow')).toBe('60');
    expect(bar.getAttribute('data-state')).toBe('complete');

    errorSpy.mockRestore();
  });
});
