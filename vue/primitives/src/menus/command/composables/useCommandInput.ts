import type { MaybeRefOrGetter } from 'vue';
import type { CommandMembership } from './useCommand';
import { computed, onScopeDispose, toValue, watch } from 'vue';
import { definePart, useElement } from '../../../core/parts';

export interface UseCommandInputOptions {
  /** The command palette this search box drives (`useCommand`). */
  command: CommandMembership;
  /** Optional controlled input value synced into `command.searchTerm`. */
  modelValue?: MaybeRefOrGetter<string | undefined>;
  /** Disable the search input. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Focus the input once mounted. @default false */
  autoFocus?: MaybeRefOrGetter<boolean | undefined>;
  /** Fired on native `input` events with the typed string. */
  onInput?: (value: string, event: Event) => void;
}

/**
 * Search box (`role="combobox"`) that drives a `useCommand` palette: typing
 * updates `command.searchTerm`, while `ArrowUp`/`ArrowDown`, `Home`/`End`,
 * `PageUp`/`PageDown`, and IME-safe `Enter` move `aria-activedescendant` and
 * commit the highlighted option without moving DOM focus off the input.
 */
export function useCommandInput(options: UseCommandInputOptions) {
  const { command } = options;
  const element = useElement<HTMLInputElement>();
  const disabled = computed(() => command.disabled.value || toValue(options.disabled) === true);

  command.hasInput.value = true;

  watch(element.el, (el) => {
    command.inputElement.value = el;
    if (el && toValue(options.autoFocus) === true && !disabled.value) {
      queueMicrotask(() => {
        if (element.el.value === el)
          el.focus();
      });
    }
  }, { immediate: true, flush: 'post' });

  watch(
    () => toValue(options.modelValue),
    (val) => {
      if (val !== undefined && val !== command.searchTerm.value)
        command.setSearchTerm(val, { reason: 'input', source: 'api' });
    },
    { immediate: true },
  );

  watch(
    () => command.searchTerm.value,
    (val) => {
      const el = element.el.value;
      if (el && el.value !== val)
        el.value = val;
    },
  );

  onScopeDispose(() => {
    command.hasInput.value = false;
    if (command.inputElement.value === element.el.value)
      command.inputElement.value = null;
  });

  const input = definePart(() => ({
    type: 'text',
    role: 'combobox',
    autocomplete: 'off',
    autocorrect: 'off',
    spellcheck: 'false',
    'aria-autocomplete': 'list' as const,
    'aria-expanded': command.hasVisibleOptions.value && command.loadingCount.value === 0,
    'aria-controls': command.listId.value,
    'aria-activedescendant': command.activeOptionId.value,
    'aria-label': command.label.value,
    'aria-disabled': disabled.value || undefined,
    disabled: disabled.value || undefined,
    value: command.searchTerm.value,
    'data-disabled': disabled.value ? '' : undefined,
    'data-primitives-command-input': '',
    onInput: (event: Event) => {
      const next = (event.target as HTMLInputElement).value;
      command.setSearchTerm(next, { reason: 'input', source: 'user', event });
      options.onInput?.(next, event);
    },
    onKeydown: (event: KeyboardEvent) => {
      if (!disabled.value)
        command.onKeydown(event, true);
    },
    onCompositionstart: command.onCompositionStart,
    onCompositionend: command.onCompositionEnd,
  }), element.setRef);

  return {
    disabled,
    element: element.el,
    parts: { input },
  };
}

export type UseCommandInputReturn = ReturnType<typeof useCommandInput>;
