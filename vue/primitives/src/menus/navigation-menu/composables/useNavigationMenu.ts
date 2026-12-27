import type { ChangeDetails, ChangeInit } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { Direction } from '../../../utilities/config-provider';
import { getAccessibleName } from '@robonen/platform/browsers';
import { useControllable, useEventListener, useId } from '@robonen/vue';
import { computed, onScopeDispose, shallowReactive, shallowRef, toValue, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { useRovingFocus } from '../../../core/behaviors/useRovingFocus';
import { definePart, useElement } from '../../../core/parts';
import { useDirection } from '../../../utilities/config-provider/useDirection';
import { EVENT_ROOT_CONTENT_DISMISS } from './context';

export type NavigationMenuOrientation = 'horizontal' | 'vertical';
export type NavigationMenuChangeReason = 'trigger' | 'hover' | 'leave' | 'select' | 'escape' | 'outside';

export interface UseNavigationMenuOptions {
  /** Controlled active item value (`''` when closed); a writable ref is written back. */
  modelValue?: MaybeRefOrGetter<string | undefined>;
  /** Initial active item value while uncontrolled. @default '' */
  defaultValue?: string;
  /** Parent navigation menu when this instance is a nested `NavigationMenuSub`. */
  parent?: UseNavigationMenuReturn | null;
  /** Reading direction. @default the `ConfigProvider`'s, else `'ltr'` */
  dir?: MaybeRefOrGetter<Direction | undefined>;
  /** Layout and arrow-navigation axis. @default 'horizontal' */
  orientation?: MaybeRefOrGetter<NavigationMenuOrientation | undefined>;
  /** Accessible label of the root `<nav>` landmark when none is supplied. @default 'Main' (root only) */
  ariaLabel?: MaybeRefOrGetter<string | undefined>;
  /** Delay (ms) between hovering a trigger and opening its panel. @default 200 */
  delayDuration?: MaybeRefOrGetter<number | undefined>;
  /** Window (ms) after leaving a trigger during which switching skips `delayDuration`. @default 300 */
  skipDelayDuration?: MaybeRefOrGetter<number | undefined>;
  /** Disable opening/toggling panels on mouse click. @default false */
  disableClickTrigger?: MaybeRefOrGetter<boolean | undefined>;
  /** Disable opening panels on mouse hover. @default false */
  disableHoverTrigger?: MaybeRefOrGetter<boolean | undefined>;
  /** Disable closing when the pointer leaves the menu/content. @default false */
  disablePointerLeaveClose?: MaybeRefOrGetter<boolean | undefined>;
  /** Unmount closed content panels (`false` keeps them `hidden`). @default true */
  unmountOnHide?: MaybeRefOrGetter<boolean | undefined>;
  onBeforeChange?: (value: string, details: ChangeDetails<NavigationMenuChangeReason>) => void;
  onChange?: (value: string, details: ChangeDetails<NavigationMenuChangeReason>) => void;
}

const LIST_WRAPPER_STYLE = Object.freeze({ position: 'relative' as const });

function byDocumentOrder(a: HTMLElement, b: HTMLElement): number {
  if (a === b)
    return 0;
  return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}

/**
 * A site navigation landmark (`<nav>`) or nested sub-navigation containing
 * links and disclosure mega-menu panels (`NavigationMenuContent`), optionally
 * rendered into a shared animated `NavigationMenuViewport` with an active
 * trigger `NavigationMenuIndicator`.
 *
 * @example
 * const nav = useNavigationMenu();
 * const products = useNavigationMenuItem({ menu: nav, value: 'products' });
 * const trigger = useNavigationMenuTrigger({ item: products });
 * const content = useNavigationMenuContent({ item: products });
 */
export function useNavigationMenu(options: UseNavigationMenuOptions = {}) {
  const parent = options.parent ?? null;
  const isRootMenu = parent === null;
  const element = useElement<HTMLElement>();
  const indicatorTrack = useElement<HTMLElement>();
  const listElement = useElement<HTMLElement>();
  const viewportElement = shallowRef<HTMLElement | null>(null);
  const activeContentElement = shallowRef<HTMLElement | null>(null);

  const dir = parent ? parent.dir : useDirection(() => toValue(options.dir));
  const orientation = computed<NavigationMenuOrientation>(() =>
    toValue(options.orientation) === 'vertical' ? 'vertical' : 'horizontal');
  const disableClickTrigger = parent
    ? parent.disableClickTrigger
    : computed(() => toValue(options.disableClickTrigger) === true);
  const disableHoverTrigger = parent
    ? parent.disableHoverTrigger
    : computed(() => toValue(options.disableHoverTrigger) === true);
  const disablePointerLeaveClose = parent
    ? parent.disablePointerLeaveClose
    : computed(() => toValue(options.disablePointerLeaveClose) === true);
  const unmountOnHide = parent
    ? parent.unmountOnHide
    : computed(() => toValue(options.unmountOnHide) !== false);

  const baseId = useId(undefined, isRootMenu ? 'primitives-navigation-menu' : 'primitives-navigation-menu-sub');
  const previousValue = shallowRef('');

  const model = useControllable<string, NavigationMenuChangeReason>({
    value: options.modelValue,
    defaultValue: options.defaultValue ?? '',
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  if (options.modelValue !== undefined) {
    watch(() => toValue(options.modelValue), (next, prev) => {
      if (next === undefined && prev !== undefined && model.value.value === prev)
        model.set('');
    }, { flush: 'sync' });
  }

  const value = model.value;

  function commitValue(next: string, details?: ChangeInit<NavigationMenuChangeReason>): boolean {
    if (next === value.value)
      return false;

    const current = value.value;
    const changed = model.set(next, details);
    if (changed)
      previousValue.value = current;
    return changed;
  }

  // Trigger elements registered by value (for activeTrigger, motion direction, and outside-click guard).
  const triggers = shallowReactive(new Map<string, () => HTMLElement | null>());

  function registerTrigger(itemValue: () => string, getEl: () => HTMLElement | null): () => void {
    let registeredKey = itemValue();
    triggers.set(registeredKey, getEl);

    const stopWatch = watch(itemValue, (nextKey, oldKey) => {
      if (oldKey && triggers.get(oldKey) === getEl)
        triggers.delete(oldKey);
      registeredKey = nextKey;
      triggers.set(nextKey, getEl);
    }, { flush: 'sync' });

    return () => {
      stopWatch();
      if (triggers.get(registeredKey) === getEl)
        triggers.delete(registeredKey);
    };
  }

  const activeTrigger = computed<HTMLElement | null>(() => {
    const current = value.value;
    if (!current)
      return null;
    return triggers.get(current)?.() ?? null;
  });

  /** Ordered item values of all mounted triggers in document order. */
  function triggerOrder(): string[] {
    const pairs: Array<{ key: string; el: HTMLElement }> = [];
    for (const [key, getEl] of triggers) {
      const el = getEl();
      if (el)
        pairs.push({ key, el });
    }
    pairs.sort((a, b) => byDocumentOrder(a.el, b.el));
    return pairs.map(p => p.key);
  }

  function isTriggerTarget(target: Node | null): boolean {
    if (!target)
      return false;
    for (const getEl of triggers.values()) {
      if (getEl()?.contains(target))
        return true;
    }
    return false;
  }

  // Hover open / close debounce & skip-delay window (root only; submenus switch immediately).
  let debounceTimer: ReturnType<typeof setTimeout> | undefined;
  let skipDelayTimer: ReturnType<typeof setTimeout> | undefined;
  const isDelaySkipped = shallowRef(false);

  function clearDebounce() {
    if (debounceTimer !== undefined) {
      clearTimeout(debounceTimer);
      debounceTimer = undefined;
    }
  }

  function clearSkipDelay() {
    if (skipDelayTimer !== undefined) {
      clearTimeout(skipDelayTimer);
      skipDelayTimer = undefined;
    }
  }

  function triggerSkipDelay() {
    clearSkipDelay();
    isDelaySkipped.value = true;
    skipDelayTimer = setTimeout(() => {
      isDelaySkipped.value = false;
      skipDelayTimer = undefined;
    }, toValue(options.skipDelayDuration) ?? 300);
  }

  function debouncedSet(next: string, reason: NavigationMenuChangeReason) {
    clearDebounce();
    const delay = (value.value !== '' || isDelaySkipped.value)
      ? 150
      : (toValue(options.delayDuration) ?? 200);

    debounceTimer = setTimeout(() => {
      debounceTimer = undefined;
      commitValue(next, { reason, source: 'user' });
    }, delay);
  }

  onScopeDispose(() => {
    clearDebounce();
    clearSkipDelay();
  });

  function onTriggerEnter(itemValue: string) {
    if (isRootMenu)
      debouncedSet(itemValue, 'hover');
    else
      commitValue(itemValue, { reason: 'hover', source: 'user' });
  }

  function onTriggerLeave() {
    if (!isRootMenu)
      return;
    triggerSkipDelay();
    debouncedSet('', 'leave');
  }

  function onContentEnter() {
    if (isRootMenu)
      clearDebounce();
  }

  function onContentLeave() {
    if (isRootMenu && !disablePointerLeaveClose.value)
      debouncedSet('', 'leave');
  }

  function selectItem(next: string, details?: ChangeInit<NavigationMenuChangeReason>): boolean {
    clearDebounce();
    return commitValue(next, details);
  }

  function dismiss(details?: ChangeInit<NavigationMenuChangeReason>): boolean {
    clearDebounce();
    return commitValue('', details);
  }

  // Root menu closes when a link dispatches `navigationMenu.rootContentDismiss`.
  if (isRootMenu) {
    useEventListener(element.el, EVENT_ROOT_CONTENT_DISMISS, (event: Event) => {
      dismiss({ reason: 'select', source: 'user', event });
    });
  }

  const roving = useRovingFocus<string>({
    orientation,
    dir,
    loop: false,
  });

  const root = definePart(() => ({
    'aria-label': isRootMenu ? (toValue(options.ariaLabel) ?? 'Main') : toValue(options.ariaLabel),
    'data-orientation': orientation.value,
    dir: isRootMenu ? dir.value : undefined,
    'data-primitives-navigation-menu': '',
  }), element.setRef);

  const listWrapper = definePart(() => ({
    'data-primitives-navigation-menu-list-wrapper': '',
    style: LIST_WRAPPER_STYLE,
  }), indicatorTrack.setRef);

  const list = definePart(() => ({
    'data-orientation': orientation.value,
    'data-primitives-navigation-menu-list': '',
  }), listElement.setRef);

  if (isRootMenu) {
    useAgentDescriptor({
      kind: 'navigation-menu',
      element: () => element.el.value,
      state: () => ({ value: value.value || null, open: value.value !== '' }),
      items: () => triggerOrder().map((key) => {
        const el = triggers.get(key)?.();
        return {
          value: key,
          label: el ? getAccessibleName(el) : key,
          disabled: el ? el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true' : false,
        };
      }),
      actions: {
        setValue: (next: string) => selectItem(next, { reason: 'trigger', source: 'agent' }),
        close: () => dismiss({ reason: 'trigger', source: 'agent' }),
      },
    });
  }

  return {
    isRootMenu,
    parent,
    value,
    previousValue,
    baseId,
    dir,
    orientation,
    disableClickTrigger,
    disableHoverTrigger,
    disablePointerLeaveClose,
    unmountOnHide,
    element: element.el,
    indicatorTrack: indicatorTrack.el,
    listElement: listElement.el,
    viewportElement,
    activeContentElement,
    activeTrigger,
    roving,
    registerTrigger,
    triggerOrder,
    isTriggerTarget,
    onTriggerEnter,
    onTriggerLeave,
    onContentEnter,
    onContentLeave,
    selectItem,
    dismiss,
    parts: { root, listWrapper, list },
  };
}

export type UseNavigationMenuReturn = ReturnType<typeof useNavigationMenu>;
