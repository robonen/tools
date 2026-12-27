import type { FlowEdge, FlowNode, HandleBound, InternalNode, Viewport } from '../index';
import { describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick, shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { isValidConnection } from '../composables/connection';
import { useInteractionState } from '../composables/useInteractionState';
import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  buildConnection,
  clampZoom,
  connectionToEdgeId,
  findClosestHandle,
  fitViewTransform,
  flowToScreen,
  getAbsoluteHandlePoint,
  getBezierPath,
  getEdgeCenter,
  getMarkerId,
  getNodePositionAbsolute,
  getNodesBounds,
  getNodesInsideRect,
  getSmoothStepPath,
  getStepPath,
  getStraightPath,
  getVisibleEdgeIds,
  getVisibleNodeIds,
  nodeInRect,
  rectContains,
  rectsIntersect,
  screenToFlow,
  snapPoint,
  useFlowRoot,
  visibleFlowRect,
  zoomAtPointer,
} from '../index';

const ORIGIN = { left: 0, top: 0 };

function makeNode(id: string, x: number, y: number, w = 100, h = 50, parentId?: string): InternalNode {
  return {
    id,
    position: { x, y },
    parentId,
    measured: { width: w, height: h },
    positionAbsolute: { x, y },
    handleBounds: null,
  };
}

function makeHandle(id: string | null, type: 'source' | 'target', x: number, y: number): HandleBound {
  return { id, type, position: type === 'source' ? 'right' : 'left', x, y, width: 0, height: 0 };
}

describe('flow coordinate, bounds, and culling utilities (logic)', () => {
  it('screenToFlow, flowToScreen, zoomAtPointer, clampZoom, and snapPoint are exact', () => {
    const vp: Viewport = { x: 200, y: 80, zoom: 1.5 };
    const origin = { left: 64, top: 40 };
    const p = { x: 512, y: 300 };
    const flow = screenToFlow(p, vp, origin);
    const back = flowToScreen(flow, vp, origin);
    expect(back.x).toBeCloseTo(p.x, 6);
    expect(back.y).toBeCloseTo(p.y, 6);

    const zeroVp: Viewport = { x: 0, y: 0, zoom: 1 };
    const pointer = { x: 400, y: 300 };
    const zoomed = zoomAtPointer(zeroVp, pointer, 2);
    expect(screenToFlow(pointer, zoomed, ORIGIN).x).toBeCloseTo(screenToFlow(pointer, zeroVp, ORIGIN).x, 6);
    expect(screenToFlow(pointer, zoomed, ORIGIN).y).toBeCloseTo(screenToFlow(pointer, zeroVp, ORIGIN).y, 6);

    expect(clampZoom(5, 0.5, 2)).toBe(2);
    expect(snapPoint({ x: 23, y: 47 }, [10, 10])).toEqual({ x: 20, y: 50 });
    expect(snapPoint({ x: 7, y: 9 }, [0, 0])).toEqual({ x: 7, y: 9 });
  });

  it('computes node bounds, fitViewTransform, marquee selection, parent chain, and virtualization culling', () => {
    expect(getNodesBounds([])).toEqual({ x: 0, y: 0, width: 0, height: 0 });
    const bounds = getNodesBounds([makeNode('a', 0, 0, 100, 50), makeNode('b', 200, 100, 50, 50)]);
    expect(bounds).toEqual({ x: 0, y: 0, width: 250, height: 150 });

    const fitted = fitViewTransform({ x: 0, y: 0, width: 100, height: 100 }, { width: 400, height: 400 }, { padding: 0, minZoom: 0.1, maxZoom: 4 });
    expect(fitted.zoom).toBeCloseTo(4, 6);
    expect(flowToScreen({ x: 50, y: 50 }, fitted, ORIGIN)).toEqual({ x: 200, y: 200 });

    const box = { x: 0, y: 0, width: 100, height: 100 };
    expect(rectsIntersect(box, { x: 50, y: 50, width: 100, height: 100 })).toBe(true);
    expect(rectContains(box, { x: 10, y: 10, width: 20, height: 20 })).toBe(true);
    const partialNode = makeNode('n', 80, 80, 40, 40);
    expect(nodeInRect(partialNode, box, 'partial')).toBe(true);
    expect(nodeInRect(partialNode, box, 'full')).toBe(false);
    expect(getNodesInsideRect([makeNode('a', 10, 10), makeNode('b', 500, 500), { ...makeNode('h', 10, 10), hidden: true }], box, 'partial')).toEqual(['a']);

    const lookup = new Map<string, InternalNode>([
      ['parent', makeNode('parent', 100, 100)],
      ['child', makeNode('child', 10, 20, 100, 50, 'parent')],
      ['far', makeNode('far', 5000, 5000)],
    ]);
    expect(getNodePositionAbsolute(lookup.get('child')!, lookup)).toEqual({ x: 110, y: 120 });
    expect(getAbsoluteHandlePoint({ x: 100, y: 100 }, { id: null, type: 'source', position: 'right', x: 100, y: 25, width: 10, height: 10 })).toEqual({ x: 205, y: 130 });

    const vRect = visibleFlowRect({ x: 0, y: 0, zoom: 1 }, { width: 800, height: 600 }, 100);
    expect(vRect).toEqual({ x: -100, y: -100, width: 1000, height: 800 });
    const visNodes = getVisibleNodeIds([...lookup.values()], lookup, vRect);
    expect(visNodes).toEqual(['parent', 'child']);
    expect(getVisibleEdgeIds([{ id: 'e1', source: 'parent', target: 'far' }, { id: 'e2', source: 'far', target: 'z' }], new Set(visNodes))).toEqual(['e1']);
  });

  it('builds straight, bezier, smoothstep, step paths and deduped marker ids without NaN', () => {
    expect(getEdgeCenter({ sourceX: 0, sourceY: 0, targetX: 40, targetY: -20 })).toEqual([20, -10, 20, 10]);
    const [straight] = getStraightPath({ sourceX: 0, sourceY: 0, targetX: 100, targetY: 50 });
    expect(straight).toBe('M 0,0 L 100,50');

    const [bezier] = getBezierPath({ sourceX: 0, sourceY: 0, sourcePosition: 'bottom', targetX: 0, targetY: -200, targetPosition: 'top' });
    expect(bezier).not.toContain('NaN');

    const [smooth] = getSmoothStepPath({ sourceX: 0, sourceY: 0, sourcePosition: 'bottom', targetX: 200, targetY: 200, targetPosition: 'top' });
    expect(smooth).toContain('Q');
    expect(smooth).not.toContain('NaN');

    const [step] = getStepPath({ sourceX: 0, sourceY: 0, sourcePosition: 'bottom', targetX: 200, targetY: 200, targetPosition: 'top' });
    expect(step).not.toContain('Q');

    expect(getMarkerId({ type: 'arrowclosed', color: '#222' }, 'f1')).toBe(getMarkerId({ type: 'arrowclosed', color: '#222' }, 'f1'));
    expect(getMarkerId({ type: 'arrow' }, 'f1')).not.toBe(getMarkerId({ type: 'arrowclosed' }, 'f1'));
  });

  it('resolves handle snapping, connection validation, and immutable change helpers', () => {
    const nA: InternalNode = { ...makeNode('a', 0, 0), handleBounds: { source: [makeHandle('s', 'source', 100, 20)], target: [makeHandle('t0', 'target', 0, 20)] } };
    const nB: InternalNode = { ...makeNode('b', 200, 0), handleBounds: { source: [], target: [makeHandle('t', 'target', 0, 20)] } };
    const map = new Map<string, InternalNode>([['a', nA], ['b', nB]]);

    const hit = findClosestHandle({ x: 205, y: 22 }, map, 'source', 'a', 's', 'strict', 30);
    expect(hit?.nodeId).toBe('b');
    expect(findClosestHandle({ x: 0, y: 20 }, map, 'source', 'a', 's', 'strict', 30)).toBeNull();

    const conn = buildConnection('source', 'a', makeHandle('s', 'source', 0, 0), hit!);
    expect(conn).toEqual({ source: 'a', target: 'b', sourceHandle: 's', targetHandle: 't' });
    expect(connectionToEdgeId(conn)).toBe('xy-edge__as-bt');
    expect(isValidConnection({ source: 'a', target: 'a', sourceHandle: null, targetHandle: null }, [])).toBe(false);
    expect(isValidConnection(conn, [{ id: 'e', ...conn }])).toBe(false);
    expect(isValidConnection(conn, [])).toBe(true);

    const nodes: FlowNode[] = [{ id: 'a', position: { x: 0, y: 0 } }, { id: 'b', position: { x: 10, y: 10 } }];
    expect(applyNodeChanges([], nodes)).toBe(nodes);
    const moved = applyNodeChanges([{ type: 'position', id: 'a', position: { x: 50, y: 60 } }], nodes);
    expect(moved[0]!.position).toEqual({ x: 50, y: 60 });
    expect(moved[1]).toBe(nodes[1]);

    const edges: FlowEdge[] = [{ id: 'xy-edge__as-bt', source: 'a', target: 'b', sourceHandle: 's', targetHandle: 't' }];
    expect(addEdge(conn, edges)).toBe(edges);
    expect(addEdge({ source: 'a', target: 'c', sourceHandle: null, targetHandle: null }, edges)).toHaveLength(2);
    expect(applyEdgeChanges([{ type: 'remove', id: 'xy-edge__as-bt' }], edges)).toHaveLength(0);
  });

  it('toggles useInteractionState only while viewport changes and cleans up timers on scope dispose', async () => {
    vi.useFakeTimers();
    try {
      const vp = shallowRef<Viewport>({ x: 0, y: 0, zoom: 1 });
      const scope = effectScope();
      const interacting = scope.run(() => useInteractionState(() => vp.value, 200))!;
      expect(interacting.value).toBe(false);

      vp.value = { x: 10, y: 0, zoom: 1.2 };
      await nextTick();
      expect(interacting.value).toBe(true);

      vi.advanceTimersByTime(200);
      expect(interacting.value).toBe(false);

      vp.value = { x: 20, y: 0, zoom: 1.4 };
      await nextTick();
      expect(interacting.value).toBe(true);
      scope.stop();
      vi.advanceTimersByTime(500);
      expect(interacting.value).toBe(true);
    }
    finally {
      vi.useRealTimers();
    }
  });

  it('drives controlled nodes, edges, viewport, selection, and removal in useFlowRoot without DOM', () => {
    const nodes = shallowRef<FlowNode[]>([
      { id: 'p', position: { x: 100, y: 100 } },
      { id: 'c', position: { x: 10, y: 20 }, parentId: 'p' },
    ]);
    const edges = shallowRef<FlowEdge[]>([
      { id: 'e1', source: 'p', target: 'c' },
    ]);
    const viewport = shallowRef<Viewport>({ x: 0, y: 0, zoom: 1 });

    const { result, stop } = runComposable(() =>
      useFlowRoot({
        nodes,
        onUpdateNodes: (next) => { nodes.value = next; },
        edges,
        onUpdateEdges: (next) => { edges.value = next; },
        viewport,
        onUpdateViewport: (next) => { viewport.value = next; },
        minZoom: 0.25,
        maxZoom: 4,
      }));

    expect(result.getNode('c')?.positionAbsolute).toEqual({ x: 110, y: 120 });
    result.zoomTo(2);
    expect(viewport.value.zoom).toBe(2);

    result.selectNode('c');
    expect([...result.selection.value.nodes]).toEqual(['c']);

    result.removeSelected();
    expect(nodes.value.map(n => n.id)).toEqual(['p']);
    expect(edges.value).toHaveLength(0);

    stop();
  });
});
