import type { ChangeDetails, ChangeInit, Keymap } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { RovingAction } from '../../../core/behaviors/useRovingFocus';
import type { Direction } from '../../../utilities/config-provider';
import { useControllable } from '@robonen/vue';
import { computed, onScopeDispose, shallowRef, toValue, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { useRovingFocus } from '../../../core/behaviors/useRovingFocus';
import { definePart, useElement } from '../../../core/parts';
import { useDirection } from '../../../utilities/config-provider/useDirection';

export type ToolbarOrientation = 'horizontal' | 'vertical';
export type ToolbarTabStopChangeReason = 'focus' | 'keyboard';

export interface UseToolbarOptions {
  /** Which axis the toolbar lays out along and which arrow keys roam across it. @default 'horizontal' */
  orientation?: MaybeRefOrGetter<ToolbarOrientation | undefined>;
  /** Reading direction for horizontal arrow keys. @default the `ConfigProvider`'s, else `'ltr'` */
  dir?: MaybeRefOrGetter<Direction | undefined>;
  /** Wrap arrow navigation at the ends of the toolbar. @default true */
  loop?: MaybeRefOrGetter<boolean | undefined>;
  /** Disables every control in the toolbar. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Controlled id of the item currently holding the roving tab stop; a writable ref is written back. */
  currentTabStopId?: MaybeRefOrGetter<string | null | undefined>;
  /** Initial tab-stop item id while uncontrolled. */
  defaultCurrentTabStopId?: string;
  /** Prevent scrolling the target item into view on group entry focus. @default false */
  preventScrollOnEntryFocus?: MaybeRefOrGetter<boolean | undefined>;
  /** Extra key bindings for roving navigation (`null` disables a key). */
  keymap?: MaybeRefOrGetter<Keymap<RovingAction> | undefined>;
  /** Fired when keyboard focus lands on the toolbar container before moving to the active item. `preventDefault()` keeps focus on the container. */
  onEntryFocus?: (event: Event) => void;
  onBeforeTabStopChange?: (id: string | null | undefined, details: ChangeDetails<ToolbarTabStopChangeReason>) => void;
  onTabStopChange?: (id: string | null | undefined, details: ChangeDetails<ToolbarTabStopChangeReason>) => void;
}

/**
 * A keyboard-navigable strip of controls — buttons, toggle groups, links, and
 * separators (`role="toolbar"`). Acts as a single tab stop: focusing the
 * toolbar forwards focus to the active enabled control, arrow keys (plus
 * Home, End, PageUp, and PageDown) move across controls while skipping
 * disabled ones, and `Shift+Tab` temporarily drops the container from the tab
 * order so backward tabbing exits cleanly.
 *
 * @example
 * const toolbar = useToolbar({ orientation: 'horizontal' });
 * const cut = useToolbarButton({ toolbar });
 * const sep = useToolbarSeparator({ toolbar });
 */
export function useToolbar(options: UseToolbarOptions = {}) {
  const element = useElement<HTMLElement>();
  const orientation = computed<ToolbarOrientation>(() =>
    toValue(options.orientation) === 'vertical' ? 'vertical' : 'horizontal');
  const dir = useDirection(() => toValue(options.dir));
  const loop = computed(() => toValue(options.loop) !== false);
  const disabled = computed(() => toValue(options.disabled) === true);

  const tabStopModel = useControllable<string | null | undefined, ToolbarTabStopChangeReason>({
    value: options.currentTabStopId,
    defaultValue: options.defaultCurrentTabStopId,
    onBeforeChange: options.onBeforeTabStopChange,
    onChange: options.onTabStopChange,
  });

  if (options.currentTabStopId !== undefined) {
    watch(() => toValue(options.currentTabStopId), (next, prev) => {
      if ((next === undefined || next === null) && prev !== undefined && prev !== null && tabStopModel.value.value === prev)
        tabStopModel.set(next);
    }, { flush: 'sync' });
  }

  const currentTabStopId = tabStopModel.value;

  function setCurrentTabStopId(id: string | null | undefined, details?: ChangeInit<ToolbarTabStopChangeReason>): boolean {
    return tabStopModel.set(id, details);
  }

  const roving = useRovingFocus<string>({
    orientation,
    dir,
    loop,
    disabled,
    preferred: () => currentTabStopId.value ?? undefined,
    keymap: () => toValue(options.keymap),
    onNavigate: (key, event) => {
      setCurrentTabStopId(key, { reason: 'keyboard', source: 'user', event });
    },
  });

  const isTabbingBackOut = shallowRef(false);
  let clickFocus = false;
  let mouseUpTimer: ReturnType<typeof setTimeout> | undefined;

  onScopeDispose(() => {
    clearTimeout(mouseUpTimer);
  });

  function onItemFocus(id: string, event?: FocusEvent) {
    setCurrentTabStopId(id, { reason: 'focus', source: 'user', event });
  }

  function onItemShiftTab() {
    isTabbingBackOut.value = true;
    // Synchronous DOM write so the browser's native Shift+Tab skips the toolbar container immediately.
    element.el.value?.setAttribute('tabindex', '-1');
  }

  const root = definePart(() => ({
    role: 'toolbar',
    tabindex: isTabbingBackOut.value || roving.tabStop.value === undefined ? -1 : 0,
    'aria-orientation': orientation.value,
    'data-orientation': orientation.value,
    'data-disabled': disabled.value ? '' : undefined,
    dir: dir.value,
    onMousedown: () => {
      clickFocus = true;
    },
    onMouseup: () => {
      clearTimeout(mouseUpTimer);
      mouseUpTimer = setTimeout(() => {
        clickFocus = false;
      }, 1);
    },
    onFocus: (event: FocusEvent) => {
      const isKeyboardFocus = !clickFocus;
      clickFocus = false;

      if (event.currentTarget && event.target === event.currentTarget && isKeyboardFocus && !isTabbingBackOut.value) {
        const entryEvent = new CustomEvent('toolbar.entryFocus', { bubbles: false, cancelable: true });
        (event.currentTarget as EventTarget).dispatchEvent(entryEvent);
        options.onEntryFocus?.(entryEvent);

        if (!entryEvent.defaultPrevented) {
          const list = roving.entries().filter(entry => !entry.disabled && entry.element);
          const wanted = currentTabStopId.value ?? roving.tabStop.value;
          const target = list.find(entry => entry.key === wanted)?.element ?? list[0]?.element;
          target?.focus({ preventScroll: toValue(options.preventScrollOnEntryFocus) === true });
        }
      }
    },
    onBlur: () => {
      isTabbingBackOut.value = false;
    },
    onFocusout: (event: FocusEvent) => {
      if (!element.el.value?.contains(event.relatedTarget as Node | null))
        isTabbingBackOut.value = false;
    },
  }), element.setRef);

  useAgentDescriptor({
    kind: 'toolbar',
    element: () => element.el.value,
    state: () => ({}),
    disabled: () => disabled.value,
    actions: {},
  });

  return {
    orientation,
    dir,
    loop,
    disabled,
    currentTabStopId,
    setCurrentTabStopId,
    element: element.el,
    roving,
    onItemFocus,
    onItemShiftTab,
    parts: { root },
  };
}

export type UseToolbarReturn = ReturnType<typeof useToolbar>;
