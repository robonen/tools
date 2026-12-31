import type { MaybeRefOrGetter } from 'vue';
import type { TabsMembership, TabsValue } from './useTabs';
import { computed, toValue } from 'vue';
import { useNativeButton } from '../../../core/behaviors/useNativeButton';
import { definePart } from '../../../core/parts';

export interface UseTabsTriggerOptions {
  /** The tabs this tab belongs to (`useTabs`). */
  tabs: TabsMembership;
  /** The value it selects; its panel has the same one. */
  value: MaybeRefOrGetter<TabsValue>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /**
   * Whether the tab will be a native `<button>`, until it is bound (then its
   * tag decides). A non-button tab handles Enter and Space itself.
   *
   * @default true
   */
  nativeButton?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * One tab of a tab list: selects its value on click, Enter or Space, and
 * holds the tab stop while selected. Arrow keys move focus to the next and
 * previous enabled tabs (and select them unless the tabs are manual).
 */
export function useTabsTrigger(options: UseTabsTriggerOptions) {
  const { tabs } = options;
  const value = () => toValue(options.value);
  const disabled = computed(() => tabs.disabled.value || toValue(options.disabled) === true);
  const selected = computed(() => tabs.isSelected(value()));

  const roving = tabs.roving.item({ key: value, disabled: () => disabled.value });

  const native = useNativeButton(roving.element, options.nativeButton);

  const controls = computed(() => {
    const tab = value();
    return tabs.hasPanel(tab) ? tabs.contentId(tab) : undefined;
  });

  function onClick(event: Event): void {
    if (!disabled.value)
      tabs.select(value(), { reason: 'press', source: 'user', event });
  }

  function onKeydown(event: KeyboardEvent): void {
    if (roving.onKeydown(event) || native.value)
      return;

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();

      if (!disabled.value)
        tabs.select(value(), { reason: 'keyboard', source: 'user', event });
    }
  }

  const trigger = definePart(() => {
    const tab = value();
    const isNative = native.value;

    return {
      id: tabs.triggerId(tab),
      type: isNative ? 'button' : undefined,
      role: 'tab',
      'aria-selected': selected.value,
      // Only while the panel is in the page: an id reference must resolve.
      'aria-controls': controls.value,
      'aria-disabled': !isNative && disabled.value ? true : undefined,
      disabled: isNative ? (disabled.value || undefined) : undefined,
      tabindex: roving.tabindex.value,
      'data-state': selected.value ? 'active' : 'inactive',
      'data-disabled': disabled.value ? '' : undefined,
      'data-orientation': tabs.orientation.value,
      'data-value': String(tab),
      onClick,
      onKeydown,
      onFocus: roving.onFocus,
      onBlur: roving.onBlur,
    };
  }, roving.ref);

  return {
    selected,
    disabled,
    element: roving.element,
    parts: { trigger },
  };
}

export type UseTabsTriggerReturn = ReturnType<typeof useTabsTrigger>;
