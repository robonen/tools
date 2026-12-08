import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const contentOf = (el: HTMLElement) => el.querySelector<HTMLElement>('.cc');
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/** Adds page CSS for the content for one scenario. */
function withCss(css: string, run: (t: SpecContext) => Promise<void>) {
  return async (t: SpecContext) => {
    const style = document.createElement('style');
    style.textContent = css;
    document.head.append(style);

    try {
      await run(t);
    }
    finally {
      style.remove();
    }
  };
}

async function closeAndCheckDelayed(t: SpecContext, longerThanMs: number) {
  await t.user.click(t.target);
  await t.settle();
  await t.user.click(t.target);
  await t.settle();
  expect(contentOf(t.el), 'content during its exit').not.toBeNull();
  expect(contentOf(t.el)!.dataset.state).toBe('closed');
  await wait(longerThanMs);
  await t.settle();
  expect(contentOf(t.el)).toBeNull();
}

runComponentSpec(defineComponentSpec({
  name: 'collapsible',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('button')!,

  render: [
    {
      name: 'starts closed, without the content',
      run: (t) => {
        expect(t.target.getAttribute('aria-expanded')).toBe('false');
        expect(t.target.dataset.state).toBe('closed');
        expect(t.target.hasAttribute('aria-controls')).toBe(false);
        expect(contentOf(t.el)).toBeNull();
      },
    },
    {
      name: 'opens and closes from the trigger',
      run: async (t) => {
        await t.user.click(t.target);
        await t.settle();
        const content = contentOf(t.el)!;
        expect(t.target.getAttribute('aria-expanded')).toBe('true');
        expect(t.target.getAttribute('aria-controls')).toBe(content.id);
        expect(content.dataset.state).toBe('open');
        expect(content.hidden).toBe(false);
        await t.user.click(t.target);
        await t.settle();
        expect(contentOf(t.el)).toBeNull();
      },
    },
    {
      name: 'carries the content size for CSS animations',
      run: async (t) => {
        await t.user.click(t.target);
        await t.settle();
        const content = contentOf(t.el)!;
        expect(Number.parseFloat(content.style.getPropertyValue('--collapsible-content-height'))).toBeGreaterThan(0);
        expect(Number.parseFloat(content.style.getPropertyValue('--collapsible-content-width'))).toBeGreaterThan(0);
      },
    },
    {
      name: 'does not animate in when open from the start',
      props: { defaultOpen: true },
      run: async (t) => {
        const content = contentOf(t.el)!;
        expect(content.dataset.state).toBe('open');
        expect(content.style.animationName).toBe('none');
        await t.user.click(t.target);
        await t.settle();
        expect(t.target.getAttribute('aria-expanded')).toBe('false');
      },
    },
    {
      name: 'stays put while disabled',
      props: { disabled: true },
      run: async (t) => {
        expect((t.target as HTMLButtonElement).disabled).toBe(true);
        expect(t.target.dataset.disabled).toBe('');
        t.target.click();
        await t.settle();
        expect(t.target.getAttribute('aria-expanded')).toBe('false');
      },
    },
    {
      name: 'updates v-model:open',
      usages: ['component', 'template'],
      run: async (t) => {
        await t.user.click(t.target);
        await t.settle();
        expect(t.el.querySelector('output')!.textContent).toBe('true');
      },
    },
    {
      name: 'keeps the attributes of the user element',
      usages: ['template'],
      run: t => expect(t.target.classList.contains('mine')).toBe(true),
    },
    {
      name: 'keeps closed content findable and opens when it is found',
      props: { unmountOnHide: false },
      run: async (t) => {
        const content = contentOf(t.el)!;
        expect(content.getAttribute('hidden')).toBe('until-found');
        expect(t.target.getAttribute('aria-controls')).toBe(content.id);
        content.dispatchEvent(new Event('beforematch'));
        await t.settle();
        expect(t.target.getAttribute('aria-expanded')).toBe('true');
        expect(content.hasAttribute('hidden')).toBe(false);
      },
    },
    {
      name: 'stays during a CSS exit animation',
      run: withCss(
        '@keyframes cc-out { to { opacity: 0 } } .cc[data-state="closed"] { animation: cc-out 150ms }',
        t => closeAndCheckDelayed(t, 300),
      ),
    },
    {
      name: 'stays during a CSS transition, `all` included',
      run: withCss(
        '.cc { transition: all 150ms } .cc[data-state="closed"] { opacity: 0 }',
        t => closeAndCheckDelayed(t, 300),
      ),
    },
    {
      name: 'leaves after the duration when a transition never runs',
      run: withCss(
        '.cc { transition: opacity 100ms }',
        t => closeAndCheckDelayed(t, 250),
      ),
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('aria-expanded="false"');
      expect(html).not.toContain('Shipping takes');
    },
    afterHydrate: async (t) => {
      await t.user.click(t.target);
      await t.settle();
      expect(contentOf(t.el)).not.toBeNull();
    },
  },

  agent: {
    kind: 'collapsible',
    label: 'Details',
    state: { open: false, actions: ['setOpen'] },
    steps: [
      { action: 'setOpen', args: [true], state: { open: true } },
      { action: 'setOpen', args: [false], state: { open: false } },
    ],
  },

  a11y: {
    states: [
      { name: 'closed' },
      { name: 'open', props: { defaultOpen: true } },
      { name: 'disabled', props: { disabled: true } },
      { name: 'closed, kept findable', props: { unmountOnHide: false } },
    ],
    keyboard: [
      {
        name: 'Tab reaches the trigger',
        run: async (t) => {
          (document.activeElement as HTMLElement | null)?.blur();
          await t.user.tab();
          expect(document.activeElement).toBe(t.target);
        },
      },
      {
        name: 'Enter and Space toggle',
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(t.target.getAttribute('aria-expanded')).toBe('true');
          await t.user.keyboard('{Space}');
          await t.settle();
          expect(t.target.getAttribute('aria-expanded')).toBe('false');
        },
      },
    ],
  },
}));
