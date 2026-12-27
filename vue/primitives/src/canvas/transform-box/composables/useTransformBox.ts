import type { ChangeDetails, ChangeInit } from '@robonen/vue';
import type { MaybeRefOrGetter, Ref } from 'vue';
import type {
  Point,
  TransformBoxHandlePosition,
  TransformBoxPivot,
  TransformBoxValue,
} from './utils';
import { useControllable } from '@robonen/vue';
import {
  computed,
  isReadonly as isReadonlyRef,
  isRef,
  readonly,
  shallowRef,
  toValue,
  watch,
} from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { definePart, useElement } from '../../../core/parts';
import { usePointerDrag } from '../../../internal/pointer-drag';
import { useSnapping } from '../../../internal/snapping';
import { useDirection } from '../../../utilities/config-provider/useDirection';
import {
  boxCenter,
  constrainRect,
  handleLabel,
  moveBox,
  pointerAngle,
  resizeEdge,
  resolvePivot,
  rotatePoint,
  rotateVector,
  shortestAngleDelta,
  snapRotation,
} from './utils';

export type TransformBoxDirection = 'ltr' | 'rtl';
export type TransformBoxChangeReason = 'move' | 'scale' | 'rotate' | 'keyboard' | 'bounds' | 'api' | 'reset';

export interface TransformBoxModifiers {
  shift: boolean;
  alt: boolean;
}

const DEFAULT_TRANSFORM_BOX_VALUE: Readonly<TransformBoxValue> = Object.freeze({
  x: 0,
  y: 0,
  width: 100,
  height: 100,
  rotation: 0,
});

const ROTATE_HANDLE_STYLE = Object.freeze({
  position: 'absolute',
  left: '50%',
  top: '0%',
  transform: 'translate(-50%, -50%)',
  touchAction: 'none',
});

const VISUALLY_HIDDEN_STYLE = Object.freeze({
  position: 'absolute',
  width: '1px',
  height: '1px',
  padding: '0',
  margin: '-1px',
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
  border: '0',
});

function isSameTransform(a: TransformBoxValue, b: TransformBoxValue): boolean {
  return (
    a.x === b.x
    && a.y === b.y
    && a.width === b.width
    && a.height === b.height
    && a.rotation === b.rotation
  );
}

export interface UseTransformBoxOptions {
  /** Controlled transform (`v-model`); `null` falls back to `defaultValue`. */
  modelValue?: MaybeRefOrGetter<TransformBoxValue | null | undefined>;
  /** Uncontrolled initial transform. @default { x: 0, y: 0, width: 100, height: 100, rotation: 0 } */
  defaultValue?: MaybeRefOrGetter<TransformBoxValue | undefined>;
  /** Controlled selected flag (`v-model:selected`). */
  selected?: MaybeRefOrGetter<boolean | undefined>;
  /** Uncontrolled initial selected flag. @default true */
  defaultSelected?: MaybeRefOrGetter<boolean | undefined>;
  /** Locked `width / height` ratio during scaling (`null` = free). @default null */
  aspectRatio?: MaybeRefOrGetter<number | null | undefined>;
  /** Rotation snap degrees while `Shift` is held (`0` = disabled). @default 0 */
  rotationSnap?: MaybeRefOrGetter<number | undefined>;
  /** Allow edges to flip past their anchor. @default true */
  allowFlip?: MaybeRefOrGetter<boolean | undefined>;
  /** Minimum width. @default 1 */
  minWidth?: MaybeRefOrGetter<number | undefined>;
  /** Minimum height. @default 1 */
  minHeight?: MaybeRefOrGetter<number | undefined>;
  /** Pivot for rotation & symmetric (`Alt`) resize. @default 'center' */
  pivot?: MaybeRefOrGetter<TransformBoxPivot | undefined>;
  /** Arrow move/resize step. @default 1 */
  keyboardStep?: MaybeRefOrGetter<number | undefined>;
  /** `Shift+Arrow` move step. @default 10 */
  keyboardLargeStep?: MaybeRefOrGetter<number | undefined>;
  /** Arrow rotation step in degrees. @default 1 */
  rotationStep?: MaybeRefOrGetter<number | undefined>;
  /** Disable all interaction. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Writing direction (`ConfigProvider` fallback, else `'ltr'`). */
  dir?: MaybeRefOrGetter<TransformBoxDirection | undefined>;
  /** Whether the consumer provided an explicit `aria-label` or `aria-labelledby`. @default false */
  labelled?: MaybeRefOrGetter<boolean | undefined>;
  /** Register an agent bridge descriptor. @default true */
  agent?: boolean;
  onBeforeChange?: (value: TransformBoxValue, details: ChangeDetails<TransformBoxChangeReason>) => void;
  onChange?: (value: TransformBoxValue, details: ChangeDetails<TransformBoxChangeReason>) => void;
  onSelectedChange?: (selected: boolean) => void;
  onCommit?: (value: TransformBoxValue) => void;
}

export function useTransformBox(options: UseTransformBoxOptions = {}) {
  const element = useElement<HTMLElement>();

  const minWidth = computed<number>(() => toValue(options.minWidth) ?? 1);
  const minHeight = computed<number>(() => toValue(options.minHeight) ?? 1);
  const aspectRatio = computed<number | null>(() => toValue(options.aspectRatio) ?? null);
  const rotationSnap = computed<number>(() => toValue(options.rotationSnap) ?? 0);
  const allowFlip = computed<boolean>(() => toValue(options.allowFlip) ?? true);
  const pivot = computed<TransformBoxPivot>(() => toValue(options.pivot) ?? 'center');
  const keyboardStep = computed<number>(() => toValue(options.keyboardStep) ?? 1);
  const keyboardLargeStep = computed<number>(() => toValue(options.keyboardLargeStep) ?? 10);
  const rotationStep = computed<number>(() => toValue(options.rotationStep) ?? 1);
  const disabled = computed<boolean>(() => toValue(options.disabled) === true);
  const direction = useDirection(() => toValue(options.dir));

  const seed: TransformBoxValue = { ...(toValue(options.defaultValue) ?? DEFAULT_TRANSFORM_BOX_VALUE) };
  const source = options.modelValue;
  const writable = isRef(source) && !isReadonlyRef(source)
    ? (source as Ref<TransformBoxValue | null | undefined>)
    : undefined;

  const model = useControllable<TransformBoxValue, TransformBoxChangeReason>({
    value: () => {
      const v = toValue(options.modelValue);
      return v ? { ...v } : undefined;
    },
    defaultValue: seed,
    equals: isSameTransform,
    onBeforeChange: options.onBeforeChange,
    onChange: (val, details) => {
      if (writable)
        writable.value = val;
      options.onChange?.(val, details);
    },
  });

  const selSource = options.selected;
  const selWritable = isRef(selSource) && !isReadonlyRef(selSource)
    ? (selSource as Ref<boolean | undefined>)
    : undefined;

  const selectedModel = useControllable<boolean, 'select' | 'gesture' | 'api'>({
    value: () => toValue(options.selected),
    defaultValue: toValue(options.defaultSelected) ?? true,
    onChange: (sel) => {
      if (selWritable)
        selWritable.value = sel;
      options.onSelectedChange?.(sel);
    },
  });

  const value = computed<TransformBoxValue>(() => model.value.value);
  const selected = computed<boolean>(() => selectedModel.value.value);
  const flippedX = shallowRef(false);
  const flippedY = shallowRef(false);
  const transforming = shallowRef(false);

  function setValue(
    next: TransformBoxValue,
    details: ChangeInit<TransformBoxChangeReason> = { reason: 'api', source: 'api' },
  ): boolean {
    if (disabled.value)
      return false;
    const norm = constrainRect(next, minWidth.value, minHeight.value);
    norm.rotation = next.rotation;
    return model.set(norm, details);
  }

  function setSelected(
    next: boolean,
    reason: 'select' | 'gesture' | 'api' = 'api',
    sourceKind: 'user' | 'agent' | 'api' = 'api',
  ): boolean {
    if (disabled.value)
      return false;
    return selectedModel.set(next, { reason, source: sourceKind });
  }

  function commit(): void {
    options.onCommit?.({ ...value.value });
  }

  function reset(): void {
    model.set({ ...seed }, { reason: 'reset', source: 'api' });
  }

  const snapping = useSnapping({
    enabled: () => !disabled.value,
    axis: '2d',
  });

  function clientCenter(): Point | null {
    const el = element.el.value;
    if (!el)
      return null;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0)
      return { x: rect.left, y: rect.top };
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }

  let scaleStartBox: TransformBoxValue | null = null;

  function beginScale(_handle: TransformBoxHandlePosition): void {
    if (disabled.value)
      return;
    scaleStartBox = { ...value.value };
    transforming.value = true;
    setSelected(true, 'gesture', 'user');
  }

  function updateScale(
    handle: TransformBoxHandlePosition,
    screenDelta: Point,
    mods: TransformBoxModifiers,
  ): void {
    if (!scaleStartBox)
      return;
    const local = rotateVector(screenDelta, -scaleStartBox.rotation);
    const ratio = mods.shift && aspectRatio.value === null
      ? (scaleStartBox.height === 0 ? 1 : Math.abs(scaleStartBox.width / scaleStartBox.height))
      : aspectRatio.value;
    const result = resizeEdge(scaleStartBox, handle, local, {
      minWidth: minWidth.value,
      minHeight: minHeight.value,
      aspectRatio: ratio,
      symmetric: mods.alt,
      pivot: pivot.value,
      allowFlip: allowFlip.value,
    });
    flippedX.value = result.flippedX;
    flippedY.value = result.flippedY;
    setValue(result.box, { reason: 'scale', source: 'user' });
  }

  function endScale(doCommit: boolean): void {
    transforming.value = false;
    scaleStartBox = null;
    if (doCommit)
      commit();
  }

  let rotStartAngle = 0;
  let rotStartRotation = 0;
  let rotPivotClient: Point | null = null;

  function beginRotate(pointer: Point, _handleEl: HTMLElement | null): void {
    if (disabled.value)
      return;
    transforming.value = true;
    setSelected(true, 'gesture', 'user');
    const center = clientCenter();
    if (!center) {
      rotPivotClient = null;
      return;
    }
    const box = value.value;
    const localPivot = resolvePivot(box, pivot.value);
    const localCenter = boxCenter(box);
    const offset = rotatePoint(
      { x: localPivot.x - localCenter.x, y: localPivot.y - localCenter.y },
      box.rotation,
    );
    rotPivotClient = { x: center.x + offset.x, y: center.y + offset.y };
    rotStartRotation = box.rotation;
    rotStartAngle = pointerAngle(pointer, rotPivotClient);
  }

  function updateRotate(pointer: Point, mods: TransformBoxModifiers): void {
    if (!rotPivotClient)
      return;
    const current = pointerAngle(pointer, rotPivotClient);
    let next = rotStartRotation + shortestAngleDelta(rotStartAngle, current);
    if (mods.shift && rotationSnap.value > 0)
      next = snapRotation(next, rotationSnap.value);
    setValue({ ...value.value, rotation: next }, { reason: 'rotate', source: 'user' });
  }

  function endRotate(doCommit: boolean): void {
    transforming.value = false;
    rotPivotClient = null;
    if (doCommit)
      commit();
  }

  let moveStartBox: TransformBoxValue | null = null;

  usePointerDrag(() => element.el.value, {
    threshold: 3,
    disabled: () => disabled.value,
    buttons: [0],
    onStart: () => {
      moveStartBox = { ...value.value };
      transforming.value = true;
      setSelected(true, 'gesture', 'user');
    },
    onMove: (state, event) => {
      if (!moveStartBox)
        return;
      const moved = moveBox(moveStartBox, { x: state.total.x, y: state.total.y });
      const snapped = snapping.snap2d({ x: moved.x, y: moved.y });
      setValue(
        { ...moved, x: snapped.point.x, y: snapped.point.y },
        { reason: 'move', source: 'user', event },
      );
    },
    onEnd: () => {
      transforming.value = false;
      moveStartBox = null;
      snapping.reset();
    },
    onCommit: () => commit(),
  });

  function nudgeMove(
    dx: number,
    dy: number,
    details: ChangeInit<TransformBoxChangeReason> = { reason: 'keyboard', source: 'user' },
  ): boolean {
    if (disabled.value)
      return false;
    const changed = setValue(moveBox(value.value, { x: dx, y: dy }), details);
    commit();
    return changed;
  }

  function nudgeScale(
    handle: TransformBoxHandlePosition,
    dx: number,
    dy: number,
    mods: TransformBoxModifiers,
    details: ChangeInit<TransformBoxChangeReason> = { reason: 'keyboard', source: 'user' },
  ): boolean {
    if (disabled.value)
      return false;
    const box = value.value;
    const ratio = mods.shift
      ? (box.height === 0 ? 1 : Math.abs(box.width / box.height))
      : aspectRatio.value;
    const result = resizeEdge(box, handle, { x: dx, y: dy }, {
      minWidth: minWidth.value,
      minHeight: minHeight.value,
      aspectRatio: ratio,
      symmetric: mods.alt,
      pivot: pivot.value,
      allowFlip: allowFlip.value,
    });
    flippedX.value = result.flippedX;
    flippedY.value = result.flippedY;
    const changed = setValue(result.box, details);
    commit();
    return changed;
  }

  function nudgeRotate(
    delta: number,
    details: ChangeInit<TransformBoxChangeReason> = { reason: 'keyboard', source: 'user' },
  ): boolean {
    if (disabled.value)
      return false;
    const changed = setValue({ ...value.value, rotation: value.value.rotation + delta }, details);
    commit();
    return changed;
  }

  function onBodyKeydown(event: KeyboardEvent): void {
    if (disabled.value)
      return;
    const step = event.shiftKey ? keyboardLargeStep.value : keyboardStep.value;
    const sign = direction.value === 'rtl' ? -1 : 1;
    let dx = 0;
    let dy = 0;
    switch (event.key) {
      case 'ArrowLeft':
        dx = -step * sign;
        break;
      case 'ArrowRight':
        dx = step * sign;
        break;
      case 'ArrowUp':
        dy = -step;
        break;
      case 'ArrowDown':
        dy = step;
        break;
      default:
        return;
    }
    event.preventDefault();
    nudgeMove(dx, dy, { reason: 'keyboard', source: 'user', event });
  }

  const boxStyle = computed(() => {
    const v = value.value;
    return {
      position: 'absolute' as const,
      left: '0',
      top: '0',
      width: `${Math.max(0, v.width)}px`,
      height: `${Math.max(0, v.height)}px`,
      transform: `translate(${v.x}px, ${v.y}px) rotate(${v.rotation}deg)`,
      transformOrigin: 'center center',
      touchAction: 'none',
    };
  });

  watch([minWidth, minHeight], () => {
    const norm = constrainRect(value.value, minWidth.value, minHeight.value);
    norm.rotation = value.value.rotation;
    if (norm.width !== value.value.width || norm.height !== value.value.height)
      setValue(norm, { reason: 'bounds', source: 'api' });
  });

  const root = definePart(() => {
    const isLabelled = toValue(options.labelled) === true;

    return {
      role: 'group' as const,
      'aria-label': isLabelled ? undefined : 'Transform box',
      tabindex: disabled.value ? -1 : 0,
      dir: direction.value,
      style: boxStyle.value,
      'aria-disabled': disabled.value || undefined,
      'data-transform-box-root': '',
      'data-disabled': disabled.value ? '' : undefined,
      'data-selected': selected.value ? '' : undefined,
      'data-transforming': transforming.value ? '' : undefined,
      'data-flipped-x': flippedX.value ? '' : undefined,
      'data-flipped-y': flippedY.value ? '' : undefined,
      onKeydown: onBodyKeydown,
    };
  }, element.setRef);

  if (options.agent !== false) {
    useAgentDescriptor({
      kind: 'transform-box',
      element: () => element.el.value,
      disabled: () => disabled.value,
      state: () => ({
        x: Math.round(value.value.x * 100) / 100,
        y: Math.round(value.value.y * 100) / 100,
        width: Math.round(value.value.width * 100) / 100,
        height: Math.round(value.value.height * 100) / 100,
        rotation: Math.round(value.value.rotation * 100) / 100,
        selected: selected.value,
      }),
      actions: {
        setValue: (patch: Partial<TransformBoxValue>) => {
          const changed = setValue({ ...value.value, ...patch }, { reason: 'api', source: 'agent' });
          if (changed)
            commit();
          return changed;
        },
        moveBy: (dx: number, dy: number) =>
          nudgeMove(Number(dx), Number(dy), { reason: 'api', source: 'agent' }),
        rotateBy: (deg: number) =>
          nudgeRotate(Number(deg), { reason: 'api', source: 'agent' }),
        setSelected: (sel: boolean) =>
          setSelected(Boolean(sel), 'api', 'agent'),
      },
    });
  }

  return {
    value,
    setValue: (next: TransformBoxValue) => setValue(next),
    beginScale,
    updateScale,
    endScale,
    beginRotate,
    updateRotate,
    endRotate,
    nudgeScale: (handle: TransformBoxHandlePosition, dx: number, dy: number, mods: TransformBoxModifiers) =>
      nudgeScale(handle, dx, dy, mods),
    nudgeMove: (dx: number, dy: number) => nudgeMove(dx, dy),
    nudgeRotate: (delta: number) => nudgeRotate(delta),
    snapping,
    selected,
    setSelected: (sel: boolean) => setSelected(sel),
    disabled,
    transforming: readonly(transforming),
    direction,
    dir: direction,
    pivot,
    keyboardStep,
    keyboardLargeStep,
    rotationStep,
    rotationSnap,
    flippedX: readonly(flippedX),
    flippedY: readonly(flippedY),
    element: element.el,
    commit,
    reset,
    parts: { root },
  };
}

export type UseTransformBoxReturn = ReturnType<typeof useTransformBox>;

export interface UseTransformBoxHandleOptions {
  box: Pick<
    UseTransformBoxReturn,
    'disabled' | 'keyboardStep' | 'beginScale' | 'updateScale' | 'endScale' | 'nudgeScale'
  >;
  position: MaybeRefOrGetter<TransformBoxHandlePosition>;
  /** Whether the consumer provided an explicit `aria-label` or `aria-labelledby`. @default false */
  labelled?: MaybeRefOrGetter<boolean | undefined>;
  /** Hint for SSR before DOM mount (`true` when `as === 'button'`). @default true */
  button?: MaybeRefOrGetter<boolean | undefined>;
}

export function useTransformBoxHandle(options: UseTransformBoxHandleOptions) {
  const { box } = options;
  const element = useElement<HTMLElement>();
  const pos = computed<TransformBoxHandlePosition>(() => toValue(options.position));

  usePointerDrag(() => element.el.value, {
    threshold: 0,
    stopPropagation: true,
    disabled: () => box.disabled.value,
    onStart: () => {
      box.beginScale(pos.value);
    },
    onMove: (state) => {
      box.updateScale(pos.value, { x: state.total.x, y: state.total.y }, {
        shift: state.modifiers.shift,
        alt: state.modifiers.alt,
      });
    },
    onEnd: () => {
      box.endScale(false);
    },
    onCommit: () => {
      box.endScale(true);
    },
  });

  const positionStyle = computed(() => {
    const p = pos.value;
    const left = p.includes('left') ? '0%' : p.includes('right') ? '100%' : '50%';
    const top = p.includes('top') ? '0%' : p.includes('bottom') ? '100%' : '50%';
    return {
      position: 'absolute' as const,
      left,
      top,
      transform: 'translate(-50%, -50%)',
      touchAction: 'none',
    };
  });

  function onKeydown(event: KeyboardEvent): void {
    if (box.disabled.value)
      return;
    const step = box.keyboardStep.value;
    const mods = { shift: event.shiftKey, alt: event.altKey };
    let dx = 0;
    let dy = 0;
    switch (event.key) {
      case 'ArrowLeft':
        dx = -step;
        break;
      case 'ArrowRight':
        dx = step;
        break;
      case 'ArrowUp':
        dy = -step;
        break;
      case 'ArrowDown':
        dy = step;
        break;
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
    box.nudgeScale(pos.value, dx, dy, mods);
  }

  const handle = definePart(() => {
    const p = pos.value;
    const isLabelled = toValue(options.labelled) === true;
    const tag = element.el.value?.tagName;
    const isNativeButton = tag ? tag === 'BUTTON' : (toValue(options.button) ?? true);

    return {
      type: isNativeButton ? ('button' as const) : undefined,
      'data-position': p,
      'data-disabled': box.disabled.value ? '' : undefined,
      'aria-label': isLabelled ? undefined : handleLabel(p),
      'aria-disabled': box.disabled.value || undefined,
      tabindex: box.disabled.value ? -1 : 0,
      style: positionStyle.value,
      onKeydown,
    };
  }, element.setRef);

  return {
    position: pos,
    element: element.el,
    parts: { handle },
  };
}

export interface UseTransformBoxRotateHandleOptions {
  box: Pick<
    UseTransformBoxReturn,
    | 'value' | 'disabled' | 'rotationStep' | 'rotationSnap'
    | 'beginRotate' | 'updateRotate' | 'endRotate' | 'nudgeRotate'
  >;
  /** Whether the consumer provided an explicit `aria-label` or `aria-labelledby`. @default false */
  labelled?: MaybeRefOrGetter<boolean | undefined>;
  /** Hint for SSR before DOM mount (`true` when `as === 'button'`). @default true */
  button?: MaybeRefOrGetter<boolean | undefined>;
}

export function useTransformBoxRotateHandle(options: UseTransformBoxRotateHandleOptions) {
  const { box } = options;
  const element = useElement<HTMLElement>();

  usePointerDrag(() => element.el.value, {
    threshold: 0,
    stopPropagation: true,
    disabled: () => box.disabled.value,
    onStart: (state) => {
      box.beginRotate({ x: state.point.x, y: state.point.y }, element.el.value);
    },
    onMove: (state) => {
      box.updateRotate({ x: state.point.x, y: state.point.y }, {
        shift: state.modifiers.shift,
        alt: state.modifiers.alt,
      });
    },
    onEnd: () => {
      box.endRotate(false);
    },
    onCommit: () => {
      box.endRotate(true);
    },
  });

  function onKeydown(event: KeyboardEvent): void {
    if (box.disabled.value)
      return;
    const snap = box.rotationSnap.value;
    const unit = event.shiftKey && snap > 0 ? snap : box.rotationStep.value;
    let delta: number;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        delta = unit;
        break;
      case 'ArrowLeft':
      case 'ArrowDown':
        delta = -unit;
        break;
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
    box.nudgeRotate(delta);
  }

  const rotateHandle = definePart(() => {
    const isLabelled = toValue(options.labelled) === true;
    const tag = element.el.value?.tagName;
    const isNativeButton = tag ? tag === 'BUTTON' : (toValue(options.button) ?? true);

    return {
      type: isNativeButton ? ('button' as const) : undefined,
      'data-transform-box-rotate': '',
      'data-disabled': box.disabled.value ? '' : undefined,
      'aria-label': isLabelled ? undefined : 'Rotate',
      'aria-disabled': box.disabled.value || undefined,
      tabindex: box.disabled.value ? -1 : 0,
      style: ROTATE_HANDLE_STYLE,
      onKeydown,
    };
  }, element.setRef);

  const rotation = computed<number>(() => box.value.value.rotation);

  return {
    rotation,
    element: element.el,
    parts: { rotateHandle },
  };
}

function defaultTransformStatusFormat(v: TransformBoxValue): string {
  const r = (n: number) => Math.round(n);
  return `x ${r(v.x)}, y ${r(v.y)}, width ${r(v.width)}, height ${r(v.height)}, rotation ${r(v.rotation)} degrees`;
}

export interface UseTransformBoxStatusOptions {
  box: Pick<UseTransformBoxReturn, 'value' | 'transforming'>;
  format?: MaybeRefOrGetter<((value: TransformBoxValue) => string) | undefined>;
}

export function useTransformBoxStatus(options: UseTransformBoxStatusOptions) {
  const { box } = options;
  const element = useElement<HTMLElement>();

  const message = shallowRef('');
  watch(
    () => [box.transforming.value, box.value.value] as const,
    ([isTransforming, val]) => {
      if (isTransforming)
        return;
      const fmt = toValue(options.format) ?? defaultTransformStatusFormat;
      message.value = fmt(val);
    },
    { immediate: true },
  );

  const status = definePart(() => ({
    role: 'status' as const,
    'aria-live': 'polite' as const,
    'aria-atomic': 'true' as const,
    style: VISUALLY_HIDDEN_STYLE,
  }), element.setRef);

  return {
    message: readonly(message),
    element: element.el,
    parts: { status },
  };
}
