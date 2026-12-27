import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { SliderRange, SliderRoot, SliderThumb, SliderTrack } from '..';
import { provideConfig } from '../../../utilities/config-provider';

// VDOM-only API details. Behavior shared by every usage and both renderers is in slider.spec.ts.

const ConfigProvider = defineComponent({
  props: { dir: { type: String, default: undefined } },
  setup(props, { slots }) {
    provideConfig({ dir: () => props.dir as 'ltr' | 'rtl' | undefined });
    return () => slots.default?.();
  },
});

const mounted: Array<{ unmount: () => void }> = [];
afterEach(() => {
  mounted.splice(0).forEach(w => w.unmount());
  document.body.innerHTML = '';
});

const press = (el: Element, key: string) =>
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
const thumbs = () => [...document.querySelectorAll<HTMLElement>('[role="slider"]')];
const pointer = (el: Element, type: string, init: PointerEventInit = {}) =>
  el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, pointerId: 1, ...init }));

function mountSlider(props: Record<string, unknown> = {}, thumbAttrs: Array<Record<string, unknown>> = [{}], options: { wrap?: (node: ReturnType<typeof h>) => ReturnType<typeof h> } = {}) {
  const model = ref<number[]>((props.modelValue as number[] | undefined) ?? [40]);
  const commits: number[][] = [];
  const Harness = defineComponent({
    setup: () => () => {
      const slider = h(SliderRoot, {
        ...props,
        modelValue: model.value,
        'onUpdate:modelValue': (v: number[]) => { model.value = v; },
        onValueCommit: (v: number[]) => commits.push(v),
      }, {
        default: () => h(SliderTrack, { class: 'track', style: 'position: relative; display: block; width: 200px; height: 8px' }, {
          default: () => [h(SliderRange), ...thumbAttrs.map((attrs, i) => h(SliderThumb, { key: i, style: 'position: absolute; display: block; width: 20px; height: 20px', ...attrs }))],
        }),
      });
      return options.wrap ? options.wrap(slider) : slider;
    },
  });
  const wrapper = mount(Harness, { attachTo: document.body });
  mounted.push(wrapper);
  return { wrapper, model, commits };
}

describe('slider: direction', () => {
  it('inherits rtl from the config: grows from the right, where ArrowRight decreases', async () => {
    const { model } = mountSlider({}, [{ 'aria-label': 'V' }], { wrap: node => h(ConfigProvider, { dir: 'rtl' }, { default: () => node }) });
    await nextTick();
    expect(thumbs()[0]!.style.right).toBe('40%');
    press(thumbs()[0]!, 'ArrowRight');
    await nextTick();
    expect(model.value).toEqual([39]);
  });
});

describe('slider: names and value text', () => {
  it('formats aria-valuetext with the thumb index; an explicit attribute wins', async () => {
    mountSlider({ modelValue: [20, 80], valueText: (v: number, i: number) => `${i}:${v}` }, [{}, { 'aria-valuetext': 'top' }]);
    await nextTick();
    expect(thumbs().map(thumb => thumb.getAttribute('aria-valuetext'))).toEqual(['0:20', 'top']);
  });

  it('aria-labelledby replaces the default name; three thumbs are "Value n of 3"', async () => {
    mountSlider({ modelValue: [10, 20, 30] }, [{ 'aria-labelledby': 'x' }, {}, {}]);
    await nextTick();
    expect(thumbs().map(thumb => thumb.getAttribute('aria-label'))).toEqual([null, 'Value 2 of 3', 'Value 3 of 3']);
  });
});

describe('slider: thumbAlignment', () => {
  it('contain keeps the thumb inside the track at the ends', async () => {
    mountSlider({ modelValue: [0], thumbAlignment: 'contain' });
    await new Promise(resolve => requestAnimationFrame(resolve));
    await nextTick();
    expect(thumbs()[0]!.style.left).toBe('calc(0% + 10px)');
  });
});

describe('slider: pointer', () => {
  it('a press on a thumb grabs it where it is; the drag commits once', async () => {
    const { model, commits } = mountSlider({ modelValue: [20, 80] }, [{}, {}]);
    await nextTick();
    const [, upper] = thumbs();
    const rect = document.querySelector('.track')!.getBoundingClientRect();
    pointer(upper!, 'pointerdown', { clientX: rect.left + 30 });
    await nextTick();
    expect(model.value).toEqual([20, 80]);
    expect(document.activeElement).toBe(upper);
    pointer(upper!, 'pointermove', { clientX: rect.left + 180 });
    pointer(upper!, 'pointermove', { clientX: rect.left + 190 });
    pointer(upper!, 'pointerup', { clientX: rect.left + 190 });
    await nextTick();
    expect(model.value).toEqual([20, 95]);
    expect(commits).toEqual([[20, 95]]);
  });

  it('a canceled drag commits what it moved; other buttons do nothing', async () => {
    const { model, commits } = mountSlider();
    await nextTick();
    const track = document.querySelector('.track')!;
    const rect = track.getBoundingClientRect();
    pointer(track, 'pointerdown', { clientX: rect.left + 100, button: 2 });
    await nextTick();
    expect(model.value).toEqual([40]);
    pointer(track, 'pointerdown', { clientX: rect.left + 100 });
    pointer(track, 'pointercancel');
    await nextTick();
    expect(model.value).toEqual([50]);
    expect(commits).toEqual([[50]]);
  });
});

describe('sliderThumb: slot', () => {
  it('passes props, value, percent and index', async () => {
    let scope: Record<string, unknown> = {};
    const w = mount(defineComponent({
      setup: () => () => h(SliderRoot, { defaultValue: [25] }, {
        default: () => h(SliderThumb, null, {
          default: (s: Record<string, unknown>) => {
            scope = s;
            return null;
          },
        }),
      }),
    }), { attachTo: document.body });
    mounted.push(w);
    await nextTick();
    expect(scope).toMatchObject({ value: 25, percent: 25, index: 0, props: expect.objectContaining({ role: 'slider' }) });
  });
});
