import type { HSVA } from '../../../internal/color';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { mountFixture, unmountAll } from '../../../../test/kit/mount';
import { AlphaSliderRoot, AlphaSliderThumb } from '../index';

describe('alpha-slider API contracts', () => {
  afterEach(() => unmountAll());

  it('supports custom valueText, explicit aria-label, readonly mode, and valueCommit emit', async () => {
    const committed = vi.fn();
    const model = ref<HSVA>({ h: 120, s: 1, v: 1, a: 0.4 });
    const isReadonly = ref(false);

    const Harness = defineComponent({
      setup() {
        return () =>
          h(AlphaSliderRoot, {
            modelValue: model.value,
            'onUpdate:modelValue': (v: HSVA) => { model.value = v; },
            onValueCommit: committed,
            step: 0.1,
            readonly: isReadonly.value,
            valueText: (a: number) => `Opacity ${Math.round(a * 100)} percent`,
          }, {
            default: () => h(AlphaSliderThumb, { 'aria-label': 'Layer opacity' }),
          });
      },
    });

    const { el } = await mountFixture(Harness);
    const thumb = el.querySelector<HTMLElement>('[role="slider"]')!;
    expect(thumb.getAttribute('aria-label')).toBe('Layer opacity');
    expect(thumb.getAttribute('aria-valuetext')).toBe('Opacity 40 percent');

    thumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    await nextTick();
    expect(model.value.a).toBe(0.5);
    expect(committed).toHaveBeenCalledTimes(1);

    isReadonly.value = true;
    await nextTick();
    expect(thumb.getAttribute('aria-readonly')).toBe('true');
    thumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    await nextTick();
    expect(model.value.a).toBe(0.5);
    expect(committed).toHaveBeenCalledTimes(1);
  });
});
