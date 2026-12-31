import type { VueWrapper } from '@vue/test-utils';
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { DialogContent, DialogRoot, DialogTitle } from '../../dialog';
import {
  PopoverAnchor,
  PopoverContent,
  PopoverPortal,
  PopoverRoot,
  PopoverTrigger,
} from '../index';

// VDOM-only API details (template ref forwarding, PopoverPortal custom `to`,
// and focus handoff when a dialog opens beside a popover). Shared behavior lives
// in `popover.spec.ts` and `popper.api.test.ts`.

const wrappers: Array<VueWrapper<any>> = [];

afterEach(() => {
  while (wrappers.length) wrappers.pop()!.unmount();
  document.body.innerHTML = '';
  document.body.removeAttribute('style');
});

function track<T extends VueWrapper<any>>(w: T): T {
  wrappers.push(w);
  return w;
}

describe('Popover ref forwarding', () => {
  it.each([false, true])('exposes content element via template ref (modal=%s)', async (modal) => {
    const contentRef = ref<{ $el: HTMLElement } | null>(null);
    const Wrapper = defineComponent({
      setup: () => () => h(
        PopoverRoot,
        { defaultOpen: true, modal },
        {
          default: () => [
            h(PopoverTrigger, null, { default: () => 'Toggle' }),
            h(PopoverContent, { ref: contentRef, forceMount: true }, { default: () => 'Body' }),
          ],
        },
      ),
    });

    const wrapper = track(mount(Wrapper, { attachTo: document.body }));
    await nextTick();

    const dialog = wrapper.find('[role="dialog"]').element;
    expect(contentRef.value?.$el).toBe(dialog);
  });

  it('exposes PopoverAnchor element via template ref', async () => {
    const anchorRef = ref<{ $el: HTMLElement } | null>(null);
    const Wrapper = defineComponent({
      setup: () => () => h(
        PopoverRoot,
        null,
        {
          default: () => [
            h(PopoverAnchor, { ref: anchorRef }, { default: () => h('span', 'anchor') }),
            h(PopoverTrigger, null, { default: () => 'Toggle' }),
          ],
        },
      ),
    });

    track(mount(Wrapper, { attachTo: document.body }));
    await nextTick();

    expect(anchorRef.value?.$el).toBeInstanceOf(HTMLElement);
    expect(anchorRef.value?.$el.textContent).toBe('anchor');
  });
});

describe('PopoverPortal', () => {
  it('teleports content into a custom container', async () => {
    const target = document.createElement('div');
    target.id = 'portal-target';
    document.body.appendChild(target);

    const Wrapper = defineComponent({
      setup: () => () => h(
        PopoverRoot,
        { defaultOpen: true },
        {
          default: () => [
            h(PopoverTrigger, null, { default: () => 'Toggle' }),
            h(PopoverPortal, { to: '#portal-target' }, {
              default: () => h(PopoverContent, { forceMount: true }, { default: () => 'Body' }),
            }),
          ],
        },
      ),
    });

    const wrapper = track(mount(Wrapper, { attachTo: document.body }));
    await nextTick();

    expect(target.querySelector('[role="dialog"]')).not.toBeNull();
    wrapper.unmount();
    target.remove();
  });
});

describe('Popover next to another overlay', () => {
  it('closes once when a dialog opening beside it takes focus, without pulling focus back', async () => {
    const closeAutoFocus = vi.fn();
    const dialogOpen = ref(true);
    const Wrapper = defineComponent({
      setup: () => () => [
        h(PopoverRoot, { defaultOpen: true }, {
          default: () => [
            h(PopoverTrigger, null, { default: () => 'Toggle' }),
            h(PopoverContent, { onOpenAutoFocus: (e: Event) => e.preventDefault(), onCloseAutoFocus: closeAutoFocus }, { default: () => 'Body' }),
          ],
        }),
        h(DialogRoot, { open: dialogOpen.value, modal: false, 'onUpdate:open': (v: boolean) => (dialogOpen.value = v) }, {
          default: () => h(DialogContent, null, { default: () => h(DialogTitle, null, { default: () => 'Dialog' }) }),
        }),
      ],
    });

    track(mount(Wrapper, { attachTo: document.body }));
    await nextTick();
    await nextTick();

    expect(closeAutoFocus).toHaveBeenCalledTimes(1);
    expect(dialogOpen.value).toBe(true);
    expect(document.activeElement?.getAttribute('role')).toBe('dialog');
  });
});
