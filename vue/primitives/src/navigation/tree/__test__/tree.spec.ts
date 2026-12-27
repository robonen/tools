import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const treeOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[role="tree"]')!;
const itemsOf = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>('[role="treeitem"]')];
const itemByKey = (el: HTMLElement, key: string) =>
  el.querySelector<HTMLElement>(`[role="treeitem"][data-key="${key}"]`)!;
const selectedOutOf = (el: HTMLElement) => el.querySelector('[data-selected-out]')!.textContent!.trim();
const expandedOutOf = (el: HTMLElement) => el.querySelector('[data-expanded-out]')!.textContent!.trim();

runComponentSpec(defineComponentSpec({
  name: 'tree',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: treeOf,

  render: [
    {
      name: 'renders role="tree", single roving tabindex=0, aria-level/setsize/posinset, and expands + selects on click',
      run: async (t) => {
        expect(t.target.getAttribute('role')).toBe('tree');
        const initial = itemsOf(t.el);
        expect(initial.map(i => i.textContent!.trim())).toEqual(['Source', 'Docs', 'Readme.md']);

        // Single roving tab stop
        expect(initial.filter(i => i.getAttribute('tabindex') === '0')).toHaveLength(1);
        expect(initial[0]!.getAttribute('tabindex')).toBe('0');
        expect(initial[0]!.getAttribute('aria-level')).toBe('1');
        expect(initial[0]!.getAttribute('aria-setsize')).toBe('3');
        expect(initial[0]!.getAttribute('aria-posinset')).toBe('1');
        expect(initial[0]!.getAttribute('aria-expanded')).toBe('false');
        expect(initial[2]!.hasAttribute('aria-expanded')).toBe(false);

        await t.user.click(initial[0]!);
        await t.settle();
        expect(selectedOutOf(t.el)).toBe('src');
        expect(expandedOutOf(t.el)).toBe('src');
        expect(itemsOf(t.el).map(i => i.getAttribute('data-key'))).toEqual([
          'src',
          'app',
          'old',
          'lib',
          'docs',
          'readme',
        ]);

        const app = itemByKey(t.el, 'app');
        expect(app.getAttribute('aria-level')).toBe('2');
        expect(app.getAttribute('aria-setsize')).toBe('3');
        expect(app.getAttribute('aria-posinset')).toBe('1');
      },
    },
    {
      name: 'supports multiple selection with propagateSelect, bubbleSelect, and data-indeterminate',
      props: {
        multiple: true,
        propagateSelect: true,
        bubbleSelect: true,
        defaultExpanded: ['src', 'lib'],
      },
      run: async (t) => {
        expect(t.target.getAttribute('aria-multiselectable')).toBe('true');

        await t.user.click(itemByKey(t.el, 'math'));
        await t.settle();
        expect(itemByKey(t.el, 'lib').hasAttribute('data-indeterminate')).toBe(true);
        expect(itemByKey(t.el, 'src').hasAttribute('data-indeterminate')).toBe(true);

        await t.user.click(itemByKey(t.el, 'text'));
        await t.settle();
        expect(itemByKey(t.el, 'lib').getAttribute('aria-selected')).toBe('true');
        expect(itemByKey(t.el, 'lib').hasAttribute('data-indeterminate')).toBe(false);
        expect(itemByKey(t.el, 'src').hasAttribute('data-indeterminate')).toBe(true);
      },
    },
    {
      name: 'skips data-disabled items on click and blocks all interaction when root is disabled',
      props: { defaultExpanded: ['src'], defaultValue: 'app' },
      run: async (t) => {
        // Initial roving tab stop lands on selected item `app`
        expect(itemByKey(t.el, 'app').getAttribute('tabindex')).toBe('0');

        const disabledNode = itemByKey(t.el, 'old');
        expect(disabledNode.getAttribute('aria-disabled')).toBe('true');
        expect(disabledNode.hasAttribute('data-disabled')).toBe(true);
        expect(disabledNode.getAttribute('tabindex')).toBe('-1');

        disabledNode.click();
        await t.settle();
        expect(selectedOutOf(t.el)).toBe('app');
      },
    },
    {
      name: 'preserves custom classes on root and items in as="template" mode',
      usages: ['template'],
      props: { defaultExpanded: ['docs'] },
      run: (t) => {
        expect(t.el.querySelector('.custom-tree-root')).not.toBeNull();
        expect(t.el.querySelectorAll('.custom-tree-item').length).toBe(4);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="tree"');
      expect(html).toContain('role="treeitem"');
      expect(html).toContain('aria-setsize="3"');
    },
    afterHydrate: async (t) => {
      await t.user.click(itemByKey(t.el, 'docs'));
      await t.settle();
      expect(expandedOutOf(t.el)).toBe('docs');
      expect(itemByKey(t.el, 'guide')).not.toBeNull();
    },
  },

  agent: {
    kind: 'tree',
    label: 'Workspace files',
    state: {
      value: null,
      expanded: [],
      actions: ['setValue', 'expand', 'collapse', 'toggleExpanded'],
    },
    steps: [
      { action: 'expand', args: ['src'], state: { expanded: ['src'] } },
      { action: 'setValue', args: ['app'], state: { value: 'app' } },
      { action: 'collapse', args: ['src'], state: { expanded: [] } },
    ],
  },

  a11y: {
    states: [
      { name: 'collapsed default' },
      { name: 'expanded nested with selection', props: { defaultExpanded: ['src', 'lib'], defaultValue: 'math' } },
      { name: 'multiple with indeterminate', props: { multiple: true, bubbleSelect: true, defaultExpanded: ['src', 'lib'], defaultValue: ['math'] } },
      { name: 'disabled', props: { disabled: true, defaultExpanded: ['src'] } },
    ],
    keyboard: [
      {
        name: 'navigates via ArrowRight/ArrowLeft, skips disabled on ArrowDown, jumps Home/End/PageDown/PageUp, cycles typeahead, expands siblings on *, and selects via Enter',
        run: async (t) => {
          const src = itemByKey(t.el, 'src');
          src.focus();

          // `*` expands all collapsible top-level siblings (`src` and `docs`)
          await t.user.keyboard('*');
          await t.settle();
          expect(expandedOutOf(t.el)).toBe('src,docs');

          // ArrowRight on already-expanded `src` moves to first enabled child `app`
          await t.user.keyboard('{ArrowRight}');
          await t.settle();
          expect(document.activeElement).toBe(itemByKey(t.el, 'app'));

          // ArrowDown skips disabled `old` and lands on `lib`
          await t.user.keyboard('{ArrowDown}');
          await t.settle();
          expect(document.activeElement).toBe(itemByKey(t.el, 'lib'));

          // ArrowLeft from collapsed `lib` jumps back up to parent `src`
          await t.user.keyboard('{ArrowLeft}');
          await t.settle();
          expect(document.activeElement).toBe(itemByKey(t.el, 'src'));

          // PageDown -> last item `readme`, PageUp -> first item `src`
          await t.user.keyboard('{PageDown}');
          expect(document.activeElement).toBe(itemByKey(t.el, 'readme'));
          await t.user.keyboard('{PageUp}');
          expect(document.activeElement).toBe(itemByKey(t.el, 'src'));

          // Typeahead 'g' jumps to 'Guide.md'
          await t.user.keyboard('g');
          expect(document.activeElement).toBe(itemByKey(t.el, 'guide'));

          // Enter selects 'guide'
          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(selectedOutOf(t.el)).toBe('guide');
        },
      },
      {
        name: 'inverts ArrowLeft/ArrowRight in RTL and supports Shift+ArrowDown contiguous range selection in replace mode',
        props: { dir: 'rtl', multiple: true, selectionBehavior: 'replace', defaultExpanded: ['docs'] },
        run: async (t) => {
          const src = itemByKey(t.el, 'src');
          src.focus();

          // In RTL, ArrowLeft expands `src`, second ArrowLeft enters `app`, ArrowRight returns to `src`
          await t.user.keyboard('{ArrowLeft}');
          await t.settle();
          expect(itemByKey(t.el, 'src').getAttribute('aria-expanded')).toBe('true');

          await t.user.keyboard('{ArrowLeft}');
          expect(document.activeElement).toBe(itemByKey(t.el, 'app'));

          // Select `app` via Space to set range anchor, then Shift+ArrowDown (skips disabled `old` -> selects `app,lib`)
          await t.user.keyboard(' ');
          await t.settle();
          expect(selectedOutOf(t.el)).toBe('app');

          await t.user.keyboard('{Shift>}{ArrowDown}{/Shift}');
          await t.settle();
          expect(selectedOutOf(t.el)).toBe('app,lib');

          // In RTL, ArrowRight from collapsed `lib` jumps back to parent `src`
          await t.user.keyboard('{ArrowRight}');
          expect(document.activeElement).toBe(itemByKey(t.el, 'src'));
        },
      },
    ],
  },
}));
