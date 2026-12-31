import type { VueWrapper } from '@vue/test-utils';
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  injectDropdownMenuContext,
} from '../index';

// VDOM-only API details (`as="a"` trigger polymorphism, DropdownMenuSub slot /
// `defaultOpen`, and `injectDropdownMenuContext`). Shared behavior lives in
// `dropdown-menu.spec.ts` and `popper.spec.ts`.

const wrappers: Array<VueWrapper<any>> = [];

afterEach(() => {
  while (wrappers.length) wrappers.pop()!.unmount();
  document.body.innerHTML = '';
  document.body.style.pointerEvents = '';
});

function track<T extends VueWrapper<any>>(w: T): T {
  wrappers.push(w);
  return w;
}

async function flush() {
  await nextTick();
  await nextTick();
}

describe('DropdownMenu / VDOM API details', () => {
  it('omits type on a non-button trigger element (as="a")', () => {
    track(mount(defineComponent({
      setup: () => () => h(DropdownMenuRoot, { modal: false }, {
        default: () => [
          h(DropdownMenuTrigger, { as: 'a', 'data-testid': 'trigger' }, { default: () => 'Open' }),
          h(DropdownMenuPortal, null, {
            default: () => h(DropdownMenuContent, null, { default: () => h(DropdownMenuItem, null, { default: () => 'One' }) }),
          }),
        ],
      }),
    }), { attachTo: document.body }));

    const el = document.querySelector<HTMLElement>('[data-testid="trigger"]')!;
    expect(el.tagName).toBe('A');
    expect(el.getAttribute('type')).toBeNull();
  });

  it('exposes open slot state and honours defaultOpen on uncontrolled DropdownMenuSub', async () => {
    const mountSub = (defaultOpen: boolean) => {
      const seenOpen = ref<boolean | undefined>(undefined);
      const w = track(mount(defineComponent({
        setup: () => () => h(DropdownMenuRoot, { modal: false, defaultOpen: true }, {
          default: () => h(DropdownMenuPortal, null, {
            default: () => h(DropdownMenuContent, null, {
              default: () => h(DropdownMenuSub, { defaultOpen }, {
                default: (slotProps: { open: boolean }) => {
                  seenOpen.value = slotProps.open;
                  return [
                    h(DropdownMenuSubTrigger, { class: 'sub-trigger' }, { default: () => 'More' }),
                    h(DropdownMenuSubContent, null, {
                      default: () => h(DropdownMenuItem, { class: 'sub-item' }, { default: () => 'Sub One' }),
                    }),
                  ];
                },
              }),
            }),
          }),
        }),
      }), { attachTo: document.body }));
      return { w, seenOpen };
    };

    const closed = mountSub(false);
    await flush();
    expect(closed.seenOpen.value).toBe(false);
    closed.w.unmount();

    const opened = mountSub(true);
    await flush();
    expect(opened.seenOpen.value).toBe(true);
    expect(document.querySelector('.sub-item')).toBeTruthy();
  });

  it('exposes root context (open / toggle / setOpen / modal / dir) for composition', async () => {
    let ctx!: ReturnType<typeof injectDropdownMenuContext>;
    const Consumer = defineComponent({
      setup() {
        ctx = injectDropdownMenuContext();
        return () => null;
      },
    });
    track(mount(defineComponent({
      setup: () => () => h(DropdownMenuRoot, { modal: false, dir: 'rtl' }, {
        default: () => [
          h(DropdownMenuTrigger, null, { default: () => 'Open' }),
          h(Consumer),
        ],
      }),
    }), { attachTo: document.body }));
    await flush();

    expect(ctx.open.value).toBe(false);
    expect(ctx.modal.value).toBe(false);
    expect(ctx.dir.value).toBe('rtl');

    ctx.toggle();
    await flush();
    expect(ctx.open.value).toBe(true);

    ctx.setOpen(false);
    await flush();
    expect(ctx.open.value).toBe(false);
  });
});
