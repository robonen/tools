import type { VueWrapper } from '@vue/test-utils';
import type { Connection, FlowEdge, FlowNode, UseFlowReturn } from '../index';
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick } from 'vue';
import {
  FlowBackground,
  FlowHandle,
  FlowNodeResizer,
  FlowNodeToolbar,
  FlowPanel,
  FlowRoot,
  useFlow,
} from '../index';

const wrappers: VueWrapper[] = [];
let capturedApi: UseFlowReturn | null = null;

afterEach(() => {
  while (wrappers.length)
    wrappers.pop()!.unmount();
  document.body.innerHTML = '';
  capturedApi = null;
});

function track<T extends VueWrapper>(w: T): T {
  wrappers.push(w);
  return w;
}

function raf(): Promise<void> {
  return new Promise(resolve => requestAnimationFrame(() => resolve()));
}

function pointer(el: Element | Window, type: string, x = 10, y = 10) {
  el.dispatchEvent(new PointerEvent(type, {
    button: 0,
    pointerId: 1,
    clientX: x,
    clientY: y,
    bubbles: true,
    cancelable: true,
  }));
}

function center(el: Element): { x: number; y: number } {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function sizeWrapper(w: VueWrapper, width = 600, height = 400) {
  const el = w.element as HTMLElement;
  el.style.width = `${width}px`;
  el.style.height = `${height}px`;
}

const CaptureFlow = defineComponent({
  setup() {
    capturedApi = useFlow();
    return () => null;
  },
});

const nodeWithHandles = () => [
  h('div', { style: 'width:80px;height:40px' }, 'n'),
  h(FlowHandle, { type: 'target', position: 'left', id: 'in', style: 'width:10px;height:10px' }),
  h(FlowHandle, { type: 'source', position: 'right', id: 'out', style: 'width:10px;height:10px' }),
];

describe('flow regression & imperative API contracts', () => {
  it('fast-flick connection drag without intermediate awaits connects source→target and rejects self-loops', async () => {
    const connections: Connection[] = [];
    const nodes: FlowNode[] = [
      { id: 'a', position: { x: 20, y: 20 } },
      { id: 'b', position: { x: 240, y: 20 } },
    ];
    const w = track(mount(FlowRoot, {
      attachTo: document.body,
      props: { defaultNodes: nodes, defaultEdges: [], onConnect: (c: Connection) => connections.push(c) },
      slots: { 'node-default': nodeWithHandles },
    }));
    await nextTick();
    await nextTick();

    const sourceHandle = w.find('[data-id="a"] [data-handletype="source"]').element;
    const targetHandle = w.find('[data-id="b"] [data-handletype="target"]').element;
    const selfTarget = w.find('[data-id="a"] [data-handletype="target"]').element;

    const srcPt = center(sourceHandle);
    const dstPt = center(targetHandle);
    pointer(sourceHandle, 'pointerdown', srcPt.x, srcPt.y);
    pointer(globalThis, 'pointermove', dstPt.x, dstPt.y);
    pointer(globalThis, 'pointerup', dstPt.x, dstPt.y);
    await nextTick();

    expect(connections).toHaveLength(1);
    expect(connections[0]).toMatchObject({ source: 'a', target: 'b', sourceHandle: 'out', targetHandle: 'in' });
    expect(w.findAll('[data-flow-edge]')).toHaveLength(1);

    // Self-connection rejected in strict mode
    const selfPt = center(selfTarget);
    pointer(sourceHandle, 'pointerdown', srcPt.x, srcPt.y);
    pointer(globalThis, 'pointermove', selfPt.x, selfPt.y);
    pointer(globalThis, 'pointerup', selfPt.x, selfPt.y);
    await nextTick();
    expect(connections).toHaveLength(1);
  });

  it('node drag toggles will-change only during drag, updates node transform + incident edge path, and leaves other nodes untouched', async () => {
    const nodes: FlowNode[] = [
      { id: 'a', position: { x: 0, y: 0 } },
      { id: 'b', position: { x: 300, y: 200 } },
    ];
    const edges: FlowEdge[] = [{ id: 'e', source: 'a', target: 'b', type: 'straight' }];
    const w = track(mount(FlowRoot, {
      attachTo: document.body,
      props: { defaultNodes: nodes, defaultEdges: edges },
      slots: { 'node-default': () => h('div', { style: 'width:80px;height:40px' }, 'n') },
    }));
    await nextTick();

    const nodeA = w.find('[data-id="a"]').element as HTMLElement;
    const edgeBefore = w.find('[data-flow-edge-path]').attributes('d');
    expect(nodeA.style.willChange).toBe('');

    pointer(nodeA, 'pointerdown', 10, 10);
    pointer(nodeA, 'pointermove', 70, 50);
    await raf();
    await nextTick();

    expect(nodeA.style.willChange).toBe('transform');
    expect(nodeA.style.transform).toBe('translate(60px, 40px)');
    expect(w.find('[data-flow-edge-path]').attributes('d')).not.toBe(edgeBefore);
    expect((w.find('[data-id="b"]').element as HTMLElement).style.transform).toBe('translate(300px, 200px)');

    pointer(nodeA, 'pointerup', 70, 50);
    await nextTick();
    expect(nodeA.style.willChange).toBe('');
    expect(nodeA.style.transform).toBe('translate(60px, 40px)');
  });

  it('preserves pane sizing, z-index stacking, deduped markers, click/double-click emits, and fitViewOnMount guards', async () => {
    const nodes: FlowNode[] = [
      { id: 'a', position: { x: 0, y: 0 } },
      { id: 'b', position: { x: 300, y: 200 } },
    ];
    const edges: FlowEdge[] = [
      { id: 'e1', source: 'a', target: 'b', label: 'take me', markerEnd: { type: 'arrowclosed', color: '#333' } },
      { id: 'e2', source: 'b', target: 'a', markerEnd: { type: 'arrowclosed', color: '#333' } },
    ];

    const w = track(mount(FlowRoot, {
      attachTo: document.body,
      props: { defaultNodes: nodes, defaultEdges: edges, fitViewOnMount: true },
      slots: {
        'node-default': () => h('div', { style: 'width:120px;height:40px' }, 'n'),
        default: () => [h(FlowBackground), h(FlowPanel, { position: 'top-right' }, () => 'p')],
      },
    }));
    sizeWrapper(w, 600, 400);
    await nextTick();

    const pane = w.find('[data-flow-pane]').element as HTMLElement;
    expect(pane.clientHeight).toBe(400);

    const vpZ = Number((w.find('[data-flow-viewport]').element as HTMLElement).style.zIndex);
    const bgZ = Number((w.find('[data-flow-background]').element as HTMLElement).style.zIndex);
    const panelZ = Number((w.find('[data-flow-panel]').element as HTMLElement).style.zIndex);
    expect(bgZ).toBeLessThan(vpZ);
    expect(panelZ).toBeGreaterThan(vpZ);

    // Deduped marker defs
    expect(w.findAll('marker')).toHaveLength(1);
    expect(w.find('[data-flow-edge-label]').text()).toBe('take me');

    // fitViewOnMount frames once measured
    await vi.waitFor(() => {
      expect((w.find('[data-flow-viewport]').element as HTMLElement).style.transform)
        .not.toBe('translate(0px, 0px) scale(1)');
    });

    // Click & double-click family
    const nodeEl = w.find('[data-flow-node][data-id="a"]').element;
    pointer(nodeEl, 'pointerdown');
    pointer(nodeEl, 'pointerup');
    await nextTick();
    expect(w.emitted('nodeClick')?.[0]?.[0]).toBe('a');

    await new Promise(resolve => setTimeout(resolve, 30));
    pointer(nodeEl, 'pointerdown');
    pointer(nodeEl, 'pointerup');
    await nextTick();
    expect(w.emitted('nodeDoubleClick')?.[0]?.[0]).toBe('a');

    // Controlled viewport is never stomped by fitViewOnMount
    const wControlled = track(mount(FlowRoot, {
      attachTo: document.body,
      props: {
        defaultNodes: nodes,
        fitViewOnMount: true,
        viewport: { x: 17, y: 23, zoom: 1.5 },
      },
      slots: { 'node-default': () => h('div', { style: 'width:120px;height:40px' }, 'n') },
    }));
    sizeWrapper(wControlled, 600, 400);
    await new Promise(resolve => setTimeout(resolve, 80));
    expect((wControlled.find('[data-flow-viewport]').element as HTMLElement).style.transform)
      .toBe('translate(17px, 23px) scale(1.5)');
  });

  it('supports subflows, FlowNodeResizer, FlowNodeToolbar teleport, and useFlow() hook', async () => {
    const nodes: FlowNode[] = [
      { id: 'p', position: { x: 100, y: 100 }, width: 160, height: 100 },
      { id: 'c', position: { x: 10, y: 20 }, parentId: 'p' },
    ];
    const w = track(mount(FlowRoot, {
      attachTo: document.body,
      props: { defaultNodes: nodes },
      slots: {
        'node-default': () => [
          h('div', 'n'),
          h(FlowNodeResizer),
          h(FlowNodeToolbar, null, { default: () => h('button', 'del') }),
        ],
        default: () => h(CaptureFlow),
      },
    }));
    await nextTick();

    expect(capturedApi?.getNode('c')?.positionAbsolute).toEqual({ x: 110, y: 120 });
    expect(w.findAll('[data-flow-resize-handle]')).toHaveLength(16);
    expect(document.querySelector('[data-flow-node-toolbar]')).toBeNull();

    pointer(w.find('[data-id="p"]').element, 'pointerdown');
    await nextTick();
    await nextTick();
    expect(document.querySelector('[data-flow-node-toolbar]')).not.toBeNull();
  });
});
