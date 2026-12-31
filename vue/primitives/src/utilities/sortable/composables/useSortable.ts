import type { ChangeDetails, ChangeInit, KeymapOverrides } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { RovingAction } from '../../../core/behaviors/rovingStep';
import type { Direction } from '../../config-provider';
import { move as moveItem } from '@robonen/stdlib';
import { useControllable, useId, useKeymap } from '@robonen/vue';
import { computed, nextTick, shallowRef, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { HIDDEN_STYLE } from '../../../core/behaviors/hiddenStyle';
import { resolveRovingStep } from '../../../core/behaviors/rovingStep';
import { definePart, useElement } from '../../../core/parts';
import { useDirection } from '../../config-provider';

export type SortableOrientation = 'vertical' | 'horizontal';
export type SortableChangeReason = 'drag' | 'keyboard' | 'cancel' | 'programmatic';
export type SortableKeyAction = 'toggle' | 'cancel' | RovingAction;

const DEFAULT_SORTABLE_KEYMAP: Record<string, SortableKeyAction> = {
  ' ': 'toggle',
  Enter: 'toggle',
  Escape: 'cancel',
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Home: 'first',
  End: 'last',
};

export interface UseSortableOptions<T = unknown> {
  modelValue?: MaybeRefOrGetter<T[] | undefined>;
  defaultValue?: T[];
  orientation?: MaybeRefOrGetter<SortableOrientation | undefined>;
  dir?: MaybeRefOrGetter<Direction | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  id?: MaybeRefOrGetter<string | undefined>;
  keymap?: MaybeRefOrGetter<KeymapOverrides<SortableKeyAction> | undefined>;
  onBeforeChange?: (items: T[], details: ChangeDetails<SortableChangeReason>) => void;
  onChange?: (items: T[], details: ChangeDetails<SortableChangeReason>) => void;
}

export function useSortable<T = unknown>(options: UseSortableOptions<T> = {}) {
  const rootEl = useElement<HTMLElement>();
  const id = useId(() => toValue(options.id), 'sortable');
  const orientation = computed<SortableOrientation>(() =>
    toValue(options.orientation) === 'horizontal' ? 'horizontal' : 'vertical');
  const dir = useDirection(computed(() => toValue(options.dir)));
  const disabled = computed(() => toValue(options.disabled) === true);

  const model = useControllable<T[], SortableChangeReason>({
    value: options.modelValue,
    defaultValue: options.defaultValue ?? [],
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const items = computed<T[]>(() => model.value.value);
  const activeIndex = shallowRef<number | null>(null);
  const draggingIndex = shallowRef<number | null>(null);
  const overIndex = shallowRef<number | null>(null);
  const liveMessage = shallowRef('');
  let snapshotBeforeGrab: T[] | null = null;
  let reorderingFocus = false;

  const { resolve: resolveKey } = useKeymap(DEFAULT_SORTABLE_KEYMAP, () => toValue(options.keymap));

  function focusItemAt(index: number): void {
    reorderingFocus = true;
    void nextTick(() => {
      rootEl.el.value?.querySelector<HTMLElement>(`[data-sortable-item][data-index="${index}"]`)?.focus({ preventScroll: true });
      reorderingFocus = false;
    });
  }

  function reorder(from: number, to: number, init?: ChangeInit<SortableChangeReason>): boolean {
    const len = items.value.length;
    if (disabled.value || from === to || from < 0 || to < 0 || from >= len || to >= len)
      return false;
    const next = moveItem(items.value, from, to);
    const accepted = model.set(next, init ?? { reason: 'programmatic', source: 'api' });
    if (accepted) {
      if (activeIndex.value === from) {
        activeIndex.value = to;
        focusItemAt(to);
      }
      liveMessage.value = `Moved item to position ${to + 1} of ${len}`;
    }
    return accepted;
  }

  function grab(index: number): void {
    if (disabled.value || index < 0 || index >= items.value.length)
      return;
    snapshotBeforeGrab = items.value.slice();
    activeIndex.value = index;
    liveMessage.value = `Picked up item ${index + 1} of ${items.value.length}. Use arrow keys to reorder, Space or Enter to drop, Escape to cancel.`;
  }

  function drop(): void {
    if (activeIndex.value === null)
      return;
    const pos = activeIndex.value + 1;
    activeIndex.value = null;
    snapshotBeforeGrab = null;
    liveMessage.value = `Dropped item at position ${pos} of ${items.value.length}.`;
  }

  function cancel(): void {
    if (activeIndex.value === null)
      return;
    if (snapshotBeforeGrab) {
      const accepted = model.set(snapshotBeforeGrab, { reason: 'cancel', source: 'user' });
      if (!accepted)
        return;
    }
    activeIndex.value = null;
    snapshotBeforeGrab = null;
    liveMessage.value = 'Reordering cancelled.';
  }

  const isDraggingAny = computed(() => activeIndex.value !== null || draggingIndex.value !== null);

  const root = definePart(() => ({
    id: id.value,
    role: 'group' as const,
    dir: dir.value,
    'aria-roledescription': 'sortable list',
    'data-sortable': '',
    'data-orientation': orientation.value,
    'data-disabled': disabled.value ? '' : undefined,
    'data-dragging': isDraggingAny.value ? '' : undefined,
  }), rootEl.setRef);

  const liveRegion = definePart(() => ({
    'aria-live': 'assertive' as const,
    'aria-atomic': 'true' as const,
    style: HIDDEN_STYLE,
  }));

  useAgentDescriptor({
    kind: 'sortable',
    element: () => rootEl.el.value,
    disabled: () => disabled.value,
    state: () => ({
      count: items.value.length,
      activeIndex: activeIndex.value,
    }),
    actions: {
      reorder: (from: unknown, to: unknown) => {
        const f = Number(from);
        const t = Number(to);
        if (Number.isFinite(f) && Number.isFinite(t))
          reorder(f, t, { reason: 'programmatic', source: 'agent' });
      },
    },
  });

  return {
    id,
    items,
    orientation,
    dir,
    disabled,
    activeIndex,
    draggingIndex,
    overIndex,
    liveMessage,
    element: rootEl.el,
    resolveKey,
    isReorderingFocus: () => reorderingFocus,
    reorder,
    grab,
    drop,
    cancel,
    parts: {
      root,
      liveRegion,
    },
  };
}

export type UseSortableReturn<T = unknown> = ReturnType<typeof useSortable<T>>;

export interface UseSortableItemOptions {
  sortable: UseSortableReturn;
  index: MaybeRefOrGetter<number>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
}

export function useSortableItem(options: UseSortableItemOptions) {
  const { sortable } = options;
  const element = useElement<HTMLElement>();
  const index = computed(() => toValue(options.index));
  const disabled = computed(() => sortable.disabled.value || toValue(options.disabled) === true);
  const isGrabbed = computed(() => sortable.activeIndex.value === index.value);
  const isDragging = computed(() => sortable.draggingIndex.value === index.value);
  const isOver = computed(() => sortable.overIndex.value === index.value && !isDragging.value);

  function onKeydown(event: KeyboardEvent): void {
    if (disabled.value || event.target !== event.currentTarget)
      return;
    const action = sortable.resolveKey(event);
    if (!action)
      return;

    const i = index.value;
    if (action === 'toggle') {
      event.preventDefault();
      if (isGrabbed.value)
        sortable.drop();
      else
        sortable.grab(i);
      return;
    }

    if (!isGrabbed.value)
      return;

    if (action === 'cancel') {
      event.preventDefault();
      sortable.cancel();
      return;
    }

    const step = resolveRovingStep(action, sortable.orientation.value, sortable.dir.value);
    if (step === undefined)
      return;

    event.preventDefault();
    const last = sortable.items.value.length - 1;
    const target = step === 'first' ? 0 : step === 'last' ? last : i + step;
    sortable.reorder(i, target, { reason: 'keyboard', source: 'user', event });
  }

  function onBlur(): void {
    if (isGrabbed.value && !sortable.isReorderingFocus())
      sortable.drop();
  }

  function onDragstart(event: DragEvent): void {
    if (disabled.value) {
      event.preventDefault();
      return;
    }
    sortable.draggingIndex.value = index.value;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', String(index.value));
    }
  }

  function onDragover(event: DragEvent): void {
    if (disabled.value || sortable.draggingIndex.value === null)
      return;
    event.preventDefault();
    sortable.overIndex.value = index.value;
  }

  function onDrop(event: DragEvent): void {
    if (disabled.value)
      return;
    event.preventDefault();
    const from = sortable.draggingIndex.value;
    const to = index.value;
    sortable.draggingIndex.value = null;
    sortable.overIndex.value = null;
    if (from !== null && from !== to)
      sortable.reorder(from, to, { reason: 'drag', source: 'user', event });
  }

  function onDragend(): void {
    sortable.draggingIndex.value = null;
    sortable.overIndex.value = null;
  }

  const item = definePart(() => ({
    role: 'button' as const,
    tabindex: disabled.value ? undefined : 0,
    draggable: !disabled.value,
    'aria-roledescription': 'sortable item',
    'aria-pressed': isGrabbed.value,
    'aria-disabled': disabled.value || undefined,
    'data-sortable-item': '',
    'data-index': index.value,
    'data-grabbed': isGrabbed.value ? '' : undefined,
    'data-dragging': isDragging.value ? '' : undefined,
    'data-over': isOver.value ? '' : undefined,
    'data-disabled': disabled.value ? '' : undefined,
    onKeydown,
    onBlur,
    onDragstart,
    onDragover,
    onDrop,
    onDragend,
  }), element.setRef);

  return {
    index,
    disabled,
    isGrabbed,
    isDragging,
    isOver,
    element: element.el,
    parts: { item },
  };
}

export type UseSortableItemReturn = ReturnType<typeof useSortableItem>;
