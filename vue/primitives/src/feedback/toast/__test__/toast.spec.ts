import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const toastOf = (t: SpecContext, selector = '.toast-first') =>
  t.el.querySelector<HTMLElement>(selector);
const closeOf = (t: SpecContext, selector = '.close-first') =>
  t.el.querySelector<HTMLButtonElement>(selector)!;
const actionOf = (t: SpecContext) =>
  t.el.querySelector<HTMLButtonElement>('.action-first')!;
const announceOf = (t: SpecContext) =>
  t.el.querySelector<HTMLElement>('[data-primitives-toast-announce]');
const nextFrames = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });

function dispatchPointer(el: HTMLElement, type: string, clientX: number, clientY: number) {
  el.dispatchEvent(new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    button: 0,
    pointerId: 1,
    pointerType: 'mouse',
    clientX,
    clientY,
  }));
}

runComponentSpec(defineComponentSpec({
  name: 'toast',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[data-primitives-toast-viewport]')!,

  render: [
    {
      name: 'renders labeled viewport region and open status toast with ARIA title/description wiring',
      props: { viewportLabel: 'Alerts ({hotkey})', hotkey: ['F8'] },
      run: (t) => {
        expect(t.target.getAttribute('role')).toBe('region');
        expect(t.target.getAttribute('aria-label')).toBe('Alerts (F8)');
        expect(t.target.getAttribute('tabindex')).toBe('-1');

        const toast = toastOf(t)!;
        expect(toast).not.toBeNull();
        expect(toast.getAttribute('role')).toBe('status');
        expect(toast.getAttribute('aria-live')).toBe('off');
        expect(toast.getAttribute('tabindex')).toBe('-1');
        expect(toast.dataset.state).toBe('open');
        expect(toast.dataset.type).toBe('background');

        const titleEl = document.getElementById(toast.getAttribute('aria-labelledby')!);
        const descEl = document.getElementById(toast.getAttribute('aria-describedby')!);
        expect(titleEl?.textContent?.trim()).toBe('Message archived');
        expect(descEl?.textContent?.trim()).toBe('Moved Weekly digest to archive.');

        expect(closeOf(t).getAttribute('type')).toBe('button');
        expect(actionOf(t).getAttribute('type')).toBe('button');
        expect(actionOf(t).getAttribute('aria-label')).toBe('Undo archiving');
      },
    },
    {
      name: 'mounts deferred hidden announce live region excluding close icon and substituting altText',
      props: { type: 'foreground' },
      run: async (t) => {
        await nextFrames();
        await t.settle();

        const announce = announceOf(t)!;
        expect(announce).not.toBeNull();
        expect(announce.getAttribute('aria-live')).toBe('assertive');
        const text = announce.textContent ?? '';
        expect(text).toContain('Notifications');
        expect(text).toContain('Message archived');
        expect(text).toContain('Moved Weekly digest to archive.');
        expect(text).toContain('just now');
        expect(text).toContain('Undo archiving');
        expect(text).not.toContain('2s');
        expect(text).not.toContain('×');
      },
    },
    {
      name: 'ToastClose dismisses the toast, updates v-model:open, and returns focus to the viewport',
      run: async (t) => {
        const closeBtn = closeOf(t);
        closeBtn.focus();
        await t.user.click(closeBtn);
        await t.settle();

        expect(toastOf(t)).toBeNull();
        expect(t.el.querySelector('output')!.textContent).toBe('false');
        expect(document.activeElement).toBe(t.target);

        // Re-open via trigger button
        await t.user.click(t.el.querySelector<HTMLElement>('.before-btn')!);
        await t.settle();
        expect(toastOf(t)).not.toBeNull();
      },
    },
    {
      name: 'ToastAction triggers action and closes the toast',
      run: async (t) => {
        await t.user.click(actionOf(t));
        await t.settle();
        expect(toastOf(t)).toBeNull();
        expect(t.el.querySelector('output')!.textContent).toBe('false');
      },
    },
    {
      name: 'Escape on a focused toast closes it and returns focus to the viewport',
      run: async (t) => {
        toastOf(t)!.focus();
        await t.user.keyboard('{Escape}');
        await t.settle();

        expect(toastOf(t)).toBeNull();
        expect(document.activeElement).toBe(t.target);
      },
    },
    {
      name: 'starts closed when defaultOpen is false, and stays mounted when forceMount is true',
      props: { defaultOpen: false },
      run: (t) => {
        expect(toastOf(t)).toBeNull();
      },
    },
    {
      name: 'forceMount keeps closed toast in DOM with data-state="closed"',
      props: { defaultOpen: false, forceMount: true },
      run: (t) => {
        const toast = toastOf(t)!;
        expect(toast).not.toBeNull();
        expect(toast.dataset.state).toBe('closed');
      },
    },
    {
      name: 'dismisses via pointer swipe exceeding threshold, and respects disableSwipe',
      props: { swipeDirection: 'right', swipeThreshold: 20 },
      run: async (t) => {
        const toast = toastOf(t)!;
        dispatchPointer(toast, 'pointerdown', 0, 0);
        dispatchPointer(toast, 'pointermove', 12, 0);
        expect(toast.getAttribute('data-swipe')).toBe('start');
        dispatchPointer(toast, 'pointermove', 45, 0);
        expect(toast.getAttribute('data-swipe')).toBe('move');
        expect(toast.style.getPropertyValue('--primitives-toast-swipe-move-x')).toBe('45px');
        dispatchPointer(toast, 'pointerup', 45, 0);
        await t.settle();

        expect(toastOf(t)).toBeNull();
      },
    },
    {
      name: 'disableSwipe ignores pointer drag gestures',
      props: { disableSwipe: true },
      run: async (t) => {
        const toast = toastOf(t)!;
        dispatchPointer(toast, 'pointerdown', 0, 0);
        dispatchPointer(toast, 'pointermove', 60, 0);
        dispatchPointer(toast, 'pointerup', 60, 0);
        await t.settle();

        expect(toastOf(t)).not.toBeNull();
        expect(toast.hasAttribute('data-swipe')).toBe(false);
      },
    },
    {
      name: 'keeps the attributes of user elements in as="template"',
      usages: ['template'],
      run: (t) => {
        expect(t.target.classList.contains('mine')).toBe(true);
        expect(toastOf(t)!.classList.contains('mine-toast')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="region"');
      expect(html).toContain('role="status"');
      expect(html).toContain('Message archived');
      expect(html).not.toContain('data-primitives-toast-announce=""');
    },
    afterHydrate: async (t) => {
      await nextFrames();
      await t.settle();
      expect(announceOf(t)).not.toBeNull();
      await t.user.click(closeOf(t));
      await t.settle();
      expect(toastOf(t)).toBeNull();
    },
  },

  agent: {
    kind: 'toast',
    label: 'Message archived',
    props: { forceMount: true },
    state: { open: true, type: 'background' },
    steps: [
      { action: 'dismiss', state: { open: false } },
      { action: 'setOpen', args: [true], state: { open: true } },
    ],
  },

  a11y: {
    context: t => t.el,
    states: [
      { name: 'open (background)', run: async (t) => { await nextFrames(); } },
      { name: 'open (foreground)', props: { type: 'foreground' }, run: async (t) => { await nextFrames(); } },
      { name: 'multiple toasts', props: { showSecond: true }, run: async (t) => { await nextFrames(); } },
      { name: 'closed', props: { defaultOpen: false } },
    ],
    keyboard: [
      {
        name: 'F8 focuses viewport, Tab traverses newest-to-oldest and exits cleanly without looping',
        props: { showSecond: true, hotkey: ['F8'] },
        run: async (t) => {
          const beforeBtn = t.el.querySelector<HTMLElement>('.before-btn')!;
          const afterBtn = t.el.querySelector<HTMLElement>('.after-btn')!;
          const toast1 = toastOf(t, '.toast-first')!;
          const toast2 = toastOf(t, '.toast-second')!;
          const close2 = closeOf(t, '.close-second');
          const action1 = actionOf(t);
          const close1 = closeOf(t, '.close-first');

          beforeBtn.focus();
          await t.user.keyboard('{F8}');
          expect(document.activeElement).toBe(t.target);

          // Newest toast (toast2) comes first, then oldest toast (toast1), then afterBtn!
          await t.user.tab();
          expect(document.activeElement).toBe(toast2);
          await t.user.tab();
          expect(document.activeElement).toBe(close2);
          await t.user.tab();
          expect(document.activeElement).toBe(toast1);
          await t.user.tab();
          expect(document.activeElement).toBe(action1);
          await t.user.tab();
          expect(document.activeElement).toBe(close1);
          await t.user.tab();
          expect(document.activeElement).toBe(afterBtn);
        },
      },
    ],
  },
}));
