import type { HSVA } from '../../../internal/color';
import { describe, expect, it } from 'vitest';
import { nextTick, shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useColorField, useHsvaSetters } from '../index';

describe('useColorField & useHsvaSetters (logic)', () => {
  it('parses CSS color strings and HSVA objects, emits configured format, preserves hue across grey corners even under string v-model, and supports cancel() & reset()', async () => {
    const model = shallowRef<string>('#00ff00');
    let veto = false;

    const { result, stop } = runComposable(() =>
      useColorField({
        modelValue: model,
        defaultValue: '#ff0000',
        format: 'hex',
        onBeforeChange: (_val, details) => {
          if (veto)
            details.cancel();
        },
      }));

    // #00ff00 -> hue 120, s 1, v 1
    expect(result.hsva.value).toEqual({ h: 120, s: 1, v: 1, a: 1 });
    expect(result.rgb.value).toEqual({ r: 0, g: 255, b: 0 });
    expect(result.hex8.value).toBe('#00ff00ff');

    // Collapse saturation to 0 (#ffffff) then back to 1: hue 120 MUST survive string v-model round-trip!
    result.setSaturation(0);
    await nextTick();
    expect(model.value).toBe('#ffffff');
    expect(result.hsva.value.h).toBe(120);

    result.setSaturation(1);
    await nextTick();
    expect(model.value).toBe('#00ff00');
    expect(result.hsva.value.h).toBe(120);

    // Veto via onBeforeChange cancel()
    veto = true;
    expect(result.setColor('#3366ff')).toBe(false);
    expect(model.value).toBe('#00ff00');
    veto = false;

    // External controlled string update
    model.value = 'rgb(0, 0, 255)';
    await nextTick();
    expect(result.hsva.value.h).toBe(240);
    expect(result.hex.value).toBe('#0000ff');

    // Reset restores defaultValue (#ff0000)
    result.reset();
    expect(model.value).toBe('#ff0000');

    stop();
  });

  it('useHsvaSetters preserves last meaningful hue on standalone ref', () => {
    const hsva = shallowRef<HSVA>({ h: 275, s: 0.8, v: 0.9, a: 1 });
    const setters = useHsvaSetters(hsva);

    setters.setSaturationValue(0, 0);
    expect(hsva.value.h).toBe(275);
    setters.setSaturationValue(1, 1);
    expect(hsva.value.h).toBe(275);
  });
});
