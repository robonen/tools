import type { MaybeRefOrGetter } from 'vue';
import type { PartBindings, PartRef } from '../../../core/parts';
import type { UsePopperReturn } from './usePopper';
import type { UsePopperContentOptions } from './usePopperContent';
import { computed, toValue } from 'vue';
import { useDismissable } from '../../../core/behaviors/useDismissable';
import { useFocusScope } from '../../../core/behaviors/useFocusScope';
import { combineRefs, definePart, mergeParts, useElement } from '../../../core/parts';
import { usePopperContent } from './usePopperContent';

export interface UsePopperPopupContentOptions extends Omit<UsePopperContentOptions, 'popper'> {
  popper: UsePopperReturn;
  open: MaybeRefOrGetter<boolean>;
  /** Element whose clicks/focus do not dismiss the popup (trigger button or combobox input). */
  ignoreOutside?: MaybeRefOrGetter<HTMLElement | null | undefined>;
  /** Called when the user presses Escape or interacts outside. */
  onDismiss: (event: Event) => void;
  /** Whether to attach a `useFocusScope` that returns focus to `returnFocusTo` on close. */
  focusScope?: boolean;
  /** Element to focus when the popup closes via Escape/dismiss (not when clicking another focusable). */
  returnFocusTo?: MaybeRefOrGetter<HTMLElement | null | undefined>;
  /** Extra `PartRef` (e.g. `usePresence().setRef`) combined stably with the content ref. */
  extraRef?: PartRef;
  /** Additional attributes merged onto the content part. */
  attrs: () => PartBindings;
}

/**
 * Shared dismissable popper content behavior for floating pickers and dropdowns
 * (`ColorPicker`, `DateRangePicker`, `Autocomplete`). Combines `usePopperContent`,
 * `useDismissable` (preserving `dismissable.style` and ignoring clicks on the trigger/input),
 * optional `useFocusScope`, and stable `combineRefs` wiring for VDOM and Vapor.
 */
export function usePopperPopupContent(options: UsePopperPopupContentOptions) {
  const {
    popper,
    open,
    ignoreOutside,
    onDismiss,
    focusScope: enableFocusScope,
    returnFocusTo,
    extraRef,
    attrs,
    ...popperOptions
  } = options;
  const element = useElement<HTMLElement>();
  const isOpen = computed(() => toValue(open));
  const active = computed(() => (isOpen.value ? element.el.value : null));
  let dismissedByOutside = false;

  const popperContent = usePopperContent({
    popper,
    ...popperOptions,
  });

  const dismissable = useDismissable({
    element: active,
    onInteractOutside: (event) => {
      const target = event.target as Node | null;
      const ignored = toValue(ignoreOutside);
      if (target && ignored?.contains(target)) {
        event.preventDefault();
        return;
      }
      dismissedByOutside = true;
    },
    onDismiss: (event) => {
      onDismiss(event);
    },
  });

  const focusScope = enableFocusScope
    ? useFocusScope({
        element: active,
        trapped: false,
        loop: true,
        onUnmountAutoFocus: (event) => {
          event.preventDefault();
          const shouldReturn = !dismissedByOutside;
          dismissedByOutside = false;
          if (shouldReturn)
            toValue(returnFocusTo)?.focus({ preventScroll: true });
        },
      })
    : null;

  const content = definePart(() => {
    const base = mergeParts(
      popperContent.parts.content.value,
      dismissable.style.value ? { style: dismissable.style.value } : null,
      focusScope
        ? {
            tabindex: focusScope.tabindex,
            onKeydown: focusScope.onKeydown,
          }
        : null,
      attrs(),
    );
    if (extraRef)
      base.ref = combineRefs(base.ref as PartRef | undefined, extraRef);
    return base;
  }, element.setRef);

  return {
    element: element.el,
    parts: {
      wrapper: popperContent.parts.wrapper,
      content,
    },
  };
}
