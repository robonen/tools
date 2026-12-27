import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, shallowRef } from 'vue';
import { axeViolations, mountFixture, unmountAll } from '../../../../test/kit';
import { BaseSeparator, Separator } from '../index';

describe('Separator (VDOM component API)', () => {
  afterEach(unmountAll);

  it('forwards template ref ($el / element), supports as="hr", normalizes invalid orientation, and exports BaseSeparator alias', async () => {
    expect(BaseSeparator).toBe(Separator);
    const sepRef = shallowRef<{ $el: HTMLElement | null; element: HTMLElement | null } | null>(null);

    const Host = defineComponent({
      setup() {
        return () =>
          h('div', [
            h(Separator, { ref: sepRef, as: 'hr', 'data-test': 'hr-sep' }),
            h(Separator, { orientation: 'diagonal' as never, 'data-test': 'bad-orient' }),
          ]);
      },
    });

    const { el } = await mountFixture(Host);
    await nextTick();

    const hr = el.querySelector<HTMLElement>('[data-test="hr-sep"]')!;
    expect(hr.tagName).toBe('HR');
    expect(sepRef.value?.$el).toBe(hr);
    expect(sepRef.value?.element).toBe(hr);

    const normalized = el.querySelector<HTMLElement>('[data-test="bad-orient"]')!;
    expect(normalized.getAttribute('data-orientation')).toBe('horizontal');
    expect(normalized.hasAttribute('aria-orientation')).toBe(false);
    expect(await axeViolations(el)).toEqual([]);
  });
});
