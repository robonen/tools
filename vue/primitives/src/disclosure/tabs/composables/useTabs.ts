import type { ChangeDetails, ChangeInit, Keymap } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { RovingAction } from '../../../core/behaviors/useRovingFocus';
import { getAccessibleName } from '@robonen/platform/browsers';
import { useControllable, useId } from '@robonen/vue';
import { computed, shallowReactive, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { useRovingFocus } from '../../../core/behaviors/useRovingFocus';
import { definePart, useElement } from '../../../core/parts';
import { useDirection } from '../../../utilities/config-provider/useDirection';

/** A tab's value: strings, or numbers for numeric ids. */
export type TabsValue = string | number;
export type TabsChangeReason = 'press' | 'keyboard';
export type TabsOrientation = 'horizontal' | 'vertical';

export interface UseTabsOptions<V extends TabsValue = TabsValue> {
  /** The controlled selected value; a writable ref is written back. `undefined` leaves it uncontrolled. */
  modelValue?: MaybeRefOrGetter<V | undefined>;
  /** The initially selected value while uncontrolled. */
  defaultValue?: V;
  /** @default 'horizontal' */
  orientation?: MaybeRefOrGetter<TabsOrientation | undefined>;
  /** Reading direction for arrow keys. @default the `ConfigProvider` direction, else `'ltr'` */
  dir?: MaybeRefOrGetter<'ltr' | 'rtl' | undefined>;
  /** Wrap arrow navigation at the ends. @default true */
  loop?: MaybeRefOrGetter<boolean | undefined>;
  /** Disables every tab. */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /**
   * `'automatic'` selects a tab when arrow keys focus it; `'manual'` waits for
   * Enter, Space or a click.
   *
   * @default 'automatic'
   */
  activationMode?: MaybeRefOrGetter<'automatic' | 'manual' | undefined>;
  /** Unmount inactive panels. With `false` they stay in the page, `hidden`. @default true */
  unmountOnHide?: MaybeRefOrGetter<boolean | undefined>;
  /** Key bindings for moving between tabs, on top of the arrows, Home/End and PageUp/PageDown. */
  keymap?: MaybeRefOrGetter<Keymap<RovingAction> | undefined>;
  /** The base of the tab and panel ids. */
  id?: MaybeRefOrGetter<string | undefined>;
  onBeforeChange?: (value: V, details: ChangeDetails<TabsChangeReason>) => void;
  onChange?: (value: V, details: ChangeDetails<TabsChangeReason>) => void;
}

interface Panel {
  value: () => TabsValue;
  rendered: () => boolean;
}

/**
 * Layered panels with one visible at a time, each shown by its tab (WAI-ARIA
 * tabs). Holds the selected value and the roving tab stop of the tab list.
 * Tabs, panels and the indicator join it with `useTabsTrigger`,
 * `useTabsContent` and `useTabsIndicator` (or by nesting the components in
 * `TabsRoot`). Returns the selection, its actions and the `root` and `list`
 * parts.
 *
 * @example
 * const tabs = useTabs({ modelValue: section });
 * const account = useTabsTrigger({ tabs, value: 'account' });
 * const accountPanel = useTabsContent({ tabs, value: 'account' });
 */
export function useTabs<V extends TabsValue = TabsValue>(options: UseTabsOptions<V> = {}) {
  const model = useControllable<V | undefined, TabsChangeReason>({
    value: options.modelValue,
    defaultValue: options.defaultValue,
    // The model starts empty without a default, but a change always carries a tab value.
    onBeforeChange: options.onBeforeChange as ((value: V | undefined, details: ChangeDetails<TabsChangeReason>) => void) | undefined,
    onChange: options.onChange as ((value: V | undefined, details: ChangeDetails<TabsChangeReason>) => void) | undefined,
  });

  const value = model.value;
  const orientation = computed<TabsOrientation>(() => toValue(options.orientation) ?? 'horizontal');
  const dir = useDirection(() => toValue(options.dir));
  const disabled = computed(() => toValue(options.disabled) === true);
  const manual = computed(() => toValue(options.activationMode) === 'manual');
  const unmountOnHide = computed(() => toValue(options.unmountOnHide) !== false);
  const baseId = useId(() => toValue(options.id), 'tabs');

  const listElement = useElement<HTMLElement>();
  const panels = shallowReactive(new Set<Panel>());

  function select(next: TabsValue, details?: ChangeInit<TabsChangeReason>): boolean {
    if (disabled.value)
      return false;

    return model.set(next as V, details);
  }

  const roving = useRovingFocus<TabsValue>({
    orientation,
    dir,
    loop: () => toValue(options.loop),
    disabled,
    preferred: () => value.value,
    keymap: () => toValue(options.keymap),
    onNavigate: (key, event) => {
      if (!manual.value)
        select(key, { reason: 'keyboard', source: 'user', event });
    },
  });

  const triggerId = (tab: TabsValue) => `${baseId.value}-tab-${tab}`;
  const contentId = (tab: TabsValue) => `${baseId.value}-panel-${tab}`;
  const isSelected = (tab: TabsValue) => Object.is(value.value, tab);
  const hasPanel = (tab: TabsValue) => {
    for (const panel of panels) {
      if (Object.is(panel.value(), tab) && panel.rendered())
        return true;
    }
    return false;
  };

  /** Registers a panel, so its tab points at it (`aria-controls`) while it is in the page. Returns the unregister function. */
  function registerPanel(panel: Panel): () => void {
    panels.add(panel);
    return () => panels.delete(panel);
  }

  const root = definePart(() => ({
    dir: dir.value,
    'data-orientation': orientation.value,
    'data-disabled': disabled.value ? '' : undefined,
  }));

  const list = definePart(() => ({
    role: 'tablist',
    'aria-orientation': orientation.value,
    'data-orientation': orientation.value,
  }), listElement.setRef);

  useAgentDescriptor({
    kind: 'tabs',
    element: () => listElement.el.value,
    state: () => ({ value: value.value }),
    disabled: () => disabled.value,
    items: () => roving.entries().map(entry => ({
      value: entry.key,
      label: entry.element ? getAccessibleName(entry.element) : String(entry.key),
      disabled: entry.disabled,
    })),
    actions: { setValue: (next: TabsValue) => select(next, { reason: 'press', source: 'agent' }) },
  });

  return {
    /** The selected value. */
    value,
    orientation,
    dir,
    disabled,
    unmountOnHide,
    /** The tab list element once bound. */
    listElement: listElement.el,
    select,
    isSelected,
    /** The ids of a tab and its panel. */
    triggerId,
    contentId,
    hasPanel,
    registerPanel,
    /** The roving tab stop of the tab list. */
    roving,
    parts: { root, list },
  };
}

export type UseTabsReturn<V extends TabsValue = TabsValue> = ReturnType<typeof useTabs<V>>;

/** What a tab, panel or indicator needs from its tabs: every method takes values of any tab type. */
export type TabsMembership = Pick<
  UseTabsReturn<TabsValue>,
  'value' | 'orientation' | 'disabled' | 'unmountOnHide' | 'listElement' | 'select' | 'isSelected' | 'triggerId' | 'contentId' | 'hasPanel' | 'registerPanel' | 'roving'
>;
