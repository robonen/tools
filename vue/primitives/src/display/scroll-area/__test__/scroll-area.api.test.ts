import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, shallowRef } from 'vue';
import { axeViolations, mountFixture, settle, unmountAll } from '../../../../test/kit';
import { provideConfig } from '../../../utilities/config-provider';
import {
  ScrollAreaCorner,
  ScrollAreaRoot,
  ScrollAreaScrollbar,
  ScrollAreaScrollbarGlimpse,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from '../index';

describe('ScrollArea (VDOM component API)', () => {
  afterEach(unmountAll);

  it('supports hover, glimpse, and scroll visibility strategies, drag scrollBehavior: auto, non-passive wheel, custom keymap, tabindex override, and CSP nonce', async () => {
    const rootRef = shallowRef<InstanceType<typeof ScrollAreaRoot> | null>(null);
    const barRef = shallowRef<InstanceType<typeof ScrollAreaScrollbar> | null>(null);

    const Host = defineComponent({
      setup() {
        provideConfig({ nonce: 'csp-scroll-nonce' });
        return () =>
          h('div', [
            h(
              ScrollAreaRoot,
              {
                ref: rootRef,
                type: 'hover',
                scrollHideDelay: 30,
                class: 'hover-sa',
                style: { width: '100px', height: '100px', overflow: 'hidden' },
              },
              {
                default: () => [
                  h(
                    ScrollAreaViewport,
                    { 'aria-label': 'Hover panel', style: { width: '100%', height: '100%' } },
                    { default: () => h('div', { style: { width: '100px', height: '400px' } }, 'Tall') },
                  ),
                  h(
                    ScrollAreaScrollbar,
                    {
                      ref: barRef,
                      orientation: 'vertical',
                      forceMount: true,
                      keymap: { j: 'pageDown', k: 'pageUp' },
                      style: { width: '12px' },
                    },
                    { default: () => h(ScrollAreaThumb) },
                  ),
                ],
              },
            ),
            h(
              ScrollAreaRoot,
              {
                scrollHideDelay: 40,
                class: 'glimpse-sa',
                style: { width: '100px', height: '100px', overflow: 'hidden' },
              },
              {
                default: () => [
                  h(
                    ScrollAreaViewport,
                    { 'aria-label': 'Glimpse panel', style: { width: '100%', height: '100%' } },
                    { default: () => h('div', { style: { width: '100px', height: '400px' } }, 'Glimpse') },
                  ),
                  h(
                    ScrollAreaScrollbarGlimpse,
                    { orientation: 'vertical', style: { width: '12px' } },
                    { default: () => h(ScrollAreaThumb) },
                  ),
                ],
              },
            ),
            h(
              ScrollAreaRoot,
              {
                type: 'scroll',
                class: 'scroll-sa',
                style: { width: '100px', height: '100px', overflow: 'hidden' },
              },
              {
                default: () => [
                  h(
                    ScrollAreaViewport,
                    { tabindex: -1, 'aria-label': 'Fit panel', style: { width: '100%', height: '100%' } },
                    { default: () => h('div', { style: { width: '40px', height: '40px' } }, 'Short') },
                  ),
                  h(
                    ScrollAreaScrollbar,
                    { orientation: 'vertical', forceMount: true, style: { width: '12px' } },
                    { default: () => h(ScrollAreaThumb, { forceMount: true }) },
                  ),
                  h(
                    ScrollAreaScrollbar,
                    { orientation: 'horizontal', forceMount: true, style: { height: '12px' } },
                    { default: () => h(ScrollAreaThumb, { forceMount: true }) },
                  ),
                  h(ScrollAreaCorner),
                ],
              },
            ),
          ]);
      },
    });

    const { el } = await mountFixture(Host);
    await settle();

    // CSP nonce inherited from ConfigProvider on the head style element
    const styleEl = document.getElementById('primitives-scroll-area-viewport-style') as HTMLStyleElement | null;
    expect(styleEl).not.toBeNull();
    expect(styleEl!.nonce).toBe('csp-scroll-nonce');

    // Exposed refs & imperative helpers
    expect(typeof rootRef.value?.scrollTop).toBe('function');
    expect(typeof rootRef.value?.scrollTopLeft).toBe('function');
    expect(barRef.value?.element).toBeInstanceOf(HTMLElement);
    expect((barRef.value?.$el as HTMLElement | undefined)?.getAttribute('role')).toBe('scrollbar');

    // Hover reveal + custom tabindex + custom keymap + wheel preventDefault + pointer drag scrollBehavior
    const hoverRoot = el.querySelector<HTMLElement>('.hover-sa')!;
    const hoverVp = hoverRoot.querySelector<HTMLElement>('[data-scroll-area-viewport]')!;
    const hoverBar = hoverRoot.querySelector<HTMLElement>('[role="scrollbar"]')!;
    expect(hoverVp.getAttribute('tabindex')).toBe('0');

    // Clear any residual Playwright virtual-cursor hover from a prior spec in the shared iframe.
    if (hoverBar.getAttribute('data-state') === 'visible') {
      hoverRoot.dispatchEvent(new PointerEvent('pointerleave'));
      await new Promise(resolve => setTimeout(resolve, 60));
      await nextTick();
    }
    expect(hoverBar.getAttribute('data-state')).toBe('hidden');
    hoverRoot.dispatchEvent(new PointerEvent('pointerenter'));
    await nextTick();
    expect(hoverBar.getAttribute('data-state')).toBe('visible');

    // Custom keymap 'j' -> pageDown
    hoverBar.focus();
    hoverBar.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true, cancelable: true }));
    await nextTick();
    expect(hoverVp.scrollTop).toBeGreaterThan(0);

    // Non-passive wheel mid-range calls preventDefault
    const wheelEv = new WheelEvent('wheel', { deltaY: 20, bubbles: true, cancelable: true });
    hoverBar.dispatchEvent(wheelEv);
    expect(wheelEv.defaultPrevented).toBe(true);

    // Pointer drag forces scrollBehavior: 'auto' during drag and restores on pointerup
    hoverVp.style.scrollBehavior = 'smooth';
    const barRect = hoverBar.getBoundingClientRect();
    hoverBar.dispatchEvent(new PointerEvent('pointerdown', {
      button: 0,
      pointerId: 1,
      clientX: barRect.left + 4,
      clientY: barRect.top + 50,
      bubbles: true,
      cancelable: true,
    }));
    expect(hoverVp.style.scrollBehavior).toBe('auto');
    hoverBar.dispatchEvent(new PointerEvent('pointerup', {
      button: 0,
      pointerId: 1,
      bubbles: true,
    }));
    expect(hoverVp.style.scrollBehavior).toBe('smooth');

    // Glimpse mode reveals on pointerenter and hides on pointerleave
    const glimpseRoot = el.querySelector<HTMLElement>('.glimpse-sa')!;
    glimpseRoot.dispatchEvent(new PointerEvent('pointerleave'));
    await settle();
    expect(glimpseRoot.querySelector('[role="scrollbar"]')).toBeNull();
    glimpseRoot.dispatchEvent(new PointerEvent('pointerenter'));
    await settle();
    expect(glimpseRoot.querySelector('[role="scrollbar"]')?.getAttribute('data-state')).toBe('visible');

    // Non-overflowing content marks scrollbar non-interactive, honors tabindex=-1, and suppresses corner in type="scroll"
    const scrollRoot = el.querySelector<HTMLElement>('.scroll-sa')!;
    expect(scrollRoot.querySelector('[data-scroll-area-viewport]')?.getAttribute('tabindex')).toBe('-1');
    const disabledBar = scrollRoot.querySelector<HTMLElement>('[role="scrollbar"][data-orientation="vertical"]')!;
    expect(disabledBar.getAttribute('tabindex')).toBe('-1');
    expect(disabledBar.getAttribute('aria-disabled')).toBe('true');
    const noopKey = new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true });
    disabledBar.dispatchEvent(noopKey);
    expect(noopKey.defaultPrevented).toBe(false);
    expect(scrollRoot.querySelector('[data-scroll-area-corner]')).toBeNull();

    expect(await axeViolations(el)).toEqual([]);
  });
});
