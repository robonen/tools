import { describe, expect, it, vi } from 'vitest';
import { effectScope, ref } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useSlider } from '../composables/useSlider';
import { useSliderThumb } from '../composables/useSliderThumb';

/** A slider with `count` thumbs, each in its own scope like a component. */
function setup(options: Parameters<typeof useSlider>[0], count = 1) {
  return runComposable(() => {
    const slider = useSlider(options);
    const scopes = Array.from({ length: count }, () => effectScope());
    const thumbs = scopes.map(scope => scope.run(() => useSliderThumb({ slider }))!);
    return { slider, thumbs, scopes };
  });
}

describe('useSlider (logic)', () => {
  it('starts at min, or at its default (a number or an array)', () => {
    const empty = setup({ min: 10 });
    expect(empty.result.slider.values.value).toEqual([10]);
    empty.stop();

    const single = setup({ defaultValue: 30 });
    expect(single.result.thumbs[0]!.value.value).toBe(30);
    expect(single.result.thumbs[0]!.percent.value).toBe(30);
    single.stop();
  });

  it('snaps to the step from min, without float noise, and clamps to the bounds', () => {
    const { result: { slider }, stop } = setup({ min: 0, max: 1, step: 0.1, defaultValue: [0] });
    slider.setThumbValue(0, 0.29);
    expect(slider.values.value).toEqual([0.3]);
    slider.setThumbValue(0, 5);
    expect(slider.values.value).toEqual([1]);
    stop();
  });

  it('keeps range thumbs in order and minStepsBetweenThumbs apart', () => {
    const onChange = vi.fn();
    const { result: { slider, thumbs }, stop } = setup({ defaultValue: [20, 80], minStepsBetweenThumbs: 5, onChange }, 2);
    expect(thumbs.map(thumb => thumb.index.value)).toEqual([0, 1]);
    expect(slider.setThumbValue(0, 90)).toBe(true);
    expect(slider.values.value).toEqual([75, 80]);
    expect(slider.setThumbValue(0, 99)).toBe(false);
    expect(onChange).toHaveBeenCalledTimes(1);
    stop();
  });

  it('sets every value at once: snapped and sorted, refused when too close', () => {
    const { result: { slider }, stop } = setup({ defaultValue: [20, 80], minStepsBetweenThumbs: 10 });
    expect(slider.setValues([90.4, 10.2])).toBe(true);
    expect(slider.values.value).toEqual([10, 90]);
    expect(slider.setValues([50, 55])).toBe(false);
    expect(slider.values.value).toEqual([10, 90]);
    stop();
  });

  it('steps a thumb by steps', () => {
    const { result: { slider }, stop } = setup({ defaultValue: [40], step: 5 });
    slider.stepThumb(0, 2);
    expect(slider.values.value).toEqual([50]);
    slider.stepThumb(0, -20);
    expect(slider.values.value).toEqual([0]);
    stop();
  });

  it('follows and writes back a controlling ref; null leaves it uncontrolled', () => {
    const model = ref<number[] | null>(null);
    const { result: { slider }, stop } = setup({ modelValue: model, defaultValue: [5] });
    expect(slider.values.value).toEqual([5]);
    model.value = [60];
    expect(slider.values.value).toEqual([60]);
    slider.setThumbValue(0, 61);
    expect(model.value).toEqual([61]);
    stop();
  });

  it('pulls values back in when the bounds shrink', async () => {
    const max = ref(100);
    const { result: { slider }, stop } = setup({ max, defaultValue: [20, 80] }, 2);
    max.value = 50;
    await Promise.resolve();
    expect(slider.values.value).toEqual([20, 50]);
    stop();
  });

  it('refuses changes while disabled, and resets to its default', () => {
    const disabled = ref(true);
    const { result: { slider }, stop } = setup({ disabled, defaultValue: [40] });
    expect(slider.setThumbValue(0, 10)).toBe(false);
    disabled.value = false;
    slider.setThumbValue(0, 10);
    slider.reset();
    expect(slider.values.value).toEqual([40]);
    stop();
  });

  it('a thumb that goes away gives its index to the next one', () => {
    const { result: { thumbs, scopes }, stop } = setup({ defaultValue: [10, 20, 30] }, 3);
    scopes[0]!.stop();
    expect(thumbs[1]!.index.value).toBe(0);
    expect(thumbs[1]!.value.value).toBe(10);
    stop();
  });

  it('a thumb submits under name, or name[] in a range', () => {
    const name = ref<string>();
    const { result: { thumbs }, stop } = setup({ name, defaultValue: [1, 2] }, 2);
    expect(thumbs[0]!.hasInput.value).toBe(false);
    name.value = 'price';
    expect(thumbs[0]!.hasInput.value).toBe(true);
    expect(thumbs[0]!.parts.input.value.name).toBe('price[]');
    stop();
  });
});
