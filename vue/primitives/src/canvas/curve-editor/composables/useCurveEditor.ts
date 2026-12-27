import type { Point } from '@robonen/stdlib';
import type { ChangeDetails, ChangeInit } from '@robonen/vue';
import type { MaybeRefOrGetter, Ref } from 'vue';
import type {
  CurveEditorAnchor,
  CurveEditorChannel,
  CurveEditorDirection,
  CurveEditorHandleSide,
  CurveEditorInterpolation,
} from './utils';
import { useControllable, useElementSize } from '@robonen/vue';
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
import { useScale } from '../../../internal/scale';
import {
  buildBezierPath,
  buildPolylinePath,
  sampleFnToPolyline,
  toLUT as splineToLUT,
} from '../../../internal/spline';
import { useDirection } from '../../../utilities/config-provider/useDirection';
import { useId } from '../../../utilities/config-provider/useId';
import {
  buildEvaluator,
  clampAnchorX,
  clampAnchorY,
  formatAnchorValueText,
  sortAnchors,
} from './utils';

export type CurveEditorChangeReason = 'add' | 'remove' | 'move' | 'handle' | 'api' | 'reset';

const DEFAULT_DOMAIN: readonly [number, number] = Object.freeze([0, 1]);

function isSamePoint(a: Point | undefined, b: Point | undefined): boolean {
  if (a === b)
    return true;
  if (!a || !b)
    return false;
  return a.x === b.x && a.y === b.y;
}

function isSameAnchors(a: CurveEditorAnchor[], b: CurveEditorAnchor[]): boolean {
  if (a === b)
    return true;
  if (a.length !== b.length)
    return false;
  for (let i = 0; i < a.length; i++) {
    const aa = a[i]!;
    const bb = b[i]!;
    if (
      aa.id !== bb.id
      || aa.x !== bb.x
      || aa.y !== bb.y
      || !isSamePoint(aa.inHandle, bb.inHandle)
      || !isSamePoint(aa.outHandle, bb.outHandle)
    ) {
      return false;
    }
  }
  return true;
}

export interface UseCurveEditorOptions {
  /** Controlled anchors (`v-model`); `null` falls back to `defaultValue`. */
  modelValue?: MaybeRefOrGetter<CurveEditorAnchor[] | null | undefined>;
  /** Uncontrolled initial anchors. */
  defaultValue?: MaybeRefOrGetter<CurveEditorAnchor[] | undefined>;
  /** Interpolation mode. @default 'monotone' */
  interpolation?: MaybeRefOrGetter<CurveEditorInterpolation | undefined>;
  /** Input (`x`) domain `[min, max]`. @default [0, 1] */
  domainX?: MaybeRefOrGetter<readonly [number, number] | undefined>;
  /** Output (`y`) domain `[min, max]`. @default [0, 1] */
  domainY?: MaybeRefOrGetter<readonly [number, number] | undefined>;
  /** Keep `x` single-valued (neighbour-clamped). @default true */
  monotonicX?: MaybeRefOrGetter<boolean | undefined>;
  /** Lock first and last anchor in `x`. @default true */
  fixedEndpoints?: MaybeRefOrGetter<boolean | undefined>;
  /** Channel tag (`'value'` | `'r'` | `'g'` | `'b'`). @default 'value' */
  channel?: MaybeRefOrGetter<CurveEditorChannel | undefined>;
  /** Keyboard step for `x`/`y` nudges. @default 0.01 */
  step?: MaybeRefOrGetter<number | undefined>;
  /** Large keyboard step (`Shift+Arrow` / `PageUp` / `PageDown`). @default 0.1 */
  largeStep?: MaybeRefOrGetter<number | undefined>;
  /** Sample count for the rendered polyline / LUT. @default 256 */
  samples?: MaybeRefOrGetter<number | undefined>;
  /** Disable all interaction. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Writing direction (`ConfigProvider` fallback, else `'ltr'`). */
  dir?: MaybeRefOrGetter<CurveEditorDirection | undefined>;
  /** Whether the consumer provided an explicit `aria-label` or `aria-labelledby`. @default false */
  labelled?: MaybeRefOrGetter<boolean | undefined>;
  /** Register an agent bridge descriptor. @default true */
  agent?: boolean;
  onBeforeChange?: (anchors: CurveEditorAnchor[], details: ChangeDetails<CurveEditorChangeReason>) => void;
  onChange?: (anchors: CurveEditorAnchor[], details: ChangeDetails<CurveEditorChangeReason>) => void;
  onCommit?: (anchors: CurveEditorAnchor[]) => void;
  onAnchorAdd?: (anchor: CurveEditorAnchor) => void;
  onAnchorRemove?: (anchor: CurveEditorAnchor) => void;
}

export function useCurveEditor(options: UseCurveEditorOptions = {}) {
  const element = useElement<HTMLElement>();
  const direction = useDirection(() => toValue(options.dir));
  const idBase = useId(undefined, 'curve-anchor').value;

  const interpolation = computed<CurveEditorInterpolation>(() => toValue(options.interpolation) ?? 'monotone');
  const domainX = computed<readonly [number, number]>(() => toValue(options.domainX) ?? DEFAULT_DOMAIN);
  const domainY = computed<readonly [number, number]>(() => toValue(options.domainY) ?? DEFAULT_DOMAIN);
  const monotonicX = computed<boolean>(() => toValue(options.monotonicX) ?? true);
  const fixedEndpoints = computed<boolean>(() => toValue(options.fixedEndpoints) ?? true);
  const channel = computed<CurveEditorChannel>(() => toValue(options.channel) ?? 'value');
  const step = computed<number>(() => toValue(options.step) ?? 0.01);
  const largeStep = computed<number>(() => toValue(options.largeStep) ?? 0.1);
  const samples = computed<number>(() => toValue(options.samples) ?? 256);
  const disabled = computed<boolean>(() => toValue(options.disabled) === true);

  const initialDomX = domainX.value;
  const initialDomY = domainY.value;
  const rawDefault = toValue(options.defaultValue);
  const seed: CurveEditorAnchor[] = sortAnchors(
    Array.isArray(rawDefault) && rawDefault.length > 0
      ? rawDefault.map(a => ({ ...a }))
      : [
          { id: `${idBase}-0`, x: initialDomX[0], y: initialDomY[0] },
          { id: `${idBase}-1`, x: initialDomX[1], y: initialDomY[1] },
        ],
  );

  const source = options.modelValue;
  const writable = isRef(source) && !isReadonlyRef(source)
    ? (source as Ref<CurveEditorAnchor[] | null | undefined>)
    : undefined;

  const model = useControllable<CurveEditorAnchor[], CurveEditorChangeReason>({
    value: () => {
      const v = toValue(options.modelValue);
      return Array.isArray(v) && v.length > 0 ? sortAnchors(v) : undefined;
    },
    defaultValue: seed,
    equals: isSameAnchors,
    onBeforeChange: options.onBeforeChange,
    onChange: (val, details) => {
      if (writable)
        writable.value = val;
      options.onChange?.(val, details);
    },
  });

  const anchors = computed<CurveEditorAnchor[]>(() => model.value.value);

  let idCounter = seed.length;
  function nextId(): string {
    return `${idBase}-${idCounter++}`;
  }

  const { width: plotWidth, height: plotHeight } = useElementSize(element.el);

  const scaleX = useScale({
    domain: () => domainX.value,
    range: () => [0, plotWidth.value] as const,
    orientation: 'horizontal',
    clamp: true,
  });

  const scaleY = useScale({
    domain: () => domainY.value,
    range: () => [0, plotHeight.value] as const,
    orientation: 'vertical',
    clamp: true,
  });

  const evaluator = computed(() => buildEvaluator(anchors.value, interpolation.value));

  function sample(x: number): number {
    return evaluator.value(x);
  }

  function toLUT(size: number = samples.value): number[] {
    const [x0, x1] = domainX.value;
    return splineToLUT(evaluator.value, size, x0, x1);
  }

  const activeIndex = shallowRef(0);
  const anchorEls = new Map<string, HTMLElement>();

  function registerAnchorEl(id: string, el: HTMLElement | null): void {
    if (el)
      anchorEls.set(id, el);
    else anchorEls.delete(id);
  }

  const indexById = computed(() => {
    const list = anchors.value;
    const map = new Map<string, number>();
    for (let i = 0; i < list.length; i++)
      map.set(list[i]!.id, i);
    return map;
  });

  function indexOf(id: string): number {
    return indexById.value.get(id) ?? -1;
  }

  function isEndpoint(id: string): boolean {
    const i = indexById.value.get(id) ?? -1;
    return i === 0 || i === anchors.value.length - 1;
  }

  function setActiveIndex(index: number): void {
    const count = anchors.value.length;
    if (count === 0)
      return;
    const clamped = Math.min(Math.max(index, 0), count - 1);
    activeIndex.value = clamped;
    const anchor = anchors.value[clamped];
    if (anchor)
      anchorEls.get(anchor.id)?.focus();
  }

  function moveFocus(delta: number): void {
    const count = anchors.value.length;
    if (count === 0)
      return;
    const next = ((activeIndex.value + delta) % count + count) % count;
    setActiveIndex(next);
  }

  watch(() => anchors.value.length, (count) => {
    if (count === 0) {
      activeIndex.value = 0;
      return;
    }
    if (activeIndex.value > count - 1)
      activeIndex.value = count - 1;
  });

  const minGap = computed(() =>
    Math.max(step.value, Math.abs(domainX.value[1] - domainX.value[0]) * 1e-3));

  function commit(): void {
    options.onCommit?.(anchors.value.map(a => ({ ...a })));
  }

  function reset(): void {
    model.set(seed.map(a => ({ ...a })), { reason: 'reset', source: 'api' });
  }

  function updateAnchor(
    id: string,
    next: { x?: number; y?: number },
    details: ChangeInit<CurveEditorChangeReason> = { reason: 'move', source: 'user' },
  ): boolean {
    if (disabled.value)
      return false;
    const list = anchors.value;
    const index = indexOf(id);
    if (index === -1)
      return false;
    const current = list[index]!;

    let x = current.x;
    if (next.x !== undefined) {
      x = clampAnchorX(list, index, next.x, {
        domainMin: domainX.value[0],
        domainMax: domainX.value[1],
        monotonicX: monotonicX.value,
        fixedEndpoints: fixedEndpoints.value,
        minGap: minGap.value,
      });
    }
    let y = current.y;
    if (next.y !== undefined)
      y = clampAnchorY(next.y, domainY.value[0], domainY.value[1]);

    if (x === current.x && y === current.y)
      return false;

    const candidate = list.slice();
    candidate[index] = { ...current, x, y };
    const sorted = monotonicX.value ? candidate : sortAnchors(candidate);
    if (!model.set(sorted, details))
      return false;
    activeIndex.value = indexOf(id);
    return true;
  }

  function clampHandle(
    list: readonly CurveEditorAnchor[],
    index: number,
    side: CurveEditorHandleSide,
    handle: Point,
  ): Point {
    if (!monotonicX.value)
      return handle;
    const current = list[index]!;
    if (side === 'out') {
      const next = list[index + 1];
      const maxDx = next ? next.x - current.x : domainX.value[1] - current.x;
      return { x: Math.min(Math.max(handle.x, 0), Math.max(0, maxDx)), y: handle.y };
    }
    const prev = list[index - 1];
    const minDx = prev ? prev.x - current.x : domainX.value[0] - current.x;
    return { x: Math.max(Math.min(handle.x, 0), Math.min(0, minDx)), y: handle.y };
  }

  function updateHandle(
    id: string,
    side: CurveEditorHandleSide,
    handle: Point,
    details: ChangeInit<CurveEditorChangeReason> = { reason: 'handle', source: 'user' },
  ): boolean {
    if (disabled.value || interpolation.value !== 'bezier')
      return false;
    const list = anchors.value;
    const index = indexOf(id);
    if (index === -1)
      return false;
    const current = list[index]!;
    const clamped = clampHandle(list, index, side, handle);
    const candidate = list.slice();
    candidate[index] = side === 'in'
      ? { ...current, inHandle: clamped }
      : { ...current, outHandle: clamped };
    return model.set(candidate, details);
  }

  function addAnchor(
    x: number,
    y?: number,
    details: ChangeInit<CurveEditorChangeReason> = { reason: 'add', source: 'user' },
  ): string | undefined {
    if (disabled.value)
      return undefined;
    const lo = Math.min(domainX.value[0], domainX.value[1]);
    const hi = Math.max(domainX.value[0], domainX.value[1]);
    const cx = Math.min(Math.max(x, lo), hi);
    const cy = clampAnchorY(y ?? sample(cx), domainY.value[0], domainY.value[1]);
    const id = nextId();
    const anchor: CurveEditorAnchor = { id, x: cx, y: cy };
    const candidate = sortAnchors([...anchors.value, anchor]);
    if (!model.set(candidate, details))
      return undefined;
    setActiveIndex(indexOf(id));
    options.onAnchorAdd?.({ ...anchor });
    commit();
    return id;
  }

  function removeAnchor(
    id: string,
    details: ChangeInit<CurveEditorChangeReason> = { reason: 'remove', source: 'user' },
  ): boolean {
    if (disabled.value || isEndpoint(id))
      return false;
    const index = indexOf(id);
    if (index === -1)
      return false;
    const removed = anchors.value[index]!;
    const candidate = anchors.value.slice();
    candidate.splice(index, 1);
    if (!model.set(candidate, details))
      return false;
    setActiveIndex(Math.min(index, candidate.length - 1));
    options.onAnchorRemove?.({ ...removed });
    commit();
    return true;
  }

  const root = definePart(() => {
    const isLabelled = toValue(options.labelled) === true;
    return {
      role: 'group' as const,
      'aria-label': isLabelled ? undefined : 'Curve editor',
      dir: direction.value,
      'data-curve-editor-root': '',
      'data-channel': channel.value,
      'data-interpolation': interpolation.value,
      'aria-disabled': disabled.value || undefined,
      'data-disabled': disabled.value ? '' : undefined,
    };
  }, element.setRef);

  if (options.agent !== false) {
    useAgentDescriptor({
      kind: 'curve-editor',
      element: () => element.el.value,
      disabled: () => disabled.value,
      state: () => ({
        channel: channel.value,
        interpolation: interpolation.value,
        anchorCount: anchors.value.length,
        anchors: anchors.value.map(a => ({
          id: a.id,
          x: Math.round(a.x * 1000) / 1000,
          y: Math.round(a.y * 1000) / 1000,
        })),
      }),
      actions: {
        addAnchor: (x: number, y?: number) =>
          addAnchor(Number(x), y !== undefined ? Number(y) : undefined, { reason: 'api', source: 'agent' }),
        removeAnchor: (id: string) =>
          removeAnchor(String(id), { reason: 'api', source: 'agent' }),
        updateAnchor: (id: string, patch: { x?: number; y?: number }) => {
          const changed = updateAnchor(String(id), patch, { reason: 'api', source: 'agent' });
          if (changed)
            commit();
          return changed;
        },
      },
    });
  }

  return {
    anchors,
    interpolation,
    domainX,
    domainY,
    scaleX,
    scaleY,
    channel,
    step,
    largeStep,
    samples,
    monotonicX,
    fixedEndpoints,
    direction,
    dir: direction,
    disabled,
    activeIndex,
    element: element.el,
    sample,
    toLUT,
    indexOf,
    registerAnchorEl,
    isEndpoint,
    setActiveIndex,
    moveFocus,
    commit,
    reset,
    updateAnchor: (id: string, next: { x?: number; y?: number }) => updateAnchor(id, next),
    updateHandle: (id: string, side: CurveEditorHandleSide, handle: Point) => { updateHandle(id, side, handle); },
    addAnchor: (x: number, y?: number) => addAnchor(x, y),
    removeAnchor: (id: string) => { removeAnchor(id); },
    parts: { root },
  };
}

export type UseCurveEditorReturn = ReturnType<typeof useCurveEditor>;

export interface UseCurveEditorGridOptions {
  editor: Pick<UseCurveEditorReturn, 'scaleX' | 'scaleY'>;
}

export function useCurveEditorGrid(options: UseCurveEditorGridOptions) {
  const { editor } = options;
  const element = useElement<Element>();

  const xTicks = computed(() => editor.scaleX.ticks.value);
  const yTicks = computed(() => editor.scaleY.ticks.value);

  const grid = definePart(() => ({
    'aria-hidden': 'true' as const,
    'data-curve-editor-grid': '',
  }), element.setRef);

  return {
    xTicks,
    yTicks,
    element: element.el,
    parts: { grid },
  };
}

export interface UseCurveEditorCurveOptions {
  editor: Pick<
    UseCurveEditorReturn,
    'domainX' | 'interpolation' | 'anchors' | 'scaleX' | 'scaleY' | 'sample' | 'samples'
  >;
  /** Hint for SSR before DOM mount (`true` when `as === 'path'`). @default true */
  pathElement?: MaybeRefOrGetter<boolean | undefined>;
}

export function useCurveEditorCurve(options: UseCurveEditorCurveOptions) {
  const { editor } = options;
  const element = useElement<Element>();

  function project(x: number, y: number): { x: number; y: number } {
    return { x: editor.scaleX.scale(x), y: editor.scaleY.scale(y) };
  }

  const pathD = computed<string>(() => {
    const [x0, x1] = editor.domainX.value;

    if (editor.interpolation.value === 'bezier') {
      const list = editor.anchors.value;
      if (list.length < 2)
        return '';
      let d = '';
      for (let i = 0; i < list.length - 1; i++) {
        const a = list[i]!;
        const b = list[i + 1]!;
        const dx = b.x - a.x;
        const c1x = a.outHandle ? a.x + a.outHandle.x : a.x + dx / 3;
        const c1y = a.outHandle ? a.y + a.outHandle.y : a.y + (b.y - a.y) / 3;
        const c2x = b.inHandle ? b.x + b.inHandle.x : b.x - dx / 3;
        const c2y = b.inHandle ? b.y + b.inHandle.y : b.y - (b.y - a.y) / 3;
        const seg = buildBezierPath(
          project(a.x, a.y),
          project(c1x, c1y),
          project(c2x, c2y),
          project(b.x, b.y),
        );
        d += i === 0 ? seg : seg.replace(/^M[^C]*/, '');
      }
      return d;
    }

    const sampled = sampleFnToPolyline(x => editor.sample(x), x0, x1, editor.samples.value);
    for (let i = 0; i < sampled.length; i++) {
      const p = sampled[i]!;
      sampled[i] = project(p.x, p.y);
    }
    return buildPolylinePath(sampled);
  });

  const curve = definePart(() => {
    const isPath = toValue(options.pathElement) ?? true;
    return {
      d: isPath ? pathD.value : undefined,
      role: 'presentation' as const,
      'aria-hidden': 'true' as const,
      fill: isPath ? 'none' : undefined,
      'data-curve-editor-curve': '',
    };
  }, element.setRef);

  return {
    pathD,
    element: element.el,
    parts: { curve },
  };
}

export interface UseCurveEditorPointOptions {
  editor: Pick<
    UseCurveEditorReturn,
    | 'anchors' | 'indexOf' | 'isEndpoint' | 'activeIndex' | 'scaleX' | 'scaleY'
    | 'domainX' | 'domainY' | 'disabled' | 'direction' | 'step' | 'largeStep'
    | 'fixedEndpoints' | 'channel' | 'registerAnchorEl' | 'setActiveIndex'
    | 'updateAnchor' | 'addAnchor' | 'removeAnchor' | 'commit'
  >;
  anchor: MaybeRefOrGetter<CurveEditorAnchor>;
  valueText?: MaybeRefOrGetter<((x: number, y: number) => string) | undefined>;
  labelled?: MaybeRefOrGetter<boolean | undefined>;
  hasValueText?: MaybeRefOrGetter<boolean | undefined>;
}

export function useCurveEditorPoint(options: UseCurveEditorPointOptions) {
  const { editor } = options;
  const element = useElement<HTMLElement>();

  const currentAnchor = computed<CurveEditorAnchor>(() => toValue(options.anchor));
  const id = computed<string>(() => currentAnchor.value.id);
  const index = computed<number>(() => editor.indexOf(id.value));
  const endpoint = computed<boolean>(() => editor.isEndpoint(id.value));
  const active = computed<boolean>(() => editor.activeIndex.value === index.value);

  const pxX = computed<number>(() => editor.scaleX.scale(currentAnchor.value.x));
  const pxY = computed<number>(() => editor.scaleY.scale(currentAnchor.value.y));

  watch([id, element.el], ([curId, el], [prevId]) => {
    if (prevId && prevId !== curId)
      editor.registerAnchorEl(prevId, null);
    editor.registerAnchorEl(curId, el);
  }, { immediate: true });

  onScopeDispose(() => {
    editor.registerAnchorEl(id.value, null);
  });

  let dragOriginX = 0;
  let dragOriginY = 0;

  usePointerDrag(() => element.el.value, {
    axis: 'both',
    threshold: 0,
    disabled: () => editor.disabled.value,
    onStart: () => {
      editor.setActiveIndex(index.value);
      dragOriginX = pxX.value;
      dragOriginY = pxY.value;
    },
    onMove: (state) => {
      const x = editor.scaleX.invert(dragOriginX + state.total.x);
      const y = editor.scaleY.invert(dragOriginY + state.total.y);
      editor.updateAnchor(id.value, { x, y });
    },
    onCommit: () => editor.commit(),
  });

  function nudge(dx: number, dy: number): void {
    const a = currentAnchor.value;
    let changed = false;
    if (dx !== 0)
      changed = editor.updateAnchor(a.id, { x: a.x + dx }) || changed;
    if (dy !== 0)
      changed = editor.updateAnchor(a.id, { y: a.y + dy }) || changed;
    if (changed)
      editor.commit();
  }

  function onKeydown(event: KeyboardEvent): void {
    if (editor.disabled.value)
      return;
    const a = currentAnchor.value;
    const rtl = editor.direction.value === 'rtl';
    const unit = event.shiftKey ? editor.largeStep.value : editor.step.value;
    const [dyMin, dyMax] = editor.domainY.value;
    const ySpan = Math.abs(dyMax - dyMin);
    const xLocked = editor.fixedEndpoints.value && endpoint.value;

    switch (event.key) {
      case 'ArrowRight':
        event.preventDefault();
        if (!xLocked)
          nudge(rtl ? -unit : unit, 0);
        return;
      case 'ArrowLeft':
        event.preventDefault();
        if (!xLocked)
          nudge(rtl ? unit : -unit, 0);
        return;
      case 'ArrowUp':
        event.preventDefault();
        nudge(0, unit);
        return;
      case 'ArrowDown':
        event.preventDefault();
        nudge(0, -unit);
        return;
      case 'PageUp':
        event.preventDefault();
        if (editor.updateAnchor(a.id, { y: a.y + ySpan * 0.1 }))
          editor.commit();
        return;
      case 'PageDown':
        event.preventDefault();
        if (editor.updateAnchor(a.id, { y: a.y - ySpan * 0.1 }))
          editor.commit();
        return;
      case 'Home':
        event.preventDefault();
        if (!xLocked && editor.updateAnchor(a.id, { x: editor.domainX.value[0] }))
          editor.commit();
        return;
      case 'End':
        event.preventDefault();
        if (!xLocked && editor.updateAnchor(a.id, { x: editor.domainX.value[1] }))
          editor.commit();
        return;
      case 'Enter': {
        event.preventDefault();
        const list = editor.anchors.value;
        const i = index.value;
        const next = list[i + 1] ?? list[i - 1];
        if (!next)
          return;
        editor.addAnchor((a.x + next.x) / 2);
        return;
      }
      case 'Delete':
      case 'Backspace':
        event.preventDefault();
        editor.removeAnchor(a.id);
        break;
      default:
        break;
    }
  }

  function onDblclick(event: MouseEvent): void {
    if (editor.disabled.value)
      return;
    event.preventDefault();
    const a = currentAnchor.value;
    if (!endpoint.value) {
      editor.removeAnchor(a.id);
      return;
    }
    const list = editor.anchors.value;
    const i = index.value;
    const neighbour = list[i + 1] ?? list[i - 1];
    if (neighbour)
      editor.addAnchor((a.x + neighbour.x) / 2);
  }

  const point = definePart(() => {
    const a = currentAnchor.value;
    const isLabelled = toValue(options.labelled) === true;
    const hasVT = toValue(options.hasValueText) === true;
    const fmt = toValue(options.valueText);
    const [dy0, dy1] = editor.domainY.value;

    return {
      role: 'slider' as const,
      tabindex: editor.disabled.value ? -1 : (active.value ? 0 : -1),
      'aria-label': isLabelled ? undefined : `Curve point ${index.value + 1} of ${editor.anchors.value.length}`,
      'aria-valuemin': Math.min(dy0, dy1),
      'aria-valuemax': Math.max(dy0, dy1),
      'aria-valuenow': a.y,
      'aria-valuetext': hasVT ? undefined : (fmt ? fmt(a.x, a.y) : formatAnchorValueText(a.x, a.y)),
      'aria-disabled': editor.disabled.value || undefined,
      'data-anchor-id': a.id,
      'data-disabled': editor.disabled.value ? '' : undefined,
      'data-endpoint': endpoint.value ? '' : undefined,
      'data-active': active.value ? '' : undefined,
      'data-channel': editor.channel.value,
      style: {
        left: `${pxX.value}px`,
        top: `${pxY.value}px`,
      },
      onKeydown,
      onDblclick,
      onFocus: () => {
        if (index.value !== -1)
          editor.setActiveIndex(index.value);
      },
    };
  }, element.setRef);

  return {
    anchor: currentAnchor,
    pxX,
    pxY,
    active,
    endpoint,
    element: element.el,
    parts: { point },
  };
}

export interface UseCurveEditorHandleOptions {
  editor: Pick<
    UseCurveEditorReturn,
    | 'interpolation' | 'anchors' | 'indexOf' | 'scaleX' | 'scaleY'
    | 'domainY' | 'disabled' | 'updateHandle' | 'commit'
  >;
  anchor: MaybeRefOrGetter<CurveEditorAnchor>;
  side: MaybeRefOrGetter<CurveEditorHandleSide>;
  labelled?: MaybeRefOrGetter<boolean | undefined>;
}

export function useCurveEditorHandle(options: UseCurveEditorHandleOptions) {
  const { editor } = options;
  const element = useElement<HTMLElement>();

  const currentAnchor = computed<CurveEditorAnchor>(() => toValue(options.anchor));
  const currentSide = computed<CurveEditorHandleSide>(() => toValue(options.side));
  const visible = computed<boolean>(() => editor.interpolation.value === 'bezier');

  const handleOffset = computed<Point>(() => {
    const a = currentAnchor.value;
    const s = currentSide.value;
    const stored = s === 'in' ? a.inHandle : a.outHandle;
    if (stored)
      return stored;
    const list = editor.anchors.value;
    const i = editor.indexOf(a.id);
    const neighbour = s === 'out' ? list[i + 1] : list[i - 1];
    if (!neighbour)
      return { x: 0, y: 0 };
    return { x: (neighbour.x - a.x) / 3, y: (neighbour.y - a.y) / 3 };
  });

  const tip = computed<Point>(() => {
    const a = currentAnchor.value;
    const h = handleOffset.value;
    return {
      x: editor.scaleX.scale(a.x + h.x),
      y: editor.scaleY.scale(a.y + h.y),
    };
  });

  let originX = 0;
  let originY = 0;

  usePointerDrag(() => element.el.value, {
    axis: 'both',
    threshold: 0,
    disabled: () => editor.disabled.value || !visible.value,
    onStart: () => {
      originX = tip.value.x;
      originY = tip.value.y;
    },
    onMove: (state) => {
      const a = currentAnchor.value;
      const tipX = editor.scaleX.invert(originX + state.total.x);
      const tipY = editor.scaleY.invert(originY + state.total.y);
      editor.updateHandle(a.id, currentSide.value, { x: tipX - a.x, y: tipY - a.y });
    },
    onCommit: () => editor.commit(),
  });

  const handle = definePart(() => {
    const a = currentAnchor.value;
    const s = currentSide.value;
    const h = handleOffset.value;
    const [dy0, dy1] = editor.domainY.value;
    const isLabelled = toValue(options.labelled) === true;

    return {
      role: 'slider' as const,
      tabindex: editor.disabled.value ? -1 : 0,
      'aria-label': isLabelled
        ? undefined
        : (s === 'in' ? 'Incoming tangent handle' : 'Outgoing tangent handle'),
      'aria-valuemin': Math.min(dy0, dy1) - Math.abs(dy1 - dy0),
      'aria-valuemax': Math.max(dy0, dy1) + Math.abs(dy1 - dy0),
      'aria-valuenow': Math.round((a.y + h.y) * 1000) / 1000,
      'aria-disabled': editor.disabled.value || undefined,
      'data-disabled': editor.disabled.value ? '' : undefined,
      'data-side': s,
      style: {
        left: `${tip.value.x}px`,
        top: `${tip.value.y}px`,
      },
      onKeydown: (event: KeyboardEvent) => {
        event.stopPropagation();
      },
    };
  }, element.setRef);

  return {
    visible,
    handleOffset,
    tip,
    element: element.el,
    parts: { handle },
  };
}
