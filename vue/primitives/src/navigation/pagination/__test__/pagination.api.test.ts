import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, shallowRef } from 'vue';
import { mountFixture, settle, unmountAll } from '../../../../test/kit';
import {
  PaginationEllipsis,
  PaginationFirst,
  PaginationLast,
  PaginationList,
  PaginationListItem,
  PaginationNext,
  PaginationPrev,
  PaginationRoot,
} from '../index';

afterEach(unmountAll);

describe('Pagination (VDOM component API)', () => {
  it('supports anchor hosts (as="a") with aria-disabled="true" and click prevention on disabled boundaries', async () => {
    const page = shallowRef(1);

    const Host = defineComponent({
      setup() {
        return () =>
          h(
            PaginationRoot,
            {
              total: 50,
              itemsPerPage: 10,
              page: page.value,
              'onUpdate:page': (val: number) => {
                page.value = val;
              },
            },
            {
              default: () =>
                h(PaginationList, null, {
                  default: ({ items }: { items: Array<{ type: 'page'; value: number } | { type: 'ellipsis' }> }) => [
                    h(PaginationFirst, { as: 'a', href: '#first' }),
                    h(PaginationPrev, { as: 'a', href: '#prev' }),
                    ...items.map((entry, idx) =>
                      entry.type === 'page'
                        ? h(PaginationListItem, {
                            key: `p-${entry.value}`,
                            as: 'a',
                            href: `#p-${entry.value}`,
                            value: entry.value,
                            disabled: entry.value === 4,
                          })
                        : h(PaginationEllipsis, { key: `e-${idx}` })),
                    h(PaginationNext, { as: 'a', href: '#next' }),
                    h(PaginationLast, { as: 'a', href: '#last' }),
                  ],
                }),
            },
          );
      },
    });

    const { el } = await mountFixture(Host);

    const first = el.querySelector<HTMLAnchorElement>('[aria-label="First Page"]')!;
    const prev = el.querySelector<HTMLAnchorElement>('[aria-label="Previous Page"]')!;
    const next = el.querySelector<HTMLAnchorElement>('[aria-label="Next Page"]')!;
    const item4 = el.querySelector<HTMLAnchorElement>('[aria-label="Page 4"]')!;

    expect(first.tagName).toBe('A');
    expect(first.getAttribute('aria-disabled')).toBe('true');
    expect(first.hasAttribute('disabled')).toBe(false);
    expect(first.hasAttribute('type')).toBe(false);
    expect(next.hasAttribute('aria-disabled')).toBe(false);
    expect(item4.getAttribute('aria-disabled')).toBe('true');

    let defaultWasPrevented = false;
    prev.addEventListener('click', (e) => {
      defaultWasPrevented = e.defaultPrevented;
    });
    prev.click();
    await settle();
    expect(defaultWasPrevented).toBe(true);
    expect(page.value).toBe(1);

    item4.click();
    await settle();
    expect(page.value).toBe(1);

    next.click();
    await nextTick();
    expect(page.value).toBe(2);
  });

  it('auto-clamps rendered active page when total shrinks dynamically and supports polymorphic Root as="div"', async () => {
    const total = shallowRef(100);

    const Host = defineComponent({
      setup() {
        return () =>
          h(
            PaginationRoot,
            { as: 'div', total: total.value, pageSize: 10, defaultPage: 8 },
            {
              default: ({ page, pageCount }: { page: number; pageCount: number }) => [
                h('output', { 'data-summary': '' }, `${page}/${pageCount}`),
                h(PaginationList, null, {
                  default: ({ items }: { items: Array<{ type: 'page'; value: number } | { type: 'ellipsis' }> }) =>
                    items.map((entry, idx) =>
                      entry.type === 'page'
                        ? h(PaginationListItem, { key: `p-${entry.value}`, value: entry.value })
                        : h(PaginationEllipsis, { key: `e-${idx}` })),
                }),
              ],
            },
          );
      },
    });

    const { el } = await mountFixture(Host);
    expect(el.querySelector('nav')).toBeNull();
    expect(el.querySelector('[data-summary]')!.textContent).toBe('8/10');

    total.value = 30;
    await nextTick();
    expect(el.querySelector('[data-summary]')!.textContent).toBe('3/3');
    expect(el.querySelector('[aria-current="page"]')!.textContent!.trim()).toBe('3');
  });
});
