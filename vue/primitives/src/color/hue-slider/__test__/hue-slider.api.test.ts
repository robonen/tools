import type { HSVA } from '../../../internal/color';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { mountFixture, unmountAll } from '../../../../test/kit/mount';
import { HueSliderRoot, HueSliderThumb } from '../index';

describe('hue-slider API contracts', () => {
  afterEach(() => unmountAll());

  it('supports custom valueText, explicit aria-label, readonly mode, and valueCommit emit', async () => {
    const committed = vi.fn();
    const model = ref<HSVA>({ h: 180, s: 1, v: 1, a: 1 });
    const isReadonly = ref(false);

    const Harness = defineComponent({
      setup() {
        return () =>
          h(HueSliderRoot, {
            modelValue: model.value,
            'onUpdate:modelValue': (v: HSVA) => { model.value = v; },
            onValueCommit: committed,
            readonly: isReadonly.value,
            valueText: (hVal: number) => `Hue ${Math.round(hVal)} degrees`,
          }, {
            default: () => h(HueSliderThumb, { 'aria-label': 'Primary hue' }),
          });
      },
    });

    const { el } = await mountFixture(Harness);
    const thumb = el.querySelector<HTMLElement>('[role="slider"]')!;
    expect(thumb.getAttribute('aria-label')).toBe('Primary hue');
    expect(thumb.getAttribute('aria-valuetext')).toBe('Hue 180 degrees');

    thumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    await nextTick();
    expect(model.value.h).toBe(181);
    expect(committed).toHaveBeenCalledTimes(1);

    // Readonly blocks further edits while keeping thumb focusable
    isReadonly.value = true;
    await nextTick();
    expect(thumb.getAttribute('aria-readonly')).toBe('true');
    thumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    await nextTick();
    expect(model.value.h).toBe(181);
    expect(committed).toHaveBeenCalledTimes(1);
  });
});
