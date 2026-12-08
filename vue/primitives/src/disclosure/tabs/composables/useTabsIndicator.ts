import type { TabsMembership } from './useTabs';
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
      rect.value = undefined;
      return;
    }

    rect.value = tabs.orientation.value === 'horizontal'
      ? { size: tab.offsetWidth, position: tab.offsetLeft }
      : { size: tab.offsetHeight, position: tab.offsetTop };
  }

  watch(
    () => [tabs.listElement.value, tabs.value.value, tabs.orientation.value] as const,
    ([list], _previous, onCleanup) => {
      if (!list || typeof ResizeObserver === 'undefined')
        return;

      const observer = new ResizeObserver(() => measure(list));
      observer.observe(list);

      for (const tab of list.querySelectorAll('[role="tab"]'))
        observer.observe(tab);

      measure(list);
      onCleanup(() => observer.disconnect());
    },
    { immediate: true, flush: 'post' },
  );

  const indicator = definePart(() => ({
    'data-state': tabs.value.value === undefined ? 'inactive' : 'active',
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
