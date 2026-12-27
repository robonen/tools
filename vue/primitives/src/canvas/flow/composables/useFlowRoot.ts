import type { ComputedRef, MaybeRefOrGetter, Ref, ShallowRef, WritableComputedRef } from 'vue';
import type { Part } from '../../../core/parts';
import type { FlowContext, FlowSelection, HandleRegistration } from './context';
import type {
  Connection,
  ConnectionMode,
  ConnectionState,
  Dimensions,
  EdgeChange,
  FlowEdge,
  FlowNode,
  HandleType,
  InternalNode,
  IsValidConnection,
  NodeChange,
  SelectionMode,
  Viewport,
  XYPosition,
} from './types';
import type { MarqueeRect } from './useMarquee';
import type { FitViewParams, FlowApi } from './useViewportApi';
import { useControllable, useElementBounding, useEventListener } from '@robonen/vue';
import { computed, shallowRef, toRef, toValue, triggerRef, watch, watchEffect } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { definePart, useElement } from '../../../core/parts';
import { useId } from '../../../utilities/config-provider/useId';
import {
  buildConnection,
  connectionToEdgeId,
  findClosestHandle,
  isValidConnection as isValidConnectionGate,
} from './connection';
import { provideFlowContext } from './context';
import { useConnection } from './useConnection';
import { useInteractionState } from './useInteractionState';
import { useKeyboard } from './useKeyboard';
import { useMarquee } from './useMarquee';
import { usePanZoom } from './usePanZoom';
import { useViewportApi } from './useViewportApi';
import { flowToScreen, getNodePositionAbsolute, screenToFlow, visibleFlowRect } from './utils';
import { getVisibleEdgeIds, getVisibleNodeIds } from './virtualization';

const VISUALLY_HIDDEN_STYLE = {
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
} as const;

export interface UseFlowRootOptions {
  nodes?: MaybeRefOrGetter<FlowNode[] | undefined>;
  defaultNodes?: MaybeRefOrGetter<FlowNode[] | undefined>;
  onUpdateNodes?: (nodes: FlowNode[]) => void;

  edges?: MaybeRefOrGetter<FlowEdge[] | undefined>;
  defaultEdges?: MaybeRefOrGetter<FlowEdge[] | undefined>;
  onUpdateEdges?: (edges: FlowEdge[]) => void;

  viewport?: MaybeRefOrGetter<Viewport | undefined>;
  defaultViewport?: MaybeRefOrGetter<Viewport | undefined>;
  onUpdateViewport?: (viewport: Viewport) => void;
  /** Explicit flag indicating whether viewport was supplied/controlled externally. */
  viewportControlled?: MaybeRefOrGetter<boolean | undefined>;

  minZoom?: MaybeRefOrGetter<number | undefined>;
  maxZoom?: MaybeRefOrGetter<number | undefined>;
  nodesDraggable?: MaybeRefOrGetter<boolean | undefined>;
  nodesConnectable?: MaybeRefOrGetter<boolean | undefined>;
  elementsSelectable?: MaybeRefOrGetter<boolean | undefined>;
  snapToGrid?: MaybeRefOrGetter<boolean | undefined>;
  snapGrid?: MaybeRefOrGetter<[number, number] | undefined>;
  connectionMode?: MaybeRefOrGetter<ConnectionMode | undefined>;
  connectionRadius?: MaybeRefOrGetter<number | undefined>;
  selectionMode?: MaybeRefOrGetter<SelectionMode | undefined>;
  elevateNodesOnSelect?: MaybeRefOrGetter<boolean | undefined>;
  defaultEdgeType?: MaybeRefOrGetter<string | undefined>;
  interactive?: MaybeRefOrGetter<boolean | undefined>;
  disableKeyboardA11y?: MaybeRefOrGetter<boolean | undefined>;
  isValidConnection?: IsValidConnection;
  onlyRenderVisibleElements?: MaybeRefOrGetter<boolean | undefined>;
  fitViewOnMount?: MaybeRefOrGetter<boolean | FitViewParams | undefined>;
  virtualizationBuffer?: MaybeRefOrGetter<number | undefined>;

  panOnDrag?: MaybeRefOrGetter<boolean | undefined>;
  panOnScroll?: MaybeRefOrGetter<boolean | undefined>;
  zoomOnScroll?: MaybeRefOrGetter<boolean | undefined>;
  zoomOnPinch?: MaybeRefOrGetter<boolean | undefined>;
  zoomOnDoubleClick?: MaybeRefOrGetter<boolean | undefined>;

  /** When true, skips binding pane interaction onto `parts.root` (used when composing a standalone `FlowPane`). */
  bare?: MaybeRefOrGetter<boolean | undefined>;
  labelled?: MaybeRefOrGetter<boolean | undefined>;
  ariaLabel?: MaybeRefOrGetter<string | undefined>;
  agent?: boolean;

  onNodesChange?: (changes: NodeChange[]) => void;
  onEdgesChange?: (changes: EdgeChange[]) => void;
  onConnect?: (connection: Connection) => void;
  onConnectStart?: (payload: { nodeId: string; handleId: string | null; handleType: HandleType }) => void;
  onConnectEnd?: () => void;
  onNodeDragStop?: (ids: string[]) => void;
  onSelectionChange?: (selection: { nodes: string[]; edges: string[] }) => void;
  onPaneClick?: (event: PointerEvent) => void;
  onNodeClick?: (id: string, event: PointerEvent) => void;
  onNodeDoubleClick?: (id: string, event: PointerEvent) => void;
  onEdgeClick?: (id: string, event: PointerEvent) => void;
}

export interface UseFlowRootReturn extends FlowApi {
  flowId: string;
  element: ShallowRef<HTMLElement | null>;
  context: FlowContext;
  nodes: WritableComputedRef<FlowNode[]>;
  edges: WritableComputedRef<FlowEdge[]>;
  viewport: WritableComputedRef<Viewport>;
  selection: ShallowRef<FlowSelection>;
  connection: ShallowRef<ConnectionState>;
  visibleNodeIds: ComputedRef<string[]>;
  visibleEdgeIds: ComputedRef<string[]>;
  isPanning: Readonly<Ref<boolean>>;
  isInteracting: Readonly<Ref<boolean>>;
  marquee: Readonly<Ref<MarqueeRect | null>>;
  selectNode: (id: string, additive?: boolean) => void;
  selectEdge: (id: string, additive?: boolean) => void;
  setSelection: (nodes: string[], edges: string[]) => void;
  clearSelection: () => void;
  removeSelected: () => void;
  parts: {
    root: Part;
    marquee: Part;
    status: Part;
  };
}

function idleConnection(): ConnectionState {
  return {
    inProgress: false,
    fromNode: null,
    fromHandle: null,
    fromPosition: null,
    fromType: null,
    toPosition: null,
    toHandle: null,
    toNode: null,
    isValid: null,
  };
}

export function useFlowRoot(options: UseFlowRootOptions = {}): UseFlowRootReturn {
  const flowId = useId(undefined, 'flow').value;
  const { el: rootEl, setRef: setRootRef } = useElement<HTMLElement>();

  const initialNodes = toValue(options.defaultNodes);
  const nodesControl = useControllable<FlowNode[]>({
    value: options.nodes,
    defaultValue: initialNodes ? initialNodes.slice() : [],
    onChange: next => options.onUpdateNodes?.(next),
  });

  const initialEdges = toValue(options.defaultEdges);
  const edgesControl = useControllable<FlowEdge[]>({
    value: options.edges,
    defaultValue: initialEdges ? initialEdges.slice() : [],
    onChange: next => options.onUpdateEdges?.(next),
  });

  const initialDefaultViewport = toValue(options.defaultViewport);
  const initialControlledViewport = toValue(options.viewport);
  const viewportControl = useControllable<Viewport>({
    value: options.viewport,
    defaultValue: initialDefaultViewport ?? { x: 0, y: 0, zoom: 1 },
    onChange: next => options.onUpdateViewport?.(next),
  });

  const nodes = computed<FlowNode[]>({
    get: () => nodesControl.value.value ?? [],
    set: (next) => { nodesControl.set(next); },
  });

  const edges = computed<FlowEdge[]>({
    get: () => edgesControl.value.value ?? [],
    set: (next) => { edgesControl.set(next); },
  });

  const viewport = computed<Viewport>({
    get: () => viewportControl.value.value ?? { x: 0, y: 0, zoom: 1 },
    set: (next) => { viewportControl.set(next); },
  });

  const minZoomRef = toRef(() => toValue(options.minZoom) ?? 0.5);
  const maxZoomRef = toRef(() => toValue(options.maxZoom) ?? 2);
  const nodesDraggableRef = toRef(() => toValue(options.nodesDraggable) ?? true);
  const nodesConnectableRef = toRef(() => toValue(options.nodesConnectable) ?? true);
  const elementsSelectableRef = toRef(() => toValue(options.elementsSelectable) ?? true);
  const snapToGridRef = toRef(() => toValue(options.snapToGrid) ?? false);
  const snapGridRef = toRef(() => toValue(options.snapGrid) ?? ([15, 15] as [number, number]));
  const connectionModeRef = toRef(() => toValue(options.connectionMode) ?? 'strict');
  const connectionRadiusRef = toRef(() => toValue(options.connectionRadius) ?? 20);
  const selectionModeRef = toRef(() => toValue(options.selectionMode) ?? 'partial');
  const elevateNodesOnSelectRef = toRef(() => toValue(options.elevateNodesOnSelect) ?? true);
  const defaultEdgeTypeRef = toRef(() => toValue(options.defaultEdgeType) ?? 'default');
  const interactiveRef = toRef(() => toValue(options.interactive) ?? true);
  const disableKeyboardA11yRef = toRef(() => toValue(options.disableKeyboardA11y) ?? false);
  const onlyRenderVisibleRef = toRef(() => toValue(options.onlyRenderVisibleElements) ?? false);
  const virtualizationBufferRef = toRef(() => toValue(options.virtualizationBuffer) ?? 200);
  const bareRef = toRef(() => toValue(options.bare) ?? false);

  const nodeLookup = shallowRef(new Map<string, InternalNode>());
  const edgeLookup = shallowRef(new Map<string, FlowEdge>());
  const selection = shallowRef<FlowSelection>({ nodes: new Set(), edges: new Set() });
  const connection = shallowRef<ConnectionState>(idleConnection());
  const paneRect = shallowRef({ left: 0, top: 0, width: 0, height: 0 });
  const isDragging = shallowRef(false);
  const draggedIds = new Set<string>();
  const isInteracting = useInteractionState(() => viewport.value);
  let hasParenting = false;

  function reconcileNodes(): void {
    if (isDragging.value)
      return;

    const arr = nodes.value;
    const map = nodeLookup.value;
    const seen = new Set<string>();
    hasParenting = false;

    for (const n of arr) {
      seen.add(n.id);
      if (n.parentId)
        hasParenting = true;
      const existing = map.get(n.id);
      if (existing && existing._source === n)
        continue;
      map.set(n.id, {
        ...n,
        measured: existing?.measured ?? { width: n.width ?? 0, height: n.height ?? 0 },
        positionAbsolute: { x: n.position.x, y: n.position.y },
        handleBounds: existing?.handleBounds ?? null,
        dragging: existing?.dragging ?? false,
        _source: n,
      });
    }

    for (const id of map.keys()) {
      if (!seen.has(id))
        map.delete(id);
    }

    for (const node of map.values()) {
      const abs = getNodePositionAbsolute(node, map);
      if (abs.x !== node.positionAbsolute.x || abs.y !== node.positionAbsolute.y)
        map.set(node.id, { ...node, positionAbsolute: abs });
    }

    triggerRef(nodeLookup);
  }

  function reconcileEdges(): void {
    const arr = edges.value;
    const map = edgeLookup.value;
    const seen = new Set<string>();
    for (const e of arr) {
      seen.add(e.id);
      map.set(e.id, e);
    }
    for (const id of map.keys()) {
      if (!seen.has(id))
        map.delete(id);
    }
    triggerRef(edgeLookup);
  }

  watch(nodes, reconcileNodes, { immediate: true });
  watch(edges, reconcileEdges, { immediate: true });

  const visibleNodeIds = computed(() => {
    const all = nodes.value.filter(n => !n.hidden);
    if (!onlyRenderVisibleRef.value)
      return all.map(n => n.id);
    const rect = visibleFlowRect(viewport.value, paneRect.value, virtualizationBufferRef.value);
    return getVisibleNodeIds(all, nodeLookup.value, rect);
  });

  const visibleNodeSet = computed(() => new Set(visibleNodeIds.value));

  const visibleEdgeIds = computed(() => {
    const all = edges.value.filter(e => !e.hidden);
    if (!onlyRenderVisibleRef.value)
      return all.map(e => e.id);
    return getVisibleEdgeIds(all, visibleNodeSet.value);
  });

  function toFlow(point: XYPosition): XYPosition {
    return screenToFlow(point, viewport.value, paneRect.value);
  }

  function toScreen(point: XYPosition): XYPosition {
    return flowToScreen(point, viewport.value, paneRect.value);
  }

  function setPaneRect(rect: { left: number; top: number; width: number; height: number }): void {
    paneRect.value = rect;
  }

  function recomputeAbsolute(map: Map<string, InternalNode>): void {
    const ids = hasParenting ? map.keys() : draggedIds;
    for (const id of ids) {
      const n = map.get(id);
      if (!n)
        continue;
      let x = n.position.x;
      let y = n.position.y;
      let parentId = n.parentId;
      let guard = 0;
      while (parentId && guard++ < 100) {
        const parent = map.get(parentId);
        if (!parent)
          break;
        x += parent.position.x;
        y += parent.position.y;
        parentId = parent.parentId;
      }
      if (x !== n.positionAbsolute.x || y !== n.positionAbsolute.y)
        map.set(id, { ...n, positionAbsolute: { x, y } });
    }
  }

  function updateNodePositions(positions: Map<string, XYPosition>, dragging: boolean): void {
    isDragging.value = dragging;
    const map = nodeLookup.value;
    for (const [id, pos] of positions) {
      const n = map.get(id);
      if (!n)
        continue;
      const next: InternalNode = { ...n, position: pos, dragging };
      if (!n.parentId)
        next.positionAbsolute = { x: pos.x, y: pos.y };
      map.set(id, next);
      draggedIds.add(id);
    }
    if (hasParenting)
      recomputeAbsolute(map);
    triggerRef(nodeLookup);
  }

  function commitNodeDrag(): void {
    isDragging.value = false;
    if (draggedIds.size === 0)
      return;
    const ids = [...draggedIds];
    const map = nodeLookup.value;
    const changes: Array<Extract<NodeChange, { type: 'position' }>> = [];
    for (const id of ids) {
      const n = map.get(id);
      if (!n)
        continue;
      map.set(id, { ...n, dragging: false });
      changes.push({ type: 'position', id, position: { x: n.position.x, y: n.position.y }, dragging: false });
    }
    draggedIds.clear();
    triggerRef(nodeLookup);

    const posById = new Map(changes.map(c => [c.id, c.position!]));
    nodes.value = nodes.value.map(n => (posById.has(n.id) ? { ...n, position: posById.get(n.id)! } : n));
    options.onNodesChange?.(changes);
    options.onNodeDragStop?.(ids);
  }

  function emitSelection(): void {
    options.onSelectionChange?.({
      nodes: [...selection.value.nodes],
      edges: [...selection.value.edges],
    });
  }

  function selectNode(id: string, additive = false): void {
    if (!elementsSelectableRef.value)
      return;
    const sel = selection.value;
    const nextNodes = additive ? new Set(sel.nodes) : new Set<string>();
    const nextEdges = additive ? new Set(sel.edges) : new Set<string>();
    if (additive && nextNodes.has(id))
      nextNodes.delete(id);
    else
      nextNodes.add(id);
    selection.value = { nodes: nextNodes, edges: nextEdges };
    emitSelection();
  }

  function selectEdge(id: string, additive = false): void {
    if (!elementsSelectableRef.value)
      return;
    const sel = selection.value;
    const nextNodes = additive ? new Set(sel.nodes) : new Set<string>();
    const nextEdges = additive ? new Set(sel.edges) : new Set<string>();
    if (additive && nextEdges.has(id))
      nextEdges.delete(id);
    else
      nextEdges.add(id);
    selection.value = { nodes: nextNodes, edges: nextEdges };
    emitSelection();
  }

  function setSelection(nodeIds: string[], edgeIds: string[]): void {
    selection.value = { nodes: new Set(nodeIds), edges: new Set(edgeIds) };
    emitSelection();
  }

  function clearSelection(): void {
    if (selection.value.nodes.size === 0 && selection.value.edges.size === 0)
      return;
    selection.value = { nodes: new Set(), edges: new Set() };
    emitSelection();
  }

  function removeSelected(): void {
    const sel = selection.value;
    if (sel.nodes.size === 0 && sel.edges.size === 0)
      return;
    const removedNodes = new Set<string>();
    for (const id of sel.nodes) {
      const n = nodeLookup.value.get(id);
      if (!n || n.deletable !== false)
        removedNodes.add(id);
    }
    const nodeChanges: NodeChange[] = [...removedNodes].map(id => ({ type: 'remove', id }));
    const edgeChanges: Array<Extract<EdgeChange, { type: 'remove' }>> = [];
    for (const e of edges.value) {
      const edgeSelected = sel.edges.has(e.id) && e.deletable !== false;
      if (edgeSelected || removedNodes.has(e.source) || removedNodes.has(e.target))
        edgeChanges.push({ type: 'remove', id: e.id });
    }
    if (nodeChanges.length === 0 && edgeChanges.length === 0)
      return;
    const removedEdges = new Set(edgeChanges.map(c => c.id));
    nodes.value = nodes.value.filter(n => !removedNodes.has(n.id));
    edges.value = edges.value.filter(e => !removedEdges.has(e.id));
    selection.value = { nodes: new Set(), edges: new Set() };
    if (nodeChanges.length)
      options.onNodesChange?.(nodeChanges);
    if (edgeChanges.length)
      options.onEdgesChange?.(edgeChanges);
    emitSelection();
  }

  function startConnection(from: HandleRegistration, nodeId: string): void {
    if (!nodesConnectableRef.value || !interactiveRef.value)
      return;
    const node = nodeLookup.value.get(nodeId);
    const handleBound = node?.handleBounds?.[from.type]?.find(h => h.id === from.id) ?? null;
    connection.value = {
      inProgress: true,
      fromNode: nodeId,
      fromHandle: handleBound,
      fromPosition: handleBound && node
        ? {
            x: node.positionAbsolute.x + handleBound.x + handleBound.width / 2,
            y: node.positionAbsolute.y + handleBound.y + handleBound.height / 2,
          }
        : null,
      fromType: from.type,
      toPosition: null,
      toHandle: null,
      toNode: null,
      isValid: null,
    };
    options.onConnectStart?.({ nodeId, handleId: from.id, handleType: from.type });
  }

  function updateConnection(flowPoint: XYPosition): void {
    const c = connection.value;
    if (!c.inProgress || !c.fromType || !c.fromNode || !c.fromHandle)
      return;

    const radiusFlow = connectionRadiusRef.value / (viewport.value.zoom || 1);
    const candidate = findClosestHandle(
      flowPoint,
      nodeLookup.value,
      c.fromType,
      c.fromNode,
      c.fromHandle.id,
      connectionModeRef.value,
      radiusFlow,
    );

    let toHandle = null;
    let toNode = null;
    let isValid: boolean | null = null;
    if (candidate) {
      toHandle = candidate.handle;
      toNode = candidate.nodeId;
      const conn = buildConnection(c.fromType, c.fromNode, c.fromHandle, candidate);
      isValid = isValidConnectionGate(conn, edges.value, options.isValidConnection);
    }

    connection.value = { ...c, toPosition: flowPoint, toHandle, toNode, isValid };
  }

  function endConnection(): void {
    const c = connection.value;
    if (!c.inProgress)
      return;

    if (c.isValid && c.toHandle && c.toNode && c.fromHandle && c.fromNode && c.fromType) {
      const target = { nodeId: c.toNode, handle: c.toHandle };
      const conn = buildConnection(c.fromType, c.fromNode, c.fromHandle, target);
      const newEdge: FlowEdge = { id: connectionToEdgeId(conn), ...conn };
      edges.value = [...edges.value, newEdge];
      options.onConnect?.(conn);
      options.onEdgesChange?.([{ type: 'add', item: newEdge }]);
    }

    connection.value = idleConnection();
    options.onConnectEnd?.();
  }

  function updateNode(id: string, patch: Partial<FlowNode>): void {
    nodes.value = nodes.value.map(n => (n.id === id ? { ...n, ...patch } : n));
    const changes: NodeChange[] = [];
    if (patch.position)
      changes.push({ type: 'position', id, position: patch.position });
    if (patch.width !== undefined || patch.height !== undefined)
      changes.push({ type: 'dimensions', id, dimensions: { width: patch.width ?? 0, height: patch.height ?? 0 } });
    if (changes.length)
      options.onNodesChange?.(changes);
  }

  const fitOnMountCfg = toValue(options.fitViewOnMount) ?? false;
  const hasExplicitViewport = Boolean(toValue(options.viewportControlled))
    || initialControlledViewport !== undefined
    || initialDefaultViewport !== undefined;
  let fitOnMountPending = fitOnMountCfg !== false && !hasExplicitViewport;
  let runFitView: ((params?: FitViewParams) => void) | null = null;

  function maybeFitOnMount(): void {
    if (!fitOnMountPending || !runFitView)
      return;
    const rect = paneRect.value;
    if (rect.width === 0 || rect.height === 0)
      return;
    const map = nodeLookup.value;
    if (map.size === 0)
      return;
    for (const id of visibleNodeIds.value) {
      const n = map.get(id);
      if (n && n.measured.width === 0 && n.measured.height === 0)
        return;
    }
    fitOnMountPending = false;
    const cfg = toValue(options.fitViewOnMount);
    runFitView(typeof cfg === 'object' ? cfg : undefined);
  }

  function setNodeMeasured(id: string, size: Dimensions, handleBounds: InternalNode['handleBounds']): void {
    const map = nodeLookup.value;
    const n = map.get(id);
    if (!n)
      return;
    const sizeChanged = n.measured.width !== size.width || n.measured.height !== size.height;
    map.set(id, { ...n, measured: sizeChanged ? size : n.measured, handleBounds });
    triggerRef(nodeLookup);
    maybeFitOnMount();
  }

  const context: FlowContext = {
    flowId,
    viewport: viewport as unknown as Ref<Viewport>,
    paneRect,
    minZoom: minZoomRef,
    maxZoom: maxZoomRef,
    isInteracting,
    nodesDraggable: nodesDraggableRef,
    nodesConnectable: nodesConnectableRef,
    elementsSelectable: elementsSelectableRef,
    snapToGrid: snapToGridRef,
    snapGrid: snapGridRef,
    connectionMode: connectionModeRef,
    connectionRadius: connectionRadiusRef,
    selectionMode: selectionModeRef,
    elevateNodesOnSelect: elevateNodesOnSelectRef,
    defaultEdgeType: defaultEdgeTypeRef,
    interactive: interactiveRef,
    disableKeyboardA11y: disableKeyboardA11yRef,
    nodeLookup,
    edgeLookup,
    selection,
    connection,
    visibleNodeIds,
    visibleEdgeIds,
    screenToFlow: toFlow,
    flowToScreen: toScreen,
    setPaneRect,
    updateNodePositions,
    commitNodeDrag,
    setNodeMeasured,
    updateNode,
    isDragging,
    selectNode,
    selectEdge,
    setSelection,
    clearSelection,
    removeSelected,
    startConnection,
    updateConnection,
    endConnection,
    emitNodesChange: changes => options.onNodesChange?.(changes),
    emitEdgesChange: changes => options.onEdgesChange?.(changes),
    emitNodeClick: (id, event) => options.onNodeClick?.(id, event),
    emitNodeDoubleClick: (id, event) => options.onNodeDoubleClick?.(id, event),
    emitEdgeClick: (id, event) => options.onEdgeClick?.(id, event),
    emitPaneClick: event => options.onPaneClick?.(event),
  };

  provideFlowContext(context);
  const api = useViewportApi(context);
  runFitView = api.fitView;
  watch(paneRect, maybeFitOnMount);

  // ── Root-as-pane interaction wiring (active unless `bare: true`) ─────────
  const activeRootEl = computed<HTMLElement | null>(() => (bareRef.value ? null : rootEl.value));

  const { left, top, width, height } = useElementBounding(activeRootEl, { updateTiming: 'next-frame' });
  watchEffect(() => {
    if (!bareRef.value)
      setPaneRect({ left: left.value, top: top.value, width: width.value, height: height.value });
  });

  const { isPanning } = usePanZoom(activeRootEl, context, {
    panOnDrag: () => toValue(options.panOnDrag) ?? true,
    panOnScroll: () => toValue(options.panOnScroll) ?? false,
    zoomOnScroll: () => toValue(options.zoomOnScroll) ?? true,
    zoomOnPinch: () => toValue(options.zoomOnPinch) ?? true,
    zoomOnDoubleClick: () => toValue(options.zoomOnDoubleClick) ?? true,
  });

  if (!bareRef.value)
    useConnection(context);

  const { rect: marquee } = useMarquee(activeRootEl, context);
  useKeyboard(activeRootEl, context, api);

  useEventListener(activeRootEl, 'click', (event: MouseEvent) => {
    const target = event.target as Element | null;
    if (target && !target.closest('[data-flow-node],[data-flow-edge]')) {
      clearSelection();
      options.onPaneClick?.(event as PointerEvent);
    }
  });

  const root = definePart(() => {
    if (bareRef.value) {
      return {
        'data-flow-root': '',
        'data-interactive': interactiveRef.value ? '' : undefined,
        'data-disabled': !interactiveRef.value ? '' : undefined,
      };
    }
    const labelled = Boolean(toValue(options.labelled));
    const explicitLabel = toValue(options.ariaLabel);
    const kbdOff = disableKeyboardA11yRef.value;
    return {
      'data-flow-root': '',
      'data-flow-pane': '',
      'data-panning': isPanning.value ? '' : undefined,
      'data-interactive': interactiveRef.value ? '' : undefined,
      'data-disabled': !interactiveRef.value ? '' : undefined,
      role: kbdOff ? undefined : 'application',
      tabindex: kbdOff ? undefined : 0,
      'aria-label': kbdOff ? undefined : (explicitLabel ?? (labelled ? undefined : 'Flow canvas')),
      'aria-disabled': !interactiveRef.value ? 'true' : undefined,
      style: {
        position: 'relative',
        overflow: 'hidden',
        touchAction: 'none',
        width: '100%',
        height: '100%',
      },
    };
  }, setRootRef);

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

  const statusPart = definePart(() => ({
    'data-flow-status': '',
    'aria-live': 'polite',
    'aria-atomic': 'true',
    style: VISUALLY_HIDDEN_STYLE,
  }));

  if (options.agent !== false) {
    useAgentDescriptor({
      kind: 'flow',
      element: () => rootEl.value,
      disabled: () => !interactiveRef.value,
      state: () => {
        const vp = viewport.value;
        return {
          nodeCount: nodes.value.length,
          edgeCount: edges.value.length,
          selectedNodeCount: selection.value.nodes.size,
          selectedEdgeCount: selection.value.edges.size,
          zoom: vp.zoom,
          x: vp.x,
          y: vp.y,
        };
      },
      actions: {
        zoomIn: (factor?: number) => {
          api.zoomIn(typeof factor === 'number' ? factor : undefined);
        },
        zoomOut: (factor?: number) => {
          api.zoomOut(typeof factor === 'number' ? factor : undefined);
        },
        zoomTo: (zoom: number) => {
          if (typeof zoom === 'number' && Number.isFinite(zoom))
            api.zoomTo(zoom);
        },
        fitView: () => {
          api.fitView();
        },
        selectNode: (id: string, additive?: boolean) => {
          if (typeof id === 'string')
            selectNode(id, Boolean(additive));
        },
        selectEdge: (id: string, additive?: boolean) => {
          if (typeof id === 'string')
            selectEdge(id, Boolean(additive));
        },
        clearSelection: () => {
          clearSelection();
        },
        removeSelected: () => {
          removeSelected();
        },
      },
    });
  }

  return {
    ...api,
    flowId,
    element: rootEl,
    context,
    nodes,
    edges,
    viewport,
    selection,
    connection,
    visibleNodeIds,
    visibleEdgeIds,
    isPanning,
    isInteracting,
    marquee,
    selectNode,
    selectEdge,
    setSelection,
    clearSelection,
    removeSelected,
    parts: {
      root,
      marquee: marqueePart,
      status: statusPart,
    },
  };
}
