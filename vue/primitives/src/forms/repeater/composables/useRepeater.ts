import type { ChangeDetails, ChangeInit } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import { insert as insertAt, move as moveItem, remove as removeAt } from '@robonen/stdlib';
import { useControllable, useFieldArray, useFormContext, useId } from '@robonen/vue';
import { computed, nextTick, shallowRef, toValue, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { nativeButtonAttrs, useNativeButton } from '../../../core/behaviors/useNativeButton';
import { definePart, useElement } from '../../../core/parts';

export type RepeaterChangeReason = 'add' | 'remove' | 'move' | 'update' | 'programmatic';

export interface RepeaterItemDescriptor<T> {
  key: number;
  index: number;
  value: T;
  canRemove: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
}

export interface UseRepeaterOptions<T = unknown> {
  /** Field array path inside an ancestor `FormRoot` (optional — works standalone with `modelValue`). */
  name?: MaybeRefOrGetter<string | undefined>;
  modelValue?: MaybeRefOrGetter<T[] | undefined>;
  defaultValue?: T[];
  /** Factory creating a fresh item when `add()` is called without arguments. */
  createItem?: () => T;
  /** Minimum number of items allowed. @default 0 */
  min?: MaybeRefOrGetter<number | undefined>;
  /** Maximum number of items allowed. */
  max?: MaybeRefOrGetter<number | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  id?: MaybeRefOrGetter<string | undefined>;
  onBeforeChange?: (items: T[], details: ChangeDetails<RepeaterChangeReason>) => void;
  onChange?: (items: T[], details: ChangeDetails<RepeaterChangeReason>) => void;
}

export function useRepeater<T = unknown>(options: UseRepeaterOptions<T> = {}) {
  const rootEl = useElement<HTMLElement>();
  const addEl = useElement<HTMLElement>();
  const id = useId(() => toValue(options.id), 'repeater');
  const min = computed(() => Math.max(0, Math.trunc(toValue(options.min) ?? 0)));
  const max = computed(() => {
    const m = toValue(options.max);
    return m !== undefined && Number.isFinite(m) ? Math.max(min.value, Math.trunc(m)) : undefined;
  });
  const disabled = computed(() => toValue(options.disabled) === true);

  // If rendered under a `useForm()` provider with a `name`, delegate directly to `useFieldArray`.
  const formCtx = useFormContext();
  const fieldArray = formCtx && options.name !== undefined
    ? useFieldArray<T>(() => toValue(options.name) ?? '')
    : null;

  const model = useControllable<T[], RepeaterChangeReason>({
    value: options.modelValue,
    defaultValue: options.defaultValue ?? [],
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const rawItems = computed<T[]>(() =>
    fieldArray ? fieldArray.fields.value.map(f => f.value.value) : model.value.value);

  // Stable keys parallel to items in standalone mode (fieldArray supplies its own stable keys).
  let keyCounter = 0;
  const standaloneKeys = shallowRef<number[]>(rawItems.value.map(() => keyCounter++));

  watch(() => rawItems.value.length, (len) => {
    if (fieldArray)
      return;
    const cur = standaloneKeys.value;
    if (len > cur.length) {
      const next = [...cur];
      while (next.length < len)
        next.push(keyCounter++);
      standaloneKeys.value = next;
    }
    else if (len < cur.length) {
      standaloneKeys.value = cur.slice(0, len);
    }
  });

  const canAdd = computed<boolean>(() =>
    !disabled.value && (max.value === undefined || rawItems.value.length < max.value));
  const canRemove = computed<boolean>(() =>
    !disabled.value && rawItems.value.length > min.value);

  const items = computed<Array<RepeaterItemDescriptor<T>>>(() => {
    const list = rawItems.value;
    const keys = fieldArray ? fieldArray.fields.value.map(f => f.key) : standaloneKeys.value;
    return list.map((value, index) => ({
      key: keys[index] ?? index,
      index,
      value,
      canRemove: canRemove.value,
      canMoveUp: !disabled.value && index > 0,
      canMoveDown: !disabled.value && index < list.length - 1,
    }));
  });

  function add(item?: T, index?: number, init?: ChangeInit<RepeaterChangeReason>): boolean {
    if (!canAdd.value)
      return false;
    const nextItem = item !== undefined ? item : (options.createItem ? options.createItem() : ({} as T));
    if (fieldArray) {
      if (index !== undefined)
        fieldArray.insert(index, nextItem);
      else
        fieldArray.push(nextItem);
      return true;
    }
    const targetIdx = index ?? rawItems.value.length;
    const next = insertAt(rawItems.value, targetIdx, nextItem);
    const accepted = model.set(next, init ?? { reason: 'add', source: 'user' });
    if (accepted) {
      standaloneKeys.value = insertAt(standaloneKeys.value, targetIdx, keyCounter++);
    }
    return accepted;
  }

  function focusAfterRemove(removedIndex: number): void {
    void nextTick(() => {
      const container = rootEl.el.value;
      if (!container)
        return;
      const itemsEls = container.querySelectorAll<HTMLElement>('[data-repeater-item]');
      const targetItem = itemsEls[Math.min(removedIndex, itemsEls.length - 1)];
      const focusable = targetItem?.querySelector<HTMLElement>('input, textarea, select, button, [tabindex="0"]');
      if (focusable)
        focusable.focus({ preventScroll: true });
      else
        addEl.el.value?.focus({ preventScroll: true });
    });
  }

  function remove(index: number, init?: ChangeInit<RepeaterChangeReason>): boolean {
    if (!canRemove.value || index < 0 || index >= rawItems.value.length)
      return false;
    if (fieldArray) {
      fieldArray.remove(index);
      focusAfterRemove(index);
      return true;
    }
    const next = removeAt(rawItems.value, index);
    const accepted = model.set(next, init ?? { reason: 'remove', source: 'user' });
    if (accepted) {
      standaloneKeys.value = removeAt(standaloneKeys.value, index);
      focusAfterRemove(index);
    }
    return accepted;
  }

  function move(from: number, to: number, init?: ChangeInit<RepeaterChangeReason>): boolean {
    const len = rawItems.value.length;
    if (disabled.value || from === to || from < 0 || to < 0 || from >= len || to >= len)
      return false;
    if (fieldArray) {
      fieldArray.move(from, to);
      return true;
    }
    const next = moveItem(rawItems.value, from, to);
    const accepted = model.set(next, init ?? { reason: 'move', source: 'user' });
    if (accepted) {
      standaloneKeys.value = moveItem(standaloneKeys.value, from, to);
    }
    return accepted;
  }

  function update(index: number, value: T, init?: ChangeInit<RepeaterChangeReason>): boolean {
    if (disabled.value || index < 0 || index >= rawItems.value.length)
      return false;
    if (fieldArray) {
      fieldArray.update(index, value);
      return true;
    }
    const next = rawItems.value.slice();
    next[index] = value;
    return model.set(next, init ?? { reason: 'update', source: 'user' });
  }

  const isAddNativeButton = useNativeButton(addEl.el);

  function onAddClick(event: MouseEvent): void {
    add(undefined, undefined, { reason: 'add', source: 'user', event });
  }

  const root = definePart(() => ({
    id: id.value,
    role: 'group' as const,
    'data-repeater': '',
    'data-disabled': disabled.value ? '' : undefined,
    'data-count': rawItems.value.length,
  }), rootEl.setRef);

  const addButton = definePart(() => ({
    ...nativeButtonAttrs(isAddNativeButton.value, !canAdd.value),
    'data-disabled': !canAdd.value ? '' : undefined,
    onClick: onAddClick,
  }), addEl.setRef);

  useAgentDescriptor({
    kind: 'repeater',
    element: () => rootEl.el.value,
    disabled: () => disabled.value,
    state: () => ({
      count: rawItems.value.length,
      canAdd: canAdd.value,
      canRemove: canRemove.value,
    }),
    actions: {
      add: (item?: unknown) => {
        add(item as T | undefined, undefined, { reason: 'add', source: 'agent' });
      },
      remove: (index: unknown) => {
        const idx = typeof index === 'number' ? index : Number(index);
        if (Number.isFinite(idx))
          remove(idx, { reason: 'remove', source: 'agent' });
      },
      move: (from: unknown, to: unknown) => {
        const f = Number(from);
        const t = Number(to);
        if (Number.isFinite(f) && Number.isFinite(t))
          move(f, t, { reason: 'move', source: 'agent' });
      },
    },
  });

  return {
    id,
    items,
    values: rawItems,
    min,
    max,
    disabled,
    canAdd,
    canRemove,
    element: rootEl.el,
    add,
    remove,
    move,
    update,
    parts: {
      root,
      add: addButton,
    },
  };
}

export type UseRepeaterReturn<T = unknown> = ReturnType<typeof useRepeater<T>>;

export function useRepeaterItem(options: { repeater: UseRepeaterReturn; index: MaybeRefOrGetter<number> }) {
  const { repeater } = options;
  const removeEl = useElement<HTMLElement>();
  const upEl = useElement<HTMLElement>();
  const downEl = useElement<HTMLElement>();
  const index = computed(() => toValue(options.index));
  const descriptor = computed(() => repeater.items.value[index.value]);

  const isRemoveNativeButton = useNativeButton(removeEl.el);
  const isUpNativeButton = useNativeButton(upEl.el);
  const isDownNativeButton = useNativeButton(downEl.el);

  const canItemRemove = computed(() => repeater.canRemove.value);
  const canMoveUp = computed(() => !repeater.disabled.value && index.value > 0);
  const canMoveDown = computed(() => !repeater.disabled.value && index.value < repeater.values.value.length - 1);

  function onRemoveClick(event: MouseEvent): void {
    repeater.remove(index.value, { reason: 'remove', source: 'user', event });
  }
  function onMoveUpClick(event: MouseEvent): void {
    repeater.move(index.value, index.value - 1, { reason: 'move', source: 'user', event });
  }
  function onMoveDownClick(event: MouseEvent): void {
    repeater.move(index.value, index.value + 1, { reason: 'move', source: 'user', event });
  }

  const item = definePart(() => ({
    'data-repeater-item': '',
    'data-index': index.value,
  }));

  const remove = definePart(() => ({
    ...nativeButtonAttrs(isRemoveNativeButton.value, !canItemRemove.value),
    'aria-label': `Remove item ${index.value + 1}`,
    onClick: onRemoveClick,
  }), removeEl.setRef);

  const moveUp = definePart(() => ({
    ...nativeButtonAttrs(isUpNativeButton.value, !canMoveUp.value),
    'aria-label': `Move item ${index.value + 1} up`,
    onClick: onMoveUpClick,
  }), upEl.setRef);

  const moveDown = definePart(() => ({
    ...nativeButtonAttrs(isDownNativeButton.value, !canMoveDown.value),
    'aria-label': `Move item ${index.value + 1} down`,
    onClick: onMoveDownClick,
  }), downEl.setRef);

  return {
    index,
    descriptor,
    parts: { item, remove, moveUp, moveDown },
  };
}

export type UseRepeaterItemReturn = ReturnType<typeof useRepeaterItem>;
