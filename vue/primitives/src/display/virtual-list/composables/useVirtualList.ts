import type { UseVirtualListAlign, UseVirtualListScrollToOptions } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import { useId, useVirtualList as useVirtualEngine } from '@robonen/vue';
import { computed, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { definePart, useElement } from '../../../core/parts';

export type VirtualListAxis = 'x' | 'y';

export interface UseVirtualListPrimitiveOptions<T> {
  /** Full item dataset (supports 100k+ items at O(log N) via Fenwick tree). */
  items: MaybeRefOrGetter<readonly T[]>;
  /** Estimated size per item in px, or estimator `(item, index) => number`. @default 48 */
  estimateSize?: number | ((item: T, index: number) => number);
  /** Scroll axis (`'y' | 'x'`). @default 'y' */
  axis?: VirtualListAxis;
  /** Extra items rendered outside the visible viewport. @default 5 */
  overscan?: number;
  /** Gap between items in px. @default 0 */
  gap?: number;
  /** Leading padding inside the wrapper in px. @default 0 */
  paddingStart?: number;
  /** Trailing padding inside the wrapper in px. @default 0 */
  paddingEnd?: number;
  /** Stable key extractor for dynamic datasets. */
  getItemKey?: (item: T, index: number) => PropertyKey;
  /** Optional explicit DOM id. */
  id?: MaybeRefOrGetter<string | undefined>;
}

export function useVirtualList<T = unknown>(options: UseVirtualListPrimitiveOptions<T>) {
  const element = useElement<HTMLElement>();
  const id = useId(() => toValue(options.id), 'virtual-list');
  const itemsSource = computed(() => toValue(options.items));
  const totalCount = computed(() => itemsSource.value.length);

  const engine = useVirtualEngine<T>(itemsSource, {
    estimateSize: options.estimateSize ?? 48,
    axis: options.axis ?? 'y',
    overscan: options.overscan ?? 5,
    gap: options.gap ?? 0,
    paddingStart: options.paddingStart ?? 0,
    paddingEnd: options.paddingEnd ?? 0,
    getItemKey: options.getItemKey,
    scrollElement: element.el,
  });

  const visibleItems = computed((prev) => {
    const list = engine.list.value;
    const total = totalCount.value;
    if (list.length === 0)
      return prev && prev.length === 0 ? prev : [];

    const prevLen = prev ? prev.length : 0;
    const prevStart = prevLen > 0 ? prev![0]!.index : -1;
    let allSame = prevLen === list.length;

    const out = [];
    for (let i = 0; i < list.length; i++) {
      const entry = list[i]!;
      const prevIdx = entry.index - prevStart;
      const candidate = prevIdx >= 0 && prevIdx < prevLen ? prev![prevIdx] : undefined;
      if (
        candidate
        && candidate.index === entry.index
        && Object.is(candidate.key, entry.key)
        && Object.is(candidate.data, entry.data)
        && candidate.start === entry.start
        && candidate.size === entry.size
        && candidate.props['aria-setsize'] === total
        && candidate.props.style === entry.props.style
      ) {
        out.push(candidate);
        if (allSame && prev![i] !== candidate)
          allSame = false;
      }
      else {
        allSame = false;
        out.push({
          data: entry.data,
          index: entry.index,
          key: entry.key,
          start: entry.start,
          size: entry.size,
          end: entry.end,
          props: {
            ref: entry.props.ref,
            role: 'listitem' as const,
            'aria-setsize': total,
            'aria-posinset': entry.index + 1,
            'data-index': entry.index,
            style: entry.props.style,
          },
        });
      }
    }
    return allSame ? prev! : out;
  });

  const root = definePart(() => ({
    id: id.value,
    role: 'list' as const,
    tabindex: 0,
    'data-virtual-list': '',
    'data-axis': options.axis ?? 'y',
    'data-scrolling': engine.isScrolling.value ? '' : undefined,
    style: engine.containerProps.style,
  }), element.setRef);

  const content = definePart(() => ({
    role: 'none' as const,
    'data-virtual-list-content': '',
    style: engine.wrapperProps.value.style,
  }));

  function scrollTo(index: number, scrollOptions?: UseVirtualListScrollToOptions): void {
    engine.scrollTo(index, scrollOptions);
  }

  useAgentDescriptor({
    kind: 'virtual-list',
    element: () => element.el.value,
    state: () => ({
      count: totalCount.value,
      start: engine.range.value.start,
      end: engine.range.value.end,
      totalSize: engine.totalSize.value,
    }),
    actions: {
      scrollTo: (raw: unknown) => {
        const idx = typeof raw === 'number' ? raw : Number(raw);
        if (Number.isFinite(idx))
          scrollTo(idx, { align: 'start' as UseVirtualListAlign });
      },
    },
  });

  return {
    id,
    items: visibleItems,
    totalCount,
    totalSize: engine.totalSize,
    range: engine.range,
    isScrolling: engine.isScrolling,
    element: element.el,
    scrollTo,
    parts: {
      root,
      content,
    },
  };
}

export type UseVirtualListPrimitiveReturn<T = unknown> = ReturnType<typeof useVirtualList<T>>;
