import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const rootOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-primitives-avatar-root]')!;
const imgOf = (el: HTMLElement) => el.querySelector<HTMLImageElement>('[data-primitives-avatar-image]')!;
const fbOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-primitives-avatar-fallback]');

async function waitForLoaded(el: HTMLElement): Promise<void> {
  const deadline = Date.now() + 2000;
  while (rootOf(el).dataset['status'] !== 'loaded' && Date.now() < deadline)
    await new Promise(resolve => setTimeout(resolve, 10));
}

runComponentSpec(defineComponentSpec({
  name: 'avatar',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: rootOf,

  render: [
    {
      name: 'loads a valid image, sets data-status="loaded" and role="img", and hides the fallback',
      run: async (t) => {
        await waitForLoaded(t.el);
        await t.settle();

        const root = rootOf(t.el);
        const img = imgOf(t.el);
        expect(root.getAttribute('data-status')).toBe('loaded');
        expect(img.getAttribute('role')).toBe('img');
        expect(img.getAttribute('alt')).toBe('Ada Lovelace');
        expect(img.style.display).toBe('');
        expect(fbOf(t.el)).toBeNull();
      },
    },
    {
      name: 'keeps the image mounted with display:none and renders the fallback when src is empty or cleared',
      run: async (t) => {
        await waitForLoaded(t.el);
        await t.user.click(t.el.querySelector<HTMLElement>('[data-break]')!);
        await t.settle();

        expect(rootOf(t.el).getAttribute('data-status')).toBe('error');
        expect(imgOf(t.el).style.display).toBe('none');
        expect(fbOf(t.el)?.textContent?.trim()).toBe('AL');

        await t.user.click(t.el.querySelector<HTMLElement>('[data-restore]')!);
        await waitForLoaded(t.el);
        await t.settle();
        expect(rootOf(t.el).getAttribute('data-status')).toBe('loaded');
        expect(fbOf(t.el)).toBeNull();
      },
    },
    {
      name: 'preserves custom classes on root, image, and fallback in as="template"',
      usages: ['template'],
      props: { mode: 'empty' },
      run: (t) => {
        expect(rootOf(t.el).classList.contains('custom-av-root')).toBe(true);
        expect(imgOf(t.el).classList.contains('custom-av-img')).toBe(true);
        expect(fbOf(t.el)?.classList.contains('custom-av-fb')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('data-primitives-avatar-root');
      expect(html).toContain('data-status="loading"');
      expect(html).toContain('data-primitives-avatar-fallback');
    },
    afterHydrate: async (t) => {
      await waitForLoaded(t.el);
      await t.settle();
      expect(rootOf(t.el).getAttribute('data-status')).toBe('loaded');
    },
  },

  agent: null,

  a11y: {
    states: [
      {
        name: 'loaded image',
        run: async (t) => {
          await waitForLoaded(t.el);
        },
      },
      { name: 'fallback state (empty src)', props: { mode: 'empty' } },
    ],
    keyboard: [],
  },
}));
