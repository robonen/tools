import type { ChangeDetails, ChangeInit, KeymapOverrides } from '@robonen/vue';
import type { MaybeRefOrGetter, Ref } from 'vue';
import type { LevelsHandleKind, LevelsValue } from './utils';
import { useControllable, useKeymap } from '@robonen/vue';
import { computed, isReadonly as isReadonlyRef, isRef, onScopeDispose, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { definePart, useElement } from '../../../core/parts';
import { getStepDecimals, scaleLinear } from '../../../internal/scale';
import { useDirection } from '../../../utilities/config-provider/useDirection';
import {
  LEVELS_DEFAULT_VALUE,
  LEVELS_GAMMA_MAX,
  LEVELS_GAMMA_MIN,
  LEVELS_HANDLE_LABELS,
  LEVELS_INPUT_MAX,
  LEVELS_INPUT_MIN,
  buildOutputCurve,
  clampHandle,
  computeAutoLevels,
  gammaMidtoneLevel,
  handleBounds,
  roundClamp,
} from './utils';

export type LevelsOrientation = 'horizontal' | 'vertical';
export type LevelsDirection = 'ltr' | 'rtl';
export type LevelsChangeReason = 'pointer' | 'keyboard' | 'field' | 'auto' | 'api' | 'reset';

export type LevelsAction =
  | 'left' | 'right' | 'up' | 'down'
  | 'leftLarge' | 'rightLarge' | 'upLarge' | 'downLarge'
  | 'pageUp' | 'pageDown' | 'min' | 'max';

const DEFAULT_LEVELS_KEYMAP: Record<string, LevelsAction> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  'Shift+ArrowLeft': 'leftLarge',
  'Shift+ArrowRight': 'rightLarge',
  'Shift+ArrowUp': 'upLarge',
  'Shift+ArrowDown': 'downLarge',
  PageUp: 'pageUp',
  PageDown: 'pageDown',
  Home: 'min',
  End: 'max',
};

function isSameLevels(a: LevelsValue, b: LevelsValue): boolean {
  return (
    a.black === b.black
    && a.gamma === b.gamma
    && a.white === b.white
    && a.outputBlack === b.outputBlack
    && a.outputWhite === b.outputWhite
  );
}

export interface UseLevelsOptions {
  /** Controlled levels adjustment (`v-model`). */
  modelValue?: MaybeRefOrGetter<LevelsValue | null | undefined>;
  /** Uncontrolled initial levels adjustment. */
  defaultValue?: MaybeRefOrGetter<LevelsValue | undefined>;
  /** Step for the `0..255` handles. @default 1 */
  step?: MaybeRefOrGetter<number | undefined>;
  /** Step for the `gamma` handle. @default 0.01 */
  gammaStep?: MaybeRefOrGetter<number | undefined>;
  /** Large-step multiplier (Page keys / Shift+Arrow). @default 10 */
  largeStep?: MaybeRefOrGetter<number | undefined>;
  /** Minimum gap (in `step`s) kept between `black` and `white`. @default 1 */
  minStepsBetweenHandles?: MaybeRefOrGetter<number | undefined>;
  /** Disable all interaction. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Orientation. @default 'horizontal' */
  orientation?: MaybeRefOrGetter<LevelsOrientation | undefined>;
  /** Writing direction (`ConfigProvider` fallback, else `'ltr'`). */
  dir?: MaybeRefOrGetter<LevelsDirection | undefined>;
  /** Invert the direction of interaction. @default false */
  inverted?: MaybeRefOrGetter<boolean | undefined>;
  /** Custom keyboard mapping overriding default slider keys. */
  keymap?: MaybeRefOrGetter<KeymapOverrides<LevelsAction> | undefined>;
  /** Register an agent bridge descriptor. @default true */
  agent?: boolean;
  onBeforeChange?: (value: LevelsValue, details: ChangeDetails<LevelsChangeReason>) => void;
  onChange?: (value: LevelsValue, details: ChangeDetails<LevelsChangeReason>) => void;
  onCommit?: (value: LevelsValue) => void;
}

export function useLevels(options: UseLevelsOptions = {}) {
  const element = useElement<HTMLElement>();
  let getTrackElement: (() => HTMLElement | null) | undefined;

  const seed: LevelsValue = { ...(toValue(options.defaultValue) ?? LEVELS_DEFAULT_VALUE) };

  const source = options.modelValue;
  const writable = isRef(source) && !isReadonlyRef(source)
    ? (source as Ref<LevelsValue | null | undefined>)
    : undefined;

  const model = useControllable<LevelsValue, LevelsChangeReason>({
    value: () => {
      const v = toValue(options.modelValue);
      return v ? v : undefined;
    },
    defaultValue: seed,
    equals: isSameLevels,
    onBeforeChange: options.onBeforeChange,
    onChange: (val, details) => {
      if (writable)
        writable.value = val;
      options.onChange?.(val, details);
    },
  });

  const value = computed<LevelsValue>(() => model.value.value);
  const step = computed<number>(() => toValue(options.step) ?? 1);
  const gammaStep = computed<number>(() => toValue(options.gammaStep) ?? 0.01);
  const stepDecimals = computed<number>(() => getStepDecimals(step.value));
  const gammaDecimals = computed<number>(() => getStepDecimals(gammaStep.value));
  const largeStep = computed<number>(() => toValue(options.largeStep) ?? 10);
  const minStepsBetweenHandles = computed<number>(() => toValue(options.minStepsBetweenHandles) ?? 1);
  const minGap = computed<number>(() => minStepsBetweenHandles.value * step.value);
  const disabled = computed<boolean>(() => toValue(options.disabled) === true);
  const orientation = computed<LevelsOrientation>(() => toValue(options.orientation) ?? 'horizontal');
  const direction = useDirection(() => toValue(options.dir));
  const inverted = computed<boolean>(() => toValue(options.inverted) === true);

  function snapHandle(kind: LevelsHandleKind, raw: number): number {
    if (kind === 'gamma') {
      const snapped = Math.round(raw / gammaStep.value) * gammaStep.value;
      return roundClamp(snapped, LEVELS_GAMMA_MIN, LEVELS_GAMMA_MAX, Math.max(gammaDecimals.value, 2));
    }
    const snapped = Math.round(raw / step.value) * step.value;
    return roundClamp(snapped, LEVELS_INPUT_MIN, LEVELS_INPUT_MAX, stepDecimals.value);
  }

  function commit(): void {
    options.onCommit?.({ ...value.value });
  }

  function reset(): void {
    model.set({ ...seed }, { reason: 'reset', source: 'api' });
  }

  function applyHandle(
    kind: LevelsHandleKind,
    next: number,
    doCommit: boolean,
    details: ChangeInit<LevelsChangeReason> = { reason: 'api', source: 'api' },
  ): boolean {
    if (disabled.value)
      return false;
    const current = value.value;
    const snapped = snapHandle(kind, next);
    const clamped = clampHandle(kind, snapped, current, minGap.value);
    if (clamped === current[kind]) {
      if (doCommit)
        commit();
      return false;
    }
    const changed = model.set({ ...current, [kind]: clamped }, details);
    if (changed && doCommit)
      commit();
    return changed;
  }

  function setHandle(
    kind: LevelsHandleKind,
    next: number,
    details: ChangeInit<LevelsChangeReason> = { reason: 'api', source: 'api' },
  ): boolean {
    return applyHandle(kind, next, false, details);
  }

  function nudgeHandle(
    kind: LevelsHandleKind,
    delta: number,
    details: ChangeInit<LevelsChangeReason> = { reason: 'keyboard', source: 'user' },
  ): boolean {
    return applyHandle(kind, value.value[kind] + delta, true, details);
  }

  function jumpHandle(
    kind: LevelsHandleKind,
    edge: 'min' | 'max',
    details: ChangeInit<LevelsChangeReason> = { reason: 'keyboard', source: 'user' },
  ): boolean {
    if (disabled.value)
      return false;
    const bounds = handleBounds(kind, value.value, minGap.value);
    return applyHandle(kind, edge === 'min' ? bounds.min : bounds.max, true, details);
  }

  function getValueFromPointer(event: PointerEvent, rect?: DOMRect): number {
    const r = rect ?? getTrackElement?.()?.getBoundingClientRect();
    if (!r)
      return LEVELS_INPUT_MIN;
    const horizontal = orientation.value === 'horizontal';
    const size = horizontal ? r.width : r.height;
    if (size === 0)
      return LEVELS_INPUT_MIN;
    let offset = horizontal ? event.clientX - r.left : event.clientY - r.top;
    const flip = (horizontal ? direction.value === 'rtl' : true) !== inverted.value;
    if (flip)
      offset = size - offset;
    return scaleLinear(offset, 0, size, LEVELS_INPUT_MIN, LEVELS_INPUT_MAX);
  }

  function pointerToGamma(pointerLevel: number): number {
    const { black, white, gamma } = value.value;
    const span = white - black;
    if (span <= 0)
      return gamma;
    const t = (pointerLevel - black) / span;
    if (t <= 0)
      return LEVELS_GAMMA_MAX;
    if (t >= 1)
      return LEVELS_GAMMA_MIN;
    return Math.log2(1 / t);
  }

  let activeKind: LevelsHandleKind | null = null;
  let activePointerId = -1;
  let activeTarget: HTMLElement | null = null;
  let activeWindow: Window | null = null;
  let gestureRect: DOMRect | undefined;

  function applyPointer(kind: LevelsHandleKind, event: PointerEvent): void {
    const pointerLevel = getValueFromPointer(event, gestureRect);
    const details = { reason: 'pointer', source: 'user', event } as const;
    if (kind === 'gamma')
      setHandle('gamma', pointerToGamma(pointerLevel), details);
    else
      setHandle(kind, pointerLevel, details);
  }

  function detachDragListeners(): void {
    if (!activeWindow)
      return;
    activeWindow.removeEventListener('pointermove', onWindowPointerMove);
    activeWindow.removeEventListener('pointerup', onWindowPointerUp);
    activeWindow.removeEventListener('pointercancel', onWindowPointerCancel);
    activeWindow = null;
  }

  function finishDrag(event: PointerEvent | null, shouldCommit: boolean): void {
    if (activeKind === null)
      return;
    if (event && activePointerId !== -1 && event.pointerId !== activePointerId)
      return;
    activeKind = null;
    const pid = activePointerId;
    const target = activeTarget;
    activePointerId = -1;
    activeTarget = null;
    gestureRect = undefined;
    detachDragListeners();
    try {
      if (pid !== -1)
        target?.releasePointerCapture?.(pid);
    }
    catch {
      // Synthetic event without active pointer capture.
    }
    if (shouldCommit)
      commit();
  }

  function onWindowPointerMove(event: PointerEvent): void {
    if (activeKind === null || (activePointerId !== -1 && event.pointerId !== activePointerId))
      return;
    applyPointer(activeKind, event);
  }

  function onWindowPointerUp(event: PointerEvent): void {
    finishDrag(event, true);
  }

  function onWindowPointerCancel(event: PointerEvent): void {
    finishDrag(event, false);
  }

  function startDrag(kind: LevelsHandleKind, event: PointerEvent): void {
    if (disabled.value || event.button !== 0 || activeKind !== null)
      return;
    event.preventDefault();
    const thumbEl = (event.currentTarget as HTMLElement | null) ?? (event.target as HTMLElement | null);
    const trackEl = thumbEl?.closest<HTMLElement>('[data-primitives-levels-track]') ?? getTrackElement?.();
    gestureRect = trackEl?.getBoundingClientRect();
    activeKind = kind;
    activePointerId = event.pointerId;
    activeTarget = thumbEl;
    try {
      thumbEl?.setPointerCapture?.(event.pointerId);
    }
    catch {
      // Synthetic event without active pointer capture.
    }
    applyPointer(kind, event);
    thumbEl?.focus({ preventScroll: true });

    const win = thumbEl?.ownerDocument?.defaultView ?? (globalThis.window ?? null);
    if (win) {
      win.addEventListener('pointermove', onWindowPointerMove);
      win.addEventListener('pointerup', onWindowPointerUp);
      win.addEventListener('pointercancel', onWindowPointerCancel);
      activeWindow = win;
    }
  }

  onScopeDispose(() => {
    finishDrag(null, false);
  });

  const { resolve: resolveKey } = useKeymap<LevelsAction>(
    DEFAULT_LEVELS_KEYMAP,
    () => toValue(options.keymap),
  );

  function onThumbKeydown(kind: LevelsHandleKind, event: KeyboardEvent): boolean {
    if (disabled.value)
      return false;
    const action = resolveKey(event);
    if (!action)
      return false;

    const details = { reason: 'keyboard', source: 'user', event } as const;
    if (action === 'min') {
      event.preventDefault();
      jumpHandle(kind, 'min', details);
      return true;
    }
    if (action === 'max') {
      event.preventDefault();
      jumpHandle(kind, 'max', details);
      return true;
    }

    const horizontal = orientation.value === 'horizontal';
    const rtl = direction.value === 'rtl';
    const inv = inverted.value;
    const unit = kind === 'gamma' ? gammaStep.value : step.value;
    const big = unit * largeStep.value;
    let delta = 0;

    switch (action) {
      case 'right':
        if (!horizontal)
          return false;
        delta = (rtl !== inv ? -1 : 1) * unit;
        break;
      case 'rightLarge':
        if (!horizontal)
          return false;
        delta = (rtl !== inv ? -1 : 1) * big;
        break;
      case 'left':
        if (!horizontal)
          return false;
        delta = (rtl !== inv ? 1 : -1) * unit;
        break;
      case 'leftLarge':
        if (!horizontal)
          return false;
        delta = (rtl !== inv ? 1 : -1) * big;
        break;
      case 'up':
        if (horizontal)
          return false;
        delta = (inv ? -1 : 1) * unit;
        break;
      case 'upLarge':
        if (horizontal)
          return false;
        delta = (inv ? -1 : 1) * big;
        break;
      case 'down':
        if (horizontal)
          return false;
        delta = (inv ? 1 : -1) * unit;
        break;
      case 'downLarge':
        if (horizontal)
          return false;
        delta = (inv ? 1 : -1) * big;
        break;
      case 'pageUp':
        delta = big;
        break;
      case 'pageDown':
        delta = -big;
        break;
    }

    if (delta === 0)
      return false;
    event.preventDefault();
    nudgeHandle(kind, delta, details);
    return true;
  }

  function getOutputCurve(size = 256): number[] {
    return buildOutputCurve(value.value, size);
  }

  function autoLevels(
    histogram?: number[],
    details: ChangeInit<LevelsChangeReason> = { reason: 'auto', source: 'api' },
  ): boolean {
    if (disabled.value)
      return false;
    const { black, white } = computeAutoLevels(histogram);
    const changed = model.set({ ...value.value, black, white }, details);
    if (changed)
      commit();
    return changed;
  }

  function setLevels(
    patch: Partial<LevelsValue>,
    details: ChangeInit<LevelsChangeReason> = { reason: 'api', source: 'api' },
  ): boolean {
    if (disabled.value)
      return false;
    let next: LevelsValue = { ...value.value };
    if (patch.white !== undefined)
      next.white = clampHandle('white', snapHandle('white', Number(patch.white)), { ...next, black: Math.min(next.black, Number(patch.white) - minGap.value) }, minGap.value);
    if (patch.black !== undefined)
      next.black = clampHandle('black', snapHandle('black', Number(patch.black)), next, minGap.value);
    if (patch.white !== undefined)
      next.white = clampHandle('white', snapHandle('white', Number(patch.white)), next, minGap.value);
    if (patch.gamma !== undefined)
      next.gamma = clampHandle('gamma', snapHandle('gamma', Number(patch.gamma)), next, minGap.value);
    if (patch.outputWhite !== undefined)
      next.outputWhite = clampHandle('outputWhite', snapHandle('outputWhite', Number(patch.outputWhite)), { ...next, outputBlack: Math.min(next.outputBlack, Number(patch.outputWhite)) }, minGap.value);
    if (patch.outputBlack !== undefined)
      next.outputBlack = clampHandle('outputBlack', snapHandle('outputBlack', Number(patch.outputBlack)), next, minGap.value);
    next = { ...next };
    const changed = model.set(next, details);
    if (changed)
      commit();
    return changed;
  }

  function bindTrack(getter: () => HTMLElement | null): () => void {
    getTrackElement = getter;
    return () => {
      if (getTrackElement === getter)
        getTrackElement = undefined;
    };
  }

  const root = definePart(() => ({
    role: 'group' as const,
    dir: direction.value,
    'aria-disabled': disabled.value || undefined,
    'data-disabled': disabled.value ? '' : undefined,
    'data-orientation': orientation.value,
  }), element.setRef);

  if (options.agent !== false) {
    useAgentDescriptor({
      kind: 'levels',
      element: () => element.el.value,
      disabled: () => disabled.value,
      state: () => ({
        black: value.value.black,
        gamma: value.value.gamma,
        white: value.value.white,
        outputBlack: value.value.outputBlack,
        outputWhite: value.value.outputWhite,
      }),
      actions: {
        setValue: (patch: Partial<LevelsValue>) => setLevels(patch, { reason: 'api', source: 'agent' }),
        setHandle: (kind: LevelsHandleKind, next: number) =>
          applyHandle(kind, Number(next), true, { reason: 'api', source: 'agent' }),
        autoLevels: (histogram?: number[]) =>
          autoLevels(histogram, { reason: 'auto', source: 'agent' }),
      },
    });
  }

  return {
    value,
    step,
    gammaStep,
    largeStep,
    minStepsBetweenHandles,
    minGap,
    orientation,
    direction,
    dir: direction,
    inverted,
    disabled,
    element: element.el,
    setHandle,
    nudgeHandle,
    jumpHandle,
    setLevels,
    getValueFromPointer,
    startDrag,
    onThumbKeydown,
    getOutputCurve,
    autoLevels,
    commit,
    reset,
    bindTrack,
    parts: { root },
  };
}

export type UseLevelsReturn = ReturnType<typeof useLevels>;

export interface UseLevelsTrackOptions {
  levels: Pick<UseLevelsReturn, 'disabled' | 'orientation' | 'bindTrack'>;
}

export function useLevelsTrack(options: UseLevelsTrackOptions) {
  const { levels } = options;
  const element = useElement<HTMLElement>();
  const unbind = levels.bindTrack(() => element.el.value);
  onScopeDispose(unbind);

  const track = definePart(() => ({
    'data-primitives-levels-track': '',
    'data-disabled': levels.disabled.value ? '' : undefined,
    'data-orientation': levels.orientation.value,
  }), element.setRef);

  return {
    element: element.el,
    parts: { track },
  };
}

export interface UseLevelsThumbOptions {
  levels: Pick<
    UseLevelsReturn,
    | 'value' | 'minGap' | 'orientation' | 'direction' | 'inverted'
    | 'disabled' | 'startDrag' | 'onThumbKeydown'
  >;
  kind: MaybeRefOrGetter<LevelsHandleKind>;
  /** Whether the consumer provided an explicit `aria-label` or `aria-labelledby`. @default false */
  labelled?: MaybeRefOrGetter<boolean | undefined>;
}

export function useLevelsThumb(options: UseLevelsThumbOptions) {
  const { levels } = options;
  const element = useElement<HTMLElement>();

  const kind = computed<LevelsHandleKind>(() => toValue(options.kind));
  const isGamma = computed<boolean>(() => kind.value === 'gamma');

  const ariaValueNow = computed<number>(() =>
    isGamma.value ? levels.value.value.gamma : levels.value.value[kind.value]);

  const bounds = computed(() =>
    handleBounds(kind.value, levels.value.value, levels.minGap.value));

  const trackLevel = computed<number>(() =>
    isGamma.value ? gammaMidtoneLevel(levels.value.value) : levels.value.value[kind.value]);

  const percentage = computed<number>(() => {
    const range = LEVELS_INPUT_MAX - LEVELS_INPUT_MIN;
    if (range === 0)
      return 0;
    return ((trackLevel.value - LEVELS_INPUT_MIN) / range) * 100;
  });

  const positionStyle = computed(() => {
    const pct = `${percentage.value}%`;
    const horizontal = levels.orientation.value === 'horizontal';
    const rtl = levels.direction.value === 'rtl';
    const inv = levels.inverted.value;
    if (horizontal) {
      const flip = rtl !== inv;
      return {
        left: flip ? undefined : pct,
        right: flip ? pct : undefined,
        top: undefined,
        bottom: undefined,
      };
    }
    return {
      left: undefined,
      right: undefined,
      top: inv ? pct : undefined,
      bottom: inv ? undefined : pct,
    };
  });

  const ariaValueText = computed<string | undefined>(() => {
    if (!isGamma.value)
      return undefined;
    const factor = levels.value.value.gamma.toFixed(2);
    const level = gammaMidtoneLevel(levels.value.value);
    return `Gamma ${factor}, midtone at ${level}`;
  });

  const thumb = definePart(() => {
    const isLabelled = toValue(options.labelled) === true;
    const k = kind.value;

    return {
      role: 'slider' as const,
      tabindex: levels.disabled.value ? -1 : 0,
      'aria-label': isLabelled ? undefined : LEVELS_HANDLE_LABELS[k],
      'aria-valuemin': bounds.value.min,
      'aria-valuemax': bounds.value.max,
      'aria-valuenow': ariaValueNow.value,
      'aria-valuetext': ariaValueText.value,
      'aria-orientation': levels.orientation.value,
      'aria-disabled': levels.disabled.value || undefined,
      'data-kind': k,
      'data-disabled': levels.disabled.value ? '' : undefined,
      'data-orientation': levels.orientation.value,
      style: positionStyle.value,
      onPointerdown: (event: PointerEvent) => {
        levels.startDrag(k, event);
      },
      onKeydown: (event: KeyboardEvent) => {
        levels.onThumbKeydown(k, event);
      },
    };
  }, element.setRef);

  return {
    kind,
    value: ariaValueNow,
    level: trackLevel,
    percent: percentage,
    bounds,
    disabled: levels.disabled,
    element: element.el,
    parts: { thumb },
  };
}
