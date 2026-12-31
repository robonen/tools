import type { VueWrapper } from '@vue/test-utils';
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick } from 'vue';
import {
  NavigationMenuContent,
  NavigationMenuIndicator,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuRoot,
  NavigationMenuSub,
  NavigationMenuTrigger,
  NavigationMenuViewport,
} from '../index';

// VDOM-only API details (`as` polymorphism, `disableOutsidePointerEvents`,
// click-close hover guard, `onSelect` `preventDefault`, trigger Enter/Space
// close, and nested `NavigationMenuSub`). Shared behavior lives in
// `navigation-menu.spec.ts`.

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

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const press = (el: Element, key: string) =>
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

function mountMenu(opts: {
  withViewport?: boolean;
  contentProps?: Record<string, unknown>;
  contentSlot?: () => any;
  rootProps?: Record<string, unknown>;
  triggerProps?: Record<string, unknown>;
  itemProps?: Record<string, unknown>;
  listProps?: Record<string, unknown>;
} = {}) {
  const { withViewport = true, contentProps = {}, contentSlot, rootProps = {}, triggerProps = {}, itemProps = {}, listProps = {} } = opts;
  const Harness = defineComponent({
    setup: () => () => h(NavigationMenuRoot, rootProps, {
      default: () => [
        h(NavigationMenuList, listProps, {
          default: () => ['products', 'company'].map(value =>
            h(NavigationMenuItem, { value, ...itemProps }, {
              default: () => [
                h(NavigationMenuTrigger, { 'data-testid': `trigger-${value}`, ...triggerProps }, { default: () => value }),
                h(NavigationMenuContent, { 'data-testid': `content-${value}`, ...contentProps }, {
                  default: contentSlot ?? (() => h(NavigationMenuLink, { href: '#' }, { default: () => `${value} link` })),
                }),
              ],
            })),
        }),
        withViewport ? h(NavigationMenuViewport) : null,
      ],
    }),
  });
  return track(mount(Harness, { attachTo: document.body }));
}

const trigger = (value = 'products') => document.querySelector<HTMLElement>(`[data-testid="trigger-${value}"]`)!;
const content = () => document.querySelector<HTMLElement>('[data-primitives-navigation-menu-content]');

describe('NavigationMenu / VDOM API details', () => {
  it('supports `as` across root, list, item, trigger, content, and indicator', async () => {
    const w = mountMenu({
      rootProps: { as: 'div' },
      listProps: { as: 'div' },
      itemProps: { as: 'div' },
      triggerProps: { as: 'a', href: '#go' },
      contentProps: { as: 'section' },
    });

    const root = document.querySelector('[data-primitives-navigation-menu]')!;
    expect(root.tagName).toBe('DIV');
    expect(document.querySelector('div[data-primitives-navigation-menu-list]')).toBeTruthy();
    expect(document.querySelector('div[data-primitives-navigation-menu-item]')).toBeTruthy();
    expect(trigger().tagName).toBe('A');
    expect(trigger().getAttribute('type')).toBeNull();

    trigger().click();
    await nextTick();
    await sleep(30);
    expect(content()!.tagName).toBe('SECTION');
    w.unmount();

    track(mount(defineComponent({
      setup: () => () => h(NavigationMenuRoot, null, {
        default: () => h(NavigationMenuList, null, {
          default: () => [
            h(NavigationMenuItem, { value: 'a' }, {
              default: () => h(NavigationMenuTrigger, { 'data-testid': 'trigger-a' }, { default: () => 'a' }),
            }),
            h(NavigationMenuIndicator, { as: 'span' }),
          ],
        }),
      }),
    }), { attachTo: document.body }));
    trigger('a').click();
    await nextTick();
    await sleep(20);
    const ind = document.querySelector('[data-primitives-navigation-menu-indicator]')!;
    expect(ind.getAttribute('aria-hidden')).toBe('true');
    expect(ind.tagName).toBe('SPAN');
  });

  it('forwards disableOutsidePointerEvents from content to the dismissable layer', async () => {
    mountMenu({ contentProps: { disableOutsidePointerEvents: true } });
    trigger().click();
    await nextTick();
    await sleep(30);
    expect(document.body.style.pointerEvents).toBe('none');
  });

  it('stays closed after click-close while pointer moves, and reopens on click', async () => {
    mountMenu();
    const btn = trigger();
    btn.click();
    await nextTick();
    btn.click();
    await nextTick();
    expect(btn.getAttribute('data-state')).toBe('closed');

    btn.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', bubbles: true }));
    await sleep(260);
    expect(btn.getAttribute('data-state')).toBe('closed');

    btn.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
    btn.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', bubbles: true }));
    btn.click();
    await nextTick();
    expect(btn.getAttribute('data-state')).toBe('open');
  });

  it('emits select with detail.originalEvent and keeps menu open when prevented', async () => {
    const selectEvents: CustomEvent[] = [];
    mountMenu({
      contentSlot: () => h(NavigationMenuLink, {
        href: '#',
        'data-testid': 'prevlink',
        onSelect: (e: CustomEvent) => {
          selectEvents.push(e);
          e.preventDefault();
        },
      }, { default: () => 'link' }),
    });
    trigger().click();
    await nextTick();
    await sleep(30);
    document.querySelector<HTMLElement>('[data-testid="prevlink"]')!.click();
    await nextTick();
    expect(selectEvents).toHaveLength(1);
    expect(selectEvents[0]!.detail.originalEvent).toBeInstanceOf(Event);
    expect(trigger().getAttribute('data-state')).toBe('open');
  });

  it('closes and returns focus to trigger on Enter and Space, and supports nested NavigationMenuSub', async () => {
    const w = mountMenu();
    const btn = trigger();
    for (const key of ['Enter', ' ']) {
      btn.click();
      await nextTick();
      await sleep(20);
      btn.focus();
      press(btn, key);
      await nextTick();
      expect(btn.getAttribute('data-state')).toBe('closed');
      expect(document.activeElement).toBe(btn);
    }
    w.unmount();

    mountMenu({
      withViewport: false,
      contentSlot: () => h(NavigationMenuSub, { defaultValue: 'sub-a' }, {
        default: () => h(NavigationMenuList, null, {
          default: () => h(NavigationMenuItem, { value: 'sub-a' }, {
            default: () => [
              h(NavigationMenuTrigger, { 'data-testid': 'sub-trig-a' }, { default: () => 'Sub A' }),
              h(NavigationMenuContent, { 'data-testid': 'sub-panel-a' }, {
                default: () => h(NavigationMenuLink, { href: '#sub' }, { default: () => 'Sub Link' }),
              }),
            ],
          }),
        }),
      }),
    });
    trigger().click();
    await nextTick();
    await sleep(30);
    expect(document.querySelector('[data-testid="sub-panel-a"]')).toBeTruthy();
  });
});
