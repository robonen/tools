import type { MaybeRefOrGetter, Ref } from 'vue';
import type { CheckedState } from './constants';
import { computed, toValue } from 'vue';
import { usePresence } from '../../../core/behaviors/usePresence';
import { definePart } from '../../../core/parts';
import { checkedStateOf, isIndeterminate } from './constants';

export interface UseMenuItemIndicatorOptions {
  /** The state of its item (`checked` of a checkbox or radio item). */
  checked: Readonly<Ref<CheckedState>>;
  /** Keep it rendered while unchecked too (for your own animations). */
  forceMount?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * The mark of a checked (or indeterminate) checkbox or radio item: render the
 * `indicator` part while `rendered` is true (and during its exit animation).
 */
export function useMenuItemIndicator(options: UseMenuItemIndicatorOptions) {
  const shown = computed(() => options.checked.value === true || isIndeterminate(options.checked.value));
  const presence = usePresence(shown);
  const rendered = computed(() => presence.isPresent.value || toValue(options.forceMount) === true);

  const indicator = definePart(() => ({
    'data-state': checkedStateOf(options.checked.value),
  }), presence.setRef);

  return {
    rendered,
    parts: { indicator },
  };
}

export type UseMenuItemIndicatorReturn = ReturnType<typeof useMenuItemIndicator>;
