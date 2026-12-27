import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const cutOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('.btn-cut')!;
const pasteOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('.btn-paste')!;
const saveOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('.btn-save')!;
const boldOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('.tog-bold')!;
const italicOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('.tog-italic')!;
const leftOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('.tog-left')!;
const centerOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('.tog-center')!;
const helpOf = (el: HTMLElement) => el.querySelector<HTMLAnchorElement>('.link-help')!;
const sepOf = (el: HTMLElement) => el.querySelector<HTMLElement>('.sep-1')!;
const beforeOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('.before')!;
const afterOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('.after')!;
const readOut = (el: HTMLElement, attr: string) => el.querySelector(`[data-${attr}]`)!.textContent;

runComponentSpec(defineComponentSpec({
  name: 'toolbar',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('.toolbar')!,

  render: [
    {
      name: 'renders role=toolbar with a single roving tab stop across buttons, toggles, and links, and an auto-inverted separator',
      run: (t) => {
        expect(t.target.getAttribute('role')).toBe('toolbar');
        expect(t.target.getAttribute('aria-orientation')).toBe('horizontal');
        expect(t.target.getAttribute('tabindex')).toBe('0');

        expect(cutOf(t.el).tabIndex).toBe(0);
        expect(pasteOf(t.el).tabIndex).toBe(-1);
        expect(pasteOf(t.el).disabled).toBe(true);
        expect(saveOf(t.el).tabIndex).toBe(-1);
        expect(boldOf(t.el).tabIndex).toBe(-1);
        expect(italicOf(t.el).tabIndex).toBe(-1);
        expect(leftOf(t.el).tabIndex).toBe(-1);
        expect(centerOf(t.el).tabIndex).toBe(-1);
        expect(helpOf(t.el).tabIndex).toBe(-1);

        const sep = sepOf(t.el);
        expect(sep.getAttribute('role')).toBe('separator');
        expect(sep.getAttribute('aria-orientation')).toBe('vertical');
        expect(sep.getAttribute('data-orientation')).toBe('vertical');
      },
    },
    {
      name: 'vertical toolbar sets vertical aria-orientation and horizontal separator; decorative separator uses role=none',
      props: { orientation: 'vertical', decorativeSeparator: true },
      run: (t) => {
        expect(t.target.getAttribute('aria-orientation')).toBe('vertical');
        expect(t.target.getAttribute('data-orientation')).toBe('vertical');

        const sep = sepOf(t.el);
        expect(sep.getAttribute('role')).toBe('none');
        expect(sep.hasAttribute('aria-orientation')).toBe(false);
        expect(sep.getAttribute('data-orientation')).toBe('horizontal');
      },
    },
    {
      name: 'activates buttons, multiple toggles, single-choice radio toggles, and links',
      run: async (t) => {
        await t.user.click(cutOf(t.el));
        expect(readOut(t.el, 'last')).toBe('cut');

        await t.user.click(italicOf(t.el));
        expect(readOut(t.el, 'marks')).toBe('bold,italic');
        expect(italicOf(t.el).getAttribute('data-state')).toBe('on');

        await t.user.click(centerOf(t.el));
        expect(readOut(t.el, 'align')).toBe('center');
        expect(leftOf(t.el).getAttribute('data-state')).toBe('off');
        expect(centerOf(t.el).getAttribute('data-state')).toBe('on');

        await t.user.click(helpOf(t.el));
        expect(readOut(t.el, 'last')).toBe('help');
      },
    },
    {
      name: 'disabled toolbar disables every control and drops out of the tab sequence',
      props: { disabled: true },
      run: (t) => {
        expect(t.target.getAttribute('tabindex')).toBe('-1');
        expect(t.target.getAttribute('data-disabled')).toBe('');
        expect(cutOf(t.el).disabled).toBe(true);
        expect(boldOf(t.el).disabled).toBe(true);
        expect(helpOf(t.el).getAttribute('aria-disabled')).toBe('true');
      },
    },
    {
      name: 'preserves user element classes in template mode',
      usages: ['template'],
      run: (t) => {
        expect(t.target.classList.contains('custom-toolbar')).toBe(true);
        expect(cutOf(t.el).classList.contains('custom-btn')).toBe(true);
        expect(sepOf(t.el).classList.contains('custom-sep')).toBe(true);
        expect(t.el.querySelector('.style-group')!.classList.contains('custom-group')).toBe(true);
        expect(boldOf(t.el).classList.contains('custom-toggle')).toBe(true);
        expect(helpOf(t.el).classList.contains('custom-link')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="toolbar"');
      expect(html).toContain('role="separator"');
      expect(html).toContain('aria-orientation="vertical"');
    },
    afterHydrate: async (t) => {
      await t.user.click(italicOf(t.el));
      await t.settle();
      expect(readOut(t.el, 'marks')).toBe('bold,italic');
    },
  },

  agent: {
    kind: 'toolbar',
    label: 'Text formatting',
    state: { actions: ['press'], buttons: ['Cut', 'Paste', 'Save', 'Bold', 'Italic', 'Left', 'Center'] },
    steps: [
      { action: 'press', args: ['Save'], state: { buttons: ['Cut', 'Paste', 'Bold', 'Italic', 'Left', 'Center'] } },
    ],
  },

  a11y: {
    states: [
      { name: 'horizontal' },
      { name: 'vertical', props: { orientation: 'vertical' } },
      { name: 'decorative separators', props: { decorativeSeparator: true } },
      { name: 'disabled', props: { disabled: true } },
    ],
    keyboard: [
      {
        name: 'Tab enters on active item, ArrowRight/ArrowLeft/Home/End roam across buttons, toggle groups, and links while skipping disabled, Space activates link, and Tab/Shift+Tab exit cleanly',
        run: async (t) => {
          beforeOf(t.el).focus();
          await t.user.tab();
          expect(document.activeElement).toBe(cutOf(t.el));

          // Skips disabled Paste and lands on Save.
          await t.user.keyboard('{ArrowRight}');
          expect(document.activeElement).toBe(saveOf(t.el));
          expect(readOut(t.el, 'stop')).toBe('tb-save');

          // Moves seamlessly into ToolbarToggleGroup items.
          await t.user.keyboard('{ArrowRight}');
          expect(document.activeElement).toBe(boldOf(t.el));

          // End jumps to ToolbarLink; Space activates the link.
          await t.user.keyboard('{End}');
          expect(document.activeElement).toBe(helpOf(t.el));
          await t.user.keyboard(' ');
          expect(readOut(t.el, 'last')).toBe('help');

          // Wrap around from last item to first enabled item.
          await t.user.keyboard('{ArrowRight}');
          expect(document.activeElement).toBe(cutOf(t.el));

          // Shift+Tab exits backward to Before in one step (does not trap on toolbar container).
          await t.user.tab({ shift: true });
          expect(document.activeElement).toBe(beforeOf(t.el));

          // Tab re-enters on the active stop (Cut), and Tab forward exits to After in one step.
          await t.user.tab();
          expect(document.activeElement).toBe(cutOf(t.el));
          await t.user.tab();
          expect(document.activeElement).toBe(afterOf(t.el));
        },
      },
      {
        name: 'supports vertical ArrowDown/ArrowUp and RTL ArrowLeft/ArrowRight',
        props: { orientation: 'vertical' },
        run: async (t) => {
          cutOf(t.el).focus();
          await t.user.keyboard('{ArrowDown}');
          expect(document.activeElement).toBe(saveOf(t.el));

          await t.user.keyboard('{ArrowUp}');
          expect(document.activeElement).toBe(cutOf(t.el));
        },
      },
      {
        name: 'reverses horizontal arrows in RTL',
        props: { dir: 'rtl' },
        run: async (t) => {
          cutOf(t.el).focus();
          await t.user.keyboard('{ArrowLeft}');
          expect(document.activeElement).toBe(saveOf(t.el));
        },
      },
    ],
  },
}));
