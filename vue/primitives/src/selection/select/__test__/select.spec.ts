import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const triggerOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('.sel-trigger')!;
const valueNodeOf = (el: HTMLElement) => el.querySelector<HTMLElement>('.sel-value')!;
const iconOf = (el: HTMLElement) => el.querySelector<HTMLElement>('.sel-icon')!;
const formOf = (el: HTMLElement) => el.querySelector<HTMLFormElement>('.sel-form')!;
const contentOf = () => document.body.querySelector<HTMLElement>('.sel-content');
const viewportOf = () => document.body.querySelector<HTMLElement>('.sel-viewport');
const arrowOf = () => document.body.querySelector<HTMLElement>('.sel-arrow');
const itemOf = (name: string) => document.body.querySelector<HTMLElement>(`.item-${name}`)!;
const readOut = (el: HTMLElement, attr: string) => el.querySelector(`output[data-${attr}]`)!.textContent;
const frame = () => new Promise(resolve => requestAnimationFrame(() => resolve(undefined)));

async function openSelect(t: SpecContext) {
  await t.user.click(triggerOf(t.el));
  await t.settle();
  await frame();
  await t.settle();
}

runComponentSpec(defineComponentSpec({
  name: 'select',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('.sel-trigger')!,
  hover: true,

  render: [
    {
      name: 'renders combobox trigger with placeholder, zero portaled content while closed, and initial label without opening',
      run: (t) => {
        const trig = triggerOf(t.el);
        expect(trig.getAttribute('role')).toBe('combobox');
        expect(trig.getAttribute('aria-expanded')).toBe('false');
        expect(trig.hasAttribute('aria-controls')).toBe(false);
        expect(trig.getAttribute('data-state')).toBe('closed');
        expect(trig.getAttribute('data-placeholder')).toBe('');
        expect(valueNodeOf(t.el).textContent?.trim()).toBe('Pick a fruit…');
        expect(iconOf(t.el).getAttribute('aria-hidden')).toBe('true');
        expect(contentOf()).toBeNull();
      },
    },
    {
      name: 'shows selected label on initial paint without opening when defaultValue is set',
      props: { defaultValue: 'cherry' },
      run: (t) => {
        expect(contentOf()).toBeNull();
        expect(triggerOf(t.el).hasAttribute('data-placeholder')).toBe(false);
        expect(valueNodeOf(t.el).textContent?.trim()).toBe('Cherry');
      },
    },
    {
      name: 'opens item-aligned listbox, focuses selected item, injects viewport stylesheet, and closes on single selection',
      props: { defaultValue: 'apple' },
      run: async (t) => {
        await openSelect(t);
        const trig = triggerOf(t.el);
        const content = contentOf()!;
        const vp = viewportOf()!;
        const apple = itemOf('apple');

        expect(content).not.toBeNull();
        expect(content.getAttribute('role')).toBe('listbox');
        expect(trig.getAttribute('aria-expanded')).toBe('true');
        expect(trig.getAttribute('aria-controls')).toBe(content.id);
        expect(vp.getAttribute('role')).toBe('presentation');
        expect(document.head.querySelector('#primitives-select-viewport')).not.toBeNull();
        expect(arrowOf()).toBeNull();

        expect(apple.getAttribute('aria-selected')).toBe('true');
        expect(apple.getAttribute('data-state')).toBe('checked');
        expect(apple.querySelector('.sel-ind')).not.toBeNull();
        expect(document.activeElement).toBe(apple);

        await t.user.click(itemOf('banana'));
        await t.settle();
        expect(readOut(t.el, 'value')).toBe('banana');
        expect(valueNodeOf(t.el).textContent?.trim()).toBe('Banana');
        expect(contentOf()).toBeNull();
        expect(document.activeElement).toBe(trig);
      },
    },
    {
      name: 'supports popper positioning with arrow and CSS size variables, plus multiple selection and native form submission',
      props: { position: 'popper', multiple: true, name: 'fruits', required: true, defaultValue: ['cherry'] },
      run: async (t) => {
        const form = formOf(t.el);
        expect(new FormData(form).getAll('fruits')).toEqual(['cherry']);
        expect(form.checkValidity()).toBe(true);

        await openSelect(t);
        const content = contentOf()!;
        expect(arrowOf()).not.toBeNull();
        expect(content.style.getPropertyValue('--primitives-select-trigger-width')).toBe('var(--popper-anchor-width)');

        // Multiple mode toggles membership and stays open!
        await t.user.click(itemOf('banana'));
        await t.settle();
        expect(contentOf()).not.toBeNull();
        expect(readOut(t.el, 'value')).toBe('cherry,banana');
        expect(valueNodeOf(t.el).textContent?.trim()).toBe('Cherry, Banana');
        expect(new FormData(form).getAll('fruits')).toEqual(['cherry', 'banana']);

        // Deselect both -> required validation fails.
        await t.user.click(itemOf('cherry'));
        await t.user.click(itemOf('banana'));
        await t.settle();
        expect(form.checkValidity()).toBe(false);

        // Escape closes popup, and form.reset() restores initial defaultValue!
        await t.user.keyboard('{Escape}');
        await t.settle();
        expect(contentOf()).toBeNull();

        form.reset();
        await t.settle();
        expect(readOut(t.el, 'value')).toBe('cherry');
        expect(new FormData(form).getAll('fruits')).toEqual(['cherry']);
      },
    },
    {
      name: 'preserves user element classes in template mode',
      usages: ['template'],
      props: { position: 'popper', defaultValue: 'cherry' },
      run: async (t) => {
        expect(triggerOf(t.el).classList.contains('custom-trigger')).toBe(true);
        expect(valueNodeOf(t.el).classList.contains('custom-value')).toBe(true);
        expect(iconOf(t.el).classList.contains('custom-icon')).toBe(true);

        await openSelect(t);
        expect(contentOf()!.classList.contains('custom-content')).toBe(true);
        expect(viewportOf()!.classList.contains('custom-viewport')).toBe(true);
        expect(document.body.querySelector('.sel-group-berries')!.classList.contains('custom-group')).toBe(true);
        expect(document.body.querySelector('.sel-label-berries')!.classList.contains('custom-label')).toBe(true);
        expect(itemOf('cherry').classList.contains('custom-item')).toBe(true);
        expect(document.body.querySelector('.txt-cherry')!.classList.contains('custom-text')).toBe(true);
        expect(itemOf('cherry').querySelector('.sel-ind')!.classList.contains('custom-ind')).toBe(true);
        expect(document.body.querySelector('.sel-sep')!.classList.contains('custom-sep')).toBe(true);
        expect(arrowOf()!.classList.contains('custom-arrow')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="combobox"');
      expect(html).toContain('Pick a fruit…');
      // Closed popup renders nothing on the server!
      expect(html).not.toContain('role="listbox"');
    },
    afterHydrate: async (t) => {
      await openSelect(t);
      await t.user.click(itemOf('apple'));
      await t.settle();
      expect(readOut(t.el, 'value')).toBe('apple');
    },
  },

  agent: {
    kind: 'select',
    label: 'Fruit',
    state: { value: null, open: false, actions: ['setOpen', 'setValue'] },
    steps: [
      { action: 'setValue', args: ['Cherry'], state: { value: 'cherry', open: false } },
      { action: 'setOpen', args: [true], state: { value: 'cherry', open: true } },
      { action: 'setValue', args: ['banana'], state: { value: 'banana', open: false } },
    ],
  },

  a11y: {
    context: () => document.body,
    states: [
      { name: 'closed empty with placeholder' },
      { name: 'closed with committed value', props: { defaultValue: 'cherry' } },
      { name: 'open item-aligned', props: { defaultValue: 'apple' }, run: openSelect },
      { name: 'open popper with arrow and groups', props: { position: 'popper', defaultValue: 'cherry' }, run: openSelect },
      { name: 'multiple and disabled', props: { multiple: true, disabled: true, defaultValue: ['apple'] } },
    ],
    keyboard: [
      {
        name: 'cycles typeahead on closed trigger without opening, opens via ArrowDown, skips disabled options, prevents Tab, and selects via Enter',
        run: async (t) => {
          const trig = triggerOf(t.el);
          trig.focus();

          // Type-to-select on closed trigger: 'c' selects Cherry, second 'c' cycles to Cloudberry without opening!
          await t.user.keyboard('c');
          await t.settle();
          expect(contentOf()).toBeNull();
          expect(readOut(t.el, 'value')).toBe('cherry');

          await t.user.keyboard('c');
          await t.settle();
          expect(contentOf()).toBeNull();
          expect(readOut(t.el, 'value')).toBe('cloudberry');

          // ArrowDown opens and focuses selected item ('cloudberry').
          await t.user.keyboard('{ArrowDown}');
          await t.settle();
          await frame();
          await t.settle();
          expect(contentOf()).not.toBeNull();
          expect(document.activeElement).toBe(itemOf('cloudberry'));

          // ArrowDown moves to Apple; next ArrowDown skips disabled Apricot and lands on Banana!
          await t.user.keyboard('{ArrowDown}');
          expect(document.activeElement).toBe(itemOf('apple'));
          await t.user.keyboard('{ArrowDown}');
          expect(document.activeElement).toBe(itemOf('banana'));

          // Tab is trapped/prevented inside open listbox.
          await t.user.tab();
          expect(document.activeElement).toBe(itemOf('banana'));

          // Home jumps to Cherry; Enter selects Cherry, closes, and restores focus to trigger.
          await t.user.keyboard('{Home}');
          expect(document.activeElement).toBe(itemOf('cherry'));
          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(readOut(t.el, 'value')).toBe('cherry');
          expect(contentOf()).toBeNull();
          expect(document.activeElement).toBe(trig);
        },
      },
      {
        name: 'supports RTL item-aligned placement and loop=true keyboard wrap',
        props: { dir: 'rtl', loop: true, defaultValue: 'cherry' },
        run: async (t) => {
          await openSelect(t);
          expect(contentOf()!.getAttribute('dir')).toBe('rtl');
          expect(document.activeElement).toBe(itemOf('cherry'));

          await t.user.keyboard('{ArrowUp}');
          expect(document.activeElement).toBe(itemOf('banana'));
        },
      },
    ],
  },
}));
