import type { VueWrapper } from '@vue/test-utils';
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import {
  HoverCardContent,
  HoverCardRoot,
  HoverCardTrigger,
} from '../../../index';

// VDOM-only API details (controlled v-model rollback, touch ignore, and content
// ref forwarding). Shared behavior lives in `hover-card.spec.ts` and
// `hover-card.logic.test.ts`.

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

const getTrigger = () => document.querySelector<HTMLElement>('[data-hover-card-trigger]')!;

describe('HoverCard / VDOM API details', () => {
  it('ignores touch pointer events', async () => {
    vi.useFakeTimers();
    track(mount(defineComponent({
      setup: () => () => h(HoverCardRoot, { openDelay: 50 }, {
        default: () => [
          h(HoverCardTrigger, null, { default: () => 'Trigger' }),
          h(HoverCardContent, null, { default: () => 'Card body' }),
        ],
      }),
    }), { attachTo: document.body }));

    getTrigger().dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'touch' }));
    vi.advanceTimersByTime(50);
    await nextTick();
    expect(getTrigger().getAttribute('data-state')).toBe('closed');
  });

  it('rolls back controlled v-model when owner rejects update and opens when accepted', async () => {
    const onUpdate = vi.fn();
    const Wrapper = defineComponent({
      props: { open: { type: Boolean, default: false } },
      emits: ['update:open'],
      setup(props, { emit }) {
        return () => h(
          HoverCardRoot,
          {
            open: props.open,
            openDelay: 0,
            closeDelay: 0,
            'onUpdate:open': (v: boolean | undefined) => {
              onUpdate(v);
              emit('update:open', v);
            },
          },
          {
            default: () => [
              h(HoverCardTrigger, null, { default: () => 'T' }),
              h(HoverCardContent, null, { default: () => 'B' }),
            ],
          },
        );
      },
    });

    const wrapper = track(mount(Wrapper, { attachTo: document.body, props: { open: false } }));
    const trigger = getTrigger();

    trigger.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
    await nextTick();
    expect(onUpdate).toHaveBeenCalledWith(true);
    await nextTick();
    expect(trigger.getAttribute('data-state')).toBe('closed');

    await wrapper.setProps({ open: true });
    await nextTick();
    expect(trigger.getAttribute('data-state')).toBe('open');
  });

  it('forwards template ref to the rendered content element', async () => {
    const contentRef = ref<{ $el: HTMLElement } | null>(null);
    track(mount(defineComponent({
      setup: () => () => h(HoverCardRoot, { defaultOpen: true }, {
        default: () => [
          h(HoverCardTrigger, null, { default: () => 'Trigger' }),
          h(HoverCardContent, { ref: contentRef, 'data-card-body': '' }, { default: () => 'Body' }),
        ],
      }),
    }), { attachTo: document.body }));

    await nextTick();
    const content = document.querySelector<HTMLElement>('[data-card-body]');
    expect(content).toBeTruthy();
    expect(contentRef.value?.$el).toBe(content);
  });
});
