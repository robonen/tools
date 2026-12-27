import type { MaybeRefOrGetter } from 'vue';
import type { UseNavigationMenuReturn } from './useNavigationMenu';
import { clamp } from '@robonen/stdlib';
import { computed, onScopeDispose, shallowRef, toValue, watch } from 'vue';
import { usePresence } from '../../../core/behaviors/usePresence';
import { definePart, useElement } from '../../../core/parts';

export type NavigationMenuViewportAlign = 'start' | 'center' | 'end';

export interface UseNavigationMenuViewportOptions {
  /** The navigation menu whose panels teleport into this viewport (`useNavigationMenu`). */
  menu: UseNavigationMenuReturn;
  /** Keep mounted regardless of open state. @default false */
  forceMount?: MaybeRefOrGetter<boolean | undefined>;
  /** Alignment relative to the active trigger. @default 'center' */
  align?: MaybeRefOrGetter<NavigationMenuViewportAlign | undefined>;
}

const SCREEN_OFFSET = 10;

/**
 * Shared animated surface that all `NavigationMenuContent` panels of a
 * `useNavigationMenu` teleport into: tracks the active panel's dimensions and
 * clamps its position against all four screen edges relative to the active
 * trigger, exposing `--primitives-navigation-menu-viewport-{width,height,left,top}`.
 */
export function useNavigationMenuViewport(options: UseNavigationMenuViewportOptions) {
  const { menu } = options;
  const element = useElement<HTMLElement>();
  const open = computed(() => menu.value.value !== '');
  const presence = usePresence(open);
  const isPresent = presence.isPresent;
  const rendered = computed(() =>
    isPresent.value || toValue(options.forceMount) === true || !menu.unmountOnHide.value);

  watch([rendered, element.el], ([isRendered, el]) => {
    menu.viewportElement.value = isRendered ? el : null;
  }, { immediate: true, flush: 'sync' });

  onScopeDispose(() => {
    if (menu.viewportElement.value === element.el.value)
      menu.viewportElement.value = null;
  });

  const size = shallowRef<{ width: number; height: number } | undefined>();
  const repositionTick = shallowRef(0);

  function measureContent() {
    const contentEl = menu.activeContentElement.value
      ?? element.el.value?.querySelector<HTMLElement>('[data-state="open"]')
      ?? null;
    if (!contentEl)
      return;
    size.value = { width: contentEl.offsetWidth, height: contentEl.offsetHeight };
  }

  const bump = () => {
    repositionTick.value++;
  };

  watch(
    () => [menu.activeContentElement.value, element.el.value, menu.element.value, menu.value.value] as const,
    ([contentEl, vpEl, rootEl], _prev, onCleanup) => {
      measureContent();
      queueMicrotask(measureContent);

      if (!vpEl && !contentEl)
        return;

      const win = (vpEl ?? contentEl)?.ownerDocument.defaultView;
      win?.addEventListener('resize', bump);

      let contentObserver: ResizeObserver | undefined;
      let layoutObserver: ResizeObserver | undefined;
      if (typeof ResizeObserver !== 'undefined') {
        if (contentEl) {
          contentObserver = new ResizeObserver(measureContent);
          contentObserver.observe(contentEl);
        }
        if (vpEl || rootEl) {
          layoutObserver = new ResizeObserver(bump);
          if (vpEl)
            layoutObserver.observe(vpEl);
          if (rootEl)
            layoutObserver.observe(rootEl);
        }
      }

      onCleanup(() => {
        win?.removeEventListener('resize', bump);
        contentObserver?.disconnect();
        layoutObserver?.disconnect();
      });
    },
    { immediate: true },
  );

  const positionStyle = computed(() => {
    void repositionTick.value;
    const vp = element.el.value;
    const trigger = menu.activeTrigger.value;
    const box = size.value;
    if (!vp || !trigger || !box)
      return undefined;

    const win = vp.ownerDocument.defaultView;
    const triggerRect = trigger.getBoundingClientRect();
    const viewportWidth = box.width;
    const viewportHeight = box.height;
    const align = toValue(options.align) ?? 'center';

    let left: number;
    let top: number;

    if (menu.orientation.value === 'horizontal') {
      if (align === 'start')
        left = triggerRect.left;
      else if (align === 'end')
        left = triggerRect.right - viewportWidth;
      else
        left = triggerRect.left + (triggerRect.width / 2) - (viewportWidth / 2);
      top = triggerRect.bottom;
    }
    else {
      left = triggerRect.right;
      if (align === 'start')
        top = triggerRect.top;
      else if (align === 'end')
        top = triggerRect.bottom - viewportHeight;
      else
        top = triggerRect.top + (triggerRect.height / 2) - (viewportHeight / 2);
    }

    if (win) {
      const maxLeft = win.innerWidth - viewportWidth - SCREEN_OFFSET;
      const maxTop = win.innerHeight - viewportHeight - SCREEN_OFFSET;
      left = clamp(left, SCREEN_OFFSET, Math.max(SCREEN_OFFSET, maxLeft));
      top = clamp(top, SCREEN_OFFSET, Math.max(SCREEN_OFFSET, maxTop));
    }

    return {
      '--primitives-navigation-menu-viewport-width': `${viewportWidth}px`,
      '--primitives-navigation-menu-viewport-height': `${viewportHeight}px`,
      '--primitives-navigation-menu-viewport-left': `${left}px`,
      '--primitives-navigation-menu-viewport-top': `${top}px`,
    };
  });

  const setViewportRef = (value: unknown) => {
    element.setRef(value);
    presence.setRef(value);
  };

  const viewport = definePart(() => ({
    hidden: !isPresent.value ? true : undefined,
    'data-state': open.value ? 'open' : 'closed',
    'data-orientation': menu.orientation.value,
    'data-primitives-navigation-menu-viewport': '',
    style: [
      positionStyle.value,
      !open.value && menu.isRootMenu ? { pointerEvents: 'none' as const } : undefined,
    ],
    onPointerenter: () => {
      menu.onContentEnter();
    },
    onPointerleave: (event: PointerEvent) => {
      if (event.pointerType === 'mouse')
        menu.onContentLeave();
    },
  }), setViewportRef);

  return {
    open,
    isPresent,
    rendered,
    element: element.el,
    parts: { viewport },
  };
}

export type UseNavigationMenuViewportReturn = ReturnType<typeof useNavigationMenuViewport>;
