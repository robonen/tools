import type { LevelsValue } from '../index';
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { LevelsHandleValue, LevelsRoot } from '../index';

const cleanups: Array<() => void> = [];
afterEach(() => {
  while (cleanups.length)
    cleanups.pop()!();
  document.body.innerHTML = '';
});

describe('LevelsHandleValue (API)', () => {
  it('composes NumberField bound to the handle and clamps typed input strictly below neighbour', async () => {
    const model = ref<LevelsValue>({
      black: 50,
      gamma: 1,
      white: 200,
      outputBlack: 0,
      outputWhite: 255,
    });

    const Harness = defineComponent({
      setup: () => () =>
        h(
          LevelsRoot,
          {
            modelValue: model.value,
            'onUpdate:modelValue': (v: LevelsValue) => {
              model.value = v;
            },
          },
          {
            default: () => [
              h(LevelsHandleValue, { kind: 'black' }),
              h(LevelsHandleValue, { kind: 'gamma' }),
            ],
          },
        ),
    });

    const wrapper = mount(Harness, { attachTo: document.body });
    cleanups.push(() => wrapper.unmount());
    await nextTick();

    const inputs = document.querySelectorAll<HTMLInputElement>('input[role="spinbutton"]');
    expect(inputs).toHaveLength(2);
    const blackInput = inputs[0]!;
    const gammaInput = inputs[1]!;

    expect(blackInput.value).toBe('50');
    expect(blackInput.getAttribute('aria-valuemax')).toBe('199');
    expect(gammaInput.getAttribute('aria-valuemin')).toBe('0.1');
    expect(gammaInput.getAttribute('aria-valuemax')).toBe('9.99');

    blackInput.value = '240';
    blackInput.dispatchEvent(new Event('input', { bubbles: true }));
    blackInput.dispatchEvent(new Event('change', { bubbles: true }));
    blackInput.dispatchEvent(new FocusEvent('blur'));
    await nextTick();

    expect(model.value.black).toBeLessThanOrEqual(199);
    expect(model.value.black).toBeLessThan(model.value.white);
  });
});
