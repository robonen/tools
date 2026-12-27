import type { ChangeDetails, ChangeInit } from '@robonen/vue';
import type { MaybeRefOrGetter, Ref } from 'vue';
import type {
  GradientEditorDirection,
  GradientEditorValueText,
  GradientStop,
  GradientStopEntry,
  GradientStopPatch,
  GradientType,
} from './utils';
import { clamp, decimalPlaces, roundToStep } from '@robonen/stdlib';
import { useControllable } from '@robonen/vue';
import {
  computed,
  isReadonly as isReadonlyRef,
  isRef,
  onScopeDispose,
  shallowRef,
  toValue,
  watch,
} from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { definePart, useElement } from '../../../core/parts';
import { usePointerDrag } from '../../../internal/pointer-drag';
import { useDirection } from '../../../utilities/config-provider/useDirection';
import { useId } from '../../../utilities/config-provider/useId';
import {
  buildCssGradient,
  defaultStopValueText,
  interpolateColorAt,
  neighboursAt,
  sortStops,
} from './utils';

export type GradientEditorChangeReason = 'add' | 'remove' | 'move' | 'update' | 'api' | 'reset';

function isSameStops(a: GradientStop[], b: GradientStop[]): boolean {
  if (a === b)
    return true;
  if (a.length !== b.length)
    return false;
  for (let i = 0; i < a.length; i++) {
    const sa = a[i]!;
    const sb = b[i]!;
    if (sa.id !== sb.id || sa.position !== sb.position || sa.color !== sb.color)
      return false;
  }
  return true;
}

export interface UseGradientEditorOptions {
  /** Controlled stops (`v-model`); `null` falls back to `defaultValue`. */
  modelValue?: MaybeRefOrGetter<GradientStop[] | null | undefined>;
  /** Uncontrolled initial stops. @default [] */
  defaultValue?: MaybeRefOrGetter<GradientStop[] | undefined>;
  /** Gradient type (`'linear'` or `'radial'`). @default 'linear' */
  type?: MaybeRefOrGetter<GradientType | undefined>;
  /** Controlled linear angle (`v-model:angle`). */
  angle?: MaybeRefOrGetter<number | null | undefined>;
  /** Uncontrolled initial linear angle in degrees. @default 90 */
  defaultAngle?: MaybeRefOrGetter<number | undefined>;
  /** Controlled selected stop id (`v-model:selected-id`). */
  selectedId?: MaybeRefOrGetter<string | null | undefined>;
  /** Uncontrolled initial selected stop id. @default null */
  defaultSelectedId?: MaybeRefOrGetter<string | null | undefined>;
  /** Minimum number of stops; removal is blocked at this floor. @default 2 */
  minStops?: MaybeRefOrGetter<number | undefined>;
  /** Re-sort when crossing neighbours (`true`) or clamp between neighbours (`false`). @default true */
  reorder?: MaybeRefOrGetter<boolean | undefined>;
  /** Keyboard step (fraction) for Arrow nudges. @default 0.001 */
  step?: MaybeRefOrGetter<number | undefined>;
  /** Large keyboard step (`Shift+Arrow` / `PageUp` / `PageDown`). @default 0.05 */
  largeStep?: MaybeRefOrGetter<number | undefined>;
  /** Optional grid snap increment (fraction). */
  snapStep?: MaybeRefOrGetter<number | undefined>;
  /** Disable all interaction. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Writing direction (`ConfigProvider` fallback, else `'ltr'`). */
  dir?: MaybeRefOrGetter<GradientEditorDirection | undefined>;
  /** Optional per-stop `aria-valuetext` formatter. */
  valueText?: MaybeRefOrGetter<GradientEditorValueText | undefined>;
  /** Whether the consumer provided an explicit `aria-label` or `aria-labelledby`. @default false */
  labelled?: MaybeRefOrGetter<boolean | undefined>;
  /** Register an agent bridge descriptor. @default true */
  agent?: boolean;
  onBeforeChange?: (stops: GradientStop[], details: ChangeDetails<GradientEditorChangeReason>) => void;
  onChange?: (stops: GradientStop[], details: ChangeDetails<GradientEditorChangeReason>) => void;
  onAngleChange?: (angle: number) => void;
  onSelectedIdChange?: (id: string | null) => void;
  onAddStop?: (id: string) => void;
  onRemoveStop?: (id: string) => void;
}

export function useGradientEditor(options: UseGradientEditorOptions = {}) {
  const element = useElement<HTMLElement>();
  const trackRef = shallowRef<HTMLElement | null>(null);

  const direction = useDirection(() => toValue(options.dir));
  const idBase = useId(undefined, 'gradient-stop').value;
  let stopIdCounter = 0;
  function nextStopId(): string {
    return `${idBase}-${stopIdCounter++}`;
  }

  const type = computed<GradientType>(() => toValue(options.type) ?? 'linear');
  const minStops = computed<number>(() => toValue(options.minStops) ?? 2);
  const reorder = computed<boolean>(() => toValue(options.reorder) ?? true);
  const step = computed<number>(() => toValue(options.step) ?? 0.001);
  const largeStep = computed<number>(() => toValue(options.largeStep) ?? 0.05);
  const snapStep = computed<number | undefined>(() => toValue(options.snapStep));
  const disabled = computed<boolean>(() => toValue(options.disabled) === true);
  const valueText = computed<GradientEditorValueText | undefined>(() => toValue(options.valueText));

  const stepDecimals = computed(() => decimalPlaces(step.value));

  const seedStops: GradientStop[] = (toValue(options.defaultValue) ?? []).map(s => ({ ...s }));
  const stopsSource = options.modelValue;
  const stopsWritable = isRef(stopsSource) && !isReadonlyRef(stopsSource)
    ? (stopsSource as Ref<GradientStop[] | null | undefined>)
    : undefined;

  const stopsModel = useControllable<GradientStop[], GradientEditorChangeReason>({
    value: () => {
      const v = toValue(options.modelValue);
      return Array.isArray(v) ? v : undefined;
    },
    defaultValue: seedStops,
    equals: isSameStops,
    onBeforeChange: options.onBeforeChange,
    onChange: (val, details) => {
      if (stopsWritable)
        stopsWritable.value = val;
      options.onChange?.(val, details);
    },
  });

  const seedAngle = toValue(options.defaultAngle) ?? 90;
  const angleSource = options.angle;
  const angleWritable = isRef(angleSource) && !isReadonlyRef(angleSource)
    ? (angleSource as Ref<number | null | undefined>)
    : undefined;

  const angleModel = useControllable<number, 'angle' | 'api' | 'reset'>({
    value: () => {
      const v = toValue(options.angle);
      return typeof v === 'number' ? v : undefined;
    },
    defaultValue: seedAngle,
    onChange: (val) => {
      if (angleWritable)
        angleWritable.value = val;
      options.onAngleChange?.(val);
    },
  });

  const seedSelected = toValue(options.defaultSelectedId) ?? null;
  const selSource = options.selectedId;
  const selWritable = isRef(selSource) && !isReadonlyRef(selSource)
    ? (selSource as Ref<string | null | undefined>)
    : undefined;

  const selectedModel = useControllable<string | null, 'select' | 'api'>({
    value: () => toValue(options.selectedId),
    defaultValue: seedSelected,
    onChange: (val) => {
      if (selWritable)
        selWritable.value = val;
      options.onSelectedIdChange?.(val);
    },
  });

  const rawStops = computed<GradientStop[]>(() => stopsModel.value.value);
  const sorted = computed<GradientStop[]>(() => sortStops(rawStops.value));
  const angle = computed<number>(() => angleModel.value.value);
  const selectedId = computed<string | null>(() => selectedModel.value.value);

  const stopIndex = computed<Map<string, GradientStopEntry>>(() => {
    const list = sorted.value;
    const map = new Map<string, GradientStopEntry>();
    for (let i = 0; i < list.length; i++) {
      const s = list[i]!;
      map.set(s.id, { stop: s, index: i });
    }
    return map;
  });

  const cssGradient = computed<string>(() => buildCssGradient(sorted.value, type.value, angle.value));
  const canRemove = computed<boolean>(() => rawStops.value.length > minStops.value);

  function indexOf(id: string): number {
    return stopIndex.value.get(id)?.index ?? -1;
  }

  function setAngle(next: number): boolean {
    if (disabled.value || !Number.isFinite(next))
      return false;
    return angleModel.set(next, { reason: 'angle', source: 'user' });
  }

  function select(id: string | null): boolean {
    return selectedModel.set(id, { reason: 'select', source: 'user' });
  }

  function resolvePosition(raw: number): number {
    let v = clamp(raw, 0, 1);
    const snap = snapStep.value;
    if (snap !== undefined && snap > 0)
      v = roundToStep(v, snap, 0, decimalPlaces(snap));
    v = roundToStep(v, step.value, 0, stepDecimals.value);
    return clamp(v, 0, 1);
  }

  function clampPosition(id: string, raw: number): number {
    const pos = resolvePosition(raw);
    if (reorder.value)
      return pos;
    const list = sorted.value;
    const i = list.findIndex(s => s.id === id);
    if (i === -1)
      return pos;
    const lower = list[i - 1]?.position ?? 0;
    const upper = list[i + 1]?.position ?? 1;
    return clamp(pos, lower, upper);
  }

  function addStop(
    position: number,
    color?: string,
    details: ChangeInit<GradientEditorChangeReason> = { reason: 'add', source: 'user' },
  ): string | undefined {
    if (disabled.value)
      return undefined;
    const pos = resolvePosition(position);
    const { before, after } = neighboursAt(sorted.value, pos);
    const resolvedColor = color ?? interpolateColorAt(pos, before, after, '#000000');
    const id = nextStopId();
    const next = [...rawStops.value, { id, position: pos, color: resolvedColor }];
    if (!stopsModel.set(next, details))
      return undefined;
    select(id);
    options.onAddStop?.(id);
    return id;
  }

  function removeStop(
    id: string,
    details: ChangeInit<GradientEditorChangeReason> = { reason: 'remove', source: 'user' },
  ): boolean {
    if (disabled.value || rawStops.value.length <= minStops.value)
      return false;
    const idx = rawStops.value.findIndex(s => s.id === id);
    if (idx === -1)
      return false;
    const next = rawStops.value.slice();
    next.splice(idx, 1);
    if (!stopsModel.set(next, details))
      return false;
    if (selectedId.value === id) {
      const survivors = sortStops(next);
      const fallback = survivors[Math.min(idx, survivors.length - 1)] ?? survivors[0] ?? null;
      select(fallback ? fallback.id : null);
    }
    options.onRemoveStop?.(id);
    return true;
  }

  function updateStop(
    id: string,
    patch: GradientStopPatch,
    details: ChangeInit<GradientEditorChangeReason> = { reason: 'update', source: 'user' },
  ): boolean {
    if (disabled.value)
      return false;
    const idx = rawStops.value.findIndex(s => s.id === id);
    if (idx === -1)
      return false;
    const cur = rawStops.value[idx]!;
    const nextPosition = patch.position !== undefined
      ? clampPosition(id, patch.position)
      : cur.position;
    const nextColor = patch.color !== undefined ? patch.color : cur.color;
    if (nextPosition === cur.position && nextColor === cur.color)
      return false;
    const next = rawStops.value.slice();
    next[idx] = { ...cur, position: nextPosition, color: nextColor };
    return stopsModel.set(next, details);
  }

  function moveStop(
    id: string,
    position: number,
    details: ChangeInit<GradientEditorChangeReason> = { reason: 'move', source: 'user' },
  ): boolean {
    if (disabled.value)
      return false;
    return updateStop(id, { position }, details);
  }

  function reset(): void {
    stopsModel.set(seedStops.map(s => ({ ...s })), { reason: 'reset', source: 'api' });
    angleModel.set(seedAngle, { reason: 'reset', source: 'api' });
  }

  const stopEls = new Map<string, HTMLElement>();
  function registerStopEl(id: string, el: HTMLElement | null): void {
    if (el)
      stopEls.set(id, el);
    else stopEls.delete(id);
  }
  function getStopEl(id: string): HTMLElement | null {
    return stopEls.get(id) ?? null;
  }

  watch(sorted, (list) => {
    const sel = selectedId.value;
    if (sel !== null && !list.some(s => s.id === sel))
      select(list[0]?.id ?? null);
  });

  const root = definePart(() => {
    const isLabelled = toValue(options.labelled) === true;
    return {
      role: 'group' as const,
      'aria-label': isLabelled ? undefined : 'Gradient editor',
      'data-gradient-editor-root': '',
      'data-type': type.value,
      'aria-disabled': disabled.value || undefined,
      'data-disabled': disabled.value ? '' : undefined,
      'data-can-remove': canRemove.value ? '' : undefined,
      dir: direction.value,
    };
  }, element.setRef);

  if (options.agent !== false) {
    useAgentDescriptor({
      kind: 'gradient-editor',
      element: () => element.el.value,
      disabled: () => disabled.value,
      state: () => ({
        type: type.value,
        angle: angle.value,
        selectedId: selectedId.value,
        stopCount: sorted.value.length,
        cssGradient: cssGradient.value,
        stops: sorted.value.map(s => ({ id: s.id, position: s.position, color: s.color })),
      }),
      actions: {
        addStop: (position: number, color?: string) =>
          addStop(Number(position), color, { reason: 'api', source: 'agent' }),
        removeStop: (id: string) =>
          removeStop(String(id), { reason: 'api', source: 'agent' }),
        moveStop: (id: string, position: number) =>
          moveStop(String(id), Number(position), { reason: 'api', source: 'agent' }),
        updateStop: (id: string, patch: GradientStopPatch) =>
          updateStop(String(id), patch, { reason: 'api', source: 'agent' }),
        setAngle: (deg: number) => setAngle(Number(deg)),
        select: (id: string | null) => select(id),
      },
    });
  }

  return {
    stops: sorted,
    stopIndex,
    selectedId,
    type,
    angle,
    minStops,
    step,
    largeStep,
    snapStep,
    reorder,
    valueText,
    direction,
    dir: direction,
    disabled,
    cssGradient,
    canRemove,
    trackRef,
    element: element.el,
    setAngle: (deg: number) => { setAngle(deg); },
    select: (id: string | null) => { select(id); },
    addStop: (position: number, color?: string) => addStop(position, color),
    removeStop: (id: string) => { removeStop(id); },
    updateStop: (id: string, patch: GradientStopPatch) => { updateStop(id, patch); },
    moveStop: (id: string, position: number) => { moveStop(id, position); },
    reset,
    registerStopEl,
    getStopEl,
    indexOf,
    parts: { root },
  };
}

export type UseGradientEditorReturn = ReturnType<typeof useGradientEditor>;

export interface UseGradientEditorTrackOptions {
  editor: Pick<
    UseGradientEditorReturn,
    'trackRef' | 'direction' | 'disabled' | 'cssGradient' | 'stops' | 'addStop'
  >;
}

export function useGradientEditorTrack(options: UseGradientEditorTrackOptions) {
  const { editor } = options;
  const element = useElement<HTMLElement>();

  watch(element.el, (el) => {
    editor.trackRef.value = el;
  }, { immediate: true });

  onScopeDispose(() => {
    if (editor.trackRef.value === element.el.value)
      editor.trackRef.value = null;
  });

  function positionFromClientX(clientX: number): number {
    const el = editor.trackRef.value;
    if (!el)
      return 0;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0)
      return 0;
    let offset = clientX - rect.left;
    if (editor.direction.value === 'rtl')
      offset = rect.width - offset;
    return Math.min(1, Math.max(0, offset / rect.width));
  }

  function isStopTarget(event: Event): boolean {
    const target = event.target as HTMLElement | null;
    return !!target?.closest?.('[role="slider"]');
  }

  const track = definePart(() => ({
    'data-gradient-editor-track': '',
    tabindex: editor.disabled.value ? undefined : 0,
    'aria-disabled': editor.disabled.value || undefined,
    'data-disabled': editor.disabled.value ? '' : undefined,
    onPointerdown: (event: PointerEvent) => {
      if (editor.disabled.value || event.button !== 0 || isStopTarget(event))
        return;
      event.preventDefault();
      editor.addStop(positionFromClientX(event.clientX));
    },
    onKeydown: (event: KeyboardEvent) => {
      if (editor.disabled.value || event.target !== element.el.value)
        return;
      if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
        event.preventDefault();
        editor.addStop(0.5);
      }
    },
  }), element.setRef);

  return {
    cssGradient: editor.cssGradient,
    stops: editor.stops,
    element: element.el,
    parts: { track },
  };
}

export interface UseGradientEditorStopsOptions {
  editor: Pick<UseGradientEditorReturn, 'stops' | 'selectedId'>;
}

export function useGradientEditorStops(options: UseGradientEditorStopsOptions) {
  const { editor } = options;
  const element = useElement<HTMLElement>();

  const stopsPart = definePart(() => ({
    'data-gradient-editor-stops': '',
  }), element.setRef);

  return {
    stops: editor.stops,
    selectedId: editor.selectedId,
    element: element.el,
    parts: { stops: stopsPart },
  };
}

export interface UseGradientEditorStopOptions {
  editor: Pick<
    UseGradientEditorReturn,
    | 'stopIndex' | 'stops' | 'selectedId' | 'direction' | 'disabled'
    | 'valueText' | 'trackRef' | 'step' | 'largeStep'
    | 'select' | 'moveStop' | 'removeStop' | 'registerStopEl'
  >;
  stopId: MaybeRefOrGetter<string>;
  labelled?: MaybeRefOrGetter<boolean | undefined>;
  hasValueText?: MaybeRefOrGetter<boolean | undefined>;
}

export function useGradientEditorStop(options: UseGradientEditorStopOptions) {
  const { editor } = options;
  const element = useElement<HTMLElement>();
  const id = computed<string>(() => toValue(options.stopId));

  watch([id, element.el], ([curId, el], [prevId]) => {
    if (prevId && prevId !== curId)
      editor.registerStopEl(prevId, null);
    editor.registerStopEl(curId, el);
  }, { immediate: true });

  onScopeDispose(() => {
    editor.registerStopEl(id.value, null);
  });

  const entry = computed(() => editor.stopIndex.value.get(id.value) ?? null);
  const stop = computed(() => entry.value?.stop ?? null);
  const index = computed(() => entry.value?.index ?? -1);
  const total = computed(() => editor.stops.value.length);
  const position = computed(() => stop.value?.position ?? 0);
  const color = computed(() => stop.value?.color ?? 'transparent');
  const selected = computed(() => editor.selectedId.value === id.value);
  const percentage = computed(() => position.value * 100);

  const positionStyle = computed(() => {
    const edge = `${percentage.value}%`;
    if (editor.direction.value === 'rtl')
      return { left: undefined, right: edge };
    return { left: edge, right: undefined };
  });

  const tabindex = computed<number>(() => {
    if (editor.disabled.value)
      return -1;
    if (selected.value)
      return 0;
    if (editor.selectedId.value === null && index.value === 0)
      return 0;
    return -1;
  });

  function onSelect(): void {
    if (editor.disabled.value)
      return;
    if (!selected.value)
      editor.select(id.value);
  }

  let dragStartPosition = 0;

  usePointerDrag(() => element.el.value, {
    axis: 'x',
    threshold: 0,
    disabled: () => editor.disabled.value,
    stopPropagation: true,
    onStart: () => {
      onSelect();
      dragStartPosition = position.value;
    },
    onMove: (state) => {
      const track = editor.trackRef.value;
      if (!track)
        return;
      const width = track.getBoundingClientRect().width;
      if (width === 0)
        return;
      let deltaFraction = state.total.x / width;
      if (editor.direction.value === 'rtl')
        deltaFraction = -deltaFraction;
      editor.moveStop(id.value, dragStartPosition + deltaFraction);
    },
  });

  function onKeydown(event: KeyboardEvent): void {
    if (editor.disabled.value)
      return;
    const ltr = editor.direction.value !== 'rtl';
    const unit = event.shiftKey ? editor.largeStep.value : editor.step.value;
    const big = editor.largeStep.value;
    const cur = position.value;
    switch (event.key) {
      case 'ArrowRight':
        event.preventDefault();
        editor.moveStop(id.value, cur + (ltr ? unit : -unit));
        return;
      case 'ArrowLeft':
        event.preventDefault();
        editor.moveStop(id.value, cur + (ltr ? -unit : unit));
        return;
      case 'PageUp':
        event.preventDefault();
        editor.moveStop(id.value, cur + big);
        return;
      case 'PageDown':
        event.preventDefault();
        editor.moveStop(id.value, cur - big);
        return;
      case 'Home':
        event.preventDefault();
        editor.moveStop(id.value, 0);
        return;
      case 'End':
        event.preventDefault();
        editor.moveStop(id.value, 1);
        return;
      case 'Delete':
      case 'Backspace':
        event.preventDefault();
        editor.removeStop(id.value);
        break;
      default:
    }
  }

  const stopPart = definePart(() => {
    const isLabelled = toValue(options.labelled) === true;
    const hasVT = toValue(options.hasValueText) === true;
    const fmt = editor.valueText.value;
    const vt = hasVT
      ? undefined
      : (fmt ? fmt(color.value, position.value) : defaultStopValueText(color.value, position.value));

    return {
      role: 'slider' as const,
      tabindex: tabindex.value,
      'aria-label': isLabelled ? undefined : `Stop ${index.value + 1} of ${total.value}`,
      'aria-valuemin': 0,
      'aria-valuemax': 1,
      'aria-valuenow': position.value,
      'aria-valuetext': vt,
      'aria-orientation': 'horizontal' as const,
      'aria-disabled': editor.disabled.value || undefined,
      'data-stop-id': id.value,
      'data-selected': selected.value ? '' : undefined,
      'data-disabled': editor.disabled.value ? '' : undefined,
      style: positionStyle.value,
      onKeydown,
      onFocus: onSelect,
      onPointerdown: onSelect,
    };
  }, element.setRef);

  return {
    stop,
    index,
    selected,
    percent: percentage,
    color,
    element: element.el,
    parts: { stop: stopPart },
  };
}
