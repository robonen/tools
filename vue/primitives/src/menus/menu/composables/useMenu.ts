import type { ChangeDetails, ChangeInit } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { Direction } from '../../../utilities/config-provider';
import { getAccessibleName } from '@robonen/platform/browsers';
import { useControllable, useId } from '@robonen/vue';
import { computed, onScopeDispose, shallowReactive, shallowRef, toValue, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { useElement } from '../../../core/parts';
import { useDirection } from '../../../utilities/config-provider/useDirection';
import { usePopper } from '../../../overlays/popper/composables/usePopper';
import { useIsUsingKeyboard } from './keyboard';

/**
 * Why a menu opens or closes: `trigger` (its opener), `select` (an item was
 * chosen), `escape`, `outside`, `hover` (a submenu trigger), `keyboard` (a
 * submenu's open or close key), `parent` (the menu around it closed).
 */
export type MenuChangeReason = 'trigger' | 'select' | 'escape' | 'outside' | 'hover' | 'keyboard' | 'parent';

/** An item as the menu lists it to an agent. */
interface MenuEntry {
  element: () => HTMLElement | null;
  disabled: () => boolean;
  select: () => void;
}

export interface UseMenuOptions {
  /** The controlled open state; a writable ref is written back. `undefined` leaves it uncontrolled. */
  open?: MaybeRefOrGetter<boolean | undefined>;
  /** The initial open state while uncontrolled. @default false */
  defaultOpen?: boolean;
  /** The menu this one opens from (a submenu). Its closing closes this one. */
  parent?: UseMenuReturn;
  /**
   * Whether the open menu takes over the page: traps focus, blocks outside
   * pointer events, locks page scroll and hides the rest from assistive
   * technology. A submenu follows its root. @default true
   */
  modal?: MaybeRefOrGetter<boolean | undefined>;
  /** Reading direction (arrow keys, submenu side). @default the `ConfigProvider`'s, else `'ltr'` */
  dir?: MaybeRefOrGetter<Direction | undefined>;
  /** The base of the content (and submenu trigger) ids. */
  id?: MaybeRefOrGetter<string | undefined>;
  /** What the agent bridge calls it, for a component built on this one. @default 'menu' */
  kind?: string;
  /** The element that opens the menu when its popper anchor is virtual (a context menu's region). */
  opener?: () => HTMLElement | null;
  /** Before the agent opens or closes the menu (e.g. to place a virtual anchor on the opener). */
  onAgentOpen?: (next: boolean) => void;
  onBeforeChange?: (open: boolean, details: ChangeDetails<MenuChangeReason>) => void;
  onChange?: (open: boolean, details: ChangeDetails<MenuChangeReason>) => void;
}

/**
 * A menu of actions (WAI-ARIA menu): the open state, placement against an
 * anchor (`usePopper`), and what its content and items share. The content
 * joins it with `useMenuContent`, the items with `useMenuItem` and its
 * checkbox and radio kinds. A submenu is a menu with a `parent`, opened by a
 * `useMenuSubTrigger` item. Choosing an item closes the whole menu. The menu
 * has no trigger of its own: a dropdown, a context menu or a menubar opens
 * it (`setOpen`).
 *
 * @example
 * const menu = useMenu();
 * const content = useMenuContent({ menu });
 * const { parts: { item } } = useMenuItem({ content, onSelect: save });
 */
export function useMenu(options: UseMenuOptions = {}) {
  const parent = options.parent;

  const model = useControllable<boolean, MenuChangeReason>({
    value: options.open,
    defaultValue: options.defaultOpen ?? false,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const open = model.value;
  const dir = parent ? parent.dir : useDirection(() => toValue(options.dir));
  const modal = parent ? parent.modal : computed(() => toValue(options.modal) !== false);
  /** The top menu: choosing an item closes it. */
  const root: { setOpen: (next: boolean, details?: ChangeInit<MenuChangeReason>) => boolean } = parent ? parent.root : { setOpen };

  const idOf = (part: string) => () => {
    const base = toValue(options.id);
    return base === undefined ? undefined : `${base}-${part}`;
  };
  const contentId = useId(idOf('content'), 'menu-content');
  const triggerId = useId(idOf('trigger'), 'menu-sub-trigger');

  const popper = usePopper();
  const isUsingKeyboard = useIsUsingKeyboard();
  /** The submenu trigger (submenus only), set by `useMenuSubTrigger`. */
  const triggerElement = useElement<HTMLElement>();
  /** The content element, set by the content. */
  const contentElement = shallowRef<HTMLElement | null>(null);

  /** The content while on screen (open, or animating out), registered by the content. */
  const presences = shallowReactive(new Set<() => boolean>());
  /** Whether the menu is on screen: render its portal while true. */
  const rendered = computed(() => open.value || [...presences].some(present => present()));

  function registerPresence(present: () => boolean): () => void {
    presences.add(present);
    return () => presences.delete(present);
  }

  function setOpen(next: boolean, details?: ChangeInit<MenuChangeReason>): boolean {
    return model.set(next, details);
  }

  /** Child submenus opened from this menu, so modal `hideOthers` keeps portaled submenus visible to AT. */
  const children = shallowReactive(new Set<{ readonly treeElements: { readonly value: HTMLElement[] } }>());

  // A submenu closes with the menu it opens from (and stays closed when that reopens).
  if (parent) {
    watch(parent.open, (parentOpen) => {
      if (!parentOpen && open.value)
        setOpen(false, { reason: 'parent' });
    }, { flush: 'sync' });
  }

  const treeElements = computed<HTMLElement[]>(() => {
    const out: HTMLElement[] = [];
    if (contentElement.value)
      out.push(contentElement.value);
    for (const child of children)
      out.push(...child.treeElements.value);
    return out;
  });

  if (parent) {
    const entry = { treeElements };
    parent.registerChild(entry);
    onScopeDispose(() => parent.unregisterChild(entry));
  }

  /** The items of this menu (not of its submenus), for the agent. */
  const entries = shallowReactive(new Set<MenuEntry>());

  /** Lists an item. Returns the remove function. */
  function registerItem(entry: MenuEntry): () => void {
    entries.add(entry);
    return () => entries.delete(entry);
  }

  const listed = () => [...entries]
    .filter(entry => entry.element() !== null)
    .sort((a, b) => (a.element()!.compareDocumentPosition(b.element()!) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));

  useAgentDescriptor({
    kind: options.kind ?? 'menu',
    // Open: the content. Closed: what it opens from (the anchor, the opener, or the submenu trigger).
    element: () => {
      const anchor = popper.anchor.value;
      return contentElement.value
        ?? triggerElement.el.value
        ?? (anchor instanceof Element ? anchor : null)
        ?? options.opener?.()
        ?? null;
    },
    state: () => ({ open: open.value }),
    items: () => listed().map((entry, index) => ({
      value: index,
      label: getAccessibleName(entry.element()!),
      disabled: entry.disabled(),
    })),
    actions: {
      setOpen: (next: boolean) => {
        options.onAgentOpen?.(next);
        return setOpen(next, { reason: 'trigger', source: 'agent' });
      },
      select: (target: number | string) => {
        const items = listed();
        const entry = typeof target === 'number'
          ? items[target]
          : items.find(item => getAccessibleName(item.element()!).toLowerCase() === target.trim().toLowerCase());

        if (entry && !entry.disabled())
          entry.select();
      },
    },
    owns: () => {
      const anchor = popper.anchor.value;
      const opener = options.opener?.();
      return [
        ...(contentElement.value ? [contentElement.value] : []),
        ...(anchor instanceof Element ? [anchor] : []),
        ...(opener && opener !== anchor ? [opener] : []),
      ];
    },
  });

  return {
    open,
    dir,
    modal,
    parent,
    root,
    /** Whether anything of the menu is on screen (render the portal while true). */
    rendered,
    registerPresence,
    registerItem,
    contentId,
    /** The submenu trigger's id (submenus only). */
    triggerId,
    popper,
    /** Whether the last input was the keyboard: a menu opened by keys focuses its first item. */
    isUsingKeyboard,
    triggerElement: triggerElement.el,
    /** Binds the submenu trigger (`useMenuSubTrigger` does it). */
    setTriggerRef: triggerElement.setRef,
    contentElement,
    treeElements,
    registerChild: (child: { readonly treeElements: { readonly value: HTMLElement[] } }) => {
      children.add(child);
    },
    unregisterChild: (child: { readonly treeElements: { readonly value: HTMLElement[] } }) => {
      children.delete(child);
    },
    setOpen,
  };
}

export type UseMenuReturn = ReturnType<typeof useMenu>;
