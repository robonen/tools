import type { ChangeDetails, ChangeInit, KeymapOverrides } from '@robonen/vue';
import type { MaybeRefOrGetter, Ref } from 'vue';
import type { CanvasStageContext } from '../../canvas-stage';
import type { CropBounds, CropHandlePosition, CropRect } from './utils';
import { useControllable, useKeymap } from '@robonen/vue';
import {
  computed,
  isReadonly as isReadonlyRef,
  isRef,
  onScopeDispose,
  readonly,
  shallowRef,
  toValue,
  watch,
} from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { definePart, useElement } from '../../../core/parts';
import { useDirection } from '../../../utilities/config-provider/useDirection';
import { injectCanvasStageContext } from '../../canvas-stage';
import { createRect, moveRect, normalizeRect, resizeRect, resolveAspectRatio } from './utils';

export type CropUnits = 'normalized' | 'pixels';
export type CropDirection = 'ltr' | 'rtl';
export type CropChangeReason = 'move' | 'resize' | 'create' | 'keyboard' | 'bounds' | 'api' | 'reset';

export type CropAction =
  | 'left' | 'right' | 'up' | 'down'
  | 'leftLarge' | 'rightLarge' | 'upLarge' | 'downLarge';

const DEFAULT_CROP_KEYMAP: Record<string, CropAction> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  'Shift+ArrowLeft': 'leftLarge',
  'Shift+ArrowRight': 'rightLarge',
  'Shift+ArrowUp': 'upLarge',
  'Shift+ArrowDown': 'downLarge',
};

const DEFAULT_HANDLE_LABELS: Record<CropHandlePosition, string> = {
  'top-left': 'Resize top-left',
  top: 'Resize top',
  'top-right': 'Resize top-right',
  right: 'Resize right',
  'bottom-right': 'Resize bottom-right',
  bottom: 'Resize bottom',
  'bottom-left': 'Resize bottom-left',
  left: 'Resize left',
};

const OVERLAY_BASE_STYLE = Object.freeze({
  position: 'absolute',
  inset: '0',
  pointerEvents: 'none',
});

function isSameCropRect(a: CropRect | null, b: CropRect | null): boolean {
  if (a === b)
    return true;
  if (a === null || b === null)
    return false;
  return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}

export interface UseCropOptions {
  /** Explicit `CanvasStageContext` (`null` forces standalone mode). */
  stage?: CanvasStageContext | null;
  /** Controlled crop rectangle (`v-model`); `null` = empty selection. */
  modelValue?: MaybeRefOrGetter<CropRect | null | undefined>;
  /** Uncontrolled initial crop rectangle. @default null */
  defaultValue?: MaybeRefOrGetter<CropRect | null | undefined>;
  /** Coordinate space (`'normalized'` `0..1` or `'pixels'`). @default 'normalized' */
  units?: MaybeRefOrGetter<CropUnits | undefined>;
  /** Locked visual `width / height` ratio, or `null` for free resize. @default null */
  aspectRatio?: MaybeRefOrGetter<number | null | undefined>;
  /** Minimum crop width in `units`. @default 0 */
  minWidth?: MaybeRefOrGetter<number | undefined>;
  /** Minimum crop height in `units`. @default 0 */
  minHeight?: MaybeRefOrGetter<number | undefined>;
  /** Media width in pixels (read from `CanvasStage` when omitted). */
  mediaWidth?: MaybeRefOrGetter<number | undefined>;
  /** Media height in pixels (read from `CanvasStage` when omitted). */
  mediaHeight?: MaybeRefOrGetter<number | undefined>;
  /** Keep rect within media bounds. @default true */
  constrain?: MaybeRefOrGetter<boolean | undefined>;
  /** Enable rule-of-thirds grid. @default true */
  grid?: MaybeRefOrGetter<boolean | undefined>;
  /** Draw a new rect when pressing empty media. @default true */
  createOnEmpty?: MaybeRefOrGetter<boolean | undefined>;
  /** Keyboard nudge step in normalized units (scaled to px in `'pixels'`). @default 0.01 */
  keyboardStep?: MaybeRefOrGetter<number | undefined>;
  /** Large keyboard step (`Shift+Arrow`). @default keyboardStep * 10 */
  keyboardLargeStep?: MaybeRefOrGetter<number | undefined>;
  /** Disable all interaction. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Writing direction (`ConfigProvider` fallback, else `'ltr'`). */
  dir?: MaybeRefOrGetter<CropDirection | undefined>;
  /** Custom keyboard mapping overriding default arrow keys. */
  keymap?: MaybeRefOrGetter<KeymapOverrides<CropAction> | undefined>;
  /** Register an agent bridge descriptor. @default true */
  agent?: boolean;
  onBeforeChange?: (rect: CropRect | null, details: ChangeDetails<CropChangeReason>) => void;
  onChange?: (rect: CropRect | null, details: ChangeDetails<CropChangeReason>) => void;
  onCommit?: (rect: CropRect | null) => void;
}

export function useCrop(options: UseCropOptions = {}) {
  const element = useElement<HTMLElement>();
  let getAreaElement: (() => HTMLElement | null) | undefined;

  const stage = options.stage === undefined
    ? injectCanvasStageContext(null as unknown as CanvasStageContext)
    : options.stage;

  const units = computed<CropUnits>(() => toValue(options.units) ?? 'normalized');
  const constrain = computed<boolean>(() => toValue(options.constrain) ?? true);
  const grid = computed<boolean>(() => toValue(options.grid) ?? true);
  const createOnEmpty = computed<boolean>(() => toValue(options.createOnEmpty) ?? true);
  const minWidth = computed<number>(() => toValue(options.minWidth) ?? 0);
  const minHeight = computed<number>(() => toValue(options.minHeight) ?? 0);
  const disabled = computed<boolean>(() => toValue(options.disabled) === true);
  const direction = useDirection(() => toValue(options.dir));

  const mediaPixels = computed<CropBounds>(() => {
    const w = toValue(options.mediaWidth) ?? stage?.contentSize.value.width ?? 0;
    const h = toValue(options.mediaHeight) ?? stage?.contentSize.value.height ?? 0;
    return { width: w, height: h };
  });

  const mediaSize = computed<CropBounds>(() =>
    units.value === 'normalized' ? { width: 1, height: 1 } : mediaPixels.value);

  const resolvedRatio = computed<number | null>(() =>
    resolveAspectRatio(
      toValue(options.aspectRatio) ?? null,
      units.value,
      mediaPixels.value.width,
      mediaPixels.value.height,
    ));

  const keyboardStep = computed<number>(() => toValue(options.keyboardStep) ?? 0.01);
  const largeBase = computed<number>(() => toValue(options.keyboardLargeStep) ?? keyboardStep.value * 10);
  const keyboardStepX = computed<number>(() =>
    units.value === 'normalized' ? keyboardStep.value : keyboardStep.value * mediaPixels.value.width);
  const keyboardStepY = computed<number>(() =>
    units.value === 'normalized' ? keyboardStep.value : keyboardStep.value * mediaPixels.value.height);
  const keyboardLargeStepX = computed<number>(() =>
    units.value === 'normalized' ? largeBase.value : largeBase.value * mediaPixels.value.width);
  const keyboardLargeStepY = computed<number>(() =>
    units.value === 'normalized' ? largeBase.value : largeBase.value * mediaPixels.value.height);

  function resizeOptions() {
    return {
      aspectRatio: resolvedRatio.value,
      minWidth: minWidth.value,
      minHeight: minHeight.value,
      bounds: mediaSize.value,
      constrain: constrain.value,
    };
  }

  const rawSeed = toValue(options.defaultValue) ?? null;
  const seed: CropRect | null = rawSeed ? normalizeRect(rawSeed, resizeOptions()) : null;

  const source = options.modelValue;
  const writable = isRef(source) && !isReadonlyRef(source)
    ? (source as Ref<CropRect | null | undefined>)
    : undefined;

  const model = useControllable<CropRect | null, CropChangeReason>({
    value: () => {
      const v = toValue(options.modelValue);
      if (v === undefined)
        return undefined;
      return v === null ? null : normalizeRect(v, resizeOptions());
    },
    defaultValue: seed,
    equals: isSameCropRect,
    onBeforeChange: options.onBeforeChange,
    onChange: (val, details) => {
      if (writable)
        writable.value = val;
      options.onChange?.(val, details);
    },
  });

  const rect = computed<CropRect | null>(() => model.value.value);
  const isEmpty = computed<boolean>(() => rect.value === null);

  function commit(): void {
    options.onCommit?.(rect.value ? { ...rect.value } : null);
  }

  function reset(): void {
    model.set(seed ? { ...seed } : null, { reason: 'reset', source: 'api' });
  }

  watch([resolvedRatio, mediaSize, constrain, minWidth, minHeight], () => {
    const r = rect.value;
    if (r === null)
      return;
    const next = normalizeRect(r, resizeOptions());
    if (!isSameCropRect(next, r))
      model.set(next, { reason: 'bounds', source: 'api' });
  });

  function setRect(
    next: CropRect | null,
    doCommit = false,
    details: ChangeInit<CropChangeReason> = { reason: 'api', source: 'api' },
  ): boolean {
    if (disabled.value)
      return false;
    const normalized = next === null ? null : normalizeRect(next, resizeOptions());
    const changed = model.set(normalized, details);
    if (doCommit)
      commit();
    return changed;
  }

  const isCropping = shallowRef(false);
  let surfaceRect: DOMRect | null = null;
  let pointerId = -1;
  let mode: 'move' | 'resize' | 'create' | null = null;
  let activeHandle: CropHandlePosition | null = null;
  let gestureStartRect: CropRect | null = null;
  let createOrigin: { x: number; y: number } | null = null;
  let downClientX = 0;
  let downClientY = 0;
  let captureEl: HTMLElement | null = null;
  let activeWindow: Window | null = null;

  function clientToUnits(clientX: number, clientY: number): { x: number; y: number } {
    const r = surfaceRect;
    if (!r || r.width === 0 || r.height === 0)
      return { x: 0, y: 0 };
    let fx = (clientX - r.left) / r.width;
    if (direction.value === 'rtl')
      fx = 1 - fx;
    const fy = (clientY - r.top) / r.height;
    if (units.value === 'normalized')
      return { x: fx, y: fy };
    return { x: fx * mediaPixels.value.width, y: fy * mediaPixels.value.height };
  }

  function detachListeners(): void {
    if (!activeWindow)
      return;
    activeWindow.removeEventListener('pointermove', onPointerMove);
    activeWindow.removeEventListener('pointerup', onPointerUp);
    activeWindow.removeEventListener('pointercancel', onPointerCancel);
    activeWindow = null;
  }

  function endGesture(shouldCommit: boolean): void {
    detachListeners();
    try {
      if (pointerId !== -1)
        captureEl?.releasePointerCapture?.(pointerId);
    }
    catch {
      // Synthetic event without active pointer capture.
    }
    pointerId = -1;
    isCropping.value = false;
    const wasCreate = mode === 'create';
    mode = null;
    activeHandle = null;
    gestureStartRect = null;
    createOrigin = null;
    captureEl = null;
    if (wasCreate && rect.value && rect.value.width === 0 && rect.value.height === 0)
      model.set(null, { reason: 'create', source: 'user' });
    if (shouldCommit)
      commit();
  }

  function onPointerMove(event: PointerEvent): void {
    if (event.pointerId !== pointerId)
      return;
    if (!isCropping.value)
      isCropping.value = true;
    if (mode === 'move' && gestureStartRect) {
      const start = clientToUnits(downClientX, downClientY);
      const now = clientToUnits(event.clientX, event.clientY);
      model.set(
        moveRect(gestureStartRect, now.x - start.x, now.y - start.y, mediaSize.value, constrain.value),
        { reason: 'move', source: 'user', event },
      );
    }
    else if (mode === 'resize' && gestureStartRect && activeHandle) {
      const now = clientToUnits(event.clientX, event.clientY);
      model.set(
        resizeRect(gestureStartRect, activeHandle, now.x, now.y, resizeOptions()),
        { reason: 'resize', source: 'user', event },
      );
    }
    else if (mode === 'create' && createOrigin) {
      const now = clientToUnits(event.clientX, event.clientY);
      model.set(
        createRect(createOrigin, now, resizeOptions()),
        { reason: 'create', source: 'user', event },
      );
    }
  }

  function onPointerUp(event: PointerEvent): void {
    if (event.pointerId !== pointerId)
      return;
    endGesture(true);
  }

  function onPointerCancel(event: PointerEvent): void {
    if (event.pointerId !== pointerId)
      return;
    endGesture(false);
  }

  onScopeDispose(() => {
    if (pointerId !== -1)
      endGesture(false);
  });

  function startGesture(event: PointerEvent, surface: HTMLElement | null): void {
    const projection = element.el.value ?? surface;
    surfaceRect = projection ? projection.getBoundingClientRect() : null;
    pointerId = event.pointerId;
    downClientX = event.clientX;
    downClientY = event.clientY;
    isCropping.value = true;
    captureEl = (event.currentTarget as HTMLElement | null) ?? surface;
    try {
      captureEl?.setPointerCapture?.(event.pointerId);
    }
    catch {
      // Synthetic event without active pointer capture.
    }
    const win = captureEl?.ownerDocument?.defaultView ?? (globalThis.window ?? null);
    if (win) {
      win.addEventListener('pointermove', onPointerMove);
      win.addEventListener('pointerup', onPointerUp);
      win.addEventListener('pointercancel', onPointerCancel);
      activeWindow = win;
    }
  }

  function beginMove(event: PointerEvent, surface: HTMLElement | null): void {
    if (disabled.value || event.button !== 0 || rect.value === null)
      return;
    event.preventDefault();
    mode = 'move';
    gestureStartRect = rect.value;
    startGesture(event, surface);
  }

  function beginResize(handle: CropHandlePosition, event: PointerEvent, surface: HTMLElement | null): void {
    if (disabled.value || event.button !== 0 || rect.value === null)
      return;
    event.preventDefault();
    event.stopPropagation();
    mode = 'resize';
    activeHandle = handle;
    gestureStartRect = rect.value;
    startGesture(event, surface);
  }

  function beginCreate(event: PointerEvent, surface: HTMLElement | null): void {
    if (disabled.value || event.button !== 0 || !createOnEmpty.value || rect.value !== null)
      return;
    event.preventDefault();
    mode = 'create';
    const projection = element.el.value ?? surface;
    surfaceRect = projection ? projection.getBoundingClientRect() : null;
    createOrigin = clientToUnits(event.clientX, event.clientY);
    model.set(
      { x: createOrigin.x, y: createOrigin.y, width: 0, height: 0 },
      { reason: 'create', source: 'user', event },
    );
    startGesture(event, surface);
  }

  function nudgeMove(
    dx: number,
    dy: number,
    details: ChangeInit<CropChangeReason> = { reason: 'keyboard', source: 'user' },
  ): boolean {
    if (disabled.value || rect.value === null)
      return false;
    const changed = model.set(moveRect(rect.value, dx, dy, mediaSize.value, constrain.value), details);
    if (changed)
      commit();
    return changed;
  }

  function nudgeResize(
    handle: CropHandlePosition,
    dx: number,
    dy: number,
    details: ChangeInit<CropChangeReason> = { reason: 'keyboard', source: 'user' },
  ): boolean {
    if (disabled.value || rect.value === null)
      return false;
    const r = rect.value;
    const left = r.x;
    const right = r.x + r.width;
    const top = r.y;
    const bottom = r.y + r.height;
    const isLeft = handle === 'top-left' || handle === 'left' || handle === 'bottom-left';
    const isRight = handle === 'top-right' || handle === 'right' || handle === 'bottom-right';
    const isTop = handle === 'top-left' || handle === 'top' || handle === 'top-right';
    const isBottom = handle === 'bottom-left' || handle === 'bottom' || handle === 'bottom-right';
    const px = isLeft ? left + dx : isRight ? right + dx : (left + right) / 2;
    const py = isTop ? top + dy : isBottom ? bottom + dy : (top + bottom) / 2;
    const changed = model.set(resizeRect(r, handle, px, py, resizeOptions()), details);
    if (changed)
      commit();
    return changed;
  }

  const { resolve: resolveKey } = useKeymap<CropAction>(
    DEFAULT_CROP_KEYMAP,
    () => toValue(options.keymap),
  );

  function resolveKeyDelta(event: KeyboardEvent): { dx: number; dy: number } | null {
    const action = resolveKey(event);
    if (!action)
      return null;
    const rtl = direction.value === 'rtl';
    const sx = keyboardStepX.value;
    const sy = keyboardStepY.value;
    const lx = keyboardLargeStepX.value;
    const ly = keyboardLargeStepY.value;
    switch (action) {
      case 'left':
        return { dx: rtl ? sx : -sx, dy: 0 };
      case 'leftLarge':
        return { dx: rtl ? lx : -lx, dy: 0 };
      case 'right':
        return { dx: rtl ? -sx : sx, dy: 0 };
      case 'rightLarge':
        return { dx: rtl ? -lx : lx, dy: 0 };
      case 'up':
        return { dx: 0, dy: -sy };
      case 'upLarge':
        return { dx: 0, dy: -ly };
      case 'down':
        return { dx: 0, dy: sy };
      case 'downLarge':
        return { dx: 0, dy: ly };
    }
  }

  function onAreaKeydown(event: KeyboardEvent): boolean {
    if (disabled.value || rect.value === null)
      return false;
    const delta = resolveKeyDelta(event);
    if (!delta)
      return false;
    event.preventDefault();
    return nudgeMove(delta.dx, delta.dy, { reason: 'keyboard', source: 'user', event });
  }

  function onHandleKeydown(handle: CropHandlePosition, event: KeyboardEvent): boolean {
    if (disabled.value || rect.value === null)
      return false;
    const delta = resolveKeyDelta(event);
    if (!delta)
      return false;
    event.preventDefault();
    event.stopPropagation();
    return nudgeResize(handle, delta.dx, delta.dy, { reason: 'keyboard', source: 'user', event });
  }

  function bindArea(getter: () => HTMLElement | null): () => void {
    getAreaElement = getter;
    return () => {
      if (getAreaElement === getter)
        getAreaElement = undefined;
    };
  }

  const root = definePart(() => ({
    role: isEmpty.value ? ('group' as const) : undefined,
    'aria-label': isEmpty.value ? 'Crop region' : undefined,
    dir: direction.value,
    'aria-disabled': disabled.value || undefined,
    'data-crop-root': '',
    'data-disabled': disabled.value ? '' : undefined,
    'data-empty': isEmpty.value ? '' : undefined,
    'data-cropping': isCropping.value ? '' : undefined,
    onPointerdown: (event: PointerEvent) => {
      if (rect.value !== null)
        return;
      beginCreate(event, element.el.value);
    },
  }), element.setRef);

  if (options.agent !== false) {
    useAgentDescriptor({
      kind: 'crop',
      element: () => getAreaElement?.() ?? element.el.value,
      disabled: () => disabled.value,
      state: () => ({
        rect: rect.value,
        empty: isEmpty.value,
        units: units.value,
        aspectRatio: resolvedRatio.value,
      }),
      actions: {
        setRect: (next: CropRect | null) =>
          setRect(next, true, { reason: 'api', source: 'agent' }),
        setValue: (next: CropRect | null) =>
          setRect(next, true, { reason: 'api', source: 'agent' }),
        clear: () =>
          setRect(null, true, { reason: 'api', source: 'agent' }),
      },
    });
  }

  return {
    rect,
    isEmpty,
    units,
    direction,
    dir: direction,
    mediaSize,
    mediaPixels,
    constrain,
    grid,
    disabled,
    aspectRatio: resolvedRatio,
    minWidth,
    minHeight,
    keyboardStepX,
    keyboardStepY,
    keyboardLargeStepX,
    keyboardLargeStepY,
    isCropping: readonly(isCropping),
    element: element.el,
    setRect: (next: CropRect | null) => setRect(next, false),
    nudgeMove,
    nudgeResize,
    beginMove,
    beginResize,
    beginCreate,
    onAreaKeydown,
    onHandleKeydown,
    commit,
    reset,
    bindArea,
    parts: { root },
  };
}

export type UseCropReturn = ReturnType<typeof useCrop>;

export interface UseCropAreaOptions {
  crop: Pick<
    UseCropReturn,
    | 'rect' | 'units' | 'mediaPixels' | 'direction' | 'disabled'
    | 'isCropping' | 'beginMove' | 'onAreaKeydown' | 'bindArea'
  >;
  label?: MaybeRefOrGetter<string | undefined>;
}

export function useCropArea(options: UseCropAreaOptions) {
  const { crop } = options;
  const element = useElement<HTMLElement>();
  const unbind = crop.bindArea(() => element.el.value);
  onScopeDispose(unbind);

  const visible = computed<boolean>(() => crop.rect.value !== null);

  const positionStyle = computed(() => {
    const r = crop.rect.value;
    if (r === null)
      return { position: 'absolute' as const, left: '0', top: '0', width: '0', height: '0' };
    const denomW = crop.units.value === 'normalized' ? 1 : Math.max(crop.mediaPixels.value.width, 1e-9);
    const denomH = crop.units.value === 'normalized' ? 1 : Math.max(crop.mediaPixels.value.height, 1e-9);
    const rtl = crop.direction.value === 'rtl';
    const leftPct = ((rtl ? denomW - r.x - r.width : r.x) / denomW) * 100;
    return {
      position: 'absolute' as const,
      left: `${leftPct}%`,
      top: `${(r.y / denomH) * 100}%`,
      width: `${(r.width / denomW) * 100}%`,
      height: `${(r.height / denomH) * 100}%`,
    };
  });

  const area = definePart(() => ({
    role: 'group' as const,
    tabindex: crop.disabled.value ? -1 : 0,
    'aria-label': toValue(options.label) ?? 'Crop region',
    'aria-disabled': crop.disabled.value || undefined,
    'data-disabled': crop.disabled.value ? '' : undefined,
    'data-cropping': crop.isCropping.value ? '' : undefined,
    'data-dir': crop.direction.value,
    style: positionStyle.value,
    onPointerdown: (event: PointerEvent) => {
      if (!crop.disabled.value)
        crop.beginMove(event, element.el.value);
    },
    onKeydown: (event: KeyboardEvent) => {
      crop.onAreaKeydown(event);
    },
  }), element.setRef);

  return {
    rect: crop.rect,
    visible,
    element: element.el,
    parts: { area },
  };
}

export interface UseCropGridOptions {
  crop: Pick<UseCropReturn, 'grid' | 'rect'>;
  divisions?: MaybeRefOrGetter<number | undefined>;
}

export function useCropGrid(options: UseCropGridOptions) {
  const { crop } = options;
  const element = useElement<HTMLElement>();

  const visible = computed<boolean>(() => crop.grid.value && crop.rect.value !== null);
  const lines = computed<number[]>(() => {
    const out: number[] = [];
    const n = Math.max(2, Math.round(toValue(options.divisions) ?? 3));
    for (let i = 1; i < n; i++)
      out.push((i / n) * 100);
    return out;
  });

  const gridPart = definePart(() => ({
    'aria-hidden': 'true' as const,
    'data-crop-grid': '',
    style: OVERLAY_BASE_STYLE,
  }), element.setRef);

  return {
    visible,
    lines,
    element: element.el,
    parts: { grid: gridPart },
  };
}

export interface UseCropHandleOptions {
  crop: Pick<UseCropReturn, 'direction' | 'disabled' | 'beginResize' | 'onHandleKeydown'>;
  position: MaybeRefOrGetter<CropHandlePosition>;
  label?: MaybeRefOrGetter<string | undefined>;
  /** Hint for SSR before DOM mount (`true` when `as === 'button'`). @default true */
  button?: MaybeRefOrGetter<boolean | undefined>;
}

export function useCropHandle(options: UseCropHandleOptions) {
  const { crop } = options;
  const element = useElement<HTMLElement>();

  const pos = computed<CropHandlePosition>(() => toValue(options.position));

  const anchorStyle = computed(() => {
    const p = pos.value;
    const rtl = crop.direction.value === 'rtl';
    let xPct = p.includes('left') ? 0 : p.includes('right') ? 100 : 50;
    if (rtl)
      xPct = 100 - xPct;
    const yPct = p.includes('top') ? 0 : p.includes('bottom') ? 100 : 50;
    return {
      position: 'absolute' as const,
      left: `${xPct}%`,
      top: `${yPct}%`,
    };
  });

  const handle = definePart(() => {
    const p = pos.value;
    const tag = element.el.value?.tagName;
    const isNativeButton = tag ? tag === 'BUTTON' : (toValue(options.button) ?? true);

    return {
      type: isNativeButton ? ('button' as const) : undefined,
      'aria-label': toValue(options.label) ?? DEFAULT_HANDLE_LABELS[p],
      'aria-disabled': crop.disabled.value || undefined,
      disabled: isNativeButton && crop.disabled.value ? true : undefined,
      tabindex: crop.disabled.value ? -1 : 0,
      'data-disabled': crop.disabled.value ? '' : undefined,
      'data-position': p,
      style: anchorStyle.value,
      onPointerdown: (event: PointerEvent) => {
        if (!crop.disabled.value)
          crop.beginResize(p, event, element.el.value);
      },
      onKeydown: (event: KeyboardEvent) => {
        crop.onHandleKeydown(p, event);
      },
    };
  }, element.setRef);

  return {
    position: pos,
    element: element.el,
    parts: { handle },
  };
}

export interface ScrimRect {
  key: string;
  style: {
    position: string;
    left: string | undefined;
    right: string | undefined;
    top: string | undefined;
    bottom: string | undefined;
    width: string | undefined;
    height: string | undefined;
  };
}

export interface UseCropOverlayOptions {
  crop: Pick<UseCropReturn, 'rect' | 'units' | 'mediaPixels' | 'direction'>;
}

export function useCropOverlay(options: UseCropOverlayOptions) {
  const { crop } = options;
  const element = useElement<HTMLElement>();

  const frac = computed(() => {
    const r = crop.rect.value;
    if (r === null)
      return null;
    const denomW = crop.units.value === 'normalized' ? 1 : Math.max(crop.mediaPixels.value.width, 1e-9);
    const denomH = crop.units.value === 'normalized' ? 1 : Math.max(crop.mediaPixels.value.height, 1e-9);
    let left = r.x / denomW;
    if (crop.direction.value === 'rtl')
      left = (denomW - r.x - r.width) / denomW;
    return {
      left: left * 100,
      top: (r.y / denomH) * 100,
      width: (r.width / denomW) * 100,
      height: (r.height / denomH) * 100,
    };
  });

  const visible = computed<boolean>(() => frac.value !== null);

  const rects = computed<ScrimRect[]>(() => {
    const f = frac.value;
    if (f === null)
      return [];
    const right = f.left + f.width;
    const bottom = f.top + f.height;
    return [
      { key: 'top', style: { position: 'absolute', left: '0', right: '0', top: '0', bottom: undefined, width: undefined, height: `${f.top}%` } },
      { key: 'bottom', style: { position: 'absolute', left: '0', right: '0', top: `${bottom}%`, bottom: '0', width: undefined, height: undefined } },
      { key: 'left', style: { position: 'absolute', left: '0', right: undefined, top: `${f.top}%`, bottom: undefined, width: `${f.left}%`, height: `${f.height}%` } },
      { key: 'right', style: { position: 'absolute', left: `${right}%`, right: '0', top: `${f.top}%`, bottom: undefined, width: undefined, height: `${f.height}%` } },
    ];
  });

  const overlay = definePart(() => ({
    'aria-hidden': 'true' as const,
    'data-crop-overlay': '',
    style: OVERLAY_BASE_STYLE,
  }), element.setRef);

  return {
    visible,
    rects,
    element: element.el,
    parts: { overlay },
  };
}
