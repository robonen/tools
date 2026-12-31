import type { MaybeRefOrGetter } from 'vue';
import type { SelectMembership, UseSelectReturn } from './useSelect';
import { releasePointer } from '@robonen/platform/browsers';
import { computed, onScopeDispose, toValue, watch } from 'vue';
import { useNativeButton } from '../../../core/behaviors/useNativeButton';
import { useTypeahead } from '../../../core/behaviors/useTypeahead';
import { definePart, mergeParts, useElement } from '../../../core/parts';
import { usePopperAnchor } from '../../../overlays/popper/composables/usePopperAnchor';

const OPEN_KEYS = new Set([' ', 'Enter', 'ArrowDown', 'ArrowUp']);

export interface UseSelectTriggerOptions<V = unknown> {
  /** The select this trigger opens (`useSelect`). */
  select: UseSelectReturn<V>;
  /** Disable the trigger independently of the root select. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Hint for SSR before ref binding on whether the target is a native `<button>`. @default true */
  nativeButton?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * Combobox trigger (`role="combobox"`) that anchors and toggles `SelectContent`,
 * handles touch/mouse pointer hardening, and supports cycling type-to-select
 * across known options while closed without opening the popup.
 */
export function useSelectTrigger<V = unknown>(options: UseSelectTriggerOptions<V>) {
  const { select } = options;
  const element = useElement<HTMLElement>();
  const anchor = usePopperAnchor({ popper: select.popper });
  const disabled = computed(() => select.disabled.value || toValue(options.disabled) === true);

  const isNativeButton = useNativeButton(element.el, options.nativeButton);

  watch(element.el, (el) => {
    select.triggerElement.value = el;
  }, { immediate: true, flush: 'sync' });

  const typeahead = useTypeahead({
    items: () => select.knownOptions.value.filter(opt => !opt.disabled && opt.label),
    text: opt => opt.label,
  });

  onScopeDispose(() => {
    if (select.triggerElement.value === element.el.value)
      select.triggerElement.value = null;
  });

  function openFromPointer(event: PointerEvent) {
    if (disabled.value)
      return;
    typeahead.reset();
    if (select.setOpen(true, { reason: 'trigger', source: 'user', event })) {
      select.triggerPointerDownPos.value = {
        x: Math.round(event.pageX),
        y: Math.round(event.pageY),
      };
    }
  }

  function typeaheadSelect(char: string, event: KeyboardEvent) {
    const enabled = select.knownOptions.value.filter(opt => !opt.disabled && opt.label);
    const currentVal = select.values.value[0];
    const currentOpt = currentVal === undefined
      ? undefined
      : enabled.find(opt => select.same(opt.value, currentVal));

    const match = typeahead.type(char, currentOpt);
    if (match)
      select.select(match.value, { reason: 'keyboard', source: 'user', event }, { closeOnSelect: false, label: match.label });
  }

  const anchorRef = anchor.parts.anchor.value.ref;
  const setTriggerRef = (val: unknown) => {
    anchorRef?.(val);
    element.setRef(val);
  };

  const trigger = definePart(() => mergeParts(anchor.parts.anchor.value, {
    id: select.triggerId.value,
    role: 'combobox',
    type: isNativeButton.value ? 'button' : undefined,
    'aria-autocomplete': 'none' as const,
    'aria-haspopup': 'listbox' as const,
    'aria-expanded': select.open.value,
    'aria-controls': select.contentRendered.value ? select.contentId.value : undefined,
    'aria-required': select.required.value || undefined,
    'aria-disabled': !isNativeButton.value && disabled.value ? 'true' : undefined,
    disabled: isNativeButton.value && disabled.value ? true : undefined,
    dir: select.dir.value,
    'data-state': select.open.value ? 'open' : 'closed',
    'data-disabled': disabled.value ? '' : undefined,
    'data-placeholder': select.isEmpty.value ? '' : undefined,
    'data-primitives-select-trigger': '',
    onPointerdown: (event: PointerEvent) => {
      if (disabled.value)
        return;

      if (event.pointerType === 'touch') {
        event.preventDefault();
        return;
      }

      const target = event.target as HTMLElement | null;
      if (target?.hasPointerCapture?.(event.pointerId))
        releasePointer(target, event.pointerId);

      if (event.button === 0 && !event.ctrlKey) {
        openFromPointer(event);
        event.preventDefault();
      }
    },
    onPointerup: (event: PointerEvent) => {
      if (disabled.value)
        return;
      if (event.pointerType === 'touch') {
        event.preventDefault();
        openFromPointer(event);
      }
    },
    onClick: (event: MouseEvent) => {
      if (disabled.value)
        return;
      // Ensure keyboard/label-driven clicks (which skip pointerdown) focus and open the trigger.
      (event.currentTarget as HTMLElement | null)?.focus();
      if (event.detail === 0 && !select.open.value)
        select.setOpen(true, { reason: 'trigger', source: 'user', event });
    },
    onKeydown: (event: KeyboardEvent) => {
      if (disabled.value)
        return;

      const hasModifier = event.ctrlKey || event.altKey || event.metaKey;

      if (!hasModifier && event.key.length === 1) {
        if (typeahead.isTyping.value && event.key === ' ') {
          typeaheadSelect(' ', event);
          event.preventDefault();
          return;
        }
        if (event.key !== ' ') {
          typeaheadSelect(event.key, event);
          return;
        }
      }

      if (OPEN_KEYS.has(event.key)) {
        typeahead.reset();
        select.setOpen(true, { reason: 'keyboard', source: 'user', event });
        event.preventDefault();
      }
    },
  }), setTriggerRef);

  return {
    disabled,
    element: element.el,
    parts: { trigger },
  };
}

export type UseSelectTriggerReturn = ReturnType<typeof useSelectTrigger>;

export interface UseSelectValueOptions {
  /** The select whose chosen label(s) to display (`useSelect`). */
  select: SelectMembership;
  /** Text rendered when no value is selected. @default '' */
  placeholder?: MaybeRefOrGetter<string | undefined>;
}

const VALUE_STYLE = Object.freeze({ pointerEvents: 'none' as const });

/**
 * Displays the label(s) of the selected option(s) inside `SelectTrigger` (or
 * `placeholder` when empty) and registers its box as the horizontal alignment
 * target for `position="item-aligned"`.
 */
export function useSelectValue(options: UseSelectValueOptions) {
  const { select } = options;
  const element = useElement<HTMLElement>();

  watch(element.el, (el) => {
    select.valueElement.value = el;
  }, { immediate: true, flush: 'sync' });

  onScopeDispose(() => {
    if (select.valueElement.value === element.el.value)
      select.valueElement.value = null;
  });

  const placeholder = computed(() => toValue(options.placeholder) ?? '');
  const selectedLabels = select.selectedLabels;
  const hasLabel = computed(() => selectedLabels.value.length > 0 && !select.isEmpty.value);
  const displayText = computed(() => (hasLabel.value ? selectedLabels.value.join(', ') : placeholder.value));

  const value = definePart(() => ({
    id: select.valueId.value,
    style: VALUE_STYLE,
    'data-placeholder': hasLabel.value ? undefined : '',
    'data-primitives-select-value': '',
  }), element.setRef);

  return {
    selectedLabels,
    displayText,
    hasLabel,
    element: element.el,
    parts: { value },
  };
}

export type UseSelectValueReturn = ReturnType<typeof useSelectValue>;

/** Decorative chevron/icon wrapper (`aria-hidden="true"`) inside `SelectTrigger`. */
export function useSelectIcon() {
  const icon = definePart(() => ({
    'aria-hidden': 'true',
    'data-primitives-select-icon': '',
  }));

  return { parts: { icon } };
}

export type UseSelectIconReturn = ReturnType<typeof useSelectIcon>;
