import type { Keymap } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { UsePopperAnchorOptions } from '../../../overlays/popper/composables/usePopperAnchor';
import type { ComboboxMembership } from './useCombobox';
import { useId, useKeymap } from '@robonen/vue';
import { computed, nextTick, onScopeDispose, shallowRef, toValue, watch } from 'vue';
import { definePart, useElement } from '../../../core/parts';
import { usePopperAnchor } from '../../../overlays/popper/composables/usePopperAnchor';
import { isTruthy } from './filter';

export type ComboboxNavAction = 'next' | 'prev' | 'first' | 'last' | 'pageDown' | 'pageUp';

const DEFAULT_COMBOBOX_KEYMAP: Keymap<ComboboxNavAction> = {
  ArrowDown: 'next',
  ArrowUp: 'prev',
  Home: 'first',
  End: 'last',
  PageDown: 'pageDown',
  PageUp: 'pageUp',
};

export interface UseComboboxAnchorOptions {
  /** The combobox (`useCombobox`). */
  combobox: ComboboxMembership;
  /** Optional virtual or external reference element for positioning. */
  reference?: UsePopperAnchorOptions['reference'];
}

/**
 * Positioning anchor wrapping `ComboboxInput` (and optional `ComboboxTrigger` /
 * `ComboboxCancel`). Connects to `combobox.popper` and marks the outside-blur
 * boundary.
 */
export function useComboboxAnchor(options: UseComboboxAnchorOptions) {
  const { combobox } = options;
  const popperAnchor = usePopperAnchor({
    popper: combobox.popper,
    reference: options.reference,
  });

  const popperRef = popperAnchor.parts.anchor.value.ref;
  const setAnchorRef = (val: unknown) => {
    popperRef?.(val);
    const htmlEl = val instanceof HTMLElement ? val : null;
    combobox.anchorElement.value = htmlEl;
  };

  onScopeDispose(() => {
    combobox.anchorElement.value = null;
  });

  const anchor = definePart(() => ({
    'data-primitives-combobox-anchor': '',
  }), setAnchorRef);

  return {
    element: combobox.anchorElement,
    parts: { anchor },
  };
}

export type UseComboboxAnchorReturn = ReturnType<typeof useComboboxAnchor>;

export interface UseComboboxInputOptions {
  /** The combobox (`useCombobox`). */
  combobox: ComboboxMembership;
  /** Disable the input independently of the root. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Focus the input shortly after mount. @default false */
  autoFocus?: MaybeRefOrGetter<boolean | undefined>;
  /** Open the popup when this input receives focus (OR-combined with root `openOnFocus`). @default false */
  openOnFocus?: MaybeRefOrGetter<boolean | undefined>;
  /** Open the popup when this input is clicked (OR-combined with root `openOnClick`). @default false */
  openOnClick?: MaybeRefOrGetter<boolean | undefined>;
  /** Custom navigation key bindings. */
  keymap?: MaybeRefOrGetter<Keymap<ComboboxNavAction> | undefined>;
  /** Explicit element id. */
  id?: MaybeRefOrGetter<string | undefined>;
  /** Callback invoked when the user types into the input. */
  onInput?: (value: string, event: Event) => void;
}

/**
 * Searchable `<input role="combobox">` driving `useCombobox`: renders an
 * SSR-accurate display string when idle and `searchTerm` while typing, guards
 * `Enter` during IME composition, opens on `ArrowDown`/`ArrowUp` (leaving
 * `Space`/`Home`/`End` for native text editing while closed), and points
 * `aria-activedescendant` at the highlighted option while open.
 */
export function useComboboxInput(options: UseComboboxInputOptions) {
  const { combobox } = options;
  const element = useElement<HTMLInputElement>();
  const id = useId(() => toValue(options.id), combobox.inputId.value);
  const tagName = shallowRef<string>('INPUT');
  let isComposing = false;
  let autoFocusTimer: ReturnType<typeof setTimeout> | undefined;

  const { resolve } = useKeymap<ComboboxNavAction>(
    DEFAULT_COMBOBOX_KEYMAP,
    () => toValue(options.keymap),
  );

  const disabled = computed(() => combobox.disabled.value || isTruthy(toValue(options.disabled)));
  const shouldOpenOnFocus = computed(() => isTruthy(toValue(options.openOnFocus)) || combobox.openOnFocus.value);
  const shouldOpenOnClick = computed(() => isTruthy(toValue(options.openOnClick)) || combobox.openOnClick.value);

  const inputValue = computed(() =>
    combobox.isUserInputted.value ? combobox.searchTerm.value : combobox.displayText.value);

  watch(
    [inputValue, element.el],
    ([val, el]) => {
      if (el && 'value' in el && el.value !== val)
        el.value = val;
    },
    { flush: 'post' },
  );

  const setInputRef = (val: unknown) => {
    const htmlEl = val instanceof HTMLElement ? (val as HTMLInputElement) : null;
    const isInitialMount = element.el.value === null && htmlEl !== null;
    element.setRef(htmlEl);
    combobox.inputElement.value = htmlEl;
    if (htmlEl) {
      tagName.value = htmlEl.tagName;
      if (!combobox.anchorElement.value && !combobox.popper.anchor.value)
        combobox.popper.setAnchor(htmlEl);
      if ('value' in htmlEl && htmlEl.value !== inputValue.value)
        htmlEl.value = inputValue.value;
      if (isInitialMount && isTruthy(toValue(options.autoFocus))) {
        clearTimeout(autoFocusTimer);
        autoFocusTimer = setTimeout(() => {
          htmlEl.focus();
        }, 1);
      }
    }
  };

  onScopeDispose(() => {
    clearTimeout(autoFocusTimer);
    if (combobox.inputElement.value === element.el.value)
      combobox.inputElement.value = null;
  });

  function onInput(event: Event) {
    if (disabled.value || event.defaultPrevented)
      return;
    const target = event.target as HTMLInputElement | null;
    const next = target?.value ?? '';
    combobox.setSearchTerm(next, { reason: 'input', source: 'user', event }, true);
    options.onInput?.(next, event);

    if (!combobox.open.value)
      combobox.setOpen(true, { reason: 'input', source: 'user', event });

    void nextTick(() => {
      combobox.highlightFirstItem(false);
    });
  }

  function onKeydown(event: KeyboardEvent) {
    if (disabled.value || event.defaultPrevented)
      return;

    const action = resolve(event);

    if (!combobox.open.value) {
      // Only vertical arrow keys open a closed text input; Space/Home/End/Page* edit text.
      if (action === 'next' || action === 'prev') {
        event.preventDefault();
        combobox.setOpen(true, { reason: 'keyboard', source: 'user', event });
      }
      return;
    }

    if (action) {
      event.preventDefault();
      if (action === 'next')
        combobox.moveHighlight(1);
      else if (action === 'prev')
        combobox.moveHighlight(-1);
      else if (action === 'pageDown')
        combobox.moveHighlight(10);
      else if (action === 'pageUp')
        combobox.moveHighlight(-10);
      else if (action === 'first')
        combobox.moveHighlight('first');
      else if (action === 'last')
        combobox.moveHighlight('last');
      return;
    }

    if (event.key === 'Enter') {
      if (isComposing || event.isComposing)
        return;
      if (combobox.commitHighlighted(event))
        event.preventDefault();
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      combobox.setOpen(false, { reason: 'escape', source: 'user', event });
      return;
    }

    if (event.key === 'Tab')
      combobox.setOpen(false, { reason: 'blur', source: 'user', event });
  }

  function onFocus(event: FocusEvent) {
    if (disabled.value || event.defaultPrevented)
      return;
    if (shouldOpenOnFocus.value && !combobox.open.value)
      combobox.setOpen(true, { reason: 'focus', source: 'user', event });
  }

  function onClick(event: MouseEvent) {
    if (disabled.value || event.defaultPrevented)
      return;
    if (shouldOpenOnClick.value && !combobox.open.value)
      combobox.setOpen(true, { reason: 'click', source: 'user', event });
  }

  function onBlur(event: FocusEvent) {
    const nextFocus = event.relatedTarget as Node | null;
    if (combobox.open.value) {
      if (!nextFocus)
        return;
      if (
        combobox.anchorElement.value?.contains(nextFocus)
        || combobox.contentElement.value?.contains(nextFocus)
        || combobox.triggerElement.value?.contains(nextFocus)
      ) {
        return;
      }
      combobox.setOpen(false, { reason: 'blur', source: 'user', event });
    }
    else if (combobox.resetSearchTermOnBlur.value && combobox.isUserInputted.value) {
      combobox.setSearchTerm('', { reason: 'blur', source: 'user', event }, false);
    }
  }

  const input = definePart(() => {
    const isNativeInput = tagName.value === 'INPUT';
    return {
      id: id.value,
      type: isNativeInput ? 'text' : undefined,
      role: 'combobox',
      autocomplete: 'off',
      spellcheck: 'false',
      'aria-autocomplete': 'list',
      'aria-expanded': combobox.open.value,
      'aria-controls': combobox.contentRendered.value ? combobox.contentId.value : undefined,
      'aria-activedescendant': combobox.open.value ? combobox.highlightedId.value : undefined,
      'aria-disabled': disabled.value || undefined,
      'aria-required': combobox.required.value || undefined,
      disabled: isNativeInput ? (disabled.value || undefined) : undefined,
      value: inputValue.value,
      'data-state': combobox.open.value ? 'open' : 'closed',
      'data-disabled': disabled.value ? '' : undefined,
      'data-primitives-combobox-input': '',
      onInput,
      onKeydown,
      onFocus,
      onClick,
      onBlur,
      onCompositionstart: () => {
        isComposing = true;
      },
      onCompositionend: () => {
        isComposing = false;
      },
    };
  }, setInputRef);

  return {
    id,
    value: inputValue,
    disabled,
    element: element.el,
    parts: { input },
  };
}

export type UseComboboxInputReturn = ReturnType<typeof useComboboxInput>;

export interface UseComboboxTriggerOptions {
  /** The combobox (`useCombobox`). */
  combobox: ComboboxMembership;
  /** Disable the trigger independently of the root. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * Secondary toggle button (chevron) beside `ComboboxInput` that opens or closes
 * the popup without stealing tab order (`tabindex="-1"`).
 */
export function useComboboxTrigger(options: UseComboboxTriggerOptions) {
  const { combobox } = options;
  const element = useElement<HTMLElement>();
  const tagName = shallowRef<string>('BUTTON');

  const disabled = computed(() => combobox.disabled.value || isTruthy(toValue(options.disabled)));

  const setTriggerRef = (val: unknown) => {
    const htmlEl = val instanceof HTMLElement ? val : null;
    element.setRef(htmlEl);
    combobox.triggerElement.value = htmlEl;
    if (htmlEl) {
      tagName.value = htmlEl.tagName;
      if (!combobox.anchorElement.value && !combobox.popper.anchor.value)
        combobox.popper.setAnchor(htmlEl);
    }
  };

  onScopeDispose(() => {
    if (combobox.triggerElement.value === element.el.value)
      combobox.triggerElement.value = null;
  });

  const trigger = definePart(() => {
    const isNativeButton = tagName.value === 'BUTTON';
    return {
      type: isNativeButton ? 'button' : undefined,
      tabindex: -1,
      'aria-haspopup': 'listbox',
      'aria-label': 'Show options',
      'aria-controls': combobox.contentRendered.value ? combobox.contentId.value : undefined,
      'aria-expanded': combobox.open.value,
      'aria-disabled': disabled.value || undefined,
      disabled: isNativeButton ? (disabled.value || undefined) : undefined,
      'data-state': combobox.open.value ? 'open' : 'closed',
      'data-disabled': disabled.value ? '' : undefined,
      'data-primitives-combobox-trigger': '',
      onPointerdown: (event: PointerEvent) => {
        if (!disabled.value && event.button === 0 && !event.ctrlKey)
          event.preventDefault();
      },
      onClick: (event: MouseEvent) => {
        if (disabled.value || event.defaultPrevented)
          return;
        event.preventDefault();
        combobox.setOpen(!combobox.open.value, { reason: 'trigger', source: 'user', event });
      },
    };
  }, setTriggerRef);

  return {
    disabled,
    element: element.el,
    parts: { trigger },
  };
}

export type UseComboboxTriggerReturn = ReturnType<typeof useComboboxTrigger>;

export interface UseComboboxCancelOptions {
  /** The combobox (`useCombobox`). */
  combobox: ComboboxMembership;
  /** Disable the clear button independently of the root. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * Clear button (`aria-label="Clear"`) inside `ComboboxAnchor` that resets the
 * search query (and `modelValue` when `resetModelValueOnClear` is enabled) and
 * returns focus to `ComboboxInput`.
 */
export function useComboboxCancel(options: UseComboboxCancelOptions) {
  const { combobox } = options;
  const element = useElement<HTMLElement>();
  const tagName = shallowRef<string>('BUTTON');

  const disabled = computed(() => combobox.disabled.value || isTruthy(toValue(options.disabled)));

  const setCancelRef = (val: unknown) => {
    const htmlEl = val instanceof HTMLElement ? val : null;
    element.setRef(htmlEl);
    if (htmlEl)
      tagName.value = htmlEl.tagName;
  };

  const cancel = definePart(() => {
    const isNativeButton = tagName.value === 'BUTTON';
    return {
      type: isNativeButton ? 'button' : undefined,
      tabindex: -1,
      'aria-label': 'Clear',
      'aria-disabled': disabled.value || undefined,
      disabled: isNativeButton ? (disabled.value || undefined) : undefined,
      'data-disabled': disabled.value ? '' : undefined,
      'data-primitives-combobox-cancel': '',
      onPointerdown: (event: PointerEvent) => {
        if (!disabled.value && event.button === 0 && !event.ctrlKey)
          event.preventDefault();
      },
      onClick: (event: MouseEvent) => {
        if (disabled.value || event.defaultPrevented)
          return;
        event.preventDefault();
        combobox.clear({ reason: 'clear', source: 'user', event });
      },
    };
  }, setCancelRef);

  return {
    disabled,
    element: element.el,
    parts: { cancel },
  };
}

export type UseComboboxCancelReturn = ReturnType<typeof useComboboxCancel>;
