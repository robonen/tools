import type { VueWrapper } from '@vue/test-utils';
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick } from 'vue';
import {
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuPortal,
  ContextMenuRoot,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from '../index';

// VDOM-only API details (no-wrapper trigger fallthrough, touch/pen long-press,
// nested/prevented contextmenu guards, right-click guard, uncontrolled sub
// defaultOpen). Shared behavior lives in `context-menu.spec.ts`.

const wrappers: Array<VueWrapper<any>> = [];

afterEach(() => {
  while (wrappers.length) wrappers.pop()!.unmount();
  document.body.innerHTML = '';
  document.body.removeAttribute('style');
  vi.useRealTimers();
});

function track<T extends VueWrapper<any>>(w: T): T {
  wrappers.push(w);
  return w;
}

function mountContextMenu(options: {
  triggerAttrs?: Record<string, unknown>;
  rootProps?: Record<string, unknown>;
  onUpdateOpen?: (v: boolean) => void;
} = {}) {
  const Harness = defineComponent({
    setup: () => () => h(
      ContextMenuRoot,
      { ...options.rootProps, 'onUpdate:open': options.onUpdateOpen },
      {
        default: () => [
          h(ContextMenuTrigger, { 'data-testid': 'trigger', ...options.triggerAttrs }, { default: () => 'Right-click me' }),
          h(ContextMenuPortal, null, {
            default: () => h(ContextMenuContent, null, {
              default: () => h(ContextMenuItem, null, { default: () => 'Item' }),
            }),
          }),
        ],
      },
    ),
  });
  return track(mount(Harness, { attachTo: document.body }));
}

const getTrigger = () => document.querySelector<HTMLElement>('[data-testid="trigger"]')!;

function dispatchContextMenu(el: HTMLElement, x = 100, y = 80) {
  el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: y }));
}

describe('ContextMenu / trigger fallthrough & styles', () => {
  it('merges fallthrough attrs onto the attr-bearing element with pointerEvents:auto (no anchor wrapper)', () => {
    mountContextMenu({ triggerAttrs: { id: 'trigger-el', class: 'canvas-area' } });
    const trigger = getTrigger();
    expect(trigger.id).toBe('trigger-el');
    expect(trigger.classList.contains('canvas-area')).toBe(true);
    expect(trigger.getAttribute('data-state')).toBe('closed');
    expect(trigger.style.pointerEvents).toBe('auto');
    expect(trigger.parentElement).toBe(wrappers[0]!.element);
  });
});

describe('ContextMenu / touch & pen long-press', () => {
  function pointerDown(el: HTMLElement, pointerType: string, x = 50, y = 60) {
    el.dispatchEvent(new PointerEvent('pointerdown', {
      bubbles: true,
      button: 0,
      pointerType,
      clientX: x,
      clientY: y,
    }));
  }

  it.each(['touch', 'pen'])('opens after 700ms %s long-press and respects custom pressOpenDelay', async (pointerType) => {
    vi.useFakeTimers();
    const w = mountContextMenu();
    const trigger = getTrigger();

    pointerDown(trigger, pointerType);
    expect(trigger.getAttribute('data-state')).toBe('closed');
    vi.advanceTimersByTime(700);
    await nextTick();
    expect(trigger.getAttribute('data-state')).toBe('open');
    w.unmount();

    if (pointerType === 'touch') {
      mountContextMenu({ rootProps: { pressOpenDelay: 300 } });
      pointerDown(getTrigger(), 'touch');
      vi.advanceTimersByTime(299);
      await nextTick();
      expect(getTrigger().getAttribute('data-state')).toBe('closed');
      vi.advanceTimersByTime(1);
      await nextTick();
      expect(getTrigger().getAttribute('data-state')).toBe('open');
    }
  });

  it('cancels long-press on pointermove/pointerup and ignores mouse pointers', async () => {
    vi.useFakeTimers();
    mountContextMenu();
    const trigger = getTrigger();

    // Pointer move cancels
    pointerDown(trigger, 'touch');
    vi.advanceTimersByTime(300);
    trigger.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', clientX: 50, clientY: 120 }));
    vi.advanceTimersByTime(700);
    await nextTick();
    expect(trigger.getAttribute('data-state')).toBe('closed');

    // Pointer up cancels
    pointerDown(trigger, 'touch');
    vi.advanceTimersByTime(300);
    trigger.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch' }));
    vi.advanceTimersByTime(700);
    await nextTick();
    expect(trigger.getAttribute('data-state')).toBe('closed');

    // Mouse does not start long-press
    pointerDown(trigger, 'mouse');
    vi.advanceTimersByTime(700);
    await nextTick();
    expect(trigger.getAttribute('data-state')).toBe('closed');
  });
});

describe('ContextMenu / event guards, nested triggers & uncontrolled sub', () => {
  it('respects defaultPrevented contextmenu and keeps open menu on right-click on trigger', async () => {
    const onUpdateOpen = vi.fn();
    mountContextMenu({ onUpdateOpen });
    const trigger = getTrigger();

    const prevented = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 10, clientY: 10 });
    prevented.preventDefault();
    trigger.dispatchEvent(prevented);
    await nextTick();
    expect(onUpdateOpen).not.toHaveBeenCalled();

    dispatchContextMenu(trigger);
    await nextTick();
    await nextTick();
    expect(trigger.getAttribute('data-state')).toBe('open');

    onUpdateOpen.mockClear();
    trigger.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 2, clientX: 100, clientY: 80 }));
    await nextTick();
    await nextTick();
    expect(onUpdateOpen).not.toHaveBeenCalledWith(false);
    expect(trigger.getAttribute('data-state')).toBe('open');
  });

  it('opens only the inner menu for nested ContextMenuTrigger', async () => {
    const outerOpen = vi.fn();
    const innerOpen = vi.fn();
    track(mount(defineComponent({
      setup: () => () => h(ContextMenuRoot, { 'onUpdate:open': outerOpen }, {
        default: () => [
          h(ContextMenuTrigger, { class: 'outer' }, {
            default: () => h(ContextMenuRoot, { 'onUpdate:open': innerOpen }, {
              default: () => [
                h(ContextMenuTrigger, { class: 'inner' }, { default: () => 'Inner' }),
                h(ContextMenuPortal, null, {
                  default: () => h(ContextMenuContent, null, { default: () => h(ContextMenuItem, null, { default: () => 'Inner action' }) }),
                }),
              ],
            }),
          }),
          h(ContextMenuPortal, null, {
            default: () => h(ContextMenuContent, null, { default: () => h(ContextMenuItem, null, { default: () => 'Outer action' }) }),
          }),
        ],
      }),
    }), { attachTo: document.body }));

    dispatchContextMenu(document.querySelector<HTMLElement>('.inner')!);
    await nextTick();
    await nextTick();

    expect(innerOpen).toHaveBeenCalledWith(true);
    expect(outerOpen).not.toHaveBeenCalled();
  });

  it('renders submenu open from the start when defaultOpen is set', async () => {
    track(mount(defineComponent({
      setup: () => () => h(ContextMenuRoot, { open: true }, {
        default: () => [
          h(ContextMenuTrigger, { 'data-testid': 'trigger' }, { default: () => 'Right-click me' }),
          h(ContextMenuPortal, null, {
            default: () => h(ContextMenuContent, null, {
              default: () => h(ContextMenuSub, { defaultOpen: true }, {
                default: () => [
                  h(ContextMenuSubTrigger, { 'data-testid': 'sub-trigger' }, { default: () => 'More' }),
                  h(ContextMenuPortal, null, {
                    default: () => h(ContextMenuSubContent, null, {
                      default: () => h(ContextMenuItem, { 'data-testid': 'sub-item' }, { default: () => 'Sub item' }),
                    }),
                  }),
                ],
              }),
            }),
          }),
        ],
      }),
    }), { attachTo: document.body }));
    await nextTick();
    await nextTick();

    expect(document.querySelector<HTMLElement>('[data-testid="sub-trigger"]')!.getAttribute('data-state')).toBe('open');
    expect(document.querySelector('[data-testid="sub-item"]')).toBeTruthy();
  });
});
