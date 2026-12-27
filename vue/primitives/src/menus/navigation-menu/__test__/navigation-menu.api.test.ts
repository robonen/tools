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

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function press(el: Element, key: string, init: KeyboardEventInit = {}) {
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));
}

interface MenuMountOptions {
  withViewport?: boolean;
  contentProps?: Record<string, unknown>;
  contentSlot?: () => any;
  rootProps?: Record<string, unknown>;
  triggerProps?: Record<string, unknown>;
  itemProps?: Record<string, unknown>;
  listProps?: Record<string, unknown>;
}

function mountMenu(opts: MenuMountOptions = {}) {
  const {
    withViewport = true,
    contentProps = {},
    contentSlot,
    rootProps = {},
    triggerProps = {},
    itemProps = {},
    listProps = {},
  } = opts;
  const items = ['products', 'company'];
  const Harness = defineComponent({
    setup() {
      return () => h(NavigationMenuRoot, rootProps, {
        default: () => [
          h(NavigationMenuList, listProps, {
            default: () => items.map(value =>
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
      });
    },
  });
  return track(mount(Harness, { attachTo: document.body }));
}

function trigger(value = 'products'): HTMLElement {
  return document.querySelector<HTMLElement>(`[data-testid="trigger-${value}"]`)!;
}

function content(value?: string): HTMLElement | null {
  if (value)
    return document.querySelector<HTMLElement>(`[data-testid="content-${value}"]`);
  return document.querySelector<HTMLElement>('[data-primitives-navigation-menu-content]');
}

function viewport(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-primitives-navigation-menu-viewport]');
}

describe('navigation-menu — landmark and polymorphism', () => {
  it('renders a <nav> element with default aria-label="Main" and honors custom aria-label and orientation', () => {
    mountMenu();
    const nav = document.querySelector('nav')!;
    expect(nav).toBeTruthy();
    expect(nav.getAttribute('aria-label')).toBe('Main');

    document.body.innerHTML = '';
    mountMenu({ rootProps: { 'aria-label': 'Primary site navigation', orientation: 'vertical' } });
    const nav2 = document.querySelector('nav')!;
    expect(nav2.getAttribute('aria-label')).toBe('Primary site navigation');
    expect(nav2.getAttribute('data-orientation')).toBe('vertical');
  });

  it('supports `as` across root, list, item, trigger, content, and indicator', async () => {
    mountMenu({
      rootProps: { as: 'div' },
      listProps: { as: 'div' },
      itemProps: { as: 'div' },
      triggerProps: { as: 'a', href: '#go' },
      contentProps: { as: 'section' },
    });

    const root = document.querySelector('[data-primitives-navigation-menu]')!;
    expect(root.tagName).toBe('DIV');
    expect(root.getAttribute('aria-label')).toBe('Main');
    expect(document.querySelector('div[data-primitives-navigation-menu-list]')).toBeTruthy();
    expect(document.querySelector('div[data-primitives-navigation-menu-item]')).toBeTruthy();

    const t = trigger();
    expect(t.tagName).toBe('A');
    expect(t.getAttribute('type')).toBeNull();

    t.click();
    await nextTick();
    await sleep(30);
    expect(content()!.tagName).toBe('SECTION');
  });

  it('marks the indicator aria-hidden and supports `as`', async () => {
    const Harness = defineComponent({
      setup() {
        return () => h(NavigationMenuRoot, null, {
          default: () => h(NavigationMenuList, null, {
            default: () => [
              h(NavigationMenuItem, { value: 'a' }, {
                default: () => h(NavigationMenuTrigger, { 'data-testid': 'trigger-a' }, { default: () => 'a' }),
              }),
              h(NavigationMenuIndicator, { as: 'span' }),
            ],
          }),
        });
      },
    });
    track(mount(Harness, { attachTo: document.body }));
    trigger('a').click();
    await nextTick();
    await sleep(20);
    const ind = document.querySelector('[data-primitives-navigation-menu-indicator]')!;
    expect(ind).toBeTruthy();
    expect(ind.getAttribute('aria-hidden')).toBe('true');
    expect(ind.tagName).toBe('SPAN');
  });
});

describe('navigation-menu — viewport, crossfade lifecycle, and dismissable props', () => {
  it('computes viewport CSS variables from the active trigger and unmounts cleanly on close', async () => {
    mountMenu();
    trigger().click();
    await nextTick();
    await sleep(50);

    const vp = viewport()!;
    expect(vp).toBeTruthy();
    expect(vp.style.getPropertyValue('--primitives-navigation-menu-viewport-left')).not.toBe('');
    expect(vp.style.getPropertyValue('--primitives-navigation-menu-viewport-top')).not.toBe('');
    expect(vp.style.getPropertyValue('--primitives-navigation-menu-viewport-width')).not.toBe('');
    expect(vp.style.getPropertyValue('--primitives-navigation-menu-viewport-height')).not.toBe('');
    expect(content('products')!.hasAttribute('hidden')).toBe(false);

    trigger().click();
    await nextTick();
    await sleep(50);
    expect(trigger().getAttribute('data-state')).toBe('closed');
    expect(viewport()).toBeNull();
    expect(content()).toBeNull();
  });

  it('keeps the previous content mounted during an item-to-item switch (crossfade)', async () => {
    mountMenu();
    trigger('products').click();
    await nextTick();
    await sleep(30);
    trigger('company').click();
    await nextTick();
    expect(document.querySelectorAll('[data-primitives-navigation-menu-content]').length).toBe(2);
  });

  it('forwards disableOutsidePointerEvents from content to the dismissable layer', async () => {
    mountMenu({ contentProps: { disableOutsidePointerEvents: true } });
    trigger().click();
    await nextTick();
    await sleep(30);
    expect(document.body.style.pointerEvents).toBe('none');
  });

  it('closes on pointerdown outside but not on the active trigger', async () => {
    mountMenu();
    trigger().click();
    await nextTick();
    await sleep(30);

    trigger().dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await nextTick();
    expect(trigger().getAttribute('data-state')).toBe('open');

    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await nextTick();
    await sleep(30);
    expect(trigger().getAttribute('data-state')).toBe('closed');
    expect(content()).toBeNull();
  });
});

describe('navigation-menu — pointer/keyboard interactions, links, and nested submenus', () => {
  it('stays closed after click-close while pointer moves, and opens immediately on click right after pointermove', async () => {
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

  it('does not move focus away from an INPUT inside content on ArrowDown', async () => {
    mountMenu({
      contentSlot: () => [
        h('input', { 'data-testid': 'field', 'data-primitives-collection-item': '' }),
        h(NavigationMenuLink, { href: '#', 'data-testid': 'link' }, { default: () => 'link' }),
      ],
    });
    trigger().click();
    await nextTick();
    await sleep(30);
    const field = document.querySelector<HTMLInputElement>('[data-testid="field"]')!;
    field.focus();
    press(content('products')!, 'ArrowDown');
    await nextTick();
    expect(document.activeElement).toBe(field);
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
    const link = document.querySelector<HTMLElement>('[data-testid="prevlink"]')!;
    link.click();
    await nextTick();
    expect(selectEvents.length).toBe(1);
    expect(selectEvents[0]!.detail.originalEvent).toBeInstanceOf(Event);
    expect(trigger().getAttribute('data-state')).toBe('open');
  });

  it('closes and returns focus to the trigger on Enter and Space when open', async () => {
    mountMenu();
    const btn = trigger();
    btn.click();
    await nextTick();
    await sleep(20);
    btn.focus();
    press(btn, 'Enter');
    await nextTick();
    expect(btn.getAttribute('data-state')).toBe('closed');
    expect(document.activeElement).toBe(btn);

    btn.click();
    await nextTick();
    await sleep(20);
    btn.focus();
    press(btn, ' ');
    await nextTick();
    expect(btn.getAttribute('data-state')).toBe('closed');
    expect(document.activeElement).toBe(btn);
  });

  it('supports nested NavigationMenuSub inside a content panel', async () => {
    mountMenu({
      withViewport: false,
      contentSlot: () => h(NavigationMenuSub, { defaultValue: 'sub-a' }, {
        default: () => h(NavigationMenuList, null, {
          default: () => [
            h(NavigationMenuItem, { value: 'sub-a' }, {
              default: () => [
                h(NavigationMenuTrigger, { 'data-testid': 'sub-trig-a' }, { default: () => 'Sub A' }),
                h(NavigationMenuContent, { 'data-testid': 'sub-panel-a' }, {
                  default: () => h(NavigationMenuLink, { href: '#sub' }, { default: () => 'Sub Link' }),
                }),
              ],
            }),
          ],
        }),
      }),
    });
    trigger().click();
    await nextTick();
    await sleep(30);
    const subPanel = document.querySelector('[data-testid="sub-panel-a"]');
    expect(subPanel).toBeTruthy();
  });
});
