import type { ChangeDetails, KeymapOverrides } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { Dimensions, Rect, Viewport, ViewportChangeReason, XYPosition } from '../../zoom-pan';
import type { CanvasStageApi, CanvasStageContext } from './context';
import { useElementBounding, useElementSize, useKeymap } from '@robonen/vue';
import { computed, onScopeDispose, readonly, shallowRef, toValue, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { definePart, mergeParts, useElement } from '../../../core/parts';
import {
  useViewportContent,
  useViewportRoot,
  useViewportSurface,
} from '../../zoom-pan';

export type CanvasStageAction =
  | 'panUp' | 'panDown' | 'panLeft' | 'panRight'
  | 'panUpLarge' | 'panDownLarge' | 'panLeftLarge' | 'panRightLarge'
  | 'zoomIn' | 'zoomOut' | 'zoomActual' | 'fitView' | 'fitFill' | 'reset';

const DEFAULT_CANVAS_STAGE_KEYMAP: Record<string, CanvasStageAction> = {
  ArrowUp: 'panUp',
  ArrowDown: 'panDown',
  ArrowLeft: 'panLeft',
  ArrowRight: 'panRight',
  'Shift+ArrowUp': 'panUpLarge',
  'Shift+ArrowDown': 'panDownLarge',
  'Shift+ArrowLeft': 'panLeftLarge',
  'Shift+ArrowRight': 'panRightLarge',
  '+': 'zoomIn',
  '=': 'zoomIn',
  '-': 'zoomOut',
  _: 'zoomOut',
  0: 'zoomActual',
  1: 'fitView',
  2: 'fitFill',
  Home: 'reset',
};

const EDITABLE = /^(?:input|textarea|select)$/i;

function isTyping(): boolean {
  const el = globalThis.document?.activeElement as HTMLElement | null | undefined;
  return !!el && (EDITABLE.test(el.tagName) || el.isContentEditable);
}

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

export interface UseCanvasStageOptions {
  /** Controlled viewport (`v-model:viewport`). */
  viewport?: MaybeRefOrGetter<Viewport | undefined>;
  /** Alias controlled viewport (`v-model`). */
  modelValue?: MaybeRefOrGetter<Viewport | undefined>;
  /** Uncontrolled initial viewport. @default { x: 0, y: 0, zoom: 1 } */
  defaultViewport?: MaybeRefOrGetter<Viewport | undefined>;
  /** Minimum zoom level. @default 0.1 */
  minZoom?: MaybeRefOrGetter<number | undefined>;
  /** Maximum zoom level. @default 8 */
  maxZoom?: MaybeRefOrGetter<number | undefined>;
  /** Intrinsic content width in content-space px (auto-measured when omitted). */
  contentWidth?: MaybeRefOrGetter<number | undefined>;
  /** Intrinsic content height in content-space px (auto-measured when omitted). */
  contentHeight?: MaybeRefOrGetter<number | undefined>;
  /** Fractional inset on each side when fitting `0..1`. @default 0.1 */
  fitPadding?: MaybeRefOrGetter<number | undefined>;
  /** Fit content into view once pane + content are measured. @default true */
  fitOnReady?: MaybeRefOrGetter<boolean | undefined>;
  /** Multiplicative zoom factor per keyboard zoom step. @default 1.2 */
  zoomStep?: MaybeRefOrGetter<number | undefined>;
  /** Pixel step for arrow-key panning (`Shift` = ×5). @default 40 */
  panStep?: MaybeRefOrGetter<number | undefined>;
  /** Master interactivity switch (lock). @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Disable keyboard a11y layer (downgrades `role` to `'group'`). @default false */
  disableKeyboardA11y?: MaybeRefOrGetter<boolean | undefined>;
  /** Whether the consumer provided an explicit `aria-label` or `aria-labelledby`. @default false */
  labelled?: MaybeRefOrGetter<boolean | undefined>;
  /** Custom keyboard mapping overriding default stage shortcuts. */
  keymap?: MaybeRefOrGetter<KeymapOverrides<CanvasStageAction> | undefined>;
  /** Register an agent bridge descriptor. @default true */
  agent?: boolean;
  onBeforeChange?: (viewport: Viewport, details: ChangeDetails<ViewportChangeReason>) => void;
  onChange?: (viewport: Viewport, details: ChangeDetails<ViewportChangeReason>) => void;
}

export function useCanvasStage(options: UseCanvasStageOptions = {}) {
  const contentWidth = computed<number | undefined>(() => toValue(options.contentWidth));
  const contentHeight = computed<number | undefined>(() => toValue(options.contentHeight));
  const autoMeasure = computed<boolean>(() =>
    contentWidth.value === undefined || contentHeight.value === undefined);

  const measuredContentSize = shallowRef<Dimensions>({ width: 0, height: 0 });
  function setMeasuredContentSize(size: Dimensions): void {
    measuredContentSize.value = size;
  }

  const contentSize = computed<Dimensions>(() =>
    autoMeasure.value
      ? measuredContentSize.value
      : { width: contentWidth.value!, height: contentHeight.value! });

  const contentExtent = computed<Rect>(() => ({
    x: 0,
    y: 0,
    width: contentSize.value.width,
    height: contentSize.value.height,
  }));

  const fitPadding = computed<number>(() => toValue(options.fitPadding) ?? 0.1);
  const fitOnReady = computed<boolean>(() => toValue(options.fitOnReady) ?? true);
  const zoomStep = computed<number>(() => toValue(options.zoomStep) ?? 1.2);
  const panStep = computed<number>(() => toValue(options.panStep) ?? 40);
  const disabled = computed<boolean>(() => toValue(options.disabled) === true);
  const disableKeyboardA11y = computed<boolean>(() => toValue(options.disableKeyboardA11y) === true);

  const vpRoot = useViewportRoot({
    viewport: options.viewport,
    modelValue: options.modelValue,
    defaultViewport: () => toValue(options.defaultViewport) ?? { x: 0, y: 0, zoom: 1 },
    minZoom: () => toValue(options.minZoom) ?? 0.1,
    maxZoom: () => toValue(options.maxZoom) ?? 8,
    contentExtent,
    fitPadding,
    disabled,
    disableKeyboard: true,
    agent: false,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const paneEl = shallowRef<HTMLElement | null>(null);
  function bindPane(getter: () => HTMLElement | null): () => void {
    const sync = () => {
      paneEl.value = getter();
    };
    const stopWatch = watch(getter, (el) => {
      paneEl.value = el;
    }, { immediate: true });
    sync();
    return () => {
      stopWatch();
      if (paneEl.value === getter())
        paneEl.value = null;
    };
  }

  const { width: paneWidth, height: paneHeight } = useElementBounding(paneEl);
  const measured = shallowRef(false);
  watch([paneWidth, paneHeight, contentSize], () => {
    if (!measured.value && paneWidth.value > 0 && paneHeight.value > 0)
      measured.value = true;
  }, { immediate: true });

  function paneReady(): boolean {
    return paneWidth.value > 0 && paneHeight.value > 0;
  }

  function contentCentre(): XYPosition {
    const ext = contentExtent.value;
    return { x: ext.x + ext.width / 2, y: ext.y + ext.height / 2 };
  }

  function applyCentred(zoom: number, target: XYPosition): void {
    vpRoot.setViewport({
      zoom,
      x: paneWidth.value / 2 - target.x * zoom,
      y: paneHeight.value / 2 - target.y * zoom,
    });
  }

  function fitView(): void {
    if (!paneReady())
      return;
    const ext = contentExtent.value;
    if (ext.width === 0 || ext.height === 0)
      return;
    vpRoot.fit(ext, { padding: fitPadding.value });
  }

  function zoomToActual(): void {
    if (!paneReady())
      return;
    applyCentred(1, contentCentre());
  }

  function fitFill(): void {
    const ext = contentExtent.value;
    if (!paneReady() || ext.width === 0 || ext.height === 0)
      return;
    const zoom = Math.max(paneWidth.value / ext.width, paneHeight.value / ext.height);
    applyCentred(zoom, contentCentre());
  }

  const api: CanvasStageApi = {
    getViewport: () => vpRoot.getViewport(),
    setViewport: vp => vpRoot.setViewport(vp),
    zoomIn: (factor = zoomStep.value) => vpRoot.zoomIn(factor),
    zoomOut: (factor = zoomStep.value) => vpRoot.zoomOut(factor),
    zoomTo: zoom => vpRoot.zoomTo(zoom),
    fitView,
    zoomToActual,
    fitFill,
    center: point => vpRoot.center(point),
    reset: () => vpRoot.reset(),
  };

  let fittedOnce = false;
  watch(
    [measured, contentExtent, fitOnReady],
    ([m, ext, shouldFit]) => {
      if (!fittedOnce && shouldFit && m && ext.width > 0 && ext.height > 0) {
        fittedOnce = true;
        fitView();
      }
    },
    { immediate: true },
  );

  const { resolve: resolveKey } = useKeymap<CanvasStageAction>(
    DEFAULT_CANVAS_STAGE_KEYMAP,
    () => toValue(options.keymap),
  );

  function onRootKeydown(event: KeyboardEvent): void {
    if (disabled.value || disableKeyboardA11y.value || isTyping())
      return;
    const action = resolveKey(event);
    if (!action)
      return;

    const small = panStep.value;
    const large = small * 5;
    const vp = api.getViewport();

    switch (action) {
      case 'panUp':
        api.setViewport({ zoom: vp.zoom, x: vp.x, y: vp.y + small });
        break;
      case 'panDown':
        api.setViewport({ zoom: vp.zoom, x: vp.x, y: vp.y - small });
        break;
      case 'panLeft':
        api.setViewport({ zoom: vp.zoom, x: vp.x + small, y: vp.y });
        break;
      case 'panRight':
        api.setViewport({ zoom: vp.zoom, x: vp.x - small, y: vp.y });
        break;
      case 'panUpLarge':
        api.setViewport({ zoom: vp.zoom, x: vp.x, y: vp.y + large });
        break;
      case 'panDownLarge':
        api.setViewport({ zoom: vp.zoom, x: vp.x, y: vp.y - large });
        break;
      case 'panLeftLarge':
        api.setViewport({ zoom: vp.zoom, x: vp.x + large, y: vp.y });
        break;
      case 'panRightLarge':
        api.setViewport({ zoom: vp.zoom, x: vp.x - large, y: vp.y });
        break;
      case 'zoomIn':
        api.zoomIn();
        break;
      case 'zoomOut':
        api.zoomOut();
        break;
      case 'zoomActual':
        zoomToActual();
        break;
      case 'fitView':
        fitView();
        break;
      case 'fitFill':
        fitFill();
        break;
      case 'reset':
        api.reset();
        break;
    }

    event.preventDefault();
  }

  const focusVisible = shallowRef(false);

  const stagePart = definePart(() => {
    const isLabelled = toValue(options.labelled) === true;

    return {
      role: (disableKeyboardA11y.value ? 'group' : 'application') as 'group' | 'application',
      'aria-label': isLabelled ? undefined : 'Canvas stage',
      'aria-roledescription': 'zoomable canvas',
      'aria-disabled': disabled.value || undefined,
      tabindex: disabled.value ? -1 : 0,
      'data-canvas-stage-root': '',
      'data-focus-visible': focusVisible.value ? '' : undefined,
      onKeydown: onRootKeydown,
      onFocus: (event: FocusEvent) => {
        const el = event.currentTarget as HTMLElement | null;
        focusVisible.value = Boolean(el?.matches?.(':focus-visible'));
      },
      onBlur: () => {
        focusVisible.value = false;
      },
    };
  });

  const root = computed(() => mergeParts(vpRoot.parts.root.value, stagePart.value));

  const context: CanvasStageContext = {
    api,
    viewport: vpRoot.viewport,
    viewportContext: vpRoot.context,
    contentSize,
    contentExtent,
    measured,
    autoMeasure,
    setMeasuredContentSize,
    bindPane,
  };

  if (options.agent !== false) {
    useAgentDescriptor({
      kind: 'canvas-stage',
      element: () => vpRoot.element.value,
      disabled: () => disabled.value,
      state: () => ({
        x: Math.round(vpRoot.viewport.value.x * 100) / 100,
        y: Math.round(vpRoot.viewport.value.y * 100) / 100,
        zoom: Math.round(vpRoot.viewport.value.zoom * 1000) / 1000,
        contentWidth: contentSize.value.width,
        contentHeight: contentSize.value.height,
      }),
      actions: {
        zoomIn: (factor?: number) => {
          if (!disabled.value)
            api.zoomIn(factor !== undefined ? Number(factor) : undefined);
        },
        zoomOut: (factor?: number) => {
          if (!disabled.value)
            api.zoomOut(factor !== undefined ? Number(factor) : undefined);
        },
        zoomTo: (zoom: number) => {
          if (!disabled.value)
            api.zoomTo(Number(zoom));
        },
        zoomToActual: () => {
          if (!disabled.value)
            api.zoomToActual();
        },
        fitView: () => {
          if (!disabled.value)
            api.fitView();
        },
        fitFill: () => {
          if (!disabled.value)
            api.fitFill();
        },
        setViewport: (vp: Viewport) => {
          if (!disabled.value)
            api.setViewport(vp);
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
    viewportContext: vpRoot.context,
    viewport: vpRoot.viewport,
    contentSize,
    contentExtent,
    measured,
    disabled,
    focusVisible: readonly(focusVisible),
    element: vpRoot.element,
    parts: { root },
  };
}

export type UseCanvasStageReturn = ReturnType<typeof useCanvasStage>;

export interface UseCanvasStagePaneOptions {
  stage: Pick<CanvasStageContext, 'viewportContext' | 'bindPane'>;
}

export function useCanvasStagePane(options: UseCanvasStagePaneOptions) {
  const { stage } = options;
  const surfaceApi = useViewportSurface({ context: stage.viewportContext });
  const unbind = stage.bindPane?.(() => surfaceApi.element.value);
  if (unbind)
    onScopeDispose(unbind);

  const paneAttr = definePart(() => ({
    'data-canvas-stage-pane': '',
  }));

  const pane = computed(() => mergeParts(surfaceApi.parts.surface.value, paneAttr.value));

  return {
    element: surfaceApi.element,
    parts: { pane },
  };
}

export interface UseCanvasStageContentOptions {
  stage: Pick<CanvasStageContext, 'viewportContext' | 'autoMeasure' | 'setMeasuredContentSize'>;
}

const CONTENT_BOX_STYLE = Object.freeze({
  position: 'absolute',
  top: '0',
  left: '0',
});

export function useCanvasStageContent(options: UseCanvasStageContentOptions) {
  const { stage } = options;
  const contentApi = useViewportContent({ context: stage.viewportContext });
  const boxElement = useElement<HTMLElement>();

  const { width, height } = useElementSize(boxElement.el);
  watch([width, height], ([w, h]) => {
    if (stage.autoMeasure.value)
      stage.setMeasuredContentSize({ width: w, height: h });
  }, { immediate: true });

  const contentAttr = definePart(() => ({
    'data-canvas-stage-content': '',
  }));

  const content = computed(() => mergeParts(contentApi.parts.content.value, contentAttr.value));
  const contentBox = definePart(() => ({
    'data-canvas-stage-content-box': '',
    style: CONTENT_BOX_STYLE,
  }), boxElement.setRef);

  return {
    element: contentApi.element,
    boxElement: boxElement.el,
    parts: { content, contentBox },
  };
}

export interface UseCanvasStageZoomIndicatorOptions {
  stage: Pick<CanvasStageContext, 'viewport'>;
  format?: MaybeRefOrGetter<((percent: number) => string) | undefined>;
  settleDelay?: MaybeRefOrGetter<number | undefined>;
}

function defaultZoomFormat(percent: number): string {
  return `${percent}%`;
}

export function useCanvasStageZoomIndicator(options: UseCanvasStageZoomIndicatorOptions) {
  const { stage } = options;
  const element = useElement<HTMLElement>();

  const zoom = computed<number>(() => stage.viewport.value.zoom);
  const percent = computed<number>(() => Math.round(zoom.value * 100));
  const announced = shallowRef('');

  let timer: ReturnType<typeof setTimeout> | null = null;
  watch(
    zoom,
    (z) => {
      const p = Math.round(z * 100);
      if (timer !== null)
        clearTimeout(timer);
      const delay = toValue(options.settleDelay) ?? 200;
      timer = setTimeout(() => {
        const fmt = toValue(options.format) ?? defaultZoomFormat;
        announced.value = fmt(p);
        timer = null;
      }, delay);
    },
    { immediate: true },
  );

  onScopeDispose(() => {
    if (timer !== null)
      clearTimeout(timer);
  });

  const indicator = definePart(() => ({
    'data-canvas-stage-zoom-indicator': '',
  }), element.setRef);

  const liveRegion = definePart(() => ({
    'aria-live': 'polite' as const,
    'aria-atomic': 'true' as const,
    style: VISUALLY_HIDDEN_STYLE,
  }));

  return {
    zoom,
    percent,
    announced: readonly(announced),
    element: element.el,
    parts: { indicator, liveRegion },
  };
}
