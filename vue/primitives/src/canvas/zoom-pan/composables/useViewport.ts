import type { ChangeDetails } from '@robonen/vue';
import type { MaybeRefOrGetter, Ref } from 'vue';
import type {
  Rect,
  SurfaceRect,
  TranslateExtent,
  Viewport,
  ViewportApi,
  ViewportContext,
  XYPosition,
  ZoomPanAxis,
  ZoomPanOptions,
} from './types';
import { useControllable, useElementBounding } from '@robonen/vue';
import {
  computed,
  isReadonly as isReadonlyRef,
  isRef,
  onScopeDispose,
  shallowRef,
  toValue,
  watch,
  watchEffect,
} from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { definePart, useElement } from '../../../core/parts';
import { useInteractionState } from './useInteractionState';
import { useViewportApi } from './useViewportApi';
import { useZoomPan } from './useZoomPan';
import {
  clampViewport as clampViewportFn,
  contentToScreen as contentToScreenFn,
  measureContentRect as measureContentRectFn,
  screenToContent as screenToContentFn,
} from './utils';

export type ViewportChangeReason = 'viewport' | 'api' | 'reset';

const DEFAULT_VIEWPORT: Readonly<Viewport> = Object.freeze({ x: 0, y: 0, zoom: 1 });

const SURFACE_STYLE = Object.freeze({
  position: 'relative',
  overflow: 'hidden',
  touchAction: 'none',
  width: '100%',
  height: '100%',
});

function isSameViewport(a: Viewport, b: Viewport): boolean {
  return a.x === b.x && a.y === b.y && a.zoom === b.zoom;
}

export interface UseViewportRootOptions {
  /** Controlled viewport (`v-model:viewport`). */
  viewport?: MaybeRefOrGetter<Viewport | undefined>;
  /** Alias controlled viewport (`v-model`). */
  modelValue?: MaybeRefOrGetter<Viewport | undefined>;
  /** Uncontrolled initial viewport. @default { x: 0, y: 0, zoom: 1 } */
  defaultViewport?: MaybeRefOrGetter<Viewport | undefined>;
  /** Minimum zoom level. @default 0.5 */
  minZoom?: MaybeRefOrGetter<number | undefined>;
  /** Maximum zoom level. @default 2 */
  maxZoom?: MaybeRefOrGetter<number | undefined>;
  /** Axis interaction is constrained to. @default 'xy' */
  axis?: MaybeRefOrGetter<ZoomPanAxis | undefined>;
  /** Drag the surface to pan. @default true */
  panOnDrag?: MaybeRefOrGetter<boolean | undefined>;
  /** Wheel scroll zooms toward pointer. @default true */
  zoomOnScroll?: MaybeRefOrGetter<boolean | undefined>;
  /** Trackpad pinch (ctrl+wheel) zooms. @default true */
  zoomOnPinch?: MaybeRefOrGetter<boolean | undefined>;
  /** Wheel scroll pans instead of zooms. @default false */
  panOnScroll?: MaybeRefOrGetter<boolean | undefined>;
  /** Double-click zooms in toward pointer. @default true */
  zoomOnDoubleClick?: MaybeRefOrGetter<boolean | undefined>;
  /** Optional per-axis translate clamp. @default null */
  translateExtent?: MaybeRefOrGetter<TranslateExtent | null | undefined>;
  /** Optional content bounds (content space). @default null */
  contentExtent?: MaybeRefOrGetter<Rect | null | undefined>;
  /** Fractional fit padding `0..1`. @default 0.1 */
  fitPadding?: MaybeRefOrGetter<number | undefined>;
  /** Fit `contentExtent` on first non-zero surface measure. @default false */
  fitView?: MaybeRefOrGetter<boolean | undefined>;
  /** Modifier key required for scroll zoom. @default null */
  zoomActivationKey?: MaybeRefOrGetter<'Alt' | 'Control' | 'Meta' | 'Shift' | null | undefined>;
  /** Master interactivity switch. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Disable keyboard pan/zoom layer. @default false */
  disableKeyboard?: MaybeRefOrGetter<boolean | undefined>;
  /** Optional accessible label forwarded to `ViewportSurface`. */
  ariaLabel?: MaybeRefOrGetter<string | undefined>;
  /** Whether the consumer provided `aria-label` or `aria-labelledby` on root. @default false */
  labelled?: MaybeRefOrGetter<boolean | undefined>;
  /** Register an agent bridge descriptor. @default true */
  agent?: boolean;
  onBeforeChange?: (viewport: Viewport, details: ChangeDetails<ViewportChangeReason>) => void;
  onChange?: (viewport: Viewport, details: ChangeDetails<ViewportChangeReason>) => void;
}

export function useViewportRoot(options: UseViewportRootOptions = {}) {
  const element = useElement<HTMLElement>();
  let getSurfaceElement: (() => HTMLElement | null) | undefined;

  const seed: Viewport = { ...(toValue(options.defaultViewport) ?? DEFAULT_VIEWPORT) };
  const source = options.viewport ?? options.modelValue;
  const writable = isRef(source) && !isReadonlyRef(source)
    ? (source as Ref<Viewport | undefined>)
    : undefined;

  const model = useControllable<Viewport, ViewportChangeReason>({
    value: () => toValue(options.viewport) ?? toValue(options.modelValue),
    defaultValue: seed,
    equals: isSameViewport,
    onBeforeChange: options.onBeforeChange,
    onChange: (val, details) => {
      if (writable)
        writable.value = val;
      options.onChange?.(val, details);
    },
  });

  const viewport = computed<Viewport>({
    get: () => model.value.value,
    set: (v) => {
      model.set(v, { reason: 'viewport', source: 'user' });
    },
  });

  const surfaceRect = shallowRef<SurfaceRect>({ left: 0, top: 0, width: 0, height: 0 });
  const measured = shallowRef(false);
  function setSurfaceRect(rect: SurfaceRect): void {
    surfaceRect.value = rect;
    if (!measured.value && rect.width > 0 && rect.height > 0)
      measured.value = true;
  }

  const minZoom = computed<number>(() => toValue(options.minZoom) ?? 0.5);
  const maxZoom = computed<number>(() => toValue(options.maxZoom) ?? 2);
  const axis = computed<ZoomPanAxis>(() => toValue(options.axis) ?? 'xy');
  const translateExtent = computed<TranslateExtent | null>(() => toValue(options.translateExtent) ?? null);
  const contentExtent = computed<Rect | null>(() => toValue(options.contentExtent) ?? null);
  const fitPadding = computed<number>(() => toValue(options.fitPadding) ?? 0.1);
  const disabled = computed<boolean>(() => toValue(options.disabled) === true);
  const interactive = computed<boolean>(() => !disabled.value);
  const ariaLabel = computed<string | undefined>(() => toValue(options.ariaLabel));

  const zoomPanOptions = computed<ZoomPanOptions>(() => ({
    axis: axis.value,
    panOnDrag: toValue(options.panOnDrag) ?? true,
    zoomOnScroll: toValue(options.zoomOnScroll) ?? true,
    zoomOnPinch: toValue(options.zoomOnPinch) ?? true,
    panOnScroll: toValue(options.panOnScroll) ?? false,
    zoomOnDoubleClick: toValue(options.zoomOnDoubleClick) ?? true,
    zoomActivationKey: toValue(options.zoomActivationKey) ?? null,
    disabled: disabled.value,
    disableKeyboard: toValue(options.disableKeyboard) ?? false,
  }));

  function screenToContent(point: XYPosition): XYPosition {
    return screenToContentFn(point, viewport.value, surfaceRect.value);
  }
  function contentToScreen(point: XYPosition): XYPosition {
    return contentToScreenFn(point, viewport.value, surfaceRect.value);
  }
  function measureContentRect(el: HTMLElement): Rect {
    return measureContentRectFn(el, viewport.value, surfaceRect.value);
  }
  function clampViewport(vp: Viewport): Viewport {
    return clampViewportFn(vp, {
      minZoom: minZoom.value,
      maxZoom: maxZoom.value,
      translateExtent: translateExtent.value,
    });
  }

  const isInteracting = useInteractionState(() => viewport.value);
  const activePanningSource = shallowRef<Readonly<Ref<boolean>> | null>(null);
  const activeZoomingSource = shallowRef<Readonly<Ref<boolean>> | null>(null);
  const isPanning = computed<boolean>(() => activePanningSource.value?.value ?? false);
  const isZooming = computed<boolean>(() => activeZoomingSource.value?.value ?? false);

  function bindSurface(
    getter: () => HTMLElement | null,
    panning: Readonly<Ref<boolean>>,
    zooming: Readonly<Ref<boolean>>,
  ): () => void {
    getSurfaceElement = getter;
    activePanningSource.value = panning;
    activeZoomingSource.value = zooming;
    return () => {
      if (getSurfaceElement === getter) {
        getSurfaceElement = undefined;
        activePanningSource.value = null;
        activeZoomingSource.value = null;
      }
    };
  }

  const context: ViewportContext = {
    viewport,
    surfaceRect,
    setSurfaceRect,
    minZoom,
    maxZoom,
    axis,
    translateExtent,
    contentExtent,
    fitPadding,
    interactive,
    measured,
    options: zoomPanOptions,
    isInteracting,
    isPanning,
    isZooming,
    screenToContent,
    contentToScreen,
    measureContentRect,
    clampViewport,
    ariaLabel,
    bindSurface,
    api: undefined as unknown as ViewportApi,
  };

  const api = useViewportApi(context);
  context.api = api;

  watch(measured, (m) => {
    if (m && toValue(options.fitView) === true)
      api.fit();
  });

  const root = definePart(() => ({
    role: (ariaLabel.value || toValue(options.labelled) === true) ? ('group' as const) : undefined,
    'data-viewport-root': '',
    'data-disabled': disabled.value ? '' : undefined,
  }), element.setRef);

  if (options.agent !== false) {
    useAgentDescriptor({
      kind: 'zoom-pan',
      element: () => getSurfaceElement?.() ?? element.el.value,
      disabled: () => disabled.value,
      state: () => ({
        x: Math.round(viewport.value.x * 100) / 100,
        y: Math.round(viewport.value.y * 100) / 100,
        zoom: Math.round(viewport.value.zoom * 1000) / 1000,
        minZoom: minZoom.value,
        maxZoom: maxZoom.value,
        axis: axis.value,
      }),
      actions: {
        setViewport: (vp: Viewport) => {
          if (!disabled.value)
            model.set(clampViewport(vp), { reason: 'api', source: 'agent' });
        },
        zoomTo: (zoom: number) => {
          if (!disabled.value) {
            api.zoomTo(Number(zoom));
          }
        },
        zoomIn: (factor?: number) => {
          if (!disabled.value)
            api.zoomIn(factor !== undefined ? Number(factor) : undefined);
        },
        zoomOut: (factor?: number) => {
          if (!disabled.value)
            api.zoomOut(factor !== undefined ? Number(factor) : undefined);
        },
        panBy: (dx: number, dy: number) => {
          if (!disabled.value)
            api.panBy(Number(dx), Number(dy));
        },
        reset: () => {
          if (!disabled.value)
            api.reset();
        },
      },
    });
  }

  return {
    ...api,
    api,
    context,
    viewport: computed(() => model.value.value),
    surfaceRect,
    measured,
    disabled,
    isInteracting,
    isPanning,
    isZooming,
    element: element.el,
    parts: { root },
  };
}

export type UseViewportRootReturn = ReturnType<typeof useViewportRoot>;

export interface UseViewportSurfaceOptions {
  context: ViewportContext;
  /** Whether the consumer provided an explicit `aria-label` or `aria-labelledby`. @default false */
  labelled?: MaybeRefOrGetter<boolean | undefined>;
}

export function useViewportSurface(options: UseViewportSurfaceOptions) {
  const { context } = options;
  const element = useElement<HTMLElement>();

  const { left, top, width, height } = useElementBounding(element.el);
  watchEffect(() => {
    context.setSurfaceRect({
      left: left.value,
      top: top.value,
      width: width.value,
      height: height.value,
    });
  });

  const { isPanning, isZooming } = useZoomPan(element.el, context, () => context.options.value);
  const unbind = context.bindSurface?.(() => element.el.value, isPanning, isZooming);
  if (unbind)
    onScopeDispose(unbind);

  const surface = definePart(() => {
    const noKeyboard = context.options.value.disableKeyboard === true;
    const isLabelled = toValue(options.labelled) === true;

    return {
      'data-viewport-surface': '',
      'data-panning': context.isPanning.value ? '' : undefined,
      'data-zooming': context.isZooming.value ? '' : undefined,
      'data-measured': context.measured.value ? '' : undefined,
      'data-interactive': context.interactive.value ? '' : undefined,
      role: noKeyboard ? undefined : ('application' as const),
      'aria-label': noKeyboard || isLabelled ? undefined : (context.ariaLabel?.value ?? 'Viewport'),
      tabindex: noKeyboard ? undefined : (context.interactive.value ? 0 : -1),
      style: SURFACE_STYLE,
    };
  }, element.setRef);

  return {
    isPanning,
    isZooming,
    measured: context.measured,
    element: element.el,
    parts: { surface },
  };
}

export interface UseViewportContentOptions {
  context: Pick<ViewportContext, 'viewport' | 'isInteracting'>;
}

export function useViewportContent(options: UseViewportContentOptions) {
  const { context } = options;
  const element = useElement<HTMLElement>();

  const style = computed(() => {
    const vp = context.viewport.value;
    return {
      position: 'absolute' as const,
      inset: '0',
      transformOrigin: '0 0',
      transform: `translate(${vp.x}px, ${vp.y}px) scale(${vp.zoom})`,
      willChange: context.isInteracting.value ? 'transform' : undefined,
    };
  });

  const content = definePart(() => ({
    'data-viewport-content': '',
    style: style.value,
  }), element.setRef);

  return {
    viewport: context.viewport,
    element: element.el,
    parts: { content },
  };
}
