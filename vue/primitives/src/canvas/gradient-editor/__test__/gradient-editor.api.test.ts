import type { GradientStop } from '../index';
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { ColorFieldInput } from '../../../color/color-field';
import {
  GradientEditorAngle,
  GradientEditorColorEditor,
  GradientEditorRoot,
  GradientEditorStops,
  GradientEditorTrack,
} from '../index';

const cleanups: Array<() => void> = [];
afterEach(() => {
  while (cleanups.length)
    cleanups.pop()!();
  document.body.innerHTML = '';
});

describe('GradientEditorAngle & GradientEditorColorEditor (API)', () => {
  it('bridges AngleDial to gradient angle and ColorField to selected stop color', async () => {
    const stops = ref<GradientStop[]>([
      { id: 'a', position: 0, color: '#ff0000' },
      { id: 'b', position: 1, color: '#0000ff' },
    ]);
    const angle = ref(90);

    const Harness = defineComponent({
      setup: () => () =>
        h(
          GradientEditorRoot,
          {
            modelValue: stops.value,
            'onUpdate:modelValue': (v: GradientStop[]) => { stops.value = v; },
            angle: angle.value,
            'onUpdate:angle': (v: number) => { angle.value = v; },
            defaultSelectedId: 'a',
          },
          {
            default: () => [
              h(GradientEditorTrack, null, { default: () => h(GradientEditorStops) }),
              h(GradientEditorAngle),
              h(GradientEditorColorEditor, { format: 'hex' }, {
                default: () => h(ColorFieldInput, { 'aria-label': 'Stop color' }),
              }),
            ],
          },
        ),
    });

    const wrapper = mount(Harness, { attachTo: document.body });
    cleanups.push(() => wrapper.unmount());
    await nextTick();

    const dialThumb = document.querySelector<HTMLElement>('[aria-label="Gradient angle"]')!;
    dialThumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await nextTick();
    expect(angle.value).toBe(91);

    const input = document.querySelector<HTMLInputElement>('input[aria-label="Stop color"]')!;
    input.value = '#00ff00';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    input.dispatchEvent(new FocusEvent('blur'));
    await nextTick();
    expect(stops.value[0]!.color.toLowerCase()).toBe('#00ff00');
  });
});
