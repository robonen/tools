import type { UseDialogContentOptions } from '../../dialog/composables/useDialogContent';
import type { UseDrawerReturn } from './useDrawer';
import { isClient } from '@robonen/platform/multi';
import { computed, shallowRef, watch, watchEffect } from 'vue';
import { definePart, mergeParts } from '../../../core/parts';
import { useDialogContent } from '../../dialog/composables/useDialogContent';
import { useScaleBackground } from '../engine/useScaleBackground';

export interface UseDrawerContentOptions extends Omit<UseDialogContentOptions, 'dialog' | 'role'> {
  /** The drawer this content belongs to (`useDrawer`). */
  drawer: UseDrawerReturn;
}

/**
 * The drawer panel: a `useDialogContent` that follows the pointer. A drag
 * moves it, the release settles it on a snap point, back in place, or closes
 * it past the threshold (or on a fling). Focus stays where it was on open
 * (the panel slides in; the user moves into it). A click outside closes only
 * a modal, dismissible drawer; Escape only a dismissible one. Carries the
 * `data-drawer-*` attributes the stylesheet animates; mark children that must
 * not start a drag with `data-drawer-no-drag`.
 */
export function useDrawerContent(options: UseDrawerContentOptions) {
  const { drawer } = options;

  const dialogContent = useDialogContent({
    ...options,
    dialog: drawer,
    onOpenAutoFocus: (event) => {
      options.onOpenAutoFocus?.(event);
      event.preventDefault();
    },
    onPointerDownOutside: (event) => {
      options.onPointerDownOutside?.(event);

      if (!drawer.modal.value || event.defaultPrevented) {
        event.preventDefault();
        return;
      }

      drawer.keyboardIsOpen.value = false;

      if (!drawer.dismissible.value)
        event.preventDefault();
    },
    onEscapeKeyDown: (event) => {
      options.onEscapeKeyDown?.(event);

      if (!drawer.dismissible.value)
        event.preventDefault();
    },
  });

  watch(dialogContent.element, (el) => {
    drawer.drawerRef.value = el ?? undefined;
  }, { immediate: true, flush: 'sync' });

  useScaleBackground(drawer);

  // Snap points get their transition one frame after mount, so the first position does not animate.
  const delayedSnapPoints = shallowRef(false);

  watchEffect(() => {
    if (drawer.hasSnapPoints.value && isClient) {
      requestAnimationFrame(() => {
        delayedSnapPoints.value = true;
      });
    }
  });

  const snapPointHeight = computed(() => {
    const offset = drawer.snapPointsOffset.value[0];
    return typeof offset === 'number' && Number.isFinite(offset) ? `${offset}px` : '0px';
  });

  const content = definePart(() => mergeParts(dialogContent.parts.content.value, {
    'data-drawer': '',
    'data-drawer-direction': drawer.direction.value,
    'data-drawer-delayed-snap-points': delayedSnapPoints.value ? 'true' : 'false',
    'data-drawer-snap-points': drawer.open.value && drawer.hasSnapPoints.value ? 'true' : 'false',
    'data-swiping': drawer.isAllowedToDrag.value ? 'true' : undefined,
    style: { '--snap-point-height': snapPointHeight.value },
    onPointerdown: (event: PointerEvent) => {
      if (!drawer.handleOnly.value)
        drawer.onPress(event);
    },
    onPointermove: (event: PointerEvent) => {
      if (!drawer.handleOnly.value)
        drawer.onDrag(event);
    },
    onPointerup: drawer.onRelease,
    onPointercancel: drawer.onCancel,
    onLostpointercapture: drawer.onCancel,
  }));

  return {
    rendered: dialogContent.rendered,
    element: dialogContent.element,
    parts: { content },
  };
}

export type UseDrawerContentReturn = ReturnType<typeof useDrawerContent>;
