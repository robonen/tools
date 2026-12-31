import type { VueWrapper } from '@vue/test-utils';
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import {
  TooltipContent,
  TooltipProvider,
  TooltipRoot,
  TooltipTrigger,
} from '../../../index';

// VDOM-only API details (controlled rollback, disabled/touch/closing-trigger
// guards, grace-area transit recovery, custom reference positioning, provider
// content defaults, controlled-open broadcast). Shared behavior lives in
// `tooltip.spec.ts` and `tooltip.logic.test.ts`.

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

function mountTooltip(options: {
  open?: boolean;
  defaultOpen?: boolean;
  delayDuration?: number;
  skipDelayDuration?: number;
  disabled?: boolean;
  disableClosingTrigger?: boolean;
} = {}) {
  const Wrapper = defineComponent({
    setup: () => () => h(
      TooltipProvider,
      { delayDuration: options.delayDuration, skipDelayDuration: options.skipDelayDuration },
      {
        default: () => h(
          TooltipRoot,
          {
            open: options.open,
            defaultOpen: options.defaultOpen,
            disabled: options.disabled,
            disableClosingTrigger: options.disableClosingTrigger,
          },
          {
            default: () => [
              h(TooltipTrigger, null, { default: () => 'Trigger' }),
              h(TooltipContent, null, { default: () => 'Tooltip body' }),
            ],
          },
        ),
      },
    ),
  });

  return track(mount(Wrapper, { attachTo: document.body }));
}

const getTrigger = () => document.querySelector<HTMLButtonElement>('[data-tooltip-trigger]')!;
const getTooltip = () => document.querySelector<HTMLElement>('[role="tooltip"]');

describe('Tooltip / VDOM API guards & state', () => {
  it('rolls back controlled v-model when owner rejects update and opens when owner accepts', async () => {
    const onUpdate = vi.fn();
    const Wrapper = defineComponent({
      props: { open: { type: Boolean, default: false } },
      emits: ['update:open'],
      setup(props, { emit }) {
        return () => h(TooltipProvider, null, {
          default: () => h(
            TooltipRoot,
            {
              open: props.open,
              'onUpdate:open': (v: boolean) => {
                onUpdate(v);
                emit('update:open', v);
              },
            },
            {
              default: () => [
                h(TooltipTrigger, null, { default: () => 'T' }),
                h(TooltipContent, null, { default: () => 'body' }),
              ],
            },
          ),
        });
      },
    });
    const wrapper = track(mount(Wrapper, { attachTo: document.body, props: { open: false } }));
    const trigger = getTrigger();

    trigger.dispatchEvent(new FocusEvent('focus'));
    await nextTick();
    await nextTick();
    expect(onUpdate).toHaveBeenCalledWith(true);
    expect(trigger.getAttribute('data-state')).toBe('closed');

    await wrapper.setProps({ open: true });
    await nextTick();
    expect(trigger.getAttribute('data-state')).toBe('instant-open');
  });

  it('ignores focus when disabled, ignores touch pointers, and honors disableClosingTrigger', async () => {
    const w1 = mountTooltip({ disabled: true });
    getTrigger().dispatchEvent(new FocusEvent('focus'));
    await nextTick();
    expect(getTrigger().getAttribute('data-state')).toBe('closed');
    expect(getTooltip()).toBeNull();
    w1.unmount();

    const w2 = mountTooltip({ delayDuration: 0 });
    getTrigger().dispatchEvent(new PointerEvent('pointermove', { pointerType: 'touch' }));
    await nextTick();
    expect(getTrigger().getAttribute('data-state')).toBe('closed');
    w2.unmount();

    mountTooltip({ defaultOpen: true, disableClosingTrigger: true });
    await nextTick();
    const trigger = getTrigger();
    expect(trigger.hasAttribute('data-grace-area-trigger')).toBe(true);
    trigger.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await nextTick();
    expect(trigger.getAttribute('data-state')).toBe('instant-open');
  });

  it('opens again after closing mid-transit out of the grace area', async () => {
    mountTooltip({ delayDuration: 0, skipDelayDuration: 0 });
    const trigger = getTrigger();

    trigger.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', bubbles: true }));
    await vi.waitFor(() => expect(getTooltip()).toBeTruthy());

    const rect = trigger.getBoundingClientRect();
    trigger.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse', clientX: rect.left - 1, clientY: rect.top + rect.height / 2 }));
    await nextTick();
    document.body.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', bubbles: true, clientX: rect.left - 300, clientY: rect.top + 300 }));
    await nextTick();
    expect(trigger.getAttribute('data-state')).toBe('closed');

    trigger.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', bubbles: true }));
    await vi.waitFor(() => expect(trigger.getAttribute('data-state')).not.toBe('closed'));
  });

  it('positions against a custom reference anchor element', async () => {
    const reference = document.createElement('div');
    reference.style.cssText = 'position: fixed; left: 260px; top: 180px; width: 40px; height: 24px;';
    document.body.appendChild(reference);

    const Wrapper = defineComponent({
      setup: () => () => h(TooltipProvider, null, {
        default: () => h(TooltipRoot, { defaultOpen: true }, {
          default: () => [
            h(TooltipTrigger, { reference }, { default: () => 'T' }),
            h(TooltipContent, { side: 'bottom', sideOffset: 4 }, { default: () => 'body' }),
          ],
        }),
      }),
    });

    const wrapper = track(mount(Wrapper, { attachTo: document.body }));
    await vi.waitFor(() => {
      const popper = document.querySelector<HTMLElement>('[data-popper-content-wrapper]');
      expect(popper).toBeTruthy();
      const box = popper!.getBoundingClientRect();
      // Positioned near custom reference (x=260, y=180), not default trigger at (0,0).
      expect(box.left).toBeGreaterThan(150);
      expect(box.top).toBeGreaterThan(150);
    });
    wrapper.unmount();
    reference.remove();
  });

  it('applies provider content defaults and lets per-content props override them', async () => {
    const mountWith = (providerAriaLabel?: string, contentAriaLabel?: string) => track(mount(defineComponent({
      setup: () => () => h(TooltipProvider, { content: { ariaLabel: providerAriaLabel } }, {
        default: () => h(TooltipRoot, { defaultOpen: true }, {
          default: () => [
            h(TooltipTrigger, null, { default: () => 'T' }),
            h(TooltipContent, { ariaLabel: contentAriaLabel }, { default: () => 'visible body' }),
          ],
        }),
      }),
    }), { attachTo: document.body }));

    const w1 = mountWith('from provider');
    await nextTick();
    expect(getTooltip()!.textContent).toContain('from provider');
    w1.unmount();

    mountWith('from provider', 'from content');
    await nextTick();
    expect(getTooltip()!.textContent).toContain('from content');
    expect(getTooltip()!.textContent).not.toContain('from provider');
  });

  it('closes another open tooltip when one opens via controlled v-model', async () => {
    const Wrapper = defineComponent({
      props: { openB: { type: Boolean, default: false } },
      setup(props) {
        const openA = ref(true);
        return () => h(TooltipProvider, null, {
          default: () => [
            h(TooltipRoot, { open: openA.value, 'onUpdate:open': (v: boolean) => { openA.value = v; } }, {
              default: () => [
                h(TooltipTrigger, { 'data-id': 'a' }, { default: () => 'A' }),
                h(TooltipContent, null, { default: () => 'A body' }),
              ],
            }),
            h(TooltipRoot, { open: props.openB }, {
              default: () => [
                h(TooltipTrigger, { 'data-id': 'b' }, { default: () => 'B' }),
                h(TooltipContent, null, { default: () => 'B body' }),
              ],
            }),
          ],
        });
      },
    });

    const wrapper = track(mount(Wrapper, { attachTo: document.body, props: { openB: false } }));
    await nextTick();

    const a = document.querySelector<HTMLElement>('[data-id="a"]')!;
    expect(a.getAttribute('data-state')).toBe('instant-open');

    await wrapper.setProps({ openB: true });
    await nextTick();
    await nextTick();

    const b = document.querySelector<HTMLElement>('[data-id="b"]')!;
    expect(b.getAttribute('data-state')).toBe('instant-open');
    expect(a.getAttribute('data-state')).toBe('closed');
  });
});
