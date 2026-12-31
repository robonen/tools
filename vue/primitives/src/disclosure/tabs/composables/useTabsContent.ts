import type { MaybeRefOrGetter } from 'vue';
import type { TabsMembership, TabsValue } from './useTabs';
import { computed, onScopeDispose, shallowRef, toValue, watch } from 'vue';
import { usePresence } from '../../../core/behaviors/usePresence';
import { definePart } from '../../../core/parts';

const NO_INITIAL_ANIMATION_STYLE = Object.freeze({ animationName: 'none', transitionDuration: '0s' });

export interface UseTabsContentOptions {
  /** The tabs this panel belongs to (`useTabs`). */
  tabs: TabsMembership;
  /** The value of its tab. */
  value: MaybeRefOrGetter<TabsValue>;
  /** Keep it rendered while inactive too (still `hidden`). */
  forceMount?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * The panel of one tab. Render it while `rendered` is true: while selected,
 * during its exit animation or transition, and always with the tabs'
 * `unmountOnHide: false` (then `hidden` while inactive). A panel selected from
 * the start does not animate in.
 */
export function useTabsContent(options: UseTabsContentOptions) {
  const { tabs } = options;
  const value = () => toValue(options.value);
  const selected = computed(() => tabs.isSelected(value()));
  const presence = usePresence(selected);

  const rendered = computed(() => presence.isPresent.value || !tabs.unmountOnHide.value || toValue(options.forceMount) === true);

  onScopeDispose(tabs.registerPanel({ value, rendered: () => rendered.value }));

  // Selected from the start: no enter animation until the selection changes.
  const settled = shallowRef(!selected.value);
  watch(selected, () => {
    settled.value = true;
  }, { flush: 'sync', once: true });

  const content = definePart(() => {
    const tab = value();

    return {
      id: tabs.contentId(tab),
      role: 'tabpanel',
      'aria-labelledby': tabs.triggerId(tab),
      // Focusable, so keyboard users reach panels without focusable content.
      tabindex: 0,
      hidden: presence.isPresent.value ? undefined : true,
      'data-state': selected.value ? 'active' : 'inactive',
      'data-orientation': tabs.orientation.value,
      style: settled.value ? undefined : NO_INITIAL_ANIMATION_STYLE,
    };
  }, presence.setRef);

  return {
    selected,
    rendered,
    parts: { content },
  };
}

export type UseTabsContentReturn = ReturnType<typeof useTabsContent>;
