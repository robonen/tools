import type { UseDialogOverlayOptions } from '../../dialog/composables/useDialogOverlay';
import type { UseDrawerReturn } from './useDrawer';
import { watch } from 'vue';
import { definePart, mergeParts, useElement } from '../../../core/parts';
import { useDialogOverlay } from '../../dialog/composables/useDialogOverlay';

export interface UseDrawerOverlayOptions extends Omit<UseDialogOverlayOptions, 'dialog'> {
  /** The drawer this overlay belongs to (`useDrawer`). */
  drawer: UseDrawerReturn;
}

/**
 * The layer behind a modal drawer. Fades with the drag, and with snap points
 * from `fadeFromIndex` on.
 */
export function useDrawerOverlay(options: UseDrawerOverlayOptions) {
  const { drawer } = options;
  const dialogOverlay = useDialogOverlay({ ...options, dialog: drawer });
  const element = useElement<HTMLElement>();

  watch(element.el, (el) => {
    drawer.overlayRef.value = el ?? undefined;
  }, { flush: 'sync' });

  const overlay = definePart(() => mergeParts(dialogOverlay.parts.overlay.value, {
    'data-drawer-overlay': '',
    'data-drawer-snap-points': drawer.open.value && drawer.hasSnapPoints.value ? 'true' : 'false',
    'data-drawer-snap-points-overlay': drawer.open.value && drawer.shouldFade.value ? 'true' : 'false',
    'data-swiping': drawer.isAllowedToDrag.value ? 'true' : undefined,
    ref: element.setRef,
  }));

  return {
    rendered: dialogOverlay.rendered,
    parts: { overlay },
  };
}

export type UseDrawerOverlayReturn = ReturnType<typeof useDrawerOverlay>;
