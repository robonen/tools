import type { HSVA } from '../../../internal/color';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { mountFixture, unmountAll } from '../../../../test/kit/mount';
import { ColorAreaRoot, ColorAreaThumb } from '../index';

describe('color-area API contracts', () => {
  afterEach(() => unmountAll());

  it('supports thumb-level valueText override, explicit aria-valuetext passthrough, readonly mode, and valueCommit', async () => {
    const committed = vi.fn();
    const model = ref<HSVA>({ h: 30, s: 0.5, v: 0.5, a: 1 });
    const isReadonly = ref(false);

    const Harness = defineComponent({
      setup() {
        return () =>
          h(ColorAreaRoot, {
            modelValue: model.value,
            'onUpdate:modelValue': (v: HSVA) => { model.value = v; },
            onValueCommit: committed,
            step: 0.1,
            readonly: isReadonly.value,
          }, {
            default: () =>
              h(ColorAreaThumb, {
                valueText: (s: number, v: number) => `S${Math.round(s * 100)}/V${Math.round(v * 100)}`,
              }),
          });
      },
    });

    const { el } = await mountFixture(Harness);
    const thumb = el.querySelector<HTMLElement>('[role="slider"]')!;
    expect(thumb.getAttribute('aria-valuetext')).toBe('S50/V50');

    thumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }));
    await nextTick();
    expect(model.value.v).toBe(0.6);
    expect(thumb.getAttribute('aria-valuetext')).toBe('S50/V60');
    expect(committed).toHaveBeenCalledTimes(1);

    isReadonly.value = true;
    await nextTick();
    expect(thumb.getAttribute('aria-readonly')).toBe('true');
    thumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }));
    await nextTick();
    expect(model.value.v).toBe(0.6);
    expect(committed).toHaveBeenCalledTimes(1);
  });
});
