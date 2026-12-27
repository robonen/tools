import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const viewportOf = (t: SpecContext) =>
  t.el.querySelector<HTMLElement>('[data-flow-viewport]')!;
const nodeOf = (t: SpecContext, id: string) =>
  t.el.querySelector<HTMLElement>(`[data-flow-node][data-id="${id}"]`)!;

runComponentSpec(defineComponentSpec({
  name: 'flow',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[data-flow-root]')!,

  render: [
    {
      name: 'renders pane, single transformed viewport (without permanent will-change), shared edge SVG, nodes, handles, background, controls, and minimap',
      run: async (t) => {
        await t.settle();
        expect(t.target.getAttribute('role')).toBe('application');
        expect(t.target.getAttribute('aria-label')).toBe('Workflow graph');

        const vp = viewportOf(t);
        expect(vp.style.transformOrigin).toBe('0px 0px');
        expect(vp.style.transform).toContain('translate(0px, 0px)');
        expect(vp.style.transform).toContain('scale(1)');
        // Perf invariant: will-change must NOT be permanently pinned while idle.
        expect(vp.style.willChange).toBe('');

        expect(t.el.querySelectorAll('[data-flow-edges]')).toHaveLength(1);
        expect(t.el.querySelector('[data-flow-edge-label]')?.textContent).toBe('flow');

        const nodeA = nodeOf(t, 'a');
        const nodeB = nodeOf(t, 'b');
        expect(nodeA.style.transform).toBe('translate(20px, 20px)');
        expect(nodeB.style.transform).toBe('translate(220px, 80px)');
        expect(nodeA.style.willChange).toBe('');

        expect(t.el.querySelector('[data-flow-background]')).toBeTruthy();
        expect(t.el.querySelector('[data-flow-minimap]')).toBeTruthy();
        expect(t.el.querySelectorAll('[data-flow-minimap-node]')).toHaveLength(2);
      },
    },
    {
      name: 'zoom-in control updates the single viewport transform',
      run: async (t) => {
        await t.settle();
        const before = viewportOf(t).style.transform;
        const zoomIn = t.el.querySelector<HTMLButtonElement>('[data-flow-control="zoom-in"]')!;
        await t.user.click(zoomIn);
        await t.settle();
        expect(viewportOf(t).style.transform).not.toBe(before);
      },
    },
    {
      name: 'non-interactive lock sets data-disabled / aria-disabled and blocks node pointer selection',
      props: { interactive: false },
      run: async (t) => {
        await t.settle();
        expect(t.target.hasAttribute('data-disabled')).toBe(true);
        const nodeA = nodeOf(t, 'a');
        expect(nodeA.style.pointerEvents).toBe('none');
      },
    },
    {
      name: 'preserves user classes in as="template"',
      usages: ['template'],
      run: async (t) => {
        await t.settle();
        expect(t.target.classList.contains('mine-flow-root')).toBe(true);
        expect(viewportOf(t).classList.contains('mine-flow-viewport')).toBe(true);
        expect(t.el.querySelector('[data-flow-handle]')?.classList.contains('mine-flow-handle')).toBe(true);
        expect(t.el.querySelector('[data-flow-controls]')?.classList.contains('mine-flow-controls')).toBe(true);
        expect(t.el.querySelector('[data-flow-panel][data-position="top-right"]')?.classList.contains('mine-flow-panel')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('data-flow-root');
      expect(html).toContain('data-flow-viewport');
      expect(html).toContain('Workflow graph');
    },
    afterHydrate: async (t) => {
      await t.settle();
      const zoomIn = t.el.querySelector<HTMLButtonElement>('[data-flow-control="zoom-in"]')!;
      await t.user.click(zoomIn);
      await t.settle();
      expect(viewportOf(t).style.transform).toContain('scale(1.2)');
    },
  },

  agent: {
    kind: 'flow',
    label: 'Workflow graph',
    state: {
      nodeCount: 2,
      edgeCount: 1,
      selectedNodeCount: 0,
      selectedEdgeCount: 0,
      zoom: 1,
      x: 0,
      y: 0,
    },
    steps: [
      { action: 'zoomTo', args: [1.5], state: { zoom: 1.5 } },
      { action: 'selectNode', args: ['a'], state: { selectedNodeCount: 1 } },
      { action: 'clearSelection', state: { selectedNodeCount: 0 } },
      { action: 'selectNode', args: ['b'], state: { selectedNodeCount: 1 } },
      { action: 'removeSelected', state: { nodeCount: 1, edgeCount: 0, selectedNodeCount: 0 } },
    ],
  },

  a11y: {
    states: [
      { name: 'default' },
      { name: 'locked', props: { interactive: false } },
    ],
    keyboard: [
      {
        name: 'node pointerdown selects, ArrowRight nudges by 5px, Escape clears selection, Mod+A + Delete removes all nodes',
        run: async (t) => {
          await t.settle();
          const nodeA = nodeOf(t, 'a');
          nodeA.dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true }));
          await t.settle();
          expect(nodeA.hasAttribute('data-selected')).toBe(true);

          t.target.focus();
          await t.user.keyboard('{ArrowRight}');
          await t.settle();
          expect(nodeOf(t, 'a').style.transform).toBe('translate(25px, 20px)');
          expect(t.el.querySelector('[data-last-change]')?.textContent).toBe('position:a');

          await t.user.keyboard('{Escape}');
          await t.settle();
          expect(nodeOf(t, 'a').hasAttribute('data-selected')).toBe(false);

          t.target.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', metaKey: true, bubbles: true, cancelable: true }));
          await t.settle();
          expect(nodeOf(t, 'a').hasAttribute('data-selected')).toBe(true);
          expect(nodeOf(t, 'b').hasAttribute('data-selected')).toBe(true);

          await t.user.keyboard('{Delete}');
          await t.settle();
          expect(t.el.querySelectorAll('[data-flow-node]')).toHaveLength(0);
        },
      },
    ],
  },
}));
