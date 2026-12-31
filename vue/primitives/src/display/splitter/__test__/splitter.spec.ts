import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const handleOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[role="separator"]')!;
const panelAOf = (el: HTMLElement) => el.querySelector<HTMLElement>('.panel-a')!;
const outputOf = (el: HTMLElement) => el.querySelector('output')!.textContent;

runComponentSpec(defineComponentSpec({
  name: 'splitter',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: handleOf,

  render: [
    {
      name: 'renders split panes with initial layout and Window Splitter ARIA attributes',
      run: (t) => {
        const handle = handleOf(t.el);
        const panelA = panelAOf(t.el);
        expect(handle.getAttribute('aria-orientation')).toBe('vertical');
        expect(handle.getAttribute('aria-valuenow')).toBe('40');
        expect(handle.getAttribute('aria-valuemin')).toBe('0');
        expect(handle.getAttribute('aria-valuemax')).toBe('80');
        expect(handle.getAttribute('aria-controls')).toBe(panelA.id);
        expect(panelA.getAttribute('data-state')).toBe('expanded');
        expect(outputOf(t.el)).toBe('40,60');
      },
    },
    {
      name: 'pointer drag resizes adjacent panels proportionally',
      run: async (t) => {
        const handle = handleOf(t.el);
        const groupRect = t.el.querySelector<HTMLElement>('.group')!.getBoundingClientRect();
        const startX = groupRect.left + groupRect.width * 0.4;
        const endX = startX + groupRect.width * 0.15;

        handle.dispatchEvent(new PointerEvent('pointerdown', {
          bubbles: true,
          cancelable: true,
          button: 0,
          pointerId: 1,
          clientX: startX,
          clientY: groupRect.top + 20,
        }));
        await t.settle();
        expect(handle.getAttribute('data-resize-handle-state')).toBe('drag');

        handle.dispatchEvent(new PointerEvent('pointermove', {
          bubbles: true,
          cancelable: true,
          button: 0,
          pointerId: 1,
          clientX: endX,
          clientY: groupRect.top + 20,
        }));
        handle.dispatchEvent(new PointerEvent('pointerup', {
          bubbles: true,
          cancelable: true,
          button: 0,
          pointerId: 1,
          clientX: endX,
          clientY: groupRect.top + 20,
        }));
        await t.settle();
        expect(handle.getAttribute('data-resize-handle-state')).toBe('inactive');
        expect(outputOf(t.el)).toBe('55,45');
      },
    },
    {
      name: 'supports vertical orientation with aria-orientation="horizontal"',
      props: { direction: 'vertical' },
      run: async (t) => {
        const handle = handleOf(t.el);
        expect(handle.getAttribute('aria-orientation')).toBe('horizontal');
        handle.focus();
        await t.user.keyboard('{ArrowDown}');
        await t.settle();
        expect(outputOf(t.el)).toBe('50,50');
      },
    },
    {
      name: 'reverses horizontal keyboard direction in RTL',
      props: { dir: 'rtl' },
      run: async (t) => {
        const handle = handleOf(t.el);
        handle.focus();
        await t.user.keyboard('{ArrowLeft}');
        await t.settle();
        expect(outputOf(t.el)).toBe('50,50');
      },
    },
    {
      name: 'ignores pointer and keyboard interaction when disabled',
      props: { disabled: true },
      run: async (t) => {
        const handle = handleOf(t.el);
        expect(handle.getAttribute('aria-disabled')).toBe('true');
        expect(handle.hasAttribute('tabindex')).toBe(false);
        handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        await t.settle();
        expect(outputOf(t.el)).toBe('40,60');
      },
    },
  ],

  ssr: {
    afterHydrate: async (t) => {
      const handle = handleOf(t.el);
      expect(handle.getAttribute('aria-valuenow')).toBe('40');
      handle.focus();
      await t.user.keyboard('{ArrowRight}');
      await t.settle();
      expect(outputOf(t.el)).toBe('50,50');
    },
  },

  agent: {
    kind: 'splitter',
    label: 'Workspace panels',
    state: { direction: 'horizontal', layout: [40, 60] },
    steps: [
      { action: 'setValue', args: [[25, 75]], state: { layout: [25, 75] } },
    ],
  },

  a11y: {
    states: [
      { name: 'horizontal default' },
      { name: 'vertical', props: { direction: 'vertical' } },
      { name: 'disabled', props: { disabled: true } },
    ],
    keyboard: [{
      name: 'arrows resize by step, Shift+arrow by 1%, Home/End jump to bounds, Enter toggles collapse',
      run: async (t) => {
        const handle = handleOf(t.el);
        handle.focus();
        await t.user.keyboard('{ArrowRight}');
        await t.settle();
        expect(outputOf(t.el)).toBe('50,50');

        await t.user.keyboard('{Shift>}{ArrowLeft}{/Shift}');
        await t.settle();
        expect(outputOf(t.el)).toBe('49,51');

        await t.user.keyboard('{End}');
        await t.settle();
        expect(outputOf(t.el)).toBe('80,20');

        await t.user.keyboard('{Home}');
        await t.settle();
        expect(outputOf(t.el)).toBe('0,100');
        expect(panelAOf(t.el).getAttribute('data-state')).toBe('collapsed');

        await t.user.keyboard('{Enter}');
        await t.settle();
        expect(panelAOf(t.el).getAttribute('data-state')).toBe('expanded');
      },
    }],
  },
}));
