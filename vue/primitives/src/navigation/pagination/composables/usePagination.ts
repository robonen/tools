import type { ChangeDetails, ChangeInit } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { PaginationItem } from './range';
import { clamp } from '@robonen/stdlib';
import { useControllable } from '@robonen/vue';
import { computed, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { definePart, useElement } from '../../../core/parts';
import { getRange } from './range';

export type PaginationChangeReason = 'page' | 'first' | 'prev' | 'next' | 'last' | 'programmatic';
export type PaginationControlAction = 'first' | 'prev' | 'next' | 'last';

export interface PaginationItemBindingsOptions {
  /** Disable this page link independently of the root. @default false */
  disabled?: boolean;
  /** Render attributes for a native `<button>` (`type="button"`, `disabled`) vs custom host (`aria-disabled`). @default true */
  nativeButton?: boolean;
  /** Accessible name override. @default `Page ${value}` */
  label?: string;
}

export interface UsePaginationOptions {
  /** Controlled 1-based current page (`v-model:page`). */
  page?: MaybeRefOrGetter<number | undefined>;
  /** Alias for `page` when used as a generic `modelValue`. */
  modelValue?: MaybeRefOrGetter<number | undefined>;
  /** Initial 1-based page while uncontrolled. @default 1 */
  defaultPage?: number;
  /** Total number of items across all pages. @default 0 */
  total?: MaybeRefOrGetter<number | undefined>;
  /** Number of items per page (`itemsPerPage` alias also accepted). @default 10 */
  pageSize?: MaybeRefOrGetter<number | undefined>;
  /** Alias for `pageSize`. @default 10 */
  itemsPerPage?: MaybeRefOrGetter<number | undefined>;
  /** Number of sibling page buttons shown on each side of the current page. @default 1 */
  siblingCount?: MaybeRefOrGetter<number | undefined>;
  /** Always keep first and last page buttons visible when ellipses are shown. @default false */
  showEdges?: MaybeRefOrGetter<boolean | undefined>;
  /** Disable all pagination controls. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Accessible `aria-label` for the `<nav>` landmark (`null` omits the attribute). @default 'pagination' */
  label?: MaybeRefOrGetter<string | null | undefined>;
  onBeforeChange?: (page: number, details: ChangeDetails<PaginationChangeReason>) => void;
  onChange?: (page: number, details: ChangeDetails<PaginationChangeReason>) => void;
}

export const DEFAULT_CONTROL_LABELS: Readonly<Record<PaginationControlAction, string>> = Object.freeze({
  first: 'First Page',
  prev: 'Previous Page',
  next: 'Next Page',
  last: 'Last Page',
});

/**
 * Headless offset pagination state, ARIA parts, windowing (`items`), and agent
 * bridge descriptor.
 *
 * Clamps `page` into `[1, pageCount]` automatically whenever `total` or
 * `pageSize` changes, treats `total: 0` as a single disabled-boundary page `1`,
 * and exposes both standalone child part composables (`usePaginationListItem`,
 * `usePaginationFirst`, …) and inline `parts` + `getItemProps(value)` for
 * composable-only templates.
 */
export function usePagination(options: UsePaginationOptions = {}) {
  const element = useElement<HTMLElement>();
  const listElement = useElement<HTMLElement>();
  const firstElement = useElement<HTMLElement>();
  const prevElement = useElement<HTMLElement>();
  const nextElement = useElement<HTMLElement>();
  const lastElement = useElement<HTMLElement>();

  const total = computed(() => {
    const raw = toValue(options.total);
    return typeof raw === 'number' && Number.isFinite(raw) ? Math.max(0, Math.trunc(raw)) : 0;
  });

  const pageSize = computed(() => {
    const raw = toValue(options.pageSize) ?? toValue(options.itemsPerPage);
    return typeof raw === 'number' && Number.isFinite(raw) ? Math.max(1, Math.trunc(raw)) : 10;
  });

  const siblingCount = computed(() => {
    const raw = toValue(options.siblingCount);
    return typeof raw === 'number' && Number.isFinite(raw) ? Math.max(0, Math.trunc(raw)) : 1;
  });

  const showEdges = computed(() => toValue(options.showEdges) === true);
  const disabled = computed(() => toValue(options.disabled) === true);

  const label = computed<string | undefined>(() => {
    const raw = toValue(options.label);
    if (raw === null)
      return undefined;
    return raw ?? 'pagination';
  });

  const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)));

  const initialPage = typeof options.defaultPage === 'number' && Number.isFinite(options.defaultPage)
    ? Math.max(1, Math.trunc(options.defaultPage))
    : 1;

  const pageSource = options.page ?? options.modelValue;

  const model = useControllable<number, PaginationChangeReason>({
    value: pageSource,
    defaultValue: initialPage,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const page = computed(() => clamp(Math.trunc(model.value.value), 1, pageCount.value));
  const isFirstPage = computed(() => page.value <= 1);
  const isLastPage = computed(() => page.value >= pageCount.value);

  const rangeStart = computed(() => (total.value === 0 ? 0 : (page.value - 1) * pageSize.value + 1));
  const rangeEnd = computed(() => Math.min(page.value * pageSize.value, total.value));

  const items = computed<PaginationItem[]>(() =>
    getRange(page.value, pageCount.value, siblingCount.value, showEdges.value));

  function setPage(target: number, details?: ChangeInit<PaginationChangeReason>): boolean {
    if (disabled.value || !Number.isFinite(target))
      return false;

    const next = clamp(Math.trunc(target), 1, pageCount.value);
    if (next === page.value)
      return false;

    return model.set(next, details ?? { reason: 'programmatic', source: 'api' });
  }

  function first(details?: ChangeInit<PaginationChangeReason>): boolean {
    if (isFirstPage.value)
      return false;
    return setPage(1, details ?? { reason: 'first', source: 'api' });
  }

  function prev(details?: ChangeInit<PaginationChangeReason>): boolean {
    if (isFirstPage.value)
      return false;
    return setPage(page.value - 1, details ?? { reason: 'prev', source: 'api' });
  }

  function next(details?: ChangeInit<PaginationChangeReason>): boolean {
    if (isLastPage.value)
      return false;
    return setPage(page.value + 1, details ?? { reason: 'next', source: 'api' });
  }

  function last(details?: ChangeInit<PaginationChangeReason>): boolean {
    if (isLastPage.value)
      return false;
    return setPage(pageCount.value, details ?? { reason: 'last', source: 'api' });
  }

  function isControlDisabled(action: PaginationControlAction, localDisabled = false): boolean {
    if (disabled.value || localDisabled)
      return true;
    return action === 'first' || action === 'prev' ? isFirstPage.value : isLastPage.value;
  }

  function runControl(action: PaginationControlAction, event: MouseEvent): void {
    const init: ChangeInit<PaginationChangeReason> = { reason: action, source: 'user', event };
    if (action === 'first')
      first(init);
    else if (action === 'prev')
      prev(init);
    else if (action === 'next')
      next(init);
    else
      last(init);
  }

  function buildControlPart(
    action: PaginationControlAction,
    controlEl: ReturnType<typeof useElement<HTMLElement>>,
  ) {
    return definePart(() => {
      const native = !controlEl.el.value || controlEl.el.value.tagName === 'BUTTON';
      const isOff = isControlDisabled(action);
      return {
        'aria-label': DEFAULT_CONTROL_LABELS[action],
        type: native ? 'button' as const : undefined,
        disabled: native ? (isOff || undefined) : undefined,
        'aria-disabled': !native && isOff ? 'true' : undefined,
        'data-disabled': isOff ? '' : undefined,
        [`data-primitives-pagination-${action}`]: '',
        onClick: (event: MouseEvent) => {
          if (isOff) {
            event.preventDefault();
            return;
          }
          if (event.defaultPrevented)
            return;
          runControl(action, event);
        },
      };
    }, controlEl.setRef);
  }

  function getItemProps(value: number, itemOptions: PaginationItemBindingsOptions = {}) {
    const targetPage = Math.trunc(value);
    const native = itemOptions.nativeButton !== false;
    const isOff = disabled.value || itemOptions.disabled === true;
    const isSelected = page.value === targetPage;

    return {
      'data-type': 'page' as const,
      'aria-label': itemOptions.label ?? `Page ${targetPage}`,
      'aria-current': isSelected ? 'page' as const : undefined,
      'data-selected': isSelected ? 'true' : undefined,
      type: native ? 'button' as const : undefined,
      disabled: native ? (isOff || undefined) : undefined,
      'aria-disabled': !native && isOff ? 'true' : undefined,
      'data-disabled': isOff ? '' : undefined,
      'data-primitives-pagination-item': '',
      onClick: (event: MouseEvent) => {
        if (isOff) {
          event.preventDefault();
          return;
        }
        if (event.defaultPrevented)
          return;
        setPage(targetPage, { reason: 'page', source: 'user', event });
      },
    };
  }

  const root = definePart(() => ({
    'aria-label': label.value,
    'data-disabled': disabled.value ? '' : undefined,
    'data-primitives-pagination-root': '',
  }), element.setRef);

  const list = definePart(() => ({
    'data-primitives-pagination-list': '',
  }), listElement.setRef);

  const ellipsis = definePart(() => ({
    'data-type': 'ellipsis' as const,
    'data-primitives-pagination-ellipsis': '',
  }));

  const firstPart = buildControlPart('first', firstElement);
  const prevPart = buildControlPart('prev', prevElement);
  const nextPart = buildControlPart('next', nextElement);
  const lastPart = buildControlPart('last', lastElement);

  useAgentDescriptor({
    kind: 'pagination',
    element: () => element.el.value,
    disabled: () => disabled.value,
    state: () => ({
      page: page.value,
      pageCount: pageCount.value,
      total: total.value,
    }),
    actions: {
      setPage: (target: number) => setPage(Number(target), { reason: 'page', source: 'agent' }),
      first: () => first({ reason: 'first', source: 'agent' }),
      prev: () => prev({ reason: 'prev', source: 'agent' }),
      next: () => next({ reason: 'next', source: 'agent' }),
      last: () => last({ reason: 'last', source: 'agent' }),
    },
  });

  return {
    /** Clamped 1-based current page in `[1, pageCount]`. */
    page,
    /** Alias for `page` matching legacy context consumers. */
    currentPage: page,
    /** Total number of pages (`>= 1`; `1` when `total === 0`). */
    pageCount,
    /** Alias for `pageCount` matching legacy context consumers. */
    totalPages: pageCount,
    total,
    pageSize,
    siblingCount,
    showEdges,
    disabled,
    label,
    isFirstPage,
    isLastPage,
    rangeStart,
    rangeEnd,
    /** Visible window of `{ type: 'page', value } | { type: 'ellipsis' }` entries. */
    items,
    element: element.el,
    setPage,
    first,
    prev,
    next,
    last,
    isControlDisabled,
    runControl,
    getItemProps,
    parts: {
      root,
      list,
      ellipsis,
      first: firstPart,
      prev: prevPart,
      next: nextPart,
      last: lastPart,
    },
  };
}

export type UsePaginationReturn = ReturnType<typeof usePagination>;
