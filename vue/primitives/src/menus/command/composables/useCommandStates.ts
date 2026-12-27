import type { MaybeRefOrGetter } from 'vue';
import type { CommandMembership } from './useCommand';
import { computed, onScopeDispose, toValue, watch } from 'vue';
import { definePart, useElement } from '../../../core/parts';

export interface UseCommandEmptyOptions {
  /** The command palette whose results this empty state watches (`useCommand`). */
  command: CommandMembership;
  /** Render even when `searchTerm` is empty and the palette has zero items. @default false */
  always?: MaybeRefOrGetter<boolean | undefined>;
}

/** Empty-state fallback rendered when no items match the current search query. */
export function useCommandEmpty(options: UseCommandEmptyOptions) {
  const { command } = options;

  const rendered = computed(() => {
    if (command.filteredCount.value !== 0)
      return false;
    if (toValue(options.always) === true)
      return true;
    return command.searchTerm.value.length > 0;
  });

  let counted = false;
  watch(rendered, (show) => {
    if (show && !counted) {
      counted = true;
      command.emptyVisibleCount.value++;
    }
    else if (!show && counted) {
      counted = false;
      command.emptyVisibleCount.value--;
    }
  }, { immediate: true, flush: 'sync' });

  onScopeDispose(() => {
    if (counted) {
      counted = false;
      command.emptyVisibleCount.value--;
    }
  });

  const empty = definePart(() => ({
    'data-primitives-command-empty': '',
  }));

  return {
    rendered,
    parts: { empty },
  };
}

export type UseCommandEmptyReturn = ReturnType<typeof useCommandEmpty>;

export interface UseCommandLoadingOptions {
  /** Optional parent command palette (`useCommand`), so the list marks `aria-busy`. */
  command?: CommandMembership | null;
  /** Whether loading is currently active (for top-level composable usage). @default true */
  active?: MaybeRefOrGetter<boolean | undefined>;
  /** Accessible status text. @default 'Loading' */
  label?: MaybeRefOrGetter<string | undefined>;
  /** Optional `0..100` progress value. */
  progress?: MaybeRefOrGetter<number | undefined>;
}

/** Accessible progressbar (`role="progressbar"`) for asynchronous command results. */
export function useCommandLoading(options: UseCommandLoadingOptions = {}) {
  const { command = null } = options;

  let counted = false;
  watch(
    () => toValue(options.active) !== false,
    (isActive) => {
      if (!command)
        return;
      if (isActive && !counted) {
        counted = true;
        command.loadingCount.value++;
      }
      else if (!isActive && counted) {
        counted = false;
        command.loadingCount.value--;
      }
    },
    { immediate: true, flush: 'sync' },
  );

  onScopeDispose(() => {
    if (command && counted) {
      counted = false;
      command.loadingCount.value--;
    }
  });

  const progress = computed(() => toValue(options.progress));
  const label = computed(() => toValue(options.label) ?? 'Loading');

  const loading = definePart(() => {
    const val = progress.value;
    return {
      role: 'progressbar',
      'aria-label': label.value,
      'aria-valuetext': label.value,
      'aria-valuenow': val,
      'aria-valuemin': val === undefined ? undefined : 0,
      'aria-valuemax': val === undefined ? undefined : 100,
      'aria-live': 'polite' as const,
      'data-primitives-command-loading': '',
    };
  });

  return {
    progress,
    label,
    parts: { loading },
  };
}

export type UseCommandLoadingReturn = ReturnType<typeof useCommandLoading>;

export interface UseCommandSeparatorOptions {
  /** The command palette (`useCommand`). */
  command: CommandMembership;
  /** Keep rendered even while a search query is active. @default false */
  alwaysRender?: MaybeRefOrGetter<boolean | undefined>;
}

/** Decorative divider (`aria-hidden="true"`) hidden automatically during search unless `alwaysRender` is set. */
export function useCommandSeparator(options: UseCommandSeparatorOptions) {
  const { command } = options;
  const rendered = computed(() => toValue(options.alwaysRender) === true || command.searchTerm.value.length === 0);

  const separator = definePart(() => ({
    role: 'separator',
    'aria-orientation': 'horizontal' as const,
    'aria-hidden': 'true',
    'data-primitives-command-separator': '',
  }));

  return {
    rendered,
    parts: { separator },
  };
}

export type UseCommandSeparatorReturn = ReturnType<typeof useCommandSeparator>;

export interface UseCommandCancelOptions {
  /** The command palette to clear (`useCommand`). */
  command: CommandMembership;
  /** Also clear the committed `modelValue` in addition to `searchTerm`. @default false */
  resetValue?: MaybeRefOrGetter<boolean | undefined>;
  /** Accessible name for the clear control. @default 'Clear search' */
  label?: MaybeRefOrGetter<string | undefined>;
  /** Disable the clear button. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Hint for SSR before ref binding on whether the target is a native `<button>`. @default true */
  nativeButton?: MaybeRefOrGetter<boolean | undefined>;
}

/** Clear/reset button that empties `searchTerm` (and optionally `modelValue`) and refocuses `CommandInput`. */
export function useCommandCancel(options: UseCommandCancelOptions) {
  const { command } = options;
  const element = useElement<HTMLElement>();
  const disabled = computed(() => command.disabled.value || toValue(options.disabled) === true);

  const isNativeButton = computed(() => {
    const el = element.el.value;
    if (el)
      return el.tagName === 'BUTTON';
    return toValue(options.nativeButton) !== false;
  });

  const cancel = definePart(() => ({
    type: isNativeButton.value ? 'button' : undefined,
    role: isNativeButton.value ? undefined : 'button',
    'aria-label': toValue(options.label) ?? 'Clear search',
    tabindex: -1,
    disabled: isNativeButton.value && disabled.value ? true : undefined,
    'aria-disabled': !isNativeButton.value && disabled.value ? 'true' : undefined,
    'data-disabled': disabled.value ? '' : undefined,
    'data-primitives-command-cancel': '',
    onClick: (event: MouseEvent) => {
      if (disabled.value) {
        event.preventDefault();
        return;
      }
      command.clear(toValue(options.resetValue) === true, { reason: 'clear', source: 'user', event });
    },
  }), element.setRef);

  return {
    disabled,
    element: element.el,
    parts: { cancel },
  };
}

export type UseCommandCancelReturn = ReturnType<typeof useCommandCancel>;
