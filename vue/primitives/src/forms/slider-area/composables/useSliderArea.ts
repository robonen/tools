import type { ChangeDetails, ChangeInit, KeymapOverrides } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { Direction } from '../../../utilities/config-provider';
import { clamp, inverseLerp, lerp, roundToStep } from '@robonen/stdlib';
import { useControllable, useId, useKeymap } from '@robonen/vue';
import { computed, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { useFormControl } from '../../../core/behaviors/useFormControl';
import { definePart, useElement } from '../../../core/parts';
import { usePointerDrag } from '../../../internal/pointer-drag';
import { useDirection } from '../../../utilities/config-provider';

export interface SliderAreaValue {
  x: number;
  y: number;
}

export type SliderAreaChangeReason = 'drag' | 'keyboard' | 'reset' | 'programmatic';
export type SliderAreaKeyAction =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'leftFast'
  | 'rightFast'
  | 'upFast'
  | 'downFast'
  | 'min'
  | 'max';

const DEFAULT_SLIDER_AREA_KEYMAP: Record<string, SliderAreaKeyAction> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  'Shift+ArrowLeft': 'leftFast',
  'Shift+ArrowRight': 'rightFast',
  'Shift+ArrowUp': 'upFast',
  'Shift+ArrowDown': 'downFast',
  Home: 'min',
  End: 'max',
};

const ROOT_STYLE = Object.freeze({
  position: 'relative' as const,
  touchAction: 'none',
  userSelect: 'none' as const,
});

export interface UseSliderAreaOptions {
  modelValue?: MaybeRefOrGetter<SliderAreaValue | undefined>;
  defaultValue?: SliderAreaValue;
  minX?: MaybeRefOrGetter<number | undefined>;
  maxX?: MaybeRefOrGetter<number | undefined>;
  minY?: MaybeRefOrGetter<number | undefined>;
  maxY?: MaybeRefOrGetter<number | undefined>;
  stepX?: MaybeRefOrGetter<number | undefined>;
  stepY?: MaybeRefOrGetter<number | undefined>;
  /** Invert Y axis so bottom is `minY` and top is `maxY` (Cartesian). @default false */
  invertedY?: MaybeRefOrGetter<boolean | undefined>;
  dir?: MaybeRefOrGetter<Direction | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  readonly?: MaybeRefOrGetter<boolean | undefined>;
  required?: MaybeRefOrGetter<boolean | undefined>;
  name?: MaybeRefOrGetter<string | undefined>;
  form?: MaybeRefOrGetter<string | undefined>;
  id?: MaybeRefOrGetter<string | undefined>;
  keymap?: MaybeRefOrGetter<KeymapOverrides<SliderAreaKeyAction> | undefined>;
  onBeforeChange?: (value: SliderAreaValue, details: ChangeDetails<SliderAreaChangeReason>) => void;
  onChange?: (value: SliderAreaValue, details: ChangeDetails<SliderAreaChangeReason>) => void;
}

export function useSliderArea(options: UseSliderAreaOptions = {}) {
  const rootEl = useElement<HTMLElement>();
  const thumbEl = useElement<HTMLElement>();
  const id = useId(() => toValue(options.id), 'slider-area');
  const dir = useDirection(computed(() => toValue(options.dir)));
  const minX = computed(() => toValue(options.minX) ?? 0);
  const maxX = computed(() => toValue(options.maxX) ?? 100);
  const minY = computed(() => toValue(options.minY) ?? 0);
  const maxY = computed(() => toValue(options.maxY) ?? 100);
  const stepX = computed(() => toValue(options.stepX) ?? 1);
  const stepY = computed(() => toValue(options.stepY) ?? 1);
  const invertedY = computed(() => toValue(options.invertedY) === true);
  const disabled = computed(() => toValue(options.disabled) === true);
  const readonly = computed(() => toValue(options.readonly) === true);
  const required = computed(() => toValue(options.required) === true);

  const normalize = (raw: SliderAreaValue): SliderAreaValue => {
    const x0 = minX.value;
    const y0 = minY.value;
    return {
      x: clamp(x0 + roundToStep(raw.x - x0, stepX.value), x0, maxX.value),
      y: clamp(y0 + roundToStep(raw.y - y0, stepY.value), y0, maxY.value),
    };
  };

  const initialDefault = normalize(options.defaultValue ?? { x: minX.value, y: minY.value });

  const model = useControllable<SliderAreaValue, SliderAreaChangeReason>({
    value: computed(() => {
      const v = toValue(options.modelValue);
      return v === undefined ? undefined : normalize(v);
    }),
    defaultValue: initialDefault,
    equals: (a, b) => a.x === b.x && a.y === b.y,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const value = computed<SliderAreaValue>(() => model.value.value);

  const percentX = computed<number>(() => {
    const raw = clamp(inverseLerp(minX.value, maxX.value, value.value.x), 0, 1) * 100;
    return dir.value === 'rtl' ? 100 - raw : raw;
  });

  const percentY = computed<number>(() => {
    const raw = clamp(inverseLerp(minY.value, maxY.value, value.value.y), 0, 1) * 100;
    return invertedY.value ? 100 - raw : raw;
  });

  function setValue(next: SliderAreaValue, init?: ChangeInit<SliderAreaChangeReason>): boolean {
    if (disabled.value || readonly.value)
      return false;
    const norm = normalize(next);
    if (norm.x === value.value.x && norm.y === value.value.y)
      return false;
    return model.set(norm, init ?? { reason: 'programmatic', source: 'api' });
  }

  let dragRect: DOMRect | null = null;

  function updateFromPointer(event: PointerEvent): void {
    const rect = dragRect ?? rootEl.el.value?.getBoundingClientRect();
    if (!rect || disabled.value || readonly.value || rect.width <= 0 || rect.height <= 0)
      return;
    let rx = clamp((event.clientX - rect.left) / rect.width, 0, 1);
    let ry = clamp((event.clientY - rect.top) / rect.height, 0, 1);
    if (dir.value === 'rtl')
      rx = 1 - rx;
    if (invertedY.value)
      ry = 1 - ry;
    setValue(
      {
        x: lerp(minX.value, maxX.value, rx),
        y: lerp(minY.value, maxY.value, ry),
      },
      { reason: 'drag', source: 'user', event },
    );
  }

  const drag = usePointerDrag(rootEl.el, {
    threshold: 0,
    disabled: () => disabled.value || readonly.value,
    onStart: (_state, event) => {
      dragRect = rootEl.el.value?.getBoundingClientRect() ?? null;
      thumbEl.el.value?.focus({ preventScroll: true });
      updateFromPointer(event);
    },
    onMove: (_state, event) => {
      updateFromPointer(event);
    },
    onEnd: () => {
      dragRect = null;
    },
    onCancel: () => {
      dragRect = null;
    },
  });

  const { resolve: resolveKey } = useKeymap(DEFAULT_SLIDER_AREA_KEYMAP, () => toValue(options.keymap));

  function onKeydown(event: KeyboardEvent): void {
    if (disabled.value || readonly.value)
      return;
    const action = resolveKey(event);
    if (!action)
      return;
    event.preventDefault();
    const cur = value.value;
    const rtlFlip = dir.value === 'rtl' ? -1 : 1;
    const yFlip = invertedY.value ? -1 : 1;
    const sx = stepX.value;
    const sy = stepY.value;
    const init: ChangeInit<SliderAreaChangeReason> = { reason: 'keyboard', source: 'user', event };

    switch (action) {
      case 'left':
        setValue({ x: cur.x - sx * rtlFlip, y: cur.y }, init);
        break;
      case 'right':
        setValue({ x: cur.x + sx * rtlFlip, y: cur.y }, init);
        break;
      case 'up':
        setValue({ x: cur.x, y: cur.y - sy * yFlip }, init);
        break;
      case 'down':
        setValue({ x: cur.x, y: cur.y + sy * yFlip }, init);
        break;
      case 'leftFast':
        setValue({ x: cur.x - sx * 10 * rtlFlip, y: cur.y }, init);
        break;
      case 'rightFast':
        setValue({ x: cur.x + sx * 10 * rtlFlip, y: cur.y }, init);
        break;
      case 'upFast':
        setValue({ x: cur.x, y: cur.y - sy * 10 * yFlip }, init);
        break;
      case 'downFast':
        setValue({ x: cur.x, y: cur.y + sy * 10 * yFlip }, init);
        break;
      case 'min':
        setValue({ x: minX.value, y: minY.value }, init);
        break;
      case 'max':
        setValue({ x: maxX.value, y: maxY.value }, init);
        break;
    }
  }

  const formControl = useFormControl({
    name: options.name,
    form: options.form,
    disabled,
    required,
    value: () => `${value.value.x},${value.value.y}`,
    onReset: () => {
      model.set(initialDefault, { reason: 'reset', source: 'user' });
    },
  });

  const root = definePart(() => ({
    id: id.value,
    dir: dir.value,
    'data-slider-area': '',
    'data-disabled': disabled.value ? '' : undefined,
    'data-readonly': readonly.value ? '' : undefined,
    'data-dragging': drag.isDragging.value ? '' : undefined,
    style: ROOT_STYLE,
  }), rootEl.setRef);

  const thumb = definePart(() => ({
    role: 'slider' as const,
    tabindex: disabled.value ? undefined : 0,
    'aria-roledescription': '2D slider',
    'aria-valuemin': minX.value,
    'aria-valuemax': maxX.value,
    'aria-valuenow': value.value.x,
    'aria-valuetext': `X ${value.value.x}, Y ${value.value.y}`,
    'aria-disabled': disabled.value || undefined,
    'aria-readonly': readonly.value || undefined,
    'data-slider-area-thumb': '',
    'data-dragging': drag.isDragging.value ? '' : undefined,
    'data-readonly': readonly.value ? '' : undefined,
    style: {
      position: 'absolute' as const,
      left: `${percentX.value}%`,
      top: `${percentY.value}%`,
      transform: 'translate(-50%, -50%)',
    },
    onKeydown,
  }), thumbEl.setRef);

  useAgentDescriptor({
    kind: 'slider-area',
    element: () => thumbEl.el.value ?? rootEl.el.value,
    disabled: () => disabled.value,
    state: () => ({
      value: value.value,
      minX: minX.value,
      maxX: maxX.value,
      minY: minY.value,
      maxY: maxY.value,
    }),
    actions: {
      setValue: (raw: unknown) => {
        if (typeof raw === 'object' && raw !== null && 'x' in raw && 'y' in raw)
          setValue(raw as SliderAreaValue, { reason: 'programmatic', source: 'agent' });
      },
    },
  });

  return {
    id,
    value,
    percentX,
    percentY,
    isDragging: drag.isDragging,
    disabled,
    readonly,
    hasInput: formControl.hasInput,
    element: rootEl.el,
    thumbElement: thumbEl.el,
    setValue,
    parts: {
      root,
      thumb,
      input: formControl.input,
    },
  };
}

export type UseSliderAreaReturn = ReturnType<typeof useSliderArea>;
