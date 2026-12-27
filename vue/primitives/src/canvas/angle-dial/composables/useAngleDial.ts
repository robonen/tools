import type { ChangeDetails, ChangeInit, KeymapOverrides } from '@robonen/vue';
import type { MaybeRefOrGetter, Ref } from 'vue';
import type { AngleDialSnap } from './utils';
import { clamp, decimalPlaces, roundToStep } from '@robonen/stdlib';
import { useControllable, useKeymap } from '@robonen/vue';
import { computed, isReadonly as isReadonlyRef, isRef, onScopeDispose, toValue, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { toFormValue, useFormControl } from '../../../core/behaviors/useFormControl';
import { definePart, useElement } from '../../../core/parts';
import { usePointerDrag } from '../../../internal/pointer-drag';
import { useDirection } from '../../../utilities/config-provider/useDirection';
import { angleToPoint, applySnap, pointToAngle, shortestDelta } from './utils';

export type AngleDialDirection = 'ltr' | 'rtl';
export type AngleDialWrap = 'wrap' | 'clamp';
export type AngleDialValueText = (deg: number) => string | undefined;
export type AngleDialChangeReason = 'pointer' | 'keyboard' | 'api' | 'bounds' | 'reset';

export type AngleDialAction = 'increase' | 'decrease' | 'increaseLarge' | 'decreaseLarge' | 'min' | 'max';

const DEFAULT_ANGLE_DIAL_KEYMAP: Record<string, AngleDialAction> = {
  ArrowRight: 'increase',
  ArrowUp: 'increase',
  ArrowLeft: 'decrease',
  ArrowDown: 'decrease',
  'Shift+ArrowRight': 'increaseLarge',
  'Shift+ArrowUp': 'increaseLarge',
  'Shift+ArrowLeft': 'decreaseLarge',
  'Shift+ArrowDown': 'decreaseLarge',
  PageUp: 'increaseLarge',
  PageDown: 'decreaseLarge',
  Home: 'min',
  End: 'max',
};

const CENTER = Object.freeze({ x: 0.5, y: 0.5 });

function defaultAngleValueText(deg: number): string {
  return `${Math.round(deg)}°`;
}

export interface UseAngleDialOptions {
  /** Controlled angle in degrees (`v-model:value`). */
  value?: MaybeRefOrGetter<number | null | undefined>;
  /** Alias controlled angle in degrees (`v-model`). */
  modelValue?: MaybeRefOrGetter<number | null | undefined>;
  /** Uncontrolled initial angle in degrees. @default 0 */
  defaultValue?: MaybeRefOrGetter<number | undefined>;
  /** Min angle in degrees. @default 0 */
  min?: MaybeRefOrGetter<number | undefined>;
  /** Max angle in degrees. @default 360 */
  max?: MaybeRefOrGetter<number | undefined>;
  /** Step granularity in degrees. @default 1 */
  step?: MaybeRefOrGetter<number | undefined>;
  /** Large-step increment (Page keys / Shift+Arrow) in degrees. @default 15 */
  largeStep?: MaybeRefOrGetter<number | undefined>;
  /** Seam behavior at bounds (`'wrap'` or `'clamp'`). @default 'wrap' */
  wrap?: MaybeRefOrGetter<AngleDialWrap | undefined>;
  /** Snap increments in degrees (scalar, array, or `undefined`). */
  snap?: MaybeRefOrGetter<AngleDialSnap>;
  /** Disable all interaction. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Read-only mode (focusable thumb, mutations blocked). @default false */
  readonly?: MaybeRefOrGetter<boolean | undefined>;
  /** Writing direction (`ConfigProvider` fallback, else `'ltr'`). */
  dir?: MaybeRefOrGetter<AngleDialDirection | undefined>;
  /** Hidden `<input>` name for native `<form>` submission. */
  name?: MaybeRefOrGetter<string | undefined>;
  /** Target `<form>` id attribute. */
  form?: MaybeRefOrGetter<string | undefined>;
  /** Custom keyboard mapping overriding default dial keys. */
  keymap?: MaybeRefOrGetter<KeymapOverrides<AngleDialAction> | undefined>;
  /** Register an agent bridge descriptor. @default true */
  agent?: boolean;
  onBeforeChange?: (value: number, details: ChangeDetails<AngleDialChangeReason>) => void;
  onChange?: (value: number, details: ChangeDetails<AngleDialChangeReason>) => void;
  onCommit?: (value: number) => void;
}

export function useAngleDial(options: UseAngleDialOptions = {}) {
  const element = useElement<HTMLElement>();
  let getThumbElement: (() => HTMLElement | null) | undefined;

  const seed = toValue(options.defaultValue) ?? 0;

  const source = options.value ?? options.modelValue;
  const writable = isRef(source) && !isReadonlyRef(source)
    ? (source as Ref<number | null | undefined>)
    : undefined;

  const model = useControllable<number, AngleDialChangeReason>({
    value: () => {
      const v = toValue(options.value) ?? toValue(options.modelValue);
      return typeof v === 'number' ? v : undefined;
    },
    defaultValue: seed,
    onBeforeChange: options.onBeforeChange,
    onChange: (val, details) => {
      if (writable)
        writable.value = val;
      options.onChange?.(val, details);
    },
  });

  const value = computed<number>(() => model.value.value);
  const min = computed<number>(() => toValue(options.min) ?? 0);
  const max = computed<number>(() => toValue(options.max) ?? 360);
  const step = computed<number>(() => toValue(options.step) ?? 1);
  const stepDecimals = computed<number>(() => decimalPlaces(step.value));
  const largeStep = computed<number>(() => toValue(options.largeStep) ?? 15);
  const wrap = computed<AngleDialWrap>(() => toValue(options.wrap) ?? 'wrap');
  const snap = computed<AngleDialSnap>(() => toValue(options.snap));
  const disabled = computed<boolean>(() => toValue(options.disabled) === true);
  const isReadonly = computed<boolean>(() => toValue(options.readonly) === true);
  const direction = useDirection(() => toValue(options.dir));

  function resolve(raw: number): number {
    const isWrap = wrap.value === 'wrap';
    let v = applySnap(raw, snap.value, isWrap);
    v = roundToStep(v, step.value, min.value, stepDecimals.value);
    if (isWrap) {
      const span = max.value - min.value;
      if (span <= 0)
        return min.value;
      return (((v - min.value) % span) + span) % span + min.value;
    }
    return clamp(v, min.value, max.value);
  }

  function commit(): void {
    options.onCommit?.(value.value);
  }

  function reset(): void {
    model.set(resolve(seed), { reason: 'reset', source: 'api' });
  }

  function geometry(): { cx: number; cy: number; radius: number } | null {
    const el = element.el.value;
    if (!el)
      return null;
    const rect = el.getBoundingClientRect();
    const size = Math.min(rect.width, rect.height);
    if (size === 0)
      return null;
    return {
      cx: rect.left + rect.width / 2,
      cy: rect.top + rect.height / 2,
      radius: size / 2,
    };
  }

  let lastRaw = 0;
  let accum = 0;
  let gestureGeo: { cx: number; cy: number; radius: number } | null = null;

  function applyPointer(
    point: { x: number; y: number },
    first: boolean,
    event: PointerEvent,
    geo?: { cx: number; cy: number; radius: number } | null,
  ): void {
    if (disabled.value || isReadonly.value)
      return;
    const g = geo ?? geometry();
    if (!g)
      return;
    const dx = point.x - g.cx;
    const dy = point.y - g.cy;
    if (dx === 0 && dy === 0)
      return;

    const raw = pointToAngle(point, { x: g.cx, y: g.cy });
    const details = { reason: 'pointer', source: 'user', event } as const;

    if (wrap.value === 'wrap') {
      if (first) {
        accum = raw;
        lastRaw = raw;
      }
      else {
        accum += shortestDelta(lastRaw, raw);
        lastRaw = raw;
      }
      model.set(resolve(accum), details);
    }
    else {
      model.set(resolve(raw), details);
    }
  }

  const drag = usePointerDrag(() => element.el.value, {
    threshold: 0,
    disabled: () => disabled.value || isReadonly.value,
    onStart: (state, event) => {
      gestureGeo = geometry();
      applyPointer(state.point, true, event, gestureGeo);
      getThumbElement?.()?.focus({ preventScroll: true });
    },
    onMove: (state, event) => {
      applyPointer(state.point, false, event, gestureGeo);
    },
    onCommit: () => {
      commit();
    },
    onEnd: () => {
      gestureGeo = null;
    },
  });

  function nudge(
    delta: number,
    details: ChangeInit<AngleDialChangeReason> = { reason: 'api', source: 'api' },
  ): boolean {
    if (disabled.value || isReadonly.value)
      return false;
    const current = value.value;
    let next = resolve(current + delta);
    if (next === current && delta !== 0) {
      const span = (max.value - min.value) || 360;
      const maxSteps = Math.ceil(span / Math.max(Math.abs(delta), 1)) + 2;
      let probe = current;
      for (let i = 0; i < maxSteps; i++) {
        probe += delta;
        const candidate = resolve(probe);
        if (candidate !== current) {
          next = candidate;
          break;
        }
      }
    }
    if (next === current)
      return false;
    const changed = model.set(next, details);
    if (changed)
      commit();
    return changed;
  }

  function setValue(
    deg: number,
    details: ChangeInit<AngleDialChangeReason> = { reason: 'api', source: 'api' },
  ): boolean {
    if (disabled.value || isReadonly.value)
      return false;
    const changed = model.set(resolve(deg), details);
    if (changed)
      commit();
    return changed;
  }

  function toStart(
    details: ChangeInit<AngleDialChangeReason> = { reason: 'api', source: 'api' },
  ): boolean {
    if (disabled.value || isReadonly.value)
      return false;
    const changed = model.set(resolve(min.value), details);
    if (changed)
      commit();
    return changed;
  }

  function toEnd(
    details: ChangeInit<AngleDialChangeReason> = { reason: 'api', source: 'api' },
  ): boolean {
    if (disabled.value || isReadonly.value)
      return false;
    let target: number;
    if (wrap.value === 'wrap') {
      const span = max.value - min.value;
      const justBefore = span <= 0 ? min.value : max.value - step.value;
      target = resolve(justBefore);
    }
    else {
      target = clamp(roundToStep(max.value, step.value, min.value, stepDecimals.value), min.value, max.value);
    }
    const changed = model.set(target, details);
    if (changed)
      commit();
    return changed;
  }

  watch([min, max, wrap], () => {
    const next = resolve(value.value);
    if (next !== value.value)
      model.set(next, { reason: 'bounds', source: 'api' });
  });

  const { resolve: resolveKey } = useKeymap<AngleDialAction>(
    DEFAULT_ANGLE_DIAL_KEYMAP,
    () => toValue(options.keymap),
  );

  function onThumbKeydown(event: KeyboardEvent): boolean {
    if (disabled.value || isReadonly.value)
      return false;
    const action = resolveKey(event);
    if (!action)
      return false;

    event.preventDefault();
    const details = { reason: 'keyboard', source: 'user', event } as const;
    switch (action) {
      case 'increase':
        return nudge(step.value, details);
      case 'decrease':
        return nudge(-step.value, details);
      case 'increaseLarge':
        return nudge(largeStep.value, details);
      case 'decreaseLarge':
        return nudge(-largeStep.value, details);
      case 'min':
        return toStart(details);
      case 'max':
        return toEnd(details);
    }
  }

  function bindThumb(getter: () => HTMLElement | null): () => void {
    getThumbElement = getter;
    return () => {
      if (getThumbElement === getter)
        getThumbElement = undefined;
    };
  }

  const root = definePart(() => ({
    dir: direction.value,
    'aria-disabled': disabled.value || undefined,
    'data-disabled': disabled.value ? '' : undefined,
    'data-readonly': isReadonly.value ? '' : undefined,
    'data-dragging': drag.isDragging.value ? '' : undefined,
  }), element.setRef);

  const formControl = useFormControl({
    name: () => toValue(options.name),
    value: () => toFormValue(Math.round(value.value * 100) / 100),
    disabled: () => disabled.value,
    form: () => toValue(options.form),
    onReset: () => {
      reset();
    },
  });

  if (options.agent !== false) {
    useAgentDescriptor({
      kind: 'angle-dial',
      element: () => getThumbElement?.() ?? element.el.value,
      disabled: () => disabled.value || isReadonly.value,
      state: () => ({
        value: Math.round(value.value * 100) / 100,
        min: min.value,
        max: max.value,
        wrap: wrap.value,
      }),
      actions: {
        setValue: (deg: number) => setValue(Number(deg), { reason: 'api', source: 'agent' }),
      },
    });
  }

  return {
    value,
    min,
    max,
    step,
    largeStep,
    wrap,
    snap,
    disabled,
    readonly: isReadonly,
    direction,
    dir: direction,
    isDragging: drag.isDragging,
    element: element.el,
    hasInput: formControl.hasInput,
    setValue,
    nudge,
    toStart,
    toEnd,
    commit,
    reset,
    onThumbKeydown,
    bindThumb,
    parts: {
      root,
      input: formControl.input,
    },
  };
}

export type UseAngleDialReturn = ReturnType<typeof useAngleDial>;

export interface UseAngleDialThumbOptions {
  dial: Pick<
    UseAngleDialReturn,
    | 'value' | 'min' | 'max' | 'disabled' | 'readonly'
    | 'onThumbKeydown' | 'bindThumb'
  >;
  /** Custom `aria-valuetext` formatter (`(deg) => `${Math.round(deg)}°`` by default). */
  valueText?: MaybeRefOrGetter<AngleDialValueText | undefined>;
  /** Whether the consumer provided an explicit `aria-label` or `aria-labelledby`. @default false */
  labelled?: MaybeRefOrGetter<boolean | undefined>;
  /** Whether the consumer provided an explicit `aria-valuetext` attribute. @default false */
  hasValueText?: MaybeRefOrGetter<boolean | undefined>;
}

export function useAngleDialThumb(options: UseAngleDialThumbOptions) {
  const { dial } = options;
  const element = useElement<HTMLElement>();
  const unbind = dial.bindThumb(() => element.el.value);
  onScopeDispose(unbind);

  const point = computed<{ x: number; y: number }>(() =>
    angleToPoint(dial.value.value, 0.5, CENTER));

  const positionStyle = computed(() => ({
    left: `${point.value.x * 100}%`,
    top: `${point.value.y * 100}%`,
  }));

  const thumb = definePart(() => {
    const isLabelled = toValue(options.labelled) === true;
    const hasCustomValueText = toValue(options.hasValueText) === true;
    const fmt = toValue(options.valueText) ?? defaultAngleValueText;

    return {
      role: 'slider' as const,
      tabindex: dial.disabled.value ? -1 : 0,
      'aria-label': isLabelled ? undefined : 'Angle',
      'aria-valuemin': dial.min.value,
      'aria-valuemax': dial.max.value,
      'aria-valuenow': dial.value.value,
      'aria-valuetext': hasCustomValueText ? undefined : fmt(dial.value.value),
      'aria-disabled': dial.disabled.value || undefined,
      'aria-readonly': dial.readonly.value || undefined,
      'data-disabled': dial.disabled.value ? '' : undefined,
      'data-readonly': dial.readonly.value ? '' : undefined,
      style: positionStyle.value,
      onKeydown: (event: KeyboardEvent) => {
        dial.onThumbKeydown(event);
      },
    };
  }, element.setRef);

  return {
    value: dial.value,
    point,
    disabled: dial.disabled,
    element: element.el,
    parts: { thumb },
  };
}
