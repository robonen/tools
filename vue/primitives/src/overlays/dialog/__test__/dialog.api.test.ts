import type { VueWrapper } from '@vue/test-utils';
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
} from '../index';

// VDOM-only API details (slot close helper, dev warnings, outside-interaction
// guards, programmatic-open focus restore, nested layer stack). Shared
// behavior across usages and renderers lives in `dialog.spec.ts`.

const wrappers: Array<VueWrapper<any>> = [];

afterEach(() => {
  while (wrappers.length) wrappers.pop()!.unmount();
  document.body.innerHTML = '';
  document.body.removeAttribute('style');
  delete document.body.dataset['dismissableBlocking'];
});

function track<T extends VueWrapper<any>>(w: T): T {
  wrappers.push(w);
  return w;
}

async function flush(): Promise<void> {
  await nextTick();
  await nextTick();
  await nextTick();
}

const $content = () => document.querySelector<HTMLElement>('[role="dialog"]');

function injectBodySibling(id: string): HTMLElement {
  const el = document.createElement('div');
  el.id = id;
  el.textContent = id;
  document.body.appendChild(el);
  return el;
}

function mountDialog(options: { defaultOpen?: boolean; modal?: boolean } = {}) {
  const Wrapper = defineComponent({
    setup() {
      return () => h(
        DialogRoot,
        { defaultOpen: options.defaultOpen, modal: options.modal ?? true },
        {
          default: () => [
            h(DialogTrigger, null, { default: () => 'Open' }),
            h(DialogPortal, null, {
              default: () => [
                h(DialogOverlay, { 'data-testid': 'overlay' }),
                h(DialogContent, null, {
                  default: () => [
                    h(DialogTitle, null, { default: () => 'Title' }),
                    h(DialogDescription, null, { default: () => 'Desc' }),
                    h(DialogClose, null, { default: () => 'Close' }),
                  ],
                }),
              ],
            }),
          ],
        },
      );
    },
  });

  return track(mount(Wrapper, { attachTo: document.body }));
}

describe('Dialog / root slot close helper', () => {
  it('exposes a close helper from the default slot', async () => {
    const Wrapper = defineComponent({
      setup() {
        return () => h(
          DialogRoot,
          { defaultOpen: true },
          {
            default: (slotProps: { open: boolean; close: () => void }) => [
              h('span', { 'data-testid': 'open-state' }, String(slotProps.open)),
              h('button', { 'data-testid': 'slot-close', onClick: () => slotProps.close() }, 'X'),
              h(DialogPortal, null, {
                default: () => h(DialogContent, null, {
                  default: () => h(DialogTitle, null, { default: () => 'T' }),
                }),
              }),
            ],
          },
        );
      },
    });
    track(mount(Wrapper, { attachTo: document.body }));
    await flush();

    expect($content()).toBeTruthy();
    document.querySelector<HTMLButtonElement>('[data-testid="slot-close"]')!.click();
    await flush();

    expect($content()).toBeNull();
    expect(document.querySelector('[data-testid="open-state"]')!.textContent).toBe('false');
  });
});

describe('Dialog / dev accessibility warnings', () => {
  it('warns when content has no title and stays silent when a title is present', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const NoTitle = defineComponent({
      setup: () => () => h(DialogRoot, { defaultOpen: true }, {
        default: () => h(DialogPortal, null, {
          default: () => h(DialogContent, null, { default: () => h('span', null, 'body') }),
        }),
      }),
    });
    const w = track(mount(NoTitle, { attachTo: document.body }));
    await flush();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('DialogTitle'));
    w.unmount();

    warn.mockClear();
    mountDialog({ defaultOpen: true });
    await flush();
    expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('DialogTitle'));
    warn.mockRestore();
  });
});

describe('Dialog / modal outside-interaction guards', () => {
  function fireOutsidePointerDown(button: number, ctrlKey = false): void {
    document.body.dispatchEvent(new PointerEvent('pointerdown', {
      bubbles: true,
      cancelable: true,
      button,
      ctrlKey,
    }));
  }

  it('ignores right-click, ctrl+left-click, and outside focusin while modal', async () => {
    const outside = injectBodySibling('outside-focusable');
    mountDialog({ defaultOpen: true, modal: true });
    await flush();

    fireOutsidePointerDown(2);
    await flush();
    expect($content()).toBeTruthy();

    fireOutsidePointerDown(0, true);
    await flush();
    expect($content()).toBeTruthy();

    outside.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    await flush();
    expect($content()).toBeTruthy();
  });
});

describe('Dialog / programmatic-open focus restore', () => {
  it('captures the active element when opened without a DialogTrigger and restores focus on close', async () => {
    const seed = injectBodySibling('seed-focus');
    seed.tabIndex = 0;
    seed.focus();
    expect(document.activeElement).toBe(seed);

    const open = ref(false);
    const Wrapper = defineComponent({
      setup: () => () => h(
        DialogRoot,
        { open: open.value, 'onUpdate:open': (v: boolean) => { open.value = v; } },
        {
          default: () => h(DialogPortal, null, {
            default: () => h(DialogContent, null, {
              default: () => [
                h(DialogTitle, null, { default: () => 'T' }),
                h('button', { id: 'inner-btn' }, 'Inner'),
              ],
            }),
          }),
        },
      ),
    });
    track(mount(Wrapper, { attachTo: document.body }));

    open.value = true;
    await flush();
    expect($content()).toBeTruthy();

    open.value = false;
    await flush();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    expect($content()).toBeNull();
    expect(document.activeElement).toBe(seed);
  });
});

describe('Dialog / nested dialogs (shared layer stack)', () => {
  it('Escape closes the top dialog only, then the one below', async () => {
    const log: string[] = [];
    const w = track(mount(defineComponent({
      setup: () => () => h(DialogRoot, { defaultOpen: true, 'onUpdate:open': (v: boolean) => log.push(`outer ${v}`) }, () => h(DialogContent, null, () => [
        h(DialogTitle, () => 'Outer'),
        h(DialogRoot, { defaultOpen: true, 'onUpdate:open': (v: boolean) => log.push(`inner ${v}`) }, () => h(DialogContent, { class: 'inner' }, () => h(DialogTitle, () => 'Inner'))),
      ])),
    }), { attachTo: document.body }));
    await flush();

    expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(2);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await nextTick();
    await new Promise(resolve => setTimeout(resolve));
    expect(log).toEqual(['inner false']);
    expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(1);
    expect(document.querySelector('.inner')).toBeNull();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await new Promise(resolve => setTimeout(resolve));
    expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(0);
    expect(() => w.unmount()).not.toThrow();
  });
});
