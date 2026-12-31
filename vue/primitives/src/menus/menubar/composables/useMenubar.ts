import type { ChangeDetails, ChangeInit, Keymap } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { RovingAction } from '../../../core/behaviors/useRovingFocus';
import type { Direction } from '../../../utilities/config-provider';
import { getAccessibleName, getActiveElement, getOwnerDocument } from '@robonen/platform/browsers';
import { useControllable } from '@robonen/vue';
import { computed, shallowRef, toValue, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { useRovingFocus } from '../../../core/behaviors/useRovingFocus';
import { useTypeahead } from '../../../core/behaviors/useTypeahead';
import { definePart, useElement } from '../../../core/parts';
import { useDirection } from '../../../utilities/config-provider/useDirection';

/**
 * Why the active menu in a menubar changes: `trigger` (pressing a bar trigger),
 * `hover` (moving the pointer onto another trigger while one menu is open),
 * `keyboard` (cross-menu arrow navigation inside open content), `select` (an
 * item was chosen), `escape`, or `outside`.
 */
export type MenubarChangeReason = 'trigger' | 'hover' | 'keyboard' | 'select' | 'escape' | 'outside';

export interface UseMenubarOptions {
  /** The controlled active menu value; a writable ref is written back. `undefined` leaves it uncontrolled. */
  modelValue?: MaybeRefOrGetter<string | undefined>;
  /** The initially open menu value while uncontrolled. */
  defaultValue?: string;
  /** Reading direction for arrow keys and submenu placement. @default the `ConfigProvider`'s, else `'ltr'` */
  dir?: MaybeRefOrGetter<Direction | undefined>;
  /** Wrap horizontal arrow navigation at the ends of the bar. @default true */
  loop?: MaybeRefOrGetter<boolean | undefined>;
  /** Disables every trigger in the menubar. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Extra key bindings for trigger navigation (`null` disables a key). */
  keymap?: MaybeRefOrGetter<Keymap<RovingAction> | undefined>;
  onBeforeChange?: (value: string | undefined, details: ChangeDetails<MenubarChangeReason>) => void;
  onChange?: (value: string | undefined, details: ChangeDetails<MenubarChangeReason>) => void;
}

/**
 * A horizontal bar of pull-down menus (WAI-ARIA menubar): holds which menu is
 * currently open (at most one), maintains a single roving tab stop across the
 * triggers, supports trigger-level typeahead, and switches between menus via
 * horizontal arrow keys or pointer hover while a menu is open. Each menu joins
 * the bar with `useMenubarMenu`, `useMenubarTrigger`, and `useMenubarContent`.
 *
 * @example
 * const menubar = useMenubar();
 * const file = useMenubarMenu({ menubar, value: 'file' });
 * const fileTrigger = useMenubarTrigger({ menu: file });
 * const fileContent = useMenubarContent({ menu: file });
 */
export function useMenubar(options: UseMenubarOptions = {}) {
  const element = useElement<HTMLElement>();

  const model = useControllable<string | undefined, MenubarChangeReason>({
    value: options.modelValue,
    defaultValue: options.defaultValue,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  if (options.modelValue !== undefined) {
    watch(() => toValue(options.modelValue), (next, prev) => {
      if (next === undefined && prev !== undefined && model.value.value === prev)
        model.set(undefined);
    }, { flush: 'sync' });
  }

  const value = model.value;
  const dir = useDirection(() => toValue(options.dir));
  const loop = computed(() => toValue(options.loop) !== false);
  const disabled = computed(() => toValue(options.disabled) === true);
  const lastTabStop = shallowRef<string | undefined>(options.defaultValue);

  const isOpen = (menuValue: string) => value.value === menuValue;

  function rememberTabStop(menuValue: string) {
    lastTabStop.value = menuValue;
  }

  function setValue(next: string | undefined, details?: ChangeInit<MenubarChangeReason>): boolean {
    if (next !== undefined && disabled.value)
      return false;

    if (next !== undefined)
      lastTabStop.value = next;

    return model.set(next, details);
  }

  function openMenu(menuValue: string, details?: ChangeInit<MenubarChangeReason>): boolean {
    return setValue(menuValue, details);
  }

  /**
   * Closes the active menu. Passing `menuValue` ensures a stale menu dismissing
   * mid-switch cannot clobber a sibling menu that just opened.
   */
  function closeMenu(menuValue?: string, details?: ChangeInit<MenubarChangeReason>): boolean {
    if (menuValue !== undefined && value.value !== menuValue)
      return false;

    return setValue(undefined, details);
  }

  function toggleMenu(menuValue: string, details?: ChangeInit<MenubarChangeReason>): boolean {
    if (disabled.value)
      return false;

    lastTabStop.value = menuValue;
    return model.set(value.value === menuValue ? undefined : menuValue, details);
  }

  const roving = useRovingFocus<string>({
    orientation: 'horizontal',
    dir,
    loop,
    disabled,
    preferred: () => value.value ?? lastTabStop.value,
    keymap: () => toValue(options.keymap),
  });

  const typeahead = useTypeahead({
    items: () => roving.entries().filter(entry => !entry.disabled && entry.element),
    text: entry => entry.element?.dataset['textValue'] ?? entry.element?.textContent?.trim() ?? '',
  });

  /** Opens the enabled menu adjacent to `from` (`+1` forward, `-1` backward in reading order). */
  function openAdjacent(from: string, step: -1 | 1, details?: ChangeInit<MenubarChangeReason>): string | undefined {
    if (disabled.value)
      return undefined;

    const list = roving.entries().filter(entry => !entry.disabled);

    if (list.length === 0)
      return undefined;

    const index = list.findIndex(entry => entry.key === from);
    let nextIndex = index === -1 ? (step === 1 ? 0 : list.length - 1) : index + step;

    if (nextIndex < 0 || nextIndex >= list.length) {
      if (!loop.value)
        return undefined;

      nextIndex = (nextIndex + list.length) % list.length;
    }

    const next = list[nextIndex]?.key;

    if (next !== undefined && next !== from)
      setValue(next, details);

    return next;
  }

  const root = definePart(() => ({
    role: 'menubar',
    'aria-orientation': 'horizontal',
    'data-orientation': 'horizontal',
    'data-disabled': disabled.value ? '' : undefined,
    dir: dir.value,
    onKeydown: (event: KeyboardEvent) => {
      if (disabled.value || event.defaultPrevented || !typeahead.isTypeaheadKey(event))
        return;

      const active = getActiveElement(getOwnerDocument(element.el.value));
      const entries = roving.entries().filter(entry => !entry.disabled && entry.element);
      const current = entries.find(entry => entry.element === active);

      if (!current)
        return;

      const match = typeahead.type(event.key, current);

      if (match?.element && match.element !== current.element) {
        lastTabStop.value = match.key;
        match.element.focus({ preventScroll: true });
      }
    },
  }), element.setRef);

  useAgentDescriptor({
    kind: 'menubar',
    element: () => element.el.value,
    state: () => ({ value: value.value ?? null, open: value.value !== undefined }),
    disabled: () => disabled.value,
    items: () => roving.entries().map(entry => ({
      value: entry.key,
      label: entry.element ? getAccessibleName(entry.element) : entry.key,
      disabled: entry.disabled,
    })),
    actions: {
      setValue: (next: string) => setValue(next, { reason: 'trigger', source: 'agent' }),
      close: () => setValue(undefined, { reason: 'trigger', source: 'agent' }),
    },
  });

  return {
    /** The active (open) menu value, or `undefined` when all menus are closed. */
    value,
    dir,
    loop,
    disabled,
    element: element.el,
    roving,
    isOpen,
    setValue,
    openMenu,
    closeMenu,
    toggleMenu,
    openAdjacent,
    rememberTabStop,
    parts: { root },
  };
}

export type UseMenubarReturn = ReturnType<typeof useMenubar>;
