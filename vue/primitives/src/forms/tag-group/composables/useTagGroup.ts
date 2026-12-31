import type { ChangeDetails, ChangeInit } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { Direction } from '../../../utilities/config-provider';
import { shallowEqualArray, shallowEqualSet } from '@robonen/stdlib';
import { useControllable, useId } from '@robonen/vue';
import { computed, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { nativeButtonAttrs, useNativeButton } from '../../../core/behaviors/useNativeButton';
import { useRovingFocus } from '../../../core/behaviors/useRovingFocus';
import { definePart, useElement } from '../../../core/parts';
import { useDirection } from '../../../utilities/config-provider';

export type TagGroupSelectionMode = 'none' | 'single' | 'multiple';
export type TagGroupChangeReason = 'press' | 'keyboard' | 'remove' | 'programmatic';

export interface UseTagGroupOptions {
  /** Controlled selected tag keys. */
  modelValue?: MaybeRefOrGetter<string[] | undefined>;
  /** Initial uncontrolled selected tag keys. */
  defaultValue?: string[];
  /** Selection mode (`'none' | 'single' | 'multiple'`). @default 'none' */
  selectionMode?: MaybeRefOrGetter<TagGroupSelectionMode | undefined>;
  orientation?: MaybeRefOrGetter<'horizontal' | 'vertical' | undefined>;
  dir?: MaybeRefOrGetter<Direction | undefined>;
  loop?: MaybeRefOrGetter<boolean | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  id?: MaybeRefOrGetter<string | undefined>;
  onBeforeChange?: (value: string[], details: ChangeDetails<TagGroupChangeReason>) => void;
  onChange?: (value: string[], details: ChangeDetails<TagGroupChangeReason>) => void;
  /** Called when a tag is removed via Backspace/Delete or `TagGroupRemove`. */
  onRemove?: (key: string) => void;
}

export function useTagGroup(options: UseTagGroupOptions = {}) {
  const rootEl = useElement<HTMLElement>();
  const listEl = useElement<HTMLElement>();
  const id = useId(() => toValue(options.id), 'tag-group');
  const dir = useDirection(computed(() => toValue(options.dir)));
  const selectionMode = computed<TagGroupSelectionMode>(() => toValue(options.selectionMode) ?? 'none');
  const orientation = computed(() => toValue(options.orientation) ?? 'horizontal');
  const disabled = computed(() => toValue(options.disabled) === true);

  const model = useControllable<string[], TagGroupChangeReason>({
    value: options.modelValue,
    defaultValue: options.defaultValue ?? [],
    equals: shallowEqualArray,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const selectedKeys = computed<string[]>((prev) => {
    const next = model.value.value;
    return shallowEqualArray(prev, next) ? prev! : next;
  });
  const selectedSet = computed<Set<string>>((prev) => {
    const set = new Set(selectedKeys.value);
    return shallowEqualSet(prev, set) ? prev! : set;
  });

  const roving = useRovingFocus<string>({
    orientation,
    dir,
    loop: () => toValue(options.loop) !== false,
    preferred: () => selectedKeys.value[0],
  });

  function isSelected(key: string): boolean {
    return selectedSet.value.has(key);
  }

  function toggleSelection(key: string, init?: ChangeInit<TagGroupChangeReason>): boolean {
    if (disabled.value || selectionMode.value === 'none')
      return false;
    const cur = selectedKeys.value;
    let next: string[];
    if (selectionMode.value === 'single') {
      next = cur.includes(key) ? [] : [key];
    }
    else {
      next = cur.includes(key) ? cur.filter(k => k !== key) : [...cur, key];
    }
    return model.set(next, init ?? { reason: 'press', source: 'user' });
  }

  function removeTag(key: string): void {
    if (disabled.value)
      return;
    // Focus adjacent tag before removing so keyboard focus never drops to body.
    const entries = roving.entries().filter(e => !e.disabled);
    const idx = entries.findIndex(e => e.key === key);
    if (idx !== -1) {
      const target = entries[idx + 1] ?? entries[idx - 1];
      target?.element?.focus({ preventScroll: true });
    }
    if (selectedKeys.value.includes(key))
      model.set(selectedKeys.value.filter(k => k !== key), { reason: 'remove', source: 'user' });
    options.onRemove?.(key);
  }

  const root = definePart(() => ({
    id: id.value,
    dir: dir.value,
    'data-tag-group': '',
    'data-disabled': disabled.value ? '' : undefined,
  }), rootEl.setRef);

  const list = definePart(() => ({
    role: 'list' as const,
    'aria-disabled': disabled.value || undefined,
    'data-disabled': disabled.value ? '' : undefined,
    'data-orientation': orientation.value,
    'data-tag-group-list': '',
  }), listEl.setRef);

  useAgentDescriptor({
    kind: 'tag-group',
    element: () => rootEl.el.value,
    disabled: () => disabled.value,
    state: () => ({
      value: selectedKeys.value,
      selectionMode: selectionMode.value,
    }),
    actions: {
      setValue: (raw: unknown) => {
        if (Array.isArray(raw))
          model.set(raw.map(String), { reason: 'programmatic', source: 'agent' });
        else if (typeof raw === 'string')
          toggleSelection(raw, { reason: 'programmatic', source: 'agent' });
      },
      remove: (raw: unknown) => {
        if (typeof raw === 'string')
          removeTag(raw);
      },
    },
  });

  return {
    id,
    dir,
    orientation,
    selectionMode,
    disabled,
    selectedKeys,
    roving,
    element: rootEl.el,
    isSelected,
    toggleSelection,
    removeTag,
    parts: {
      root,
      list,
    },
  };
}

export type UseTagGroupReturn = ReturnType<typeof useTagGroup>;

export interface UseTagGroupItemOptions {
  group: UseTagGroupReturn;
  value: MaybeRefOrGetter<string>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  removable?: MaybeRefOrGetter<boolean | undefined>;
}

export function useTagGroupItem(options: UseTagGroupItemOptions) {
  const { group } = options;
  const removeEl = useElement<HTMLElement>();
  const key = computed(() => toValue(options.value));
  const disabled = computed(() => group.disabled.value || toValue(options.disabled) === true);
  const removable = computed(() => toValue(options.removable) !== false);
  const selected = computed(() => group.isSelected(key.value));

  const rovingItem = group.roving.item({
    key: () => key.value,
    disabled: () => disabled.value,
  });

  const isRemoveNativeButton = useNativeButton(removeEl.el);

  function onItemClick(event: MouseEvent): void {
    if (!disabled.value && group.selectionMode.value !== 'none')
      group.toggleSelection(key.value, { reason: 'press', source: 'user', event });
  }

  function onItemKeydown(event: KeyboardEvent): void {
    if (disabled.value)
      return;
    if ((event.key === 'Backspace' || event.key === 'Delete') && removable.value) {
      event.preventDefault();
      group.removeTag(key.value);
      return;
    }
    if ((event.key === 'Enter' || event.key === ' ') && group.selectionMode.value !== 'none') {
      event.preventDefault();
      group.toggleSelection(key.value, { reason: 'keyboard', source: 'user', event });
      return;
    }
    rovingItem.onKeydown(event);
  }

  function onRemoveClick(event: MouseEvent): void {
    event.stopPropagation();
    if (!disabled.value && removable.value)
      group.removeTag(key.value);
  }

  const item = definePart(() => ({
    role: 'listitem' as const,
    tabindex: disabled.value ? undefined : rovingItem.tabindex.value,
    'aria-current': group.selectionMode.value !== 'none' && selected.value ? ('true' as const) : undefined,
    'data-tag-item': '',
    'data-value': key.value,
    'data-state': selected.value ? 'selected' : 'unselected',
    'data-disabled': disabled.value ? '' : undefined,
    onClick: onItemClick,
    onFocus: rovingItem.onFocus,
    onBlur: rovingItem.onBlur,
    onKeydown: onItemKeydown,
  }), rovingItem.ref);

  const remove = definePart(() => ({
    ...nativeButtonAttrs(isRemoveNativeButton.value, disabled.value || !removable.value),
    tabindex: -1,
    'aria-label': `Remove ${key.value}`,
    onClick: onRemoveClick,
  }), removeEl.setRef);

  return {
    key,
    selected,
    disabled,
    removable,
    parts: {
      item,
      remove,
    },
  };
}

export type UseTagGroupItemReturn = ReturnType<typeof useTagGroupItem>;
