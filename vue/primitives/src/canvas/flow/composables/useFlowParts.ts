import type { CSSProperties, ComputedRef, MaybeRefOrGetter, Ref, ShallowRef } from 'vue';
import type { Part } from '../../../core/parts';
import type { FlowContext, FlowNodeContext, HandleRegistration } from './context';
import type { PathResult } from './edge-paths';
import type {
  ConnectionState,
  Dimensions,
  EdgeMarker,
  EdgeMarkerType,
  FlowBackgroundVariant,
  FlowEdge,
  FlowEdgeSlotProps,
  FlowNodeSlotProps,
  FlowPanelPosition,
  HandleType,
  InternalNode,
  Position,
  Rect,
  XYPosition,
} from './types';
import type { MarqueeRect } from './useMarquee';
import { clamp } from '@robonen/stdlib';
import { useElementBounding, useEventListener, useResizeObserver } from '@robonen/vue';
import { computed, nextTick, onBeforeUnmount, onMounted, onScopeDispose, toValue, watch, watchEffect } from 'vue';
import { definePart, useElement } from '../../../core/parts';
import { provideFlowNodeContext, useFlowContext, useFlowNodeContext } from './context';
import { capturePointer, releasePointer } from './dom';
import { getBezierPath, getMarkerId, getSmoothStepPath, getStepPath, getStraightPath } from './edge-paths';
import { useConnection } from './useConnection';
import { useFlow } from './useFlow';
import { useKeyboard } from './useKeyboard';
import { useMarquee } from './useMarquee';
import { useNodeDrag } from './useNodeDrag';
import { usePanZoom } from './usePanZoom';
import { useViewportApi } from './useViewportApi';
import {
  findHandle,
  getAbsoluteHandlePoint,
  getDefaultEndpoint,
  getHandleBoundsFromDom,
  getNodesBounds,
  visibleFlowRect,
} from './utils';

const VISUALLY_HIDDEN_STYLE: CSSProperties = {
  position: 'absolute',
  border: '0',
  width: '1px',
  height: '1px',
  padding: '0',
  margin: '-1px',
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  whiteSpace: 'nowrap',
  wordWrap: 'normal',
};

// ── FlowPane ─────────────────────────────────────────────────────────────────

export interface UseFlowPaneOptions {
  context?: FlowContext;
  panOnDrag?: MaybeRefOrGetter<boolean | undefined>;
  panOnScroll?: MaybeRefOrGetter<boolean | undefined>;
  zoomOnScroll?: MaybeRefOrGetter<boolean | undefined>;
  zoomOnPinch?: MaybeRefOrGetter<boolean | undefined>;
  zoomOnDoubleClick?: MaybeRefOrGetter<boolean | undefined>;
  labelled?: MaybeRefOrGetter<boolean | undefined>;
  ariaLabel?: MaybeRefOrGetter<string | undefined>;
}

export interface UseFlowPaneReturn {
  element: ShallowRef<HTMLElement | null>;
  isPanning: Readonly<Ref<boolean>>;
  marquee: Readonly<Ref<MarqueeRect | null>>;
  parts: {
    pane: Part;
    marquee: Part;
    status: Part;
  };
}

export function useFlowPane(options: UseFlowPaneOptions = {}): UseFlowPaneReturn {
  const ctx = options.context ?? useFlowContext();
  const { el, setRef } = useElement<HTMLElement>();

  const { left, top, width, height } = useElementBounding(el, { updateTiming: 'next-frame' });
  watchEffect(() => {
    ctx.setPaneRect({ left: left.value, top: top.value, width: width.value, height: height.value });
  });

  const { isPanning } = usePanZoom(el, ctx, {
    panOnDrag: () => toValue(options.panOnDrag) ?? true,
    panOnScroll: () => toValue(options.panOnScroll) ?? false,
    zoomOnScroll: () => toValue(options.zoomOnScroll) ?? true,
    zoomOnPinch: () => toValue(options.zoomOnPinch) ?? true,
    zoomOnDoubleClick: () => toValue(options.zoomOnDoubleClick) ?? true,
  });

  useConnection(ctx);
  const { rect: marquee } = useMarquee(el, ctx);
  useKeyboard(el, ctx, useViewportApi(ctx));

  useEventListener(el, 'click', (event: MouseEvent) => {
    const target = event.target as Element | null;
    if (target && !target.closest('[data-flow-node],[data-flow-edge]')) {
      ctx.clearSelection();
      ctx.emitPaneClick(event as PointerEvent);
    }
  });

  const pane = definePart(() => {
    const kbdOff = ctx.disableKeyboardA11y.value;
    const labelled = Boolean(toValue(options.labelled));
    const explicitLabel = toValue(options.ariaLabel);
    return {
      'data-flow-pane': '',
      'data-panning': isPanning.value ? '' : undefined,
      'data-interactive': ctx.interactive.value ? '' : undefined,
      role: kbdOff ? undefined : 'application',
      tabindex: kbdOff ? undefined : 0,
      'aria-label': kbdOff ? undefined : (explicitLabel ?? (labelled ? undefined : 'Flow canvas')),
      style: {
        position: 'relative',
        overflow: 'hidden',
        touchAction: 'none',
        width: '100%',
        height: '100%',
      },
    };
  }, setRef);

  const marqueePart = definePart(() => {
    const m = marquee.value;
    return {
      'data-flow-selection-rect': '',
      style: m
        ? {
            position: 'absolute',
            top: '0',
            left: '0',
            transform: `translate(${m.x}px, ${m.y}px)`,
            width: `${m.width}px`,
            height: `${m.height}px`,
            pointerEvents: 'none',
          }
        : { display: 'none' },
    };
  });

  const status = definePart(() => ({
    'data-flow-status': '',
    'aria-live': 'polite',
    'aria-atomic': 'true',
    style: VISUALLY_HIDDEN_STYLE,
  }));

  return {
    element: el,
    isPanning,
    marquee,
    parts: { pane, marquee: marqueePart, status },
  };
}

// ── FlowViewport ─────────────────────────────────────────────────────────────

export interface UseFlowViewportReturn {
  element: ShallowRef<HTMLElement | null>;
  transform: ComputedRef<string>;
  isInteracting: Readonly<Ref<boolean>>;
  parts: {
    viewport: Part;
  };
}

export function useFlowViewport(context?: FlowContext): UseFlowViewportReturn {
  const ctx = context ?? useFlowContext();
  const { el, setRef } = useElement<HTMLElement>();

  const transform = computed(() => {
    const vp = ctx.viewport.value;
    return `translate(${vp.x}px, ${vp.y}px) scale(${vp.zoom})`;
  });

  const viewport = definePart(() => ({
    'data-flow-viewport': '',
    style: {
      position: 'absolute',
      top: '0',
      left: '0',
      width: '100%',
      height: '100%',
      zIndex: 1,
      transformOrigin: '0 0',
      transform: transform.value,
      // Load-bearing perf invariant: gate `will-change` ONLY while interacting.
      willChange: ctx.isInteracting.value ? 'transform' : undefined,
    },
  }), setRef);

  return {
    element: el,
    transform,
    isInteracting: ctx.isInteracting,
    parts: { viewport },
  };
}

// ── FlowNodeItem ─────────────────────────────────────────────────────────────

export interface UseFlowNodeItemOptions {
  context?: FlowContext;
  id: MaybeRefOrGetter<string>;
}

export interface UseFlowNodeItemReturn {
  element: ShallowRef<HTMLElement | null>;
  context: FlowNodeContext;
  node: ComputedRef<InternalNode | undefined>;
  selected: ComputedRef<boolean>;
  dragging: ComputedRef<boolean>;
  connectable: ComputedRef<boolean>;
  selectable: ComputedRef<boolean>;
  resolvedType: ComputedRef<string>;
  slotProps: ComputedRef<FlowNodeSlotProps>;
  parts: {
    node: Part;
  };
}

export function useFlowNodeItem(options: UseFlowNodeItemOptions): UseFlowNodeItemReturn {
  const ctx = options.context ?? useFlowContext();
  const { el, setRef } = useElement<HTMLElement>();

  const id = computed(() => toValue(options.id));
  const node = computed(() => ctx.nodeLookup.value.get(id.value));
  const selected = computed(() => ctx.selection.value.nodes.has(id.value));
  const dragging = computed(() => node.value?.dragging ?? false);
  const positionAbsolute = computed<XYPosition>(() => node.value?.positionAbsolute ?? { x: 0, y: 0 });
  const measured = computed<Dimensions>(() => node.value?.measured ?? { width: 0, height: 0 });
  const connectable = computed(() => ctx.nodesConnectable.value && node.value?.connectable !== false);
  const selectable = computed(() => ctx.elementsSelectable.value && node.value?.selectable !== false);

  const transform = computed(() => `translate(${positionAbsolute.value.x}px, ${positionAbsolute.value.y}px)`);
  const zIndex = computed(() => {
    if (node.value?.zIndex !== undefined)
      return node.value.zIndex;
    if (dragging.value)
      return 1000;
    if (selected.value && ctx.elevateNodesOnSelect.value)
      return 1000;
    return 0;
  });

  const resolvedType = computed(() => node.value?.type ?? 'default');

  const slotProps = computed<FlowNodeSlotProps>(() => ({
    id: id.value,
    type: resolvedType.value,
    data: node.value?.data,
    selected: selected.value,
    dragging: dragging.value,
    connectable: connectable.value,
    positionAbsolute: positionAbsolute.value,
    width: measured.value.width,
    height: measured.value.height,
    sourcePosition: node.value?.sourcePosition,
    targetPosition: node.value?.targetPosition,
  }));

  function measure(): void {
    const nodeEl = el.value;
    if (!nodeEl)
      return;
    const rect = nodeEl.getBoundingClientRect();
    const zoom = ctx.viewport.value.zoom || 1;
    ctx.setNodeMeasured(
      id.value,
      { width: rect.width / zoom, height: rect.height / zoom },
      getHandleBoundsFromDom(nodeEl, zoom),
    );
  }

  useResizeObserver(el, () => measure());
  watch(el, (nodeEl) => {
    if (nodeEl)
      nextTick(measure);
  }, { immediate: true });

  useNodeDrag(el, ctx, () => id.value);

  function onPointerdown(event: PointerEvent): void {
    if (event.button !== 0 || !selectable.value)
      return;
    const additive = event.shiftKey || event.metaKey || event.ctrlKey;
    if (!selected.value || additive)
      ctx.selectNode(id.value, additive);
  }

  const handleIds = new Set<string>();
  function registerHandle(reg: HandleRegistration): void {
    handleIds.add(`${reg.type}:${reg.id ?? ''}`);
    nextTick(measure);
  }
  function unregisterHandle(handleId: string | null, type: HandleType): void {
    handleIds.delete(`${type}:${handleId ?? ''}`);
    nextTick(measure);
  }

  const nodeContext: FlowNodeContext = {
    get nodeId() {
      return id.value;
    },
    node,
    positionAbsolute,
    measured,
    selected,
    dragging,
    connectable,
    nodeRef: el,
    registerHandle,
    unregisterHandle,
  };
  provideFlowNodeContext(nodeContext);

  const nodePart = definePart(() => {
    const n = node.value;
    const kbdOff = ctx.disableKeyboardA11y.value;
    const dataLabel = typeof (n?.data as { label?: unknown } | undefined)?.label === 'string'
      ? (n?.data as { label: string }).label
      : undefined;
    return {
      'data-flow-node': '',
      'data-id': id.value,
      'data-selected': selected.value ? '' : undefined,
      'data-dragging': dragging.value ? '' : undefined,
      'data-selectable': selectable.value ? '' : undefined,
      'data-connectable': connectable.value ? '' : undefined,
      'data-type': resolvedType.value,
      role: kbdOff ? undefined : 'group',
      tabindex: kbdOff ? undefined : 0,
      'aria-label': n?.ariaLabel ?? (kbdOff ? undefined : (dataLabel ?? `Node ${id.value}`)),
      style: {
        position: 'absolute',
        top: '0',
        left: '0',
        transform: transform.value,
        zIndex: zIndex.value,
        width: n?.width ? `${n.width}px` : undefined,
        height: n?.height ? `${n.height}px` : undefined,
        // Load-bearing perf invariant: gate `will-change` ONLY while dragging.
        willChange: dragging.value ? 'transform' : undefined,
        pointerEvents: ctx.interactive.value ? undefined : 'none',
      },
      onPointerdown,
    };
  }, setRef);

  return {
    element: el,
    context: nodeContext,
    node,
    selected,
    dragging,
    connectable,
    selectable,
    resolvedType,
    slotProps,
    parts: { node: nodePart },
  };
}

// ── FlowEdgeRenderer ─────────────────────────────────────────────────────────

export interface UseFlowEdgeRendererReturn {
  element: ShallowRef<SVGSVGElement | null>;
  markers: ComputedRef<Array<{ id: string; marker: EdgeMarker }>>;
  visibleEdgeIds: ComputedRef<string[]>;
  parts: {
    svg: Part;
  };
}

const EDGE_SVG_STYLE: CSSProperties = {
  position: 'absolute',
  top: '0',
  left: '0',
  width: '100%',
  height: '100%',
  overflow: 'visible',
  pointerEvents: 'none',
};

export function useFlowEdgeRenderer(context?: FlowContext): UseFlowEdgeRendererReturn {
  const ctx = context ?? useFlowContext();
  const { el, setRef } = useElement<SVGSVGElement>();

  const markers = computed(() => {
    const map = new Map<string, EdgeMarker>();
    for (const edge of ctx.edgeLookup.value.values()) {
      for (const marker of [edge.markerStart, edge.markerEnd]) {
        if (marker && typeof marker === 'object') {
          const mid = getMarkerId(marker, ctx.flowId);
          if (!map.has(mid))
            map.set(mid, marker);
        }
      }
    }
    return [...map.entries()].map(([id, marker]) => ({ id, marker }));
  });

  const svg = definePart(() => ({
    'data-flow-edges': '',
    style: EDGE_SVG_STYLE,
  }), setRef);

  return {
    element: el,
    markers,
    visibleEdgeIds: ctx.visibleEdgeIds,
    parts: { svg },
  };
}

// ── FlowEdgeItem ─────────────────────────────────────────────────────────────

export interface UseFlowEdgeItemOptions {
  context?: FlowContext;
  id: MaybeRefOrGetter<string>;
}

export interface UseFlowEdgeItemReturn {
  element: ShallowRef<SVGGElement | null>;
  edge: ComputedRef<FlowEdge | undefined>;
  hasEndpoints: ComputedRef<boolean>;
  selected: ComputedRef<boolean>;
  resolvedType: ComputedRef<string>;
  path: ComputedRef<PathResult>;
  slotProps: ComputedRef<FlowEdgeSlotProps>;
  markerStartRef: ComputedRef<string | undefined>;
  markerEndRef: ComputedRef<string | undefined>;
  parts: {
    group: Part;
    visiblePath: Part;
    interactionPath: Part;
    label: Part;
  };
}

const VISIBLE_PATH_STYLE: CSSProperties = { pointerEvents: 'none' };
const INTERACTION_STROKE: CSSProperties = { pointerEvents: 'stroke', cursor: 'pointer' };
const INTERACTION_NONE: CSSProperties = { pointerEvents: 'none', cursor: 'pointer' };
const EDGE_LABEL_STYLE: CSSProperties = { pointerEvents: 'none', fontSize: '12px' };

export function useFlowEdgeItem(options: UseFlowEdgeItemOptions): UseFlowEdgeItemReturn {
  const ctx = options.context ?? useFlowContext();
  const { el, setRef } = useElement<SVGGElement>();

  const id = computed(() => toValue(options.id));
  const edge = computed(() => ctx.edgeLookup.value.get(id.value));
  const sourceNode = computed(() => (edge.value ? ctx.nodeLookup.value.get(edge.value.source) : undefined));
  const targetNode = computed(() => (edge.value ? ctx.nodeLookup.value.get(edge.value.target) : undefined));
  const selected = computed(() => ctx.selection.value.edges.has(id.value));
  const resolvedType = computed(() => edge.value?.type ?? ctx.defaultEdgeType.value ?? 'default');

  const endpoints = computed(() => {
    const e = edge.value;
    const s = sourceNode.value;
    const t = targetNode.value;
    if (!e || !s || !t)
      return null;

    const sHandle = findHandle(s, 'source', e.sourceHandle);
    const tHandle = findHandle(t, 'target', e.targetHandle);
    const sPos = sHandle?.position ?? s.sourcePosition ?? 'bottom';
    const tPos = tHandle?.position ?? t.targetPosition ?? 'top';
    const sp = sHandle ? getAbsoluteHandlePoint(s.positionAbsolute, sHandle) : getDefaultEndpoint(s, sPos);
    const tp = tHandle ? getAbsoluteHandlePoint(t.positionAbsolute, tHandle) : getDefaultEndpoint(t, tPos);
    return { sp, tp, sPos, tPos };
  });

  const hasEndpoints = computed(() => endpoints.value !== null);

  const path = computed<PathResult>(() => {
    const ep = endpoints.value;
    if (!ep)
      return ['', 0, 0, 0, 0];
    const params = {
      sourceX: ep.sp.x,
      sourceY: ep.sp.y,
      sourcePosition: ep.sPos,
      targetX: ep.tp.x,
      targetY: ep.tp.y,
      targetPosition: ep.tPos,
    };
    switch (resolvedType.value) {
      case 'straight': return getStraightPath(params);
      case 'step': return getStepPath(params);
      case 'smoothstep': return getSmoothStepPath(params);
      default: return getBezierPath(params);
    }
  });

  function resolveMarkerRef(marker: EdgeMarkerType | undefined): string | undefined {
    if (!marker)
      return undefined;
    if (typeof marker === 'string')
      return marker.startsWith('url(') ? marker : `url(#${marker})`;
    return `url(#${getMarkerId(marker, ctx.flowId)})`;
  }

  const markerStartRef = computed(() => resolveMarkerRef(edge.value?.markerStart));
  const markerEndRef = computed(() => resolveMarkerRef(edge.value?.markerEnd));

  const slotProps = computed<FlowEdgeSlotProps>(() => {
    const ep = endpoints.value;
    const e = edge.value;
    const [d, labelX, labelY] = path.value;
    return {
      id: id.value,
      source: e?.source,
      target: e?.target,
      sourceX: ep?.sp.x ?? 0,
      sourceY: ep?.sp.y ?? 0,
      targetX: ep?.tp.x ?? 0,
      targetY: ep?.tp.y ?? 0,
      sourcePosition: ep?.sPos,
      targetPosition: ep?.tPos,
      selected: selected.value,
      animated: e?.animated ?? false,
      data: e?.data,
      label: e?.label,
      markerStart: e?.markerStart,
      markerEnd: e?.markerEnd,
      markerStartUrl: markerStartRef.value,
      markerEndUrl: markerEndRef.value,
      path: d,
      labelX,
      labelY,
      getBezierPath,
      getSmoothStepPath,
      getStraightPath,
      getStepPath,
    };
  });

  function onPointerdown(event: PointerEvent): void {
    if (event.button !== 0 || edge.value?.selectable === false || !ctx.elementsSelectable.value)
      return;
    event.stopPropagation();
    ctx.selectEdge(id.value, event.shiftKey || event.metaKey || event.ctrlKey);
    ctx.emitEdgeClick(id.value, event);
  }

  const group = definePart(() => ({
    'data-flow-edge': '',
    'data-id': id.value,
    'data-type': resolvedType.value,
    'data-selected': selected.value ? '' : undefined,
    'data-animated': edge.value?.animated ? '' : undefined,
  }), setRef);

  const visiblePath = definePart(() => ({
    d: path.value[0],
    'data-flow-edge-path': '',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': 1,
    'marker-start': markerStartRef.value,
    'marker-end': markerEndRef.value,
    style: VISIBLE_PATH_STYLE,
  }));

  const interactionPath = definePart(() => ({
    d: path.value[0],
    fill: 'none',
    stroke: 'transparent',
    'stroke-width': 20,
    style: edge.value?.selectable === false ? INTERACTION_NONE : INTERACTION_STROKE,
    onPointerdown,
  }));

  const label = definePart(() => ({
    'data-flow-edge-label': '',
    x: path.value[1],
    y: path.value[2],
    'text-anchor': 'middle',
    'dominant-baseline': 'middle',
    fill: 'currentColor',
    stroke: 'var(--flow-edge-label-halo, white)',
    'stroke-width': '3',
    'paint-order': 'stroke',
    style: EDGE_LABEL_STYLE,
  }));

  return {
    element: el,
    edge,
    hasEndpoints,
    selected,
    resolvedType,
    path,
    slotProps,
    markerStartRef,
    markerEndRef,
    parts: { group, visiblePath, interactionPath, label },
  };
}

// ── FlowConnectionLine ───────────────────────────────────────────────────────

export interface UseFlowConnectionLineReturn {
  element: ShallowRef<SVGGElement | null>;
  connection: ComputedRef<ConnectionState>;
  path: ComputedRef<string | null>;
  parts: {
    group: Part;
    path: Part;
  };
}

export function useFlowConnectionLine(context?: FlowContext): UseFlowConnectionLineReturn {
  const ctx = context ?? useFlowContext();
  const { el, setRef } = useElement<SVGGElement>();

  const connection = computed(() => ctx.connection.value);

  const path = computed<string | null>(() => {
    const c = connection.value;
    if (!c.inProgress || !c.fromPosition || !c.toPosition)
      return null;
    const [d] = getBezierPath({
      sourceX: c.fromPosition.x,
      sourceY: c.fromPosition.y,
      sourcePosition: c.fromHandle?.position ?? 'bottom',
      targetX: c.toPosition.x,
      targetY: c.toPosition.y,
      targetPosition: 'top',
    });
    return d;
  });

  const group = definePart(() => ({
    'data-flow-connection-line': '',
    'data-valid': connection.value.isValid === true ? '' : undefined,
    'data-invalid': connection.value.isValid === false ? '' : undefined,
  }), setRef);

  const pathPart = definePart(() => ({
    d: path.value ?? '',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': 1,
    style: VISIBLE_PATH_STYLE,
  }));

  return {
    element: el,
    connection,
    path,
    parts: { group, path: pathPart },
  };
}

// ── FlowHandle ───────────────────────────────────────────────────────────────

const HANDLE_BASE: CSSProperties = {
  position: 'absolute',
  transform: 'translate(-50%, -50%)',
  pointerEvents: 'all',
};

const HANDLE_POSITIONS: Record<Position, CSSProperties> = {
  top: { ...HANDLE_BASE, top: '0', left: '50%' },
  bottom: { ...HANDLE_BASE, top: '100%', left: '50%' },
  left: { ...HANDLE_BASE, top: '50%', left: '0' },
  right: { ...HANDLE_BASE, top: '50%', left: '100%' },
};

export interface UseFlowHandleOptions {
  context?: FlowContext;
  nodeContext?: FlowNodeContext;
  type: MaybeRefOrGetter<HandleType>;
  position: MaybeRefOrGetter<Position>;
  id?: MaybeRefOrGetter<string | null | undefined>;
  isConnectable?: MaybeRefOrGetter<boolean | undefined>;
}

export interface UseFlowHandleReturn {
  element: ShallowRef<HTMLElement | null>;
  connectable: ComputedRef<boolean>;
  parts: {
    handle: Part;
  };
}

export function useFlowHandle(options: UseFlowHandleOptions): UseFlowHandleReturn {
  const ctx = options.context ?? useFlowContext();
  const nodeCtx = options.nodeContext ?? useFlowNodeContext();
  const { el, setRef } = useElement<HTMLElement>();

  const handleId = computed(() => toValue(options.id) ?? null);
  const handleType = computed(() => toValue(options.type));
  const handlePos = computed(() => toValue(options.position));
  const connectable = computed(() =>
    (toValue(options.isConnectable) ?? nodeCtx.connectable.value) && ctx.nodesConnectable.value);

  onMounted(() => {
    const node = el.value;
    if (node) {
      nodeCtx.registerHandle({
        id: handleId.value,
        type: handleType.value,
        position: handlePos.value,
        element: node,
      });
    }
  });

  onBeforeUnmount(() => {
    nodeCtx.unregisterHandle(handleId.value, handleType.value);
  });

  function onPointerdown(event: PointerEvent): void {
    if (event.button !== 0 || !connectable.value || !ctx.interactive.value)
      return;
    event.stopPropagation();
    const node = el.value;
    if (!node)
      return;
    ctx.startConnection(
      { id: handleId.value, type: handleType.value, position: handlePos.value, element: node },
      nodeCtx.nodeId,
    );
  }

  const handle = definePart(() => ({
    'data-flow-handle': '',
    'data-handleid': handleId.value ?? '',
    'data-handletype': handleType.value,
    'data-handlepos': handlePos.value,
    'data-connectable': connectable.value ? '' : undefined,
    style: HANDLE_POSITIONS[handlePos.value],
    onPointerdown,
  }), setRef);

  return {
    element: el,
    connectable,
    parts: { handle },
  };
}

// ── FlowBackground ───────────────────────────────────────────────────────────

export interface UseFlowBackgroundOptions {
  context?: FlowContext;
  variant?: MaybeRefOrGetter<FlowBackgroundVariant | undefined>;
  gap?: MaybeRefOrGetter<number | [number, number] | undefined>;
  size?: MaybeRefOrGetter<number | undefined>;
  color?: MaybeRefOrGetter<string | undefined>;
}

export interface UseFlowBackgroundReturn {
  element: ShallowRef<SVGSVGElement | null>;
  variant: ComputedRef<FlowBackgroundVariant>;
  patternId: ComputedRef<string>;
  scaled: ComputedRef<{ w: number; h: number; x: number; y: number; s: number }>;
  linePath: ComputedRef<string>;
  parts: {
    svg: Part;
  };
}

export function useFlowBackground(options: UseFlowBackgroundOptions = {}): UseFlowBackgroundReturn {
  const ctx = options.context ?? useFlowContext();
  const { el, setRef } = useElement<SVGSVGElement>();

  const variant = computed<FlowBackgroundVariant>(() => toValue(options.variant) ?? 'dots');
  const patternId = computed(() => `${ctx.flowId}__bg`);
  const gapXY = computed<[number, number]>(() => {
    const g = toValue(options.gap) ?? 20;
    return Array.isArray(g) ? g : [g, g];
  });

  const scaled = computed(() => {
    const vp = ctx.viewport.value;
    const size = toValue(options.size) ?? 1;
    const w = gapXY.value[0] * vp.zoom;
    const h = gapXY.value[1] * vp.zoom;
    return {
      w,
      h,
      x: vp.x % w,
      y: vp.y % h,
      s: size * vp.zoom,
    };
  });

  const linePath = computed(() => {
    const { w, h } = scaled.value;
    return variant.value === 'cross'
      ? `M ${w / 2} ${h / 2 - 3} V ${h / 2 + 3} M ${w / 2 - 3} ${h / 2} H ${w / 2 + 3}`
      : `M ${w} 0 H 0 V ${h}`;
  });

  const svg = definePart(() => ({
    'data-flow-background': '',
    'data-variant': variant.value,
    'aria-hidden': 'true',
    style: {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
      zIndex: 0,
      color: toValue(options.color) ?? 'currentColor',
    },
  }), setRef);

  return {
    element: el,
    variant,
    patternId,
    scaled,
    linePath,
    parts: { svg },
  };
}

// ── FlowPanel ────────────────────────────────────────────────────────────────

function buildPanelStyle(position: FlowPanelPosition): CSSProperties {
  const [v, h] = position.split('-') as ['top' | 'bottom', 'left' | 'center' | 'right'];
  const s: CSSProperties = { position: 'absolute', pointerEvents: 'all', zIndex: 2 };
  s[v] = '0';
  if (h === 'center') {
    s.left = '50%';
    s.transform = 'translateX(-50%)';
  }
  else {
    s[h] = '0';
  }
  return s;
}

function stopPanelEvent(event: Event): void {
  event.stopPropagation();
}

export interface UseFlowPanelOptions {
  position?: MaybeRefOrGetter<FlowPanelPosition | undefined>;
}

export interface UseFlowPanelReturn {
  element: ShallowRef<HTMLElement | null>;
  parts: {
    panel: Part;
  };
}

export function useFlowPanel(options: UseFlowPanelOptions = {}): UseFlowPanelReturn {
  const { el, setRef } = useElement<HTMLElement>();

  const panel = definePart(() => {
    const pos = toValue(options.position) ?? 'top-left';
    return {
      'data-flow-panel': '',
      'data-position': pos,
      style: buildPanelStyle(pos),
      onPointerdown: stopPanelEvent,
      onWheel: stopPanelEvent,
    };
  }, setRef);

  return {
    element: el,
    parts: { panel },
  };
}

// ── FlowControls ─────────────────────────────────────────────────────────────

export interface UseFlowControlsOptions {
  context?: FlowContext;
  position?: MaybeRefOrGetter<FlowPanelPosition | undefined>;
  ariaLabel?: MaybeRefOrGetter<string | undefined>;
}

export interface UseFlowControlsReturn {
  element: ShallowRef<HTMLElement | null>;
  zoomIn: () => void;
  zoomOut: () => void;
  fitView: () => void;
  parts: {
    root: Part;
    zoomInButton: Part;
    zoomOutButton: Part;
    fitViewButton: Part;
  };
}

export function useFlowControls(options: UseFlowControlsOptions = {}): UseFlowControlsReturn {
  const api = useFlow(options.context);
  const { el, setRef } = useElement<HTMLElement>();

  const root = definePart(() => {
    const pos = toValue(options.position) ?? 'bottom-left';
    return {
      'data-flow-panel': '',
      'data-flow-controls': '',
      'data-position': pos,
      role: 'group',
      'aria-label': toValue(options.ariaLabel) ?? 'Flow controls',
      style: buildPanelStyle(pos),
      onPointerdown: stopPanelEvent,
      onWheel: stopPanelEvent,
    };
  }, setRef);

  const zoomInButton = definePart(() => ({
    type: 'button',
    'data-flow-control': 'zoom-in',
    'aria-label': 'Zoom in',
    onClick: () => api.zoomIn(),
  }));

  const zoomOutButton = definePart(() => ({
    type: 'button',
    'data-flow-control': 'zoom-out',
    'aria-label': 'Zoom out',
    onClick: () => api.zoomOut(),
  }));

  const fitViewButton = definePart(() => ({
    type: 'button',
    'data-flow-control': 'fit-view',
    'aria-label': 'Fit view',
    onClick: () => api.fitView(),
  }));

  return {
    element: el,
    zoomIn: () => api.zoomIn(),
    zoomOut: () => api.zoomOut(),
    fitView: () => api.fitView(),
    parts: { root, zoomInButton, zoomOutButton, fitViewButton },
  };
}

// ── FlowMiniMap ──────────────────────────────────────────────────────────────

export interface UseFlowMiniMapOptions {
  context?: FlowContext;
  position?: MaybeRefOrGetter<FlowPanelPosition | undefined>;
  width?: MaybeRefOrGetter<number | undefined>;
  height?: MaybeRefOrGetter<number | undefined>;
  pannable?: MaybeRefOrGetter<boolean | undefined>;
  ariaLabel?: MaybeRefOrGetter<string | undefined>;
}

export interface MiniMapNodeItem {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  selected: boolean;
}

export interface UseFlowMiniMapReturn {
  element: ShallowRef<HTMLElement | null>;
  svgElement: ShallowRef<SVGSVGElement | null>;
  nodes: ComputedRef<MiniMapNodeItem[]>;
  viewRect: ComputedRef<Rect>;
  viewBox: ComputedRef<string>;
  maskStroke: ComputedRef<number>;
  parts: {
    root: Part;
    svg: Part;
    mask: Part;
  };
}

export function useFlowMiniMap(options: UseFlowMiniMapOptions = {}): UseFlowMiniMapReturn {
  const ctx = options.context ?? useFlowContext();
  const { el: rootEl, setRef: setRootRef } = useElement<HTMLElement>();
  const { el: svgEl, setRef: setSvgRef } = useElement<SVGSVGElement>();

  const visibleNodes = computed(() => [...ctx.nodeLookup.value.values()].filter(n => !n.hidden));
  const nodes = computed<MiniMapNodeItem[]>(() => {
    const sel = ctx.selection.value.nodes;
    return visibleNodes.value.map(n => ({
      id: n.id,
      x: n.positionAbsolute.x,
      y: n.positionAbsolute.y,
      width: n.measured.width,
      height: n.measured.height,
      selected: sel.has(n.id),
    }));
  });

  const viewRect = computed(() => visibleFlowRect(ctx.viewport.value, ctx.paneRect.value, 0));

  const bounds = computed(() => {
    const b = getNodesBounds(visibleNodes.value);
    const v = viewRect.value;
    const x1 = Math.min(b.x, v.x);
    const y1 = Math.min(b.y, v.y);
    const x2 = Math.max(b.x + b.width, v.x + v.width);
    const y2 = Math.max(b.y + b.height, v.y + v.height);
    const w = x2 - x1 || 1;
    const h = y2 - y1 || 1;
    const pad = Math.max(w, h) * 0.1;
    return { x: x1 - pad, y: y1 - pad, width: w + 2 * pad, height: h + 2 * pad };
  });

  const viewBox = computed(() => `${bounds.value.x} ${bounds.value.y} ${bounds.value.width} ${bounds.value.height}`);
  const maskStroke = computed(() => (bounds.value.width / (toValue(options.width) ?? 200)) * 1.5);

  function onSvgPointerdown(event: PointerEvent): void {
    if (!(toValue(options.pannable) ?? true))
      return;
    const svg = svgEl.value;
    if (!svg)
      return;
    const r = svg.getBoundingClientRect();
    if (r.width === 0 || r.height === 0)
      return;
    const fx = bounds.value.x + ((event.clientX - r.left) / r.width) * bounds.value.width;
    const fy = bounds.value.y + ((event.clientY - r.top) / r.height) * bounds.value.height;
    const vp = ctx.viewport.value;
    const pane = ctx.paneRect.value;
    ctx.viewport.value = { zoom: vp.zoom, x: pane.width / 2 - fx * vp.zoom, y: pane.height / 2 - fy * vp.zoom };
  }

  const root = definePart(() => {
    const pos = toValue(options.position) ?? 'bottom-right';
    return {
      'data-flow-panel': '',
      'data-position': pos,
      style: buildPanelStyle(pos),
      onPointerdown: stopPanelEvent,
      onWheel: stopPanelEvent,
    };
  }, setRootRef);

  const svg = definePart(() => {
    const pannable = toValue(options.pannable) ?? true;
    return {
      'data-flow-minimap': '',
      role: 'img',
      'aria-label': toValue(options.ariaLabel) ?? 'Mini map',
      width: toValue(options.width) ?? 200,
      height: toValue(options.height) ?? 150,
      viewBox: viewBox.value,
      preserveAspectRatio: 'xMidYMid meet',
      style: { cursor: pannable ? 'pointer' : undefined },
      onPointerdown: onSvgPointerdown,
    };
  }, setSvgRef);

  const mask = definePart(() => ({
    'data-flow-minimap-mask': '',
    x: viewRect.value.x,
    y: viewRect.value.y,
    width: viewRect.value.width,
    height: viewRect.value.height,
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': maskStroke.value,
  }));

  return {
    element: rootEl,
    svgElement: svgEl,
    nodes,
    viewRect,
    viewBox,
    maskStroke,
    parts: { root, svg, mask },
  };
}

// ── FlowNodeResizer ──────────────────────────────────────────────────────────

export interface ResizeControlDescriptor {
  position: string;
  cursor: string;
  style: CSSProperties;
}

export const RESIZE_CONTROLS: readonly ResizeControlDescriptor[] = [
  { position: 'top-left', cursor: 'nwse-resize', style: { position: 'absolute', transform: 'translate(-50%, -50%)', cursor: 'nwse-resize', touchAction: 'none', top: '0', left: '0' } },
  { position: 'top', cursor: 'ns-resize', style: { position: 'absolute', transform: 'translate(-50%, -50%)', cursor: 'ns-resize', touchAction: 'none', top: '0', left: '50%' } },
  { position: 'top-right', cursor: 'nesw-resize', style: { position: 'absolute', transform: 'translate(-50%, -50%)', cursor: 'nesw-resize', touchAction: 'none', top: '0', left: '100%' } },
  { position: 'right', cursor: 'ew-resize', style: { position: 'absolute', transform: 'translate(-50%, -50%)', cursor: 'ew-resize', touchAction: 'none', top: '50%', left: '100%' } },
  { position: 'bottom-right', cursor: 'nwse-resize', style: { position: 'absolute', transform: 'translate(-50%, -50%)', cursor: 'nwse-resize', touchAction: 'none', top: '100%', left: '100%' } },
  { position: 'bottom', cursor: 'ns-resize', style: { position: 'absolute', transform: 'translate(-50%, -50%)', cursor: 'ns-resize', touchAction: 'none', top: '100%', left: '50%' } },
  { position: 'bottom-left', cursor: 'nesw-resize', style: { position: 'absolute', transform: 'translate(-50%, -50%)', cursor: 'nesw-resize', touchAction: 'none', top: '100%', left: '0' } },
  { position: 'left', cursor: 'ew-resize', style: { position: 'absolute', transform: 'translate(-50%, -50%)', cursor: 'ew-resize', touchAction: 'none', top: '50%', left: '0' } },
];

export interface UseFlowNodeResizerOptions {
  context?: FlowContext;
  nodeContext?: FlowNodeContext;
  minWidth?: MaybeRefOrGetter<number | undefined>;
  maxWidth?: MaybeRefOrGetter<number | undefined>;
  minHeight?: MaybeRefOrGetter<number | undefined>;
  maxHeight?: MaybeRefOrGetter<number | undefined>;
  keepAspectRatio?: MaybeRefOrGetter<boolean | undefined>;
}

export interface UseFlowNodeResizerReturn {
  controls: readonly ResizeControlDescriptor[];
  onPointerdown: (event: PointerEvent, control: ResizeControlDescriptor) => void;
}

export function useFlowNodeResizer(options: UseFlowNodeResizerOptions = {}): UseFlowNodeResizerReturn {
  const ctx = options.context ?? useFlowContext();
  const nodeCtx = options.nodeContext ?? useFlowNodeContext();

  let pointerId = -1;
  let activeEl: HTMLElement | undefined;
  let control = '';
  let startClientX = 0;
  let startClientY = 0;
  let startW = 0;
  let startH = 0;
  let startX = 0;
  let startY = 0;
  let lastEvent: PointerEvent | null = null;
  let rafId: number | null = null;

  function flush(): void {
    rafId = null;
    if (!lastEvent)
      return;
    const node = nodeCtx.node.value;
    if (!node)
      return;

    const minWidth = toValue(options.minWidth) ?? 10;
    const maxWidth = toValue(options.maxWidth) ?? Number.POSITIVE_INFINITY;
    const minHeight = toValue(options.minHeight) ?? 10;
    const maxHeight = toValue(options.maxHeight) ?? Number.POSITIVE_INFINITY;
    const keepAspectRatio = toValue(options.keepAspectRatio) ?? false;

    const zoom = ctx.viewport.value.zoom || 1;
    const dx = (lastEvent.clientX - startClientX) / zoom;
    const dy = (lastEvent.clientY - startClientY) / zoom;
    const ratio = startH === 0 ? 1 : startW / startH;

    let w = startW;
    let h = startH;
    if (control.includes('right'))
      w = startW + dx;
    if (control.includes('left'))
      w = startW - dx;
    if (control.includes('bottom'))
      h = startH + dy;
    if (control.includes('top'))
      h = startH - dy;

    w = clamp(w, minWidth, maxWidth);
    h = clamp(h, minHeight, maxHeight);
    if (keepAspectRatio) {
      if (control === 'left' || control === 'right')
        h = w / ratio;
      else if (control === 'top' || control === 'bottom')
        w = h * ratio;
      else
        h = w / ratio;
    }

    let x = startX;
    let y = startY;
    if (control.includes('left'))
      x = startX + (startW - w);
    if (control.includes('top'))
      y = startY + (startH - h);

    ctx.updateNode(node.id, { width: w, height: h, position: { x, y } });
  }

  function onMove(event: PointerEvent): void {
    if (event.pointerId !== pointerId)
      return;
    lastEvent = event;
    if (rafId === null)
      rafId = requestAnimationFrame(flush);
  }

  function onUp(event: PointerEvent): void {
    if (event.pointerId !== pointerId)
      return;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    flush();
    releasePointer(activeEl, event.pointerId);
    globalThis.removeEventListener?.('pointermove', onMove);
    globalThis.removeEventListener?.('pointerup', onUp);
    pointerId = -1;
    activeEl = undefined;
  }

  function onPointerdown(event: PointerEvent, c: ResizeControlDescriptor): void {
    if (event.button !== 0 || !ctx.interactive.value)
      return;
    const node = nodeCtx.node.value;
    if (!node)
      return;
    event.stopPropagation();
    event.preventDefault();

    control = c.position;
    pointerId = event.pointerId;
    activeEl = event.currentTarget as HTMLElement;
    startClientX = event.clientX;
    startClientY = event.clientY;
    startW = node.measured.width;
    startH = node.measured.height;
    startX = node.position.x;
    startY = node.position.y;

    capturePointer(activeEl, event.pointerId);
    globalThis.addEventListener?.('pointermove', onMove);
    globalThis.addEventListener?.('pointerup', onUp);
  }

  onScopeDispose(() => {
    if (rafId !== null)
      cancelAnimationFrame(rafId);
    globalThis.removeEventListener?.('pointermove', onMove);
    globalThis.removeEventListener?.('pointerup', onUp);
  });

  return {
    controls: RESIZE_CONTROLS,
    onPointerdown,
  };
}

// ── FlowNodeToolbar ──────────────────────────────────────────────────────────

function toolbarTransform(position: Position, offset: number): string {
  switch (position) {
    case 'top': return `translate(-50%, calc(-100% - ${offset}px))`;
    case 'bottom': return `translate(-50%, ${offset}px)`;
    case 'left': return `translate(calc(-100% - ${offset}px), -50%)`;
    case 'right': return `translate(${offset}px, -50%)`;
  }
}

export interface UseFlowNodeToolbarOptions {
  context?: FlowContext;
  nodeContext?: FlowNodeContext;
  isVisible?: MaybeRefOrGetter<boolean | undefined>;
  position?: MaybeRefOrGetter<Position | undefined>;
  offset?: MaybeRefOrGetter<number | undefined>;
  to?: MaybeRefOrGetter<string | undefined>;
}

export interface UseFlowNodeToolbarReturn {
  element: ShallowRef<HTMLElement | null>;
  visible: ComputedRef<boolean>;
  to: ComputedRef<string>;
  parts: {
    toolbar: Part;
  };
}

export function useFlowNodeToolbar(options: UseFlowNodeToolbarOptions = {}): UseFlowNodeToolbarReturn {
  const ctx = options.context ?? useFlowContext();
  const nodeCtx = options.nodeContext ?? useFlowNodeContext();
  const { el, setRef } = useElement<HTMLElement>();

  const visible = computed(() => {
    const explicit = toValue(options.isVisible);
    return explicit === undefined ? nodeCtx.selected.value : explicit;
  });

  const to = computed(() => toValue(options.to) ?? 'body');

  const style = computed<CSSProperties>(() => {
    const node = nodeCtx.node.value;
    if (!node)
      return { display: 'none' };
    const pos = toValue(options.position) ?? 'top';
    const offset = toValue(options.offset) ?? 8;
    const { x, y } = node.positionAbsolute;
    const { width, height } = node.measured;
    let fx = x + width / 2;
    let fy = y + height / 2;
    if (pos === 'top')
      fy = y;
    else if (pos === 'bottom')
      fy = y + height;
    else if (pos === 'left')
      fx = x;
    else if (pos === 'right')
      fx = x + width;
    const a = ctx.flowToScreen({ x: fx, y: fy });
    return {
      position: 'fixed',
      left: `${a.x}px`,
      top: `${a.y}px`,
      transform: toolbarTransform(pos, offset),
      pointerEvents: 'all',
      zIndex: '1000',
    };
  });

  const toolbar = definePart(() => {
    const pos = toValue(options.position) ?? 'top';
    return {
      'data-flow-node-toolbar': '',
      'data-position': pos,
      style: style.value,
      onPointerdown: stopPanelEvent,
      onWheel: stopPanelEvent,
    };
  }, setRef);

  return {
    element: el,
    visible,
    to,
    parts: { toolbar },
  };
}
