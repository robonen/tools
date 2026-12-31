import type { ChangeDetails, ChangeInit, KeymapOverrides } from '@robonen/vue';
import type { ComputedRef, MaybeRefOrGetter, ShallowRef } from 'vue';
import type { Direction } from '../../../utilities/config-provider';
import type { PanelConstraints } from './layout';
import { byDocumentOrder, capturePointer, releasePointer } from '@robonen/platform/browsers';
import { isClient } from '@robonen/platform/multi';
import { clamp, round, shallowEqualArray } from '@robonen/stdlib';
import { useControllable, useId, useKeymap, useRafCoalesce } from '@robonen/vue';
import { computed, onScopeDispose, shallowRef, toValue, triggerRef, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { definePart, useElement } from '../../../core/parts';
import { useDirection } from '../../../utilities/config-provider';
import {
  collapsePanelLayout,
  computeInitialLayout,
  expandPanelLayout,
  resizeAdjacentPanels,
  setPanelSizeLayout,
} from './layout';

export type SplitterDirection = 'horizontal' | 'vertical';
export type SplitterChangeReason = 'drag' | 'keyboard' | 'collapse' | 'expand' | 'programmatic';
export type SplitterHandleState = 'inactive' | 'hover' | 'drag';
export type SplitterKeyAction = 'decrease' | 'increase' | 'decreaseFine' | 'increaseFine' | 'min' | 'max' | 'toggle';

const HORIZONTAL_KEYMAP: Record<string, SplitterKeyAction> = {
  ArrowLeft: 'decrease',
  ArrowRight: 'increase',
  'Shift+ArrowLeft': 'decreaseFine',
  'Shift+ArrowRight': 'increaseFine',
  Home: 'min',
  End: 'max',
  Enter: 'toggle',
};

const VERTICAL_KEYMAP: Record<string, SplitterKeyAction> = {
  ArrowUp: 'decrease',
  ArrowDown: 'increase',
  'Shift+ArrowUp': 'decreaseFine',
  'Shift+ArrowDown': 'increaseFine',
  Home: 'min',
  End: 'max',
  Enter: 'toggle',
};

const HANDLE_STYLE = Object.freeze({
  touchAction: 'none',
  userSelect: 'none' as const,
});

export interface RegisteredSplitterPanel {
  id: string;
  order: () => number | undefined;
  element: ShallowRef<HTMLElement | null>;
  constraints: () => PanelConstraints;
  registrationIndex: number;
}

export interface RegisteredSplitterHandle {
  id: string;
  element: ShallowRef<HTMLElement | null>;
  registrationIndex: number;
}

export interface UseSplitterGroupOptions {
  /** Split orientation (`'horizontal' | 'vertical'`). @default 'horizontal' */
  direction?: MaybeRefOrGetter<SplitterDirection | undefined>;
  /** Reading direction (`'ltr' | 'rtl'`, inherits from `ConfigProvider`). */
  dir?: MaybeRefOrGetter<Direction | undefined>;
  /** Controlled panel sizes (percentages summing to 100). */
  layout?: MaybeRefOrGetter<number[] | undefined>;
  /** Initial uncontrolled panel sizes (percentages summing to 100). */
  defaultLayout?: number[];
  /** Percentage delta applied per arrow key press. @default 10 */
  keyboardResizeBy?: MaybeRefOrGetter<number | undefined>;
  /** Optional `localStorage` key used to persist and restore layout on the client. */
  autoSaveId?: MaybeRefOrGetter<string | undefined>;
  /** Optional explicit DOM id. */
  id?: MaybeRefOrGetter<string | undefined>;
  onBeforeChange?: (layout: number[], details: ChangeDetails<SplitterChangeReason>) => void;
  onChange?: (layout: number[], details: ChangeDetails<SplitterChangeReason>) => void;
}

function readSavedLayout(autoSaveId: string | undefined): number[] | undefined {
  if (!isClient || !autoSaveId)
    return undefined;
  try {
    const raw = globalThis.localStorage?.getItem(`primitives:splitter:${autoSaveId}`);
    if (!raw)
      return undefined;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every(n => typeof n === 'number' && Number.isFinite(n)))
      return parsed;
  }
  catch {
    // Ignore storage access or malformed JSON errors.
  }
  return undefined;
}

function writeSavedLayout(autoSaveId: string | undefined, layout: readonly number[]): void {
  if (!isClient || !autoSaveId || layout.length === 0)
    return;
  try {
    globalThis.localStorage?.setItem(`primitives:splitter:${autoSaveId}`, JSON.stringify(layout));
  }
  catch {
    // Ignore quota or private-mode errors.
  }
}

export function useSplitterGroup(options: UseSplitterGroupOptions = {}) {
  const element = useElement<HTMLElement>();
  const id = useId(() => toValue(options.id), 'splitter-group');
  const direction = computed<SplitterDirection>(() =>
    toValue(options.direction) === 'vertical' ? 'vertical' : 'horizontal');
  const dir = useDirection(computed(() => toValue(options.dir)));
  const keyboardResizeBy = computed<number>(() => {
    const v = toValue(options.keyboardResizeBy);
    return v !== undefined && Number.isFinite(v) && v > 0 ? v : 10;
  });
  const autoSaveId = computed(() => toValue(options.autoSaveId));

  const panelsRef = shallowRef<RegisteredSplitterPanel[]>([]);
  const handlesRef = shallowRef<RegisteredSplitterHandle[]>([]);
  const lastExpandedSizes = new Map<string, number>();
  let nextRegistration = 0;

  const orderedPanels = computed<RegisteredSplitterPanel[]>((prev) => {
    const next = [...panelsRef.value].sort((a, b) => {
      const oa = a.order();
      const ob = b.order();
      if (oa !== undefined && ob !== undefined && oa !== ob)
        return oa - ob;
      const domCmp = byDocumentOrder(a.element.value, b.element.value);
      if (domCmp !== 0)
        return domCmp;
      return a.registrationIndex - b.registrationIndex;
    });
    return shallowEqualArray(prev, next) ? prev! : next;
  });

  const orderedHandles = computed<RegisteredSplitterHandle[]>((prev) => {
    const next = [...handlesRef.value].sort((a, b) => {
      const domCmp = byDocumentOrder(a.element.value, b.element.value);
      if (domCmp !== 0)
        return domCmp;
      return a.registrationIndex - b.registrationIndex;
    });
    return shallowEqualArray(prev, next) ? prev! : next;
  });

  const savedLayout = computed(() => readSavedLayout(autoSaveId.value));
  const initialDefault = options.defaultLayout ?? savedLayout.value ?? [];

  const model = useControllable<number[], SplitterChangeReason>({
    value: options.layout,
    defaultValue: initialDefault,
    onBeforeChange: options.onBeforeChange,
    onChange: (next, details) => {
      if (details.reason !== 'drag')
        writeSavedLayout(autoSaveId.value, next);
      options.onChange?.(next, details);
    },
  });

  function commitSavedLayout(): void {
    writeSavedLayout(autoSaveId.value, layout.value);
  }

  const layout = computed<number[]>((prev) => {
    const panels = orderedPanels.value;
    let next: number[];
    if (panels.length === 0) {
      next = model.value.value;
    }
    else {
      const constraints = panels.map(p => p.constraints());
      const current = model.value.value;
      next = current.length === panels.length
        ? computeInitialLayout(constraints, current)
        : computeInitialLayout(constraints, savedLayout.value);
    }
    return shallowEqualArray(prev, next) ? prev! : next;
  });

  function registerPanel(panel: Omit<RegisteredSplitterPanel, 'registrationIndex'>): () => void {
    const entry: RegisteredSplitterPanel = {
      ...panel,
      registrationIndex: nextRegistration++,
    };
    panelsRef.value.push(entry);
    triggerRef(panelsRef);
    return () => {
      const idx = panelsRef.value.indexOf(entry);
      if (idx !== -1) {
        panelsRef.value.splice(idx, 1);
        triggerRef(panelsRef);
      }
      lastExpandedSizes.delete(entry.id);
    };
  }

  function registerHandle(handle: Omit<RegisteredSplitterHandle, 'registrationIndex'>): () => void {
    const entry: RegisteredSplitterHandle = {
      ...handle,
      registrationIndex: nextRegistration++,
    };
    handlesRef.value.push(entry);
    triggerRef(handlesRef);
    return () => {
      const idx = handlesRef.value.indexOf(entry);
      if (idx !== -1) {
        handlesRef.value.splice(idx, 1);
        triggerRef(handlesRef);
      }
    };
  }

  function getPanelIndex(panelId: string): number {
    return orderedPanels.value.findIndex(p => p.id === panelId);
  }

  function getHandleIndex(handleId: string): number {
    return orderedHandles.value.findIndex(h => h.id === handleId);
  }

  function setLayout(sizes: number[], init?: ChangeInit<SplitterChangeReason>, alreadyNormalized = false): boolean {
    if (alreadyNormalized)
      return model.set(sizes, init ?? { reason: 'programmatic', source: 'api' });
    const panels = orderedPanels.value;
    const normalized = panels.length > 0
      ? computeInitialLayout(panels.map(p => p.constraints()), sizes)
      : [...sizes];
    return model.set(normalized, init ?? { reason: 'programmatic', source: 'api' });
  }

  function resizeByHandle(
    handleIndex: number,
    deltaPercent: number,
    init?: ChangeInit<SplitterChangeReason>,
  ): boolean {
    const panels = orderedPanels.value;
    if (panels.length < 2)
      return false;
    const constraints = panels.map(p => p.constraints());
    const cur = layout.value;
    const next = resizeAdjacentPanels(cur, constraints, handleIndex, deltaPercent);
    if (next.every((v, i) => Math.abs(v - (cur[i] ?? 0)) < 0.005))
      return false;
    return model.set(next, init ?? { reason: 'drag', source: 'user' });
  }

  function resizePanel(
    panelId: string,
    targetSize: number,
    init?: ChangeInit<SplitterChangeReason>,
  ): boolean {
    const idx = getPanelIndex(panelId);
    if (idx === -1)
      return false;
    const panels = orderedPanels.value;
    const constraints = panels.map(p => p.constraints());
    const cur = layout.value;
    const next = setPanelSizeLayout(cur, constraints, idx, targetSize);
    if (next.every((v, i) => Math.abs(v - (cur[i] ?? 0)) < 0.005))
      return false;
    return model.set(next, init ?? { reason: 'programmatic', source: 'api' });
  }

  function collapsePanel(panelId: string, init?: ChangeInit<SplitterChangeReason>): boolean {
    const idx = getPanelIndex(panelId);
    if (idx === -1)
      return false;
    const panels = orderedPanels.value;
    const constraints = panels.map(p => p.constraints());
    const cur = layout.value;
    const curSize = cur[idx] ?? 0;
    const c = constraints[idx]!;
    if (!c.collapsible || curSize <= c.collapsedSize + 0.01)
      return false;
    lastExpandedSizes.set(panelId, curSize);
    const next = collapsePanelLayout(cur, constraints, idx);
    return model.set(next, init ?? { reason: 'collapse', source: 'api' });
  }

  function expandPanel(panelId: string, init?: ChangeInit<SplitterChangeReason>): boolean {
    const idx = getPanelIndex(panelId);
    if (idx === -1)
      return false;
    const panels = orderedPanels.value;
    const constraints = panels.map(p => p.constraints());
    const cur = layout.value;
    const c = constraints[idx]!;
    const target = lastExpandedSizes.get(panelId) ?? c.defaultSize ?? c.minSize;
    const next = expandPanelLayout(cur, constraints, idx, target);
    if (next.every((v, i) => Math.abs(v - (cur[i] ?? 0)) < 0.005))
      return false;
    return model.set(next, init ?? { reason: 'expand', source: 'api' });
  }

  function togglePanel(panelId: string, init?: ChangeInit<SplitterChangeReason>): boolean {
    const idx = getPanelIndex(panelId);
    if (idx === -1)
      return false;
    const panel = orderedPanels.value[idx]!;
    const c = panel.constraints();
    if (!c.collapsible)
      return false;
    const curSize = layout.value[idx] ?? 0;
    return curSize <= c.collapsedSize + 0.01
      ? expandPanel(panelId, init)
      : collapsePanel(panelId, init);
  }

  const group = definePart(() => ({
    id: id.value,
    dir: dir.value,
    'data-orientation': direction.value,
    'data-panel-group': '',
    'data-panel-group-direction': direction.value,
    style: {
      display: 'flex',
      flexDirection: direction.value === 'vertical' ? ('column' as const) : ('row' as const),
      height: '100%',
      width: '100%',
      overflow: 'hidden',
    },
  }), element.setRef);

  useAgentDescriptor({
    kind: 'splitter',
    element: () => element.el.value,
    state: () => ({
      direction: direction.value,
      layout: layout.value,
    }),
    actions: {
      setValue: (raw: unknown) => {
        if (Array.isArray(raw) && raw.every(n => typeof n === 'number')) {
          setLayout(raw, { reason: 'programmatic', source: 'agent' });
          return;
        }
        if (typeof raw === 'number' && Number.isFinite(raw) && orderedPanels.value.length >= 2) {
          resizePanel(orderedPanels.value[0]!.id, raw, { reason: 'programmatic', source: 'agent' });
          return;
        }
        if (typeof raw === 'string') {
          const parsed = raw.split(',').map(s => Number(s.trim())).filter(Number.isFinite);
          if (parsed.length === 1 && orderedPanels.value.length >= 2)
            resizePanel(orderedPanels.value[0]!.id, parsed[0]!, { reason: 'programmatic', source: 'agent' });
          else if (parsed.length >= 2)
            setLayout(parsed, { reason: 'programmatic', source: 'agent' });
        }
      },
    },
  });

  return {
    id,
    direction,
    dir,
    layout,
    keyboardResizeBy,
    element: element.el,
    orderedPanels,
    orderedHandles,
    registerPanel,
    registerHandle,
    getPanelIndex,
    getHandleIndex,
    setLayout,
    commitSavedLayout,
    resizeByHandle,
    resizePanel,
    collapsePanel,
    expandPanel,
    togglePanel,
    parts: { group },
  };
}

export type UseSplitterGroupReturn = ReturnType<typeof useSplitterGroup>;

export interface UseSplitterPanelOptions {
  /** Enclosing splitter group (`useSplitterGroup`). */
  group: UseSplitterGroupReturn;
  /** Optional explicit DOM id. */
  id?: MaybeRefOrGetter<string | undefined>;
  /** Explicit panel order when panels mount dynamically. */
  order?: MaybeRefOrGetter<number | undefined>;
  /** Initial percentage size (`0–100`). */
  defaultSize?: MaybeRefOrGetter<number | undefined>;
  /** Minimum expanded percentage size (`0–100`). @default 10 */
  minSize?: MaybeRefOrGetter<number | undefined>;
  /** Maximum percentage size (`0–100`). @default 100 */
  maxSize?: MaybeRefOrGetter<number | undefined>;
  /** Allow collapsing to `collapsedSize`. @default false */
  collapsible?: MaybeRefOrGetter<boolean | undefined>;
  /** Size in percent when collapsed. @default 0 */
  collapsedSize?: MaybeRefOrGetter<number | undefined>;
  onResize?: (size: number, prevSize: number | undefined) => void;
  onCollapse?: () => void;
  onExpand?: () => void;
}

export function useSplitterPanel(options: UseSplitterPanelOptions) {
  const { group } = options;
  const element = useElement<HTMLElement>();
  const id = useId(() => toValue(options.id), 'splitter-panel');

  const constraints = computed<PanelConstraints>((prev) => {
    const rawDefault = toValue(options.defaultSize);
    const defaultSize = rawDefault !== undefined && Number.isFinite(rawDefault) ? clamp(rawDefault, 0, 100) : undefined;
    const minSize = clamp(toValue(options.minSize) ?? 10, 0, 100);
    const maxSize = clamp(toValue(options.maxSize) ?? 100, minSize, 100);
    const collapsible = toValue(options.collapsible) === true;
    const collapsedSize = clamp(toValue(options.collapsedSize) ?? 0, 0, minSize);
    if (
      prev
      && prev.defaultSize === defaultSize
      && prev.minSize === minSize
      && prev.maxSize === maxSize
      && prev.collapsible === collapsible
      && prev.collapsedSize === collapsedSize
    ) {
      return prev;
    }
    return {
      defaultSize,
      minSize,
      maxSize,
      collapsible,
      collapsedSize,
    };
  });

  const unregister = group.registerPanel({
    id: id.value,
    order: () => toValue(options.order),
    element: element.el,
    constraints: () => constraints.value,
  });
  onScopeDispose(unregister);

  const index = computed(() => group.getPanelIndex(id.value));
  const size = computed<number>(() => {
    const i = index.value;
    if (i === -1)
      return constraints.value.defaultSize ?? 0;
    return group.layout.value[i] ?? 0;
  });

  const isCollapsed = computed<boolean>(() =>
    constraints.value.collapsible && size.value <= constraints.value.collapsedSize + 0.01);
  const isExpanded = computed<boolean>(() => !isCollapsed.value);

  watch(size, (next, prev) => {
    if (prev !== undefined && Math.abs(next - prev) >= 0.005)
      options.onResize?.(next, prev);
  });

  watch(isCollapsed, (collapsed, prev) => {
    if (prev === undefined || collapsed === prev)
      return;
    if (collapsed)
      options.onCollapse?.();
    else
      options.onExpand?.();
  });

  const panel = definePart(() => ({
    id: id.value,
    'data-panel': '',
    'data-state': isCollapsed.value ? 'collapsed' : 'expanded',
    'data-panel-size': round(size.value, 1),
    style: {
      flexBasis: '0px',
      flexGrow: size.value,
      flexShrink: 1,
      overflow: 'hidden',
    },
  }), element.setRef);

  return {
    id,
    size,
    isCollapsed,
    isExpanded,
    element: element.el,
    collapse: () => group.collapsePanel(id.value),
    expand: () => group.expandPanel(id.value),
    resize: (nextSize: number) => group.resizePanel(id.value, nextSize),
    parts: { panel },
  };
}

export type UseSplitterPanelReturn = ReturnType<typeof useSplitterPanel>;

export interface UseSplitterResizeHandleOptions {
  /** Enclosing splitter group (`useSplitterGroup`). */
  group: UseSplitterGroupReturn;
  /** Optional explicit DOM id. */
  id?: MaybeRefOrGetter<string | undefined>;
  /** Disable dragging and keyboard resizing. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Custom keyboard mapping overriding Window Splitter defaults. */
  keymap?: MaybeRefOrGetter<KeymapOverrides<SplitterKeyAction> | undefined>;
  /** Called when dragging starts or stops. */
  onDragging?: (isDragging: boolean) => void;
}

export function useSplitterResizeHandle(options: UseSplitterResizeHandleOptions) {
  const { group } = options;
  const element = useElement<HTMLElement>();
  const id = useId(() => toValue(options.id), 'splitter-handle');
  const disabled = computed(() => toValue(options.disabled) === true);

  const unregister = group.registerHandle({
    id: id.value,
    element: element.el,
  });
  onScopeDispose(unregister);

  const isDragging = shallowRef(false);
  const isHovering = shallowRef(false);
  const state: ComputedRef<SplitterHandleState> = computed(() =>
    isDragging.value ? 'drag' : isHovering.value ? 'hover' : 'inactive');

  const handleIndex = computed(() => group.getHandleIndex(id.value));
  const primaryPanel = computed(() => {
    const idx = handleIndex.value;
    return idx >= 0 ? group.orderedPanels.value[idx] : undefined;
  });

  const primarySize = computed<number>(() => {
    const idx = handleIndex.value;
    return idx >= 0 ? (group.layout.value[idx] ?? 0) : 0;
  });
  // Quantized to whole percent so sub-percent drag frames don't rebuild the handle part.
  const roundedPrimarySize = computed<number>(() => Math.round(primarySize.value));

  const primaryConstraints = computed<PanelConstraints | undefined>(() =>
    primaryPanel.value?.constraints());
  const roundedMin = computed<number>(() => {
    const c = primaryConstraints.value;
    return Math.round(c ? (c.collapsible ? c.collapsedSize : c.minSize) : 0);
  });
  const roundedMax = computed<number>(() => {
    const c = primaryConstraints.value;
    return Math.round(c ? c.maxSize : 100);
  });

  const { resolve: resolveHorizontal } = useKeymap(HORIZONTAL_KEYMAP, () => toValue(options.keymap));
  const { resolve: resolveVertical } = useKeymap(VERTICAL_KEYMAP, () => toValue(options.keymap));

  let activePointerId = -1;
  let dragStartPos = 0;
  let dragAxisSizePx = 0;
  let dragStartLayout: number[] = [];
  let dragConstraints: PanelConstraints[] = [];
  let dragHandleIndex = -1;

  function setDragging(next: boolean): void {
    if (isDragging.value === next)
      return;
    isDragging.value = next;
    options.onDragging?.(next);
  }

  function axisSizePx(): number {
    const rect = group.element.value?.getBoundingClientRect();
    if (!rect)
      return 0;
    return group.direction.value === 'vertical' ? rect.height : rect.width;
  }

  const applyDragMove = useRafCoalesce((event: PointerEvent) => {
    if (!isDragging.value || dragHandleIndex < 0 || dragAxisSizePx <= 0)
      return;
    const currentPos = group.direction.value === 'vertical' ? event.clientY : event.clientX;
    const rtlFlip = group.direction.value === 'horizontal' && group.dir.value === 'rtl' ? -1 : 1;
    const deltaPercent = ((currentPos - dragStartPos) / dragAxisSizePx) * 100 * rtlFlip;
    const next = resizeAdjacentPanels(dragStartLayout, dragConstraints, dragHandleIndex, deltaPercent);
    group.setLayout(next, { reason: 'drag', source: 'user', event }, true);
  });

  function onPointerenter(): void {
    if (!disabled.value)
      isHovering.value = true;
  }

  function onPointerleave(): void {
    isHovering.value = false;
  }

  function onPointerdown(event: PointerEvent): void {
    if (disabled.value || event.button !== 0)
      return;
    const idx = handleIndex.value;
    if (idx < 0)
      return;

    event.preventDefault();
    element.el.value?.focus({ preventScroll: true });
    activePointerId = event.pointerId;
    dragHandleIndex = idx;
    dragStartPos = group.direction.value === 'vertical' ? event.clientY : event.clientX;
    dragAxisSizePx = axisSizePx();
    dragStartLayout = [...group.layout.value];
    dragConstraints = group.orderedPanels.value.map(p => p.constraints());
    capturePointer(event.currentTarget as Element | null, event.pointerId);
    setDragging(true);
  }

  function onPointermove(event: PointerEvent): void {
    if (!isDragging.value || event.pointerId !== activePointerId)
      return;
    applyDragMove.schedule(event);
  }

  function endDrag(event: PointerEvent): void {
    if (!isDragging.value || event.pointerId !== activePointerId)
      return;
    applyDragMove.flush();
    releasePointer(event.currentTarget as Element | null, event.pointerId);
    activePointerId = -1;
    dragHandleIndex = -1;
    setDragging(false);
    group.commitSavedLayout();
  }

  function onKeydown(event: KeyboardEvent): void {
    if (disabled.value)
      return;
    const idx = handleIndex.value;
    const panel = primaryPanel.value;
    const c = primaryConstraints.value;
    if (idx < 0 || !panel || !c)
      return;

    const action = group.direction.value === 'vertical'
      ? resolveVertical(event)
      : resolveHorizontal(event);
    if (!action)
      return;

    event.preventDefault();
    const rtlFlip = group.direction.value === 'horizontal' && group.dir.value === 'rtl' ? -1 : 1;
    const step = group.keyboardResizeBy.value;
    const init: ChangeInit<SplitterChangeReason> = { reason: 'keyboard', source: 'user', event };

    switch (action) {
      case 'decrease':
        group.resizeByHandle(idx, -step * rtlFlip, init);
        break;
      case 'increase':
        group.resizeByHandle(idx, step * rtlFlip, init);
        break;
      case 'decreaseFine':
        group.resizeByHandle(idx, -1 * rtlFlip, init);
        break;
      case 'increaseFine':
        group.resizeByHandle(idx, 1 * rtlFlip, init);
        break;
      case 'min':
        group.resizePanel(panel.id, c.collapsible ? c.collapsedSize : c.minSize, init);
        break;
      case 'max':
        group.resizePanel(panel.id, c.maxSize, init);
        break;
      case 'toggle':
        group.togglePanel(panel.id, init);
        break;
    }
  }

  const handle = definePart(() => ({
    id: id.value,
    role: 'separator' as const,
    tabindex: disabled.value ? undefined : 0,
    'aria-orientation': group.direction.value === 'horizontal' ? ('vertical' as const) : ('horizontal' as const),
    'aria-controls': primaryPanel.value?.id,
    'aria-valuenow': roundedPrimarySize.value,
    'aria-valuemin': roundedMin.value,
    'aria-valuemax': roundedMax.value,
    'aria-disabled': disabled.value || undefined,
    'data-orientation': group.direction.value,
    'data-resize-handle': '',
    'data-resize-handle-state': state.value,
    'data-disabled': disabled.value ? '' : undefined,
    style: HANDLE_STYLE,
    onPointerenter,
    onPointerleave,
    onPointerdown,
    onPointermove,
    onPointerup: endDrag,
    onPointercancel: endDrag,
    onKeydown,
  }), element.setRef);

  return {
    id,
    disabled,
    isDragging,
    state,
    element: element.el,
    parts: { handle },
  };
}

export type UseSplitterResizeHandleReturn = ReturnType<typeof useSplitterResizeHandle>;
