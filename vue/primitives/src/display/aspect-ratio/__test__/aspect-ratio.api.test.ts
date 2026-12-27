import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, shallowRef } from 'vue';
import { axeViolations, mountFixture, unmountAll } from '../../../../test/kit';
import { AspectRatio } from '../index';

describe('AspectRatio (VDOM component API)', () => {
  afterEach(unmountAll);

  it('forwards template ref ($el / element) to the inner content node, exposes wrapperElement, and honors custom `as`', async () => {
    const boxRef = shallowRef<{
      $el: HTMLElement | null;
      element: HTMLElement | null;
      wrapperElement: HTMLElement | null;
      ratio: number;
      aspect: number;
    } | null>(null);
    const ratio = shallowRef(4 / 3);

    const Host = defineComponent({
      setup() {
        return () =>
          h(
            AspectRatio,
            {
              ref: boxRef,
              as: 'section',
              ratio: ratio.value,
              class: 'custom-inner',
              style: { zIndex: 2 },
              'aria-label': 'Featured media',
            },
            { default: () => h('span', 'Media') },
          );
      },
    });

    const { el } = await mountFixture(Host);
    await nextTick();

    const outer = el.querySelector<HTMLElement>('[data-aspect-ratio-wrapper]')!;
    const inner = el.querySelector<HTMLElement>('[data-aspect-ratio="true"]')!;

    expect(inner.tagName).toBe('SECTION');
    expect(inner.classList.contains('custom-inner')).toBe(true);
    expect(inner.style.position).toBe('absolute');
    expect(inner.style.zIndex).toBe('2');
    expect(inner.getAttribute('aria-label')).toBe('Featured media');
    expect(outer.classList.contains('custom-inner')).toBe(false);

    expect(boxRef.value?.$el).toBe(inner);
    expect(boxRef.value?.element).toBe(inner);
    expect(boxRef.value?.wrapperElement).toBe(outer);
    expect(boxRef.value?.aspect).toBe(75);
    expect(await axeViolations(el)).toEqual([]);

    // Auto-merge `as="template"` without scoped-slot binding in VDOM
    const AutoHost = defineComponent({
      setup() {
        return () =>
          h(
            AspectRatio,
            { as: 'template', ratio: 2, class: 'from-shell' },
            { default: () => h('article', { class: 'from-child' }, 'Card') },
          );
      },
    });

    const auto = await mountFixture(AutoHost);
    const merged = auto.el.querySelector<HTMLElement>('article[data-aspect-ratio="true"]')!;
    expect(merged).not.toBeNull();
    expect(merged.classList.contains('from-shell')).toBe(true);
    expect(merged.classList.contains('from-child')).toBe(true);
    expect(merged.style.position).toBe('absolute');
  });
});
