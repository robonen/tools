import type { VueWrapper } from '@vue/test-utils';
import type { Measurable } from '../index';
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick } from 'vue';
import {
  PopperAnchor,
  PopperArrow,
  PopperContent,
  PopperRoot,
} from '../index';

// VDOM-only API details (virtual Measurable references and PopperArrow SVG
// attributes / rounded path / template merge). Shared positioning behavior lives
// in `popper.spec.ts`.

const wrappers: Array<VueWrapper<any>> = [];

afterEach(() => {
  while (wrappers.length) wrappers.pop()!.unmount();
  document.body.innerHTML = '';
});

function track<T extends VueWrapper<any>>(w: T): T {
  wrappers.push(w);
  return w;
}

describe('Popper virtual references', () => {
  it('positions content against a custom Measurable reference on anchor', async () => {
    const customRef: Measurable = {
      getBoundingClientRect: () => ({
        x: 200,
        y: 160,
        width: 50,
        height: 40,
        top: 160,
        right: 250,
        bottom: 200,
        left: 200,
        toJSON: () => {},
      } as DOMRect),
    };

    const Wrapper = defineComponent({
      setup: () => () => h(PopperRoot, null, {
        default: () => [
          h(PopperAnchor, { reference: customRef }, { default: () => 'Anchor' }),
          h(PopperContent, { side: 'bottom', sideOffset: 6 }, { default: () => 'Content' }),
        ],
      }),
    });

    const wrapper = track(mount(Wrapper, { attachTo: document.body }));
    await vi.waitFor(() => {
      const box = wrapper.find('[data-popper-content-wrapper]').element.getBoundingClientRect();
      expect(box.top).toBeGreaterThanOrEqual(200);
      expect(box.left).toBeGreaterThan(150);
    });
  });

  it('accepts a Measurable virtual reference directly on PopperContent', async () => {
    const virtual: Measurable = {
      getBoundingClientRect: () => ({
        x: 180,
        y: 120,
        width: 20,
        height: 20,
        top: 120,
        right: 200,
        bottom: 140,
        left: 180,
        toJSON: () => {},
      } as DOMRect),
    };

    const Wrapper = defineComponent({
      setup: () => () => h(PopperRoot, null, {
        default: () => h(PopperContent, { reference: virtual, side: 'bottom' }, { default: () => 'Content' }),
      }),
    });

    const wrapper = track(mount(Wrapper, { attachTo: document.body }));
    await vi.waitFor(() => {
      const box = wrapper.find('[data-popper-content-wrapper]').element.getBoundingClientRect();
      expect(box.top).toBeGreaterThanOrEqual(138);
      expect(box.left).toBeGreaterThan(120);
    });
  });
});

describe('PopperArrow', () => {
  function mountWithArrow(arrowProps: Record<string, unknown> = {}, arrowSlot?: () => unknown) {
    const Wrapper = defineComponent({
      setup: () => () => h(PopperRoot, null, {
        default: () => [
          h(PopperAnchor, { as: 'button' }, { default: () => 'Anchor' }),
          h(PopperContent, { as: 'div' }, {
            default: () => h(PopperArrow, arrowProps, arrowSlot ? { default: arrowSlot } : undefined),
          }),
        ],
      }),
    });
    return track(mount(Wrapper, { attachTo: document.body }));
  }

  it('renders default svg triangle, viewBox, and default/explicit dimensions', async () => {
    const w1 = mountWithArrow();
    await nextTick();
    const svg = w1.find('svg');
    expect(svg.element.getAttribute('viewBox')).toBe('0 0 12 6');
    expect(svg.element.getAttribute('preserveAspectRatio')).toBe('none');
    expect(svg.attributes('width')).toBe('10');
    expect(svg.attributes('height')).toBe('5');
    expect(svg.find('path').attributes('d')).toBe('M0 0L6 6L12 0');
    w1.unmount();

    const w2 = mountWithArrow({ width: 24, height: 12, rounded: true });
    await nextTick();
    expect(w2.find('svg').attributes('width')).toBe('24');
    expect(w2.find('svg').attributes('height')).toBe('12');
    expect(w2.find('svg path').attributes('d')).toBe(
      'M0 0L4.58579 4.58579C5.36683 5.36683 6.63316 5.36684 7.41421 4.58579L12 0',
    );
  });

  it('lets default slot override built-in path and omits svg-only attrs on as="template"', async () => {
    const w1 = mountWithArrow({}, () => h('path', { d: 'M0 0L1 1' }));
    await nextTick();
    const paths = w1.findAll('svg path');
    expect(paths).toHaveLength(1);
    expect(paths[0]!.attributes('d')).toBe('M0 0L1 1');
    w1.unmount();

    const w2 = mountWithArrow({ as: 'template' }, () => h('i', { 'data-custom-arrow': '' }));
    await nextTick();
    expect(w2.find('svg').exists()).toBe(false);
    const custom = w2.find('[data-custom-arrow]');
    expect(custom.exists()).toBe(true);
    expect(custom.attributes('viewbox')).toBeUndefined();
    expect(custom.attributes('preserveaspectratio')).toBeUndefined();
  });
});
