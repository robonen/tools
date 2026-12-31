import type { TabsMembership } from './useTabs';
import { shallowEqualArray } from '@robonen/stdlib';
import { useResizeObserver } from '@robonen/vue';
import { computed, shallowRef, watch } from 'vue';
import { definePart } from '../../../core/parts';

export interface UseTabsIndicatorOptions {
  /** The tabs whose selected tab it follows (`useTabs`). */
  tabs: TabsMembership;
}

/**
 * A visual cue that follows the selected tab, like a sliding underline. Its
 * part carries the tab's size and offset in the list as
 * `--tabs-indicator-size` and `--tabs-indicator-position` (width and left,
 * or height and top when vertical), measured again when the list or a tab
 * resizes. Render it inside the list while `measured` is true.
 */
export function useTabsIndicator(options: UseTabsIndicatorOptions) {
  const { tabs } = options;
  const rect = shallowRef<{ size: number; position: number }>();

  function measure(list: HTMLElement) {
    const tab = list.querySelector<HTMLElement>('[role="tab"][data-state="active"]');

    if (!tab) {
      if (rect.value !== undefined)
        rect.value = undefined;
      return;
    }

    const size = tabs.orientation.value === 'horizontal' ? tab.offsetWidth : tab.offsetHeight;
    const position = tabs.orientation.value === 'horizontal' ? tab.offsetLeft : tab.offsetTop;
    const prev = rect.value;
    if (prev && prev.size === size && prev.position === position)
      return;

    rect.value = { size, position };
  }

  const targets = computed<HTMLElement[]>((prev) => {
    const list = tabs.listElement.value;
    // Touching value/orientation keeps tab list queries refreshed when tabs change.
    void tabs.value.value;
    void tabs.orientation.value;
    if (!list)
      return prev && prev.length === 0 ? prev : [];
    const next = [list, ...list.querySelectorAll<HTMLElement>('[role="tab"]')];
    return shallowEqualArray(prev, next) ? prev! : next;
  });

  useResizeObserver(targets, () => {
    const list = tabs.listElement.value;
    if (list)
      measure(list);
  });

  watch(
    [tabs.listElement, tabs.value, tabs.orientation],
    ([list]) => {
      if (list)
        measure(list);
    },
    { immediate: true, flush: 'post' },
  );

  const hasValue = computed(() => tabs.value.value !== undefined);

  const indicator = definePart(() => ({
    'data-state': hasValue.value ? 'active' : 'inactive',
    'data-orientation': tabs.orientation.value,
    style: rect.value
      ? { '--tabs-indicator-size': `${rect.value.size}px`, '--tabs-indicator-position': `${rect.value.position}px` }
      : undefined,
  }));

  return {
    /** Whether the selected tab has been measured (render the indicator from then on). */
    measured: computed(() => rect.value !== undefined),
    parts: { indicator },
  };
}

export type UseTabsIndicatorReturn = ReturnType<typeof useTabsIndicator>;
