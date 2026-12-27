import type { HSVA } from '../../../internal/color';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { mountFixture, unmountAll } from '../../../../test/kit/mount';
import { HueSliderRoot, HueSliderThumb } from '../../hue-slider';
import {
  ColorFieldHiddenInput,
  ColorFieldInput,
  ColorFieldRoot,
} from '../index';

describe('color-field API contracts', () => {
  afterEach(() => unmountAll());

  it('serializes updates in configured rgb / hsva formats and wires ColorFieldHiddenInput', async () => {
    const rgbModel = ref<string | HSVA | undefined>(undefined);
    const hsvaModel = ref<string | HSVA | undefined>(undefined);

    const Harness = defineComponent({
      setup() {
        return () =>
          h('form', {}, [
            h(ColorFieldRoot, {
              modelValue: rgbModel.value,
              defaultValue: '#00ff00',
              format: 'rgb',
              'onUpdate:modelValue': (v: string | HSVA) => { rgbModel.value = v; },
            }, {
              default: () => [
                h(ColorFieldInput, { 'aria-label': 'RGB color' }),
                h(ColorFieldHiddenInput, { name: 'customHidden', required: true }),
                h(HueSliderRoot, { step: 60 }, { default: () => h(HueSliderThumb, { class: 'rgb-hue' }) }),
              ],
            }),
            h(ColorFieldRoot, {
              modelValue: hsvaModel.value,
              defaultValue: { h: 10, s: 0.5, v: 0.8, a: 0.6 },
              format: 'hsva',
              'onUpdate:modelValue': (v: string | HSVA) => { hsvaModel.value = v; },
            }, {
              default: () =>
                h(HueSliderRoot, { step: 20 }, { default: () => h(HueSliderThumb, { class: 'hsva-hue' }) }),
            }),
          ]);
      },
    });

    const { el } = await mountFixture(Harness);
    const hidden = el.querySelector<HTMLInputElement>('input[name="customHidden"]')!;
    expect(hidden).not.toBeNull();
    expect(hidden.value.toLowerCase()).toBe('#00ff00ff');
    expect(hidden.required).toBe(true);

    // Step hue 120 -> 180 (cyan -> rgb(0, 255, 255))
    el.querySelector<HTMLElement>('.rgb-hue')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    await nextTick();
    expect(rgbModel.value).toBe('rgb(0, 255, 255)');
    expect(hidden.value.toLowerCase()).toBe('#00ffffff');

    // Step hsva format hue 10 -> 30
    el.querySelector<HTMLElement>('.hsva-hue')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    await nextTick();
    expect(hsvaModel.value).toEqual({ h: 30, s: 0.5, v: 0.8, a: 0.6 });
  });
});
