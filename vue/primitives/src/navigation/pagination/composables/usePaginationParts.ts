import type { MaybeRefOrGetter } from 'vue';
import type { PaginationControlAction, UsePaginationReturn } from './usePagination';
import { computed, toValue } from 'vue';
import { definePart, useElement } from '../../../core/parts';
import { DEFAULT_CONTROL_LABELS } from './usePagination';

export type PaginationMembership = Pick<
  UsePaginationReturn,
  | 'page'
  | 'pageCount'
  | 'disabled'
  | 'isFirstPage'
  | 'isLastPage'
  | 'items'
  | 'setPage'
  | 'isControlDisabled'
  | 'runControl'
>;

export interface UsePaginationListOptions {
  /** The pagination root (`usePagination`). */
  pagination: Pick<UsePaginationReturn, 'items'>;
}

/**
 * Container part for the visible page buttons and ellipsis gaps; exposes the
 * computed `items` window alongside its `list` DOM bindings.
 */
export function usePaginationList(options: UsePaginationListOptions) {
  const element = useElement<HTMLElement>();

  const list = definePart(() => ({
    'data-primitives-pagination-list': '',
  }), element.setRef);

  return {
    items: options.pagination.items,
    element: element.el,
    parts: { list },
  };
}

export type UsePaginationListReturn = ReturnType<typeof usePaginationList>;

export interface UsePaginationListItemOptions {
  /** The pagination root (`usePagination`). */
  pagination: PaginationMembership;
  /** 1-based page number this button selects. */
  value: MaybeRefOrGetter<number>;
  /** Disable this page button independently of the root. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Accessible label override. @default `Page ${value}` */
  label?: MaybeRefOrGetter<string | undefined>;
  /** Hint for SSR before `ref` binds whether the rendered host is a native `<button>`. @default true */
  nativeButton?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * Single page button inside `PaginationList`: marks the active page with
 * `aria-current="page"` and `data-selected="true"`, adapts `type`/`disabled` vs
 * `aria-disabled` to the bound host element (`<button>` vs `<a>`), and commits
 * `value` on click.
 */
export function usePaginationListItem(options: UsePaginationListItemOptions) {
  const { pagination } = options;
  const element = useElement<HTMLElement>();

  const pageValue = computed(() => Math.trunc(toValue(options.value)));
  const selected = computed(() => pagination.page.value === pageValue.value);
  const disabled = computed(() => pagination.disabled.value || toValue(options.disabled) === true);

  const isNativeButton = computed(() => {
    const el = element.el.value;
    if (el)
      return el.tagName === 'BUTTON';
    return toValue(options.nativeButton) !== false;
  });

  const label = computed(() => toValue(options.label) ?? `Page ${pageValue.value}`);

  const item = definePart(() => ({
    'data-type': 'page' as const,
    'aria-label': label.value,
    'aria-current': selected.value ? 'page' as const : undefined,
    'data-selected': selected.value ? 'true' : undefined,
    type: isNativeButton.value ? 'button' as const : undefined,
    disabled: isNativeButton.value ? (disabled.value || undefined) : undefined,
    'aria-disabled': !isNativeButton.value && disabled.value ? 'true' : undefined,
    'data-disabled': disabled.value ? '' : undefined,
    'data-primitives-pagination-item': '',
    onClick: (event: MouseEvent) => {
      if (disabled.value) {
        event.preventDefault();
        return;
      }
      if (event.defaultPrevented)
        return;
      pagination.setPage(pageValue.value, { reason: 'page', source: 'user', event });
    },
  }), element.setRef);

  return {
    value: pageValue,
    selected,
    disabled,
    element: element.el,
    parts: { item },
  };
}

export type UsePaginationListItemReturn = ReturnType<typeof usePaginationListItem>;

export interface UsePaginationControlOptions {
  /** The pagination root (`usePagination`). */
  pagination: PaginationMembership;
  /** Navigation direction (`'first' | 'prev' | 'next' | 'last'`). */
  action: PaginationControlAction;
  /** Disable this control independently of the root and boundary state. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Accessible `aria-label` override. */
  label?: MaybeRefOrGetter<string | undefined>;
  /** Hint for SSR before `ref` binds whether the rendered host is a native `<button>`. @default true */
  nativeButton?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * Step/edge navigation control (`First`, `Prev`, `Next`, `Last`): automatically
 * disables at the corresponding boundary (`page === 1` or `page === pageCount`)
 * or when globally disabled, and adapts `disabled` vs `aria-disabled` to the
 * bound host element.
 */
export function usePaginationControl(options: UsePaginationControlOptions) {
  const { pagination, action } = options;
  const element = useElement<HTMLElement>();

  const disabled = computed(() =>
    pagination.isControlDisabled(action, toValue(options.disabled) === true));

  const isNativeButton = computed(() => {
    const el = element.el.value;
    if (el)
      return el.tagName === 'BUTTON';
    return toValue(options.nativeButton) !== false;
  });

  const label = computed(() => toValue(options.label) ?? DEFAULT_CONTROL_LABELS[action]);

  const control = definePart(() => ({
    'aria-label': label.value,
    type: isNativeButton.value ? 'button' as const : undefined,
    disabled: isNativeButton.value ? (disabled.value || undefined) : undefined,
    'aria-disabled': !isNativeButton.value && disabled.value ? 'true' : undefined,
    'data-disabled': disabled.value ? '' : undefined,
    [`data-primitives-pagination-${action}`]: '',
    onClick: (event: MouseEvent) => {
      if (disabled.value) {
        event.preventDefault();
        return;
      }
      if (event.defaultPrevented)
        return;
      pagination.runControl(action, event);
    },
  }), element.setRef);

  return {
    disabled,
    element: element.el,
    parts: { control },
  };
}

export type UsePaginationControlReturn = ReturnType<typeof usePaginationControl>;

export type UsePaginationStepControlOptions = Omit<UsePaginationControlOptions, 'action'>;

export function usePaginationFirst(options: UsePaginationStepControlOptions) {
  return usePaginationControl({ ...options, action: 'first' });
}

export function usePaginationPrev(options: UsePaginationStepControlOptions) {
  return usePaginationControl({ ...options, action: 'prev' });
}

export function usePaginationNext(options: UsePaginationStepControlOptions) {
  return usePaginationControl({ ...options, action: 'next' });
}

export function usePaginationLast(options: UsePaginationStepControlOptions) {
  return usePaginationControl({ ...options, action: 'last' });
}

/**
 * Non-interactive gap placeholder (`data-type="ellipsis"`) rendered where pages
 * are collapsed between the current window and the edges.
 */
export function usePaginationEllipsis() {
  const element = useElement<HTMLElement>();

  const ellipsis = definePart(() => ({
    'data-type': 'ellipsis' as const,
    'data-primitives-pagination-ellipsis': '',
  }), element.setRef);

  return {
    element: element.el,
    parts: { ellipsis },
  };
}

export type UsePaginationEllipsisReturn = ReturnType<typeof usePaginationEllipsis>;
