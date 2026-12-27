import { describe, expect, it } from 'vitest';
import { shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import {
  PaginationItemType,
  getRange,
  transform,
  usePagination,
  usePaginationEllipsis,
  usePaginationFirst,
  usePaginationLast,
  usePaginationList,
  usePaginationListItem,
  usePaginationNext,
  usePaginationPrev,
} from '../index';

describe('getRange & transform windowing', () => {
  const pageValues = (items: ReturnType<typeof getRange>) =>
    items.filter((i): i is { type: 'page'; value: number } => i.type === 'page').map(i => i.value);

  it('produces exact constant-width windows for showEdges=true and showEdges=false and transforms mixed arrays', () => {
    expect(getRange(1, 0, 1, false)).toEqual([]);
    expect(getRange(1, 1, 1, false)).toEqual([{ type: 'page', value: 1 }]);
    expect(getRange(1, 7, 1, true)).toEqual(transform([1, 2, 3, 4, 5, 6, 7]));

    // showEdges=true, pageCount=10, siblingCount=1 -> constant 7 slots across every page
    expect(getRange(1, 10, 1, true)).toEqual(transform([1, 2, 3, 4, 5, '...', 10]));
    expect(getRange(3, 10, 1, true)).toEqual(transform([1, 2, 3, 4, 5, '...', 10]));
    expect(getRange(5, 10, 1, true)).toEqual(transform([1, '...', 4, 5, 6, '...', 10]));
    expect(getRange(8, 10, 1, true)).toEqual(transform([1, '...', 6, 7, 8, 9, 10]));
    expect(getRange(10, 10, 1, true)).toEqual(transform([1, '...', 6, 7, 8, 9, 10]));

    // showEdges=false, pageCount=10, siblingCount=1 -> constant 5 slots across every page
    expect(getRange(1, 10, 1, false)).toEqual(transform([1, 2, 3, 4, '...']));
    expect(getRange(5, 10, 1, false)).toEqual(transform(['...', 4, 5, 6, '...']));
    expect(getRange(10, 10, 1, false)).toEqual(transform(['...', 7, 8, 9, 10]));

    expect(transform([1, '...', 5])).toEqual([
      { type: PaginationItemType.Page, value: 1 },
      { type: PaginationItemType.Ellipsis },
      { type: PaginationItemType.Page, value: 5 },
    ]);
  });

  it('satisfies strict invariants across exhaustive 4D (totalPages × siblingCount × showEdges × page) matrix', () => {
    const totals = [1, 2, 3, 5, 6, 7, 8, 10, 13, 20, 50];
    const siblings = [0, 1, 2, 3];

    for (const totalPages of totals) {
      for (const siblingCount of siblings) {
        for (const showEdges of [false, true]) {
          const expectedWidth = showEdges
            ? Math.min(totalPages, siblingCount * 2 + 5)
            : Math.min(totalPages, siblingCount * 2 + 3);

          for (let page = 1; page <= totalPages; page++) {
            const items = getRange(page, totalPages, siblingCount, showEdges);
            const pages = pageValues(items);

            expect(items).toHaveLength(expectedWidth);
            expect(new Set(pages).size).toBe(pages.length);
            expect(pages).toContain(page);

            for (let i = 1; i < pages.length; i++)
              expect(pages[i]!).toBeGreaterThan(pages[i - 1]!);

            for (const p of pages) {
              expect(p).toBeGreaterThanOrEqual(1);
              expect(p).toBeLessThanOrEqual(totalPages);
            }

            for (let i = 1; i < items.length; i++)
              expect(items[i]!.type === 'ellipsis' && items[i - 1]!.type === 'ellipsis').toBe(false);

            if (showEdges) {
              expect(pages[0]).toBe(1);
              expect(pages.at(-1)).toBe(totalPages);
              expect(items[0]!.type).toBe('page');
              expect(items.at(-1)!.type).toBe('page');
            }
          }
        }
      }
    }
  });
});

describe('usePagination (L2 logic)', () => {
  it('handles uncontrolled navigation, empty total=0 clamping, dynamic total shrink, cancelable onBeforeChange, and disabled gating', () => {
    const total = shallowRef(0);
    const disabled = shallowRef(false);
    const vetoNext = shallowRef(false);
    const reasons: string[] = [];

    const scope = runComposable(() => {
      const pagination = usePagination({
        total,
        itemsPerPage: 10,
        defaultPage: 4,
        disabled,
        onBeforeChange: (_next, details) => {
          if (vetoNext.value)
            details.cancel();
        },
        onChange: (_next, details) => {
          reasons.push(`${details.reason}:${details.source}`);
        },
      });
      const list = usePaginationList({ pagination });
      const item2 = usePaginationListItem({ pagination, value: 2 });
      const firstBtn = usePaginationFirst({ pagination });
      const prevBtn = usePaginationPrev({ pagination });
      const nextBtn = usePaginationNext({ pagination });
      const lastBtn = usePaginationLast({ pagination });
      const ellipsis = usePaginationEllipsis();
      return { pagination, list, item2, firstBtn, prevBtn, nextBtn, lastBtn, ellipsis };
    });

    const { pagination, list, item2, firstBtn, prevBtn, nextBtn, lastBtn, ellipsis } = scope.result;

    // Empty collection (total = 0): pageCount clamps to 1, current page clamps to 1, all 4 step controls disabled
    expect(pagination.pageCount.value).toBe(1);
    expect(pagination.page.value).toBe(1);
    expect(pagination.rangeStart.value).toBe(0);
    expect(pagination.rangeEnd.value).toBe(0);
    expect(firstBtn.disabled.value).toBe(true);
    expect(prevBtn.disabled.value).toBe(true);
    expect(nextBtn.disabled.value).toBe(true);
    expect(lastBtn.disabled.value).toBe(true);
    expect(ellipsis.parts.ellipsis.value['data-type']).toBe('ellipsis');

    // Grow total to 100: defaultPage 4 becomes active
    total.value = 100;
    expect(pagination.pageCount.value).toBe(10);
    expect(pagination.page.value).toBe(4);
    expect(pagination.rangeStart.value).toBe(31);
    expect(pagination.rangeEnd.value).toBe(40);
    expect(list.items.value.length).toBe(5);

    expect(pagination.next()).toBe(true);
    expect(pagination.page.value).toBe(5);
    expect(pagination.prev()).toBe(true);
    expect(pagination.page.value).toBe(4);
    expect(pagination.first()).toBe(true);
    expect(pagination.page.value).toBe(1);
    expect(pagination.first()).toBe(false);
    expect(pagination.last()).toBe(true);
    expect(pagination.page.value).toBe(10);
    expect(pagination.last()).toBe(false);
    expect(pagination.setPage(2)).toBe(true);
    expect(item2.selected.value).toBe(true);
    expect(item2.parts.item.value['aria-current']).toBe('page');

    // Veto via onBeforeChange
    vetoNext.value = true;
    expect(pagination.setPage(7)).toBe(false);
    expect(pagination.page.value).toBe(2);
    vetoNext.value = false;

    // Shrink total so pageCount drops below current page -> auto-clamps
    pagination.setPage(9);
    expect(pagination.page.value).toBe(9);
    total.value = 25;
    expect(pagination.pageCount.value).toBe(3);
    expect(pagination.page.value).toBe(3);
    expect(pagination.isLastPage.value).toBe(true);

    // Disabled blocks all mutations
    disabled.value = true;
    expect(pagination.prev()).toBe(false);
    expect(pagination.page.value).toBe(3);
    expect(reasons).toEqual([
      'next:api',
      'prev:api',
      'first:api',
      'last:api',
      'programmatic:api',
      'programmatic:api',
    ]);

    scope.stop();
  });
});
