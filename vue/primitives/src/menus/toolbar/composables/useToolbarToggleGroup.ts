import type { MaybeRefOrGetter } from 'vue';
import type { ToggleGroupMembership } from '../../../forms/toggle/composables/useToggle';
import type { UseToggleGroupOptions } from '../../../forms/toggle-group/composables/useToggleGroup';
import type { UseToolbarReturn } from './useToolbar';
import { toValue } from 'vue';
import { definePart, mergeParts } from '../../../core/parts';
import { useToggle } from '../../../forms/toggle/composables/useToggle';
import { useToggleGroup } from '../../../forms/toggle-group/composables/useToggleGroup';
import { useToolbarButton } from './useToolbarButton';

export interface UseToolbarToggleGroupOptions<V = unknown>
  extends Omit<UseToggleGroupOptions<V>, 'rovingFocus' | 'orientation' | 'dir' | 'loop' | 'keymap'> {
  /** The toolbar this toggle group sits inside (`useToolbar`). */
  toolbar: UseToolbarReturn;
}

export interface UseToolbarToggleItemOptions {
  /** The toolbar whose roving focus owns keyboard navigation (`useToolbar`). */
  toolbar: UseToolbarReturn;
  /** The toggle group owning selection state (`useToolbarToggleGroup`). */
  group: ToggleGroupMembership;
  /** The selection value this toggle represents. */
  value: MaybeRefOrGetter<unknown>;
  /** Optional element id (also used as its `currentTabStopId` key). */
  id?: MaybeRefOrGetter<string | undefined>;
  /** Disables this toggle item. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Whether the element will be a native `<button>`, until bound. @default true */
  nativeButton?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * A `useToggleGroup` embedded inside a `useToolbar`: inherits the toolbar's
 * orientation, reading direction, and disabled state while turning off its own
 * internal roving focus so the toolbar remains the single arrow-key navigator.
 */
export function useToolbarToggleGroup<V = unknown>(options: UseToolbarToggleGroupOptions<V>) {
  const { toolbar } = options;

  const group = useToggleGroup<V>({
    ...options,
    rovingFocus: false,
    orientation: () => toolbar.orientation.value,
    dir: () => toolbar.dir.value,
    disabled: () => toolbar.disabled.value || toValue(options.disabled) === true,
  });

  return {
    ...group,
    toolbar,
  };
}

/**
 * One toggle button inside a `useToolbarToggleGroup`: merges `useToggle`'s
 * selection semantics (`aria-pressed` / `role="radio"`, `data-state`, form
 * input) with `useToolbarButton`'s participation in the toolbar's single
 * roving tab stop.
 */
export function useToolbarToggleItem(options: UseToolbarToggleItemOptions) {
  const { toolbar, group } = options;

  const toggle = useToggle({
    group,
    value: options.value,
    id: options.id,
    disabled: () => toolbar.disabled.value || toValue(options.disabled) === true,
    nativeButton: options.nativeButton,
  });

  const toolbarBtn = useToolbarButton({
    toolbar,
    id: () => toggle.parts.root.value.id as string,
    disabled: () => toggle.disabled.value,
    nativeButton: options.nativeButton,
  });

  const toggleRef = toggle.parts.root.value.ref;
  const btnRef = toolbarBtn.parts.button.value.ref;
  const setItemRef = (value: unknown) => {
    toggleRef?.(value);
    btnRef?.(value);
  };

  const item = definePart(() =>
    mergeParts(toggle.parts.root.value, toolbarBtn.parts.button.value), setItemRef);

  return {
    ...toggle,
    parts: {
      item,
      input: toggle.parts.input,
    },
  };
}

export type UseToolbarToggleGroupReturn<V = unknown> = ReturnType<typeof useToolbarToggleGroup<V>>;
export type UseToolbarToggleItemReturn = ReturnType<typeof useToolbarToggleItem>;
