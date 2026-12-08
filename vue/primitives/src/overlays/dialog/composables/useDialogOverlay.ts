import type { MaybeRefOrGetter } from 'vue';
import type { UseDialogReturn } from './useDialog';
import { computed, onScopeDispose, toValue } from 'vue';
import { usePresence } from '../../../core/behaviors/usePresence';
import { definePart } from '../../../core/parts';

export interface UseDialogOverlayOptions {
  /** The dialog this overlay belongs to (`useDialog`). */
  dialog: UseDialogReturn;
  /** Keep it rendered while closed too (for your own animations). */
  forceMount?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * The layer behind a modal dialog that covers the page. Render it while
 * `rendered` is true: for modal dialogs, while open and during its exit
 * animation or transition.
 */
export function useDialogOverlay(options: UseDialogOverlayOptions) {
  const { dialog } = options;
  const presence = usePresence(dialog.open);

  onScopeDispose(dialog.registerPresence(() => dialog.modal.value && presence.isPresent.value));

  const rendered = computed(() => dialog.modal.value && (presence.isPresent.value || toValue(options.forceMount) === true));

  const overlay = definePart(() => ({
    'data-state': dialog.open.value ? 'open' : 'closed',
    // It sits under the content, above a page whose pointer events are off.
    style: { pointerEvents: 'auto' },
  }), presence.setRef);

  return {
    rendered,
    parts: { overlay },
  };
}

export type UseDialogOverlayReturn = ReturnType<typeof useDialogOverlay>;
