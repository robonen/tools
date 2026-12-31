import type { VueWrapper } from '@vue/test-utils';
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import {
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarPortal,
  MenubarRoot,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarTrigger,
} from '../index';

// VDOM-only API details (slot `modelValue`, disabled first-trigger tabstop,
// `data-highlighted` focus/blur, `loop=false` boundaries, custom `align="end"`,
// macOS ctrl+click guard, uncontrolled `MenubarSub`). Shared behavior lives in
// `menubar.spec.ts`.

const wrappers: Array<VueWrapper<any>> = [];

afterEach(() => {
  while (wrappers.length)
    wrappers.pop()!.unmount();
  document.body.innerHTML = '';
  document.body.style.pointerEvents = '';
});

function track<T extends VueWrapper<any>>(w: T): T {
  wrappers.push(w);
  return w;
}

const keydown = (el: Element, key: string, init: KeyboardEventInit = {}) =>
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));
const triggers = () => [...document.querySelectorAll<HTMLElement>('[data-value]')];
const content = () => document.querySelector<HTMLElement>('[role="menu"]');

function mountFull(opts: { dir?: 'ltr' | 'rtl'; loop?: boolean; disabled?: string[] } = {}) {
  const labels = ['File', 'Edit', 'View'];
  const disabled = new Set(opts.disabled ?? []);
  return track(mount(defineComponent({
    setup: () => () => h(MenubarRoot, { dir: opts.dir, loop: opts.loop }, {
      default: () => labels.map(label => h(MenubarMenu, { value: label.toLowerCase() }, {
        default: () => [
          h(MenubarTrigger, { disabled: disabled.has(label.toLowerCase()) }, { default: () => label }),
          h(MenubarPortal, null, {
            default: () => h(MenubarContent, null, {
              default: () => h(MenubarItem, null, { default: () => `${label} item` }),
            }),
          }),
        ],
      })),
    }),
  }), { attachTo: document.body }));
}

describe('Menubar / VDOM API details', () => {
  it('exposes the open menu value through the default slot', async () => {
    const seen = ref<string | undefined>('untouched');
    track(mount(defineComponent({
      setup: () => () => h(MenubarRoot, { defaultValue: 'edit' }, {
        default: (slotProps: { modelValue: string | undefined }) => {
          seen.value = slotProps.modelValue;
          return h(MenubarMenu, { value: 'edit' }, {
            default: () => h(MenubarTrigger, null, { default: () => 'Edit' }),
          });
        },
      }),
    }), { attachTo: document.body }));
    await nextTick();
    expect(seen.value).toBe('edit');
  });

  it('skips disabled first trigger for tab stop and tracks data-highlighted on focus/blur', async () => {
    const w1 = mountFull({ disabled: ['file'] });
    await nextTick();
    expect(triggers()[0]!.getAttribute('tabindex')).toBe('-1');
    expect(triggers()[1]!.getAttribute('tabindex')).toBe('0');
    w1.unmount();

    mountFull();
    const [file] = triggers();
    expect(file!.hasAttribute('data-highlighted')).toBe(false);
    file!.focus();
    await nextTick();
    expect(file!.hasAttribute('data-highlighted')).toBe(true);
    file!.blur();
    await nextTick();
    expect(file!.hasAttribute('data-highlighted')).toBe(false);
  });

  it('stays put at the end when loop=false (both closed triggers and open cross-menu)', async () => {
    mountFull({ loop: false });
    const all = triggers();
    const last = all.at(-1)!;
    last.focus();
    keydown(last, 'ArrowRight');
    await nextTick();
    expect(document.activeElement).toBe(last);

    keydown(last, 'Enter');
    await nextTick();
    await nextTick();
    keydown(content()!, 'ArrowRight');
    await nextTick();
    await nextTick();
    expect(triggers().at(-1)!.getAttribute('data-state')).toBe('open');
  });

  it('honors consumer align="end" and ignores macOS ctrl+click', async () => {
    const w1 = track(mount(defineComponent({
      setup: () => () => h(MenubarRoot, { defaultValue: 'file' }, {
        default: () => h(MenubarMenu, { value: 'file' }, {
          default: () => [
            h(MenubarTrigger, null, { default: () => 'File' }),
            h(MenubarPortal, null, {
              default: () => h(MenubarContent, { align: 'end' }, {
                default: () => h(MenubarItem, null, { default: () => 'x' }),
              }),
            }),
          ],
        }),
      }),
    }), { attachTo: document.body }));
    await nextTick();
    await nextTick();
    expect(content()!.getAttribute('data-align')).toBe('end');
    w1.unmount();

    mountFull();
    const [file] = triggers();
    file!.dispatchEvent(new PointerEvent('pointerdown', { button: 0, ctrlKey: true, bubbles: true, cancelable: true }));
    await nextTick();
    expect(file!.getAttribute('data-state')).toBe('closed');

    file!.dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true, cancelable: true }));
    await nextTick();
    await nextTick();
    expect(file!.getAttribute('data-state')).toBe('open');
  });

  it('honors defaultOpen on uncontrolled MenubarSub', async () => {
    const mountSub = (defaultOpen?: boolean) => track(mount(defineComponent({
      setup: () => () => h(MenubarRoot, { defaultValue: 'file' }, {
        default: () => h(MenubarMenu, { value: 'file' }, {
          default: () => [
            h(MenubarTrigger, null, { default: () => 'File' }),
            h(MenubarPortal, null, {
              default: () => h(MenubarContent, null, {
                default: () => h(MenubarSub, { defaultOpen }, {
                  default: () => [
                    h(MenubarSubTrigger, null, { default: () => 'More' }),
                    h(MenubarPortal, null, {
                      default: () => h(MenubarSubContent, null, {
                        default: () => h(MenubarItem, null, { default: () => 'Deep' }),
                      }),
                    }),
                  ],
                }),
              }),
            }),
          ],
        }),
      }),
    }), { attachTo: document.body }));

    const w1 = mountSub(true);
    await nextTick();
    await nextTick();
    expect(document.querySelector<HTMLElement>('[data-primitives-menubar-subtrigger]')!.getAttribute('data-state')).toBe('open');
    w1.unmount();

    mountSub();
    await nextTick();
    await nextTick();
    expect(document.querySelector<HTMLElement>('[data-primitives-menubar-subtrigger]')!.getAttribute('data-state')).toBe('closed');
  });
});
