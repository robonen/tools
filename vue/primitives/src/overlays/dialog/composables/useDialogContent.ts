import type { MaybeRefOrGetter } from 'vue';
import type { UseDialogReturn } from './useDialog';
import { useBodyScrollLock } from '@robonen/vue';
import { getActiveElement, hideOthers } from '@robonen/platform/browsers';
import { computed, onScopeDispose, onWatcherCleanup, toValue, watch } from 'vue';
import { useDismissable } from '../../../core/behaviors/useDismissable';
import { useFocusScope } from '../../../core/behaviors/useFocusScope';
import { usePresence } from '../../../core/behaviors/usePresence';
import { definePart, useElement } from '../../../core/parts';
import { useConfig } from '../../../utilities/config-provider';

type OutsideEvent = PointerEvent | MouseEvent | FocusEvent;

export interface UseDialogContentOptions {
  /** The dialog this content belongs to (`useDialog`). */
  dialog: UseDialogReturn;
  /** Keep it rendered while closed too (for your own animations). */
  forceMount?: MaybeRefOrGetter<boolean | undefined>;
  /** @default 'dialog' */
  role?: MaybeRefOrGetter<'dialog' | 'alertdialog' | undefined>;
  /** The id of the element that names it while no title is bound (a popover's trigger). */
  labelledBy?: MaybeRefOrGetter<string | undefined>;
  /** Escape pressed. `preventDefault()` keeps the dialog open. */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  /** A pointer went down outside. `preventDefault()` keeps the dialog open. */
  onPointerDownOutside?: (event: PointerEvent | MouseEvent) => void;
  /** Focus moved outside (non-modal dialogs close on it). `preventDefault()` keeps the dialog open. */
  onFocusOutside?: (event: FocusEvent) => void;
  /** Either of the two above, called first. `preventDefault()` keeps the dialog open. */
  onInteractOutside?: (event: OutsideEvent) => void;
  /** Before focus moves into the content on open. `preventDefault()` keeps it where it is. */
  onOpenAutoFocus?: (event: Event) => void;
  /** Before focus returns to the trigger on close. `preventDefault()` skips it. */
  onCloseAutoFocus?: (event: Event) => void;
  /** Escape or an outside interaction nobody prevented is closing the dialog. */
  onDismiss?: (reason: 'escape' | 'outside', event: Event) => void;
}

/**
 * The window of a dialog. Render it while `rendered` is true: while open and
 * during its exit animation or transition. Focus moves into it on open and
 * back to the trigger on close; Escape and outside interactions close it,
 * unless a handler calls `preventDefault()`. A modal dialog also traps focus,
 * hides the rest of the page from assistive technology, blocks outside
 * pointer events and locks page scroll; a non-modal one closes when focus or
 * a pointer goes elsewhere.
 */
export function useDialogContent(options: UseDialogContentOptions) {
  const { dialog } = options;
  const element = useElement<HTMLElement>();
  const presence = usePresence(dialog.open);
  const rendered = computed(() => presence.isPresent.value || toValue(options.forceMount) === true);

  onScopeDispose(dialog.registerPresence(() => presence.isPresent.value));

  // Behaviors run on the content while it is on screen, not while force-mounted and closed.
  const active = computed(() => (presence.isPresent.value ? element.el.value : null));
  const modal = dialog.modal;

  watch(active, (el) => {
    dialog.contentElement.value = el;

    // Opened without a trigger: focus goes back to what had it.
    if (el && !dialog.triggerElement.value) {
      const previous = getActiveElement();

      if (previous && previous !== previous.ownerDocument.body && !el.contains(previous))
        dialog.triggerElement.value = previous;
    }
  }, { flush: 'sync' });

  // A dialog without a title has no name for screen readers.
  if (__DEV__) {
    watch(active, (el) => {
      if (el && !dialog.hasTitle.value && toValue(options.labelledBy) === undefined)
        console.warn('DialogContent needs a DialogTitle (the title part) so screen readers can name the dialog. Hide it visually instead of leaving it out.');
    }, { flush: 'post' });
  }

  onScopeDispose(() => {
    if (dialog.contentElement.value === element.el.value)
      dialog.contentElement.value = null;
  });

  // Non-modal: an outside pointer down that closed the dialog keeps focus where it went.
  let interactedOutside = false;
  let pointerDownOutside = false;

  const focusScope = useFocusScope({
    element: active,
    trapped: () => modal.value && dialog.open.value,
    loop: true,
    onMountAutoFocus: event => options.onOpenAutoFocus?.(event),
    onUnmountAutoFocus: (event) => {
      options.onCloseAutoFocus?.(event);

      if (!event.defaultPrevented) {
        if (modal.value || !interactedOutside)
          dialog.triggerElement.value?.focus();

        event.preventDefault();
      }

      interactedOutside = false;
      pointerDownOutside = false;
    },
  });

  const dismissable = useDismissable({
    element: active,
    disableOutsidePointerEvents: modal,
    onEscapeKeyDown: event => options.onEscapeKeyDown?.(event),
    onPointerDownOutside: (event) => {
      options.onPointerDownOutside?.(event);

      // A right click (or Ctrl+click) outside a modal dialog opens a menu, not a dismissal.
      if (modal.value && (event.button === 2 || (event.button === 0 && event.ctrlKey)))
        event.preventDefault();
    },
    onFocusOutside: (event) => {
      options.onFocusOutside?.(event);

      // Focus is trapped in a modal dialog; moving it out never closes it.
      if (modal.value)
        event.preventDefault();
    },
    onInteractOutside: (event) => {
      options.onInteractOutside?.(event);

      if (modal.value)
        return;

      if (!event.defaultPrevented) {
        interactedOutside = true;

        if (event.type === 'pointerdown')
          pointerDownOutside = true;
      }

      // The trigger toggles the dialog itself; dismissing first would reopen it.
      const target = event.target as Node | null;

      if (target && dialog.triggerElement.value?.contains(target))
        event.preventDefault();

      // Focus following a pointer down outside is not a second dismissal.
      if (event.type === 'focusin' && pointerDownOutside)
        event.preventDefault();
    },
    onDismiss: (reason, event) => {
      options.onDismiss?.(reason, event);
      dialog.setOpen(false, { reason, source: 'user', event });
    },
  });

  // Modal: the rest of the page is hidden from assistive technology and does not scroll.
  watch(() => (modal.value ? active.value : null), (el) => {
    if (el)
      onWatcherCleanup(hideOthers(el));
  }, { immediate: true, flush: 'post' });

  const { scrollBody } = useConfig();

  watch(() => modal.value && dialog.open.value && active.value !== null, (locked) => {
    if (locked)
      onWatcherCleanup(useBodyScrollLock(scrollBody.value));
  }, { immediate: true, flush: 'post' });

  const content = definePart(() => ({
    id: dialog.contentId.value,
    role: toValue(options.role) ?? 'dialog',
    'aria-modal': modal.value ? 'true' : undefined,
    'aria-labelledby': dialog.hasTitle.value ? dialog.titleId.value : toValue(options.labelledBy),
    'aria-describedby': dialog.hasDescription.value ? dialog.descriptionId.value : undefined,
    'data-state': dialog.open.value ? 'open' : 'closed',
    tabindex: focusScope.tabindex,
    style: dismissable.style.value,
    onKeydown: focusScope.onKeydown,
  }), (value) => {
    element.setRef(value);
    presence.setRef(value);
  });

  return {
    rendered,
    element: element.el,
    parts: { content },
  };
}

export type UseDialogContentReturn = ReturnType<typeof useDialogContent>;
