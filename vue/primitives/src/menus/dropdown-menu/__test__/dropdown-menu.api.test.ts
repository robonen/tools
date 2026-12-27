import type { VueWrapper } from '@vue/test-utils';
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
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

function mountMenu(opts: { modal?: boolean } = {}) {
  const Harness = defineComponent({
    setup() {
      return () => h(
        DropdownMenuRoot,
        { modal: opts.modal },
        {
          default: () => [
            h(
              DropdownMenuTrigger,
              { 'data-testid': 'trigger', class: 'demo-trigger' },
              { default: () => 'Open' },
            ),
            h(DropdownMenuPortal, null, {
              default: () => h(DropdownMenuContent, null, {
                default: () => [
                  h(DropdownMenuItem, null, { default: () => 'One' }),
                  h(DropdownMenuItem, null, { default: () => 'Two' }),
                ],
              }),
            }),
          ],
        },
      );
    },
  });
  return track(mount(Harness, { attachTo: document.body }));
}

function trigger(): HTMLElement {
  return document.querySelector<HTMLElement>('[data-testid="trigger"]')!;
}

function menu(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[role="menu"]');
}

function pointerDown(el: EventTarget) {
  el.dispatchEvent(new PointerEvent('pointerdown', {
    bubbles: true,
    cancelable: true,
    composed: true,
    button: 0,
    pointerId: 1,
    pointerType: 'mouse',
  }));
}

async function flush() {
  await nextTick();
  await nextTick();
}

describe('dropdownMenu — trigger renders as the anchor itself', () => {
  it('merges fallthrough attrs onto the trigger button (no anchor wrapper element)', () => {
    mountMenu();
    const el = trigger();
    expect(el.tagName).toBe('BUTTON');
    expect(el.classList.contains('demo-trigger')).toBe(true);
    expect(el.getAttribute('aria-haspopup')).toBe('menu');
    expect(el.getAttribute('data-state')).toBe('closed');
    expect(el.querySelector('button')).toBeNull();
  });

  it('flips data-state/aria-expanded on the attr-bearing element when opened', async () => {
    mountMenu({ modal: false });
    pointerDown(trigger());
    await flush();
    expect(menu()).toBeTruthy();
    expect(trigger().getAttribute('data-state')).toBe('open');
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
  });
});

describe('dropdownMenu — trigger pointerdown toggling (non-modal)', () => {
  it('closes on trigger pointerdown while open and does not reopen from the dismiss race', async () => {
    mountMenu({ modal: false });

    pointerDown(trigger());
    await flush();
    expect(menu()).toBeTruthy();

    pointerDown(trigger());
    await flush();
    expect(menu()).toBeNull();
    expect(trigger().getAttribute('data-state')).toBe('closed');

    await flush();
    expect(menu()).toBeNull();
  });

  it('reopens on the next trigger pointerdown after a toggle-close', async () => {
    mountMenu({ modal: false });

    pointerDown(trigger());
    await flush();
    pointerDown(trigger());
    await flush();
    expect(menu()).toBeNull();

    pointerDown(trigger());
    await flush();
    expect(menu()).toBeTruthy();
    expect(trigger().getAttribute('data-state')).toBe('open');
  });
});

describe('dropdownMenu — trigger keyboard open', () => {
  it('opens the menu on Enter', async () => {
    mountMenu({ modal: false });
    trigger().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    await flush();
    expect(menu()).toBeTruthy();
    expect(trigger().getAttribute('data-state')).toBe('open');
  });

  it('opens the menu with the last item focused on ArrowUp', async () => {
    mountMenu({ modal: false });
    trigger().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }));
    await flush();
    const items = document.querySelectorAll<HTMLElement>('[role="menuitem"]');
    expect(document.activeElement).toBe(items[1]);
  });
});

describe('dropdownMenu — trigger forms safety + conditional aria-controls', () => {
  it('renders type="button" on the default button trigger to avoid form submission', () => {
    mountMenu();
    expect(trigger().getAttribute('type')).toBe('button');
  });

  it('only sets aria-controls while the menu is open (WAI-ARIA menu-button pattern)', async () => {
    mountMenu({ modal: false });
    expect(trigger().getAttribute('aria-controls')).toBeNull();
    expect(trigger().getAttribute('aria-expanded')).toBe('false');

    pointerDown(trigger());
    await flush();
    const controls = trigger().getAttribute('aria-controls');
    expect(controls).toBeTruthy();
    expect(menu()!.getAttribute('id')).toBe(controls);

    pointerDown(trigger());
    await flush();
    expect(trigger().getAttribute('aria-controls')).toBeNull();
  });

  it('omits type on a non-button trigger element', () => {
    const Harness = defineComponent({
      setup() {
        return () => h(DropdownMenuRoot, { modal: false }, {
          default: () => [
            h(DropdownMenuTrigger, { as: 'a', 'data-testid': 'trigger' }, { default: () => 'Open' }),
            h(DropdownMenuPortal, null, {
              default: () => h(DropdownMenuContent, null, { default: () => h(DropdownMenuItem, null, { default: () => 'One' }) }),
            }),
          ],
        });
      },
    });
    track(mount(Harness, { attachTo: document.body }));
    expect(trigger().tagName).toBe('A');
    expect(trigger().getAttribute('type')).toBeNull();
  });
});

describe('dropdownMenu — content sizing custom properties & collision handling', () => {
  it('exposes dropdown-scoped CSS variables mapped from the popper anchor measurements', async () => {
    mountMenu({ modal: false });
    pointerDown(trigger());
    await flush();
    const style = menu()!.getAttribute('style') ?? '';
    expect(style).toContain('--primitives-dropdown-menu-trigger-width: var(--popper-anchor-width)');
    expect(style).toContain('--primitives-dropdown-menu-trigger-height: var(--popper-anchor-height)');
    expect(style).toContain('--primitives-dropdown-menu-content-transform-origin: var(--popper-transform-origin)');
  });

  it('flips above a trigger pinned to the bottom of the viewport', async () => {
    track(mount(defineComponent({
      setup: () => () => h('div', { style: 'position: fixed; left: 0; bottom: 0;' }, [
        h(DropdownMenuRoot, { defaultOpen: true }, {
          default: () => [
            h(DropdownMenuTrigger, null, () => 'open'),
            h(DropdownMenuContent, { sideOffset: 4 }, () => h('div', { style: 'width: 160px; height: 200px;' })),
          ],
        }),
      ]),
    }), { attachTo: document.body }));

    await vi.waitFor(() => {
      const content = document.querySelector<HTMLElement>('[data-primitives-menu-content]');
      expect(content).toBeTruthy();
      expect(content!.getAttribute('data-side')).toBe('top');
      expect(content!.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight);
    });
  });
});

describe('dropdownMenu — focus return to trigger on close', () => {
  it('returns focus to the trigger when closed via Escape', async () => {
    mountMenu({ modal: false });
    pointerDown(trigger());
    await flush();
    expect(menu()).toBeTruthy();

    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await flush();
    await flush();

    expect(menu()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('does not steal focus back to the trigger when the user interacts outside (non-modal)', async () => {
    mountMenu({ modal: false });
    pointerDown(trigger());
    await flush();
    expect(menu()).toBeTruthy();

    const outside = document.createElement('button');
    outside.id = 'outside';
    document.body.appendChild(outside);

    outside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, composed: true, button: 0, pointerId: 1, pointerType: 'mouse' }));
    await flush();
    await flush();

    expect(menu()).toBeNull();
    expect(document.activeElement).not.toBe(trigger());

    outside.remove();
  });
});

describe('dropdownMenu — Sub controlled / uncontrolled', () => {
  function mountWithSub(opts: { defaultOpen?: boolean } = {}) {
    const seenOpen = ref<boolean | undefined>(undefined);
    const Harness = defineComponent({
      setup() {
        return () => h(DropdownMenuRoot, { modal: false, defaultOpen: true }, {
          default: () => h(DropdownMenuPortal, null, {
            default: () => h(DropdownMenuContent, null, {
              default: () => h(
                DropdownMenuSub,
                { defaultOpen: opts.defaultOpen },
                {
                  default: (slotProps: { open: boolean }) => {
                    seenOpen.value = slotProps.open;
                    return [
                      h(DropdownMenuSubTrigger, { class: 'sub-trigger' }, { default: () => 'More' }),
                      h(DropdownMenuSubContent, null, {
                        default: () => h(DropdownMenuItem, { class: 'sub-item' }, { default: () => 'Sub One' }),
                      }),
                    ];
                  },
                },
              ),
            }),
          }),
        });
      },
    });
    track(mount(Harness, { attachTo: document.body }));
    return { seenOpen };
  }

  it('exposes the current open value through the default slot', async () => {
    const { seenOpen } = mountWithSub({ defaultOpen: false });
    await flush();
    expect(seenOpen.value).toBe(false);
  });

  it('honours defaultOpen for uncontrolled submenus (open slot reflects it)', async () => {
    const { seenOpen } = mountWithSub({ defaultOpen: true });
    await flush();
    expect(seenOpen.value).toBe(true);
    expect(document.querySelector('.sub-item')).toBeTruthy();
  });
});

describe('dropdownMenu — root context', () => {
  it('exposes open / toggle / setOpen / modal / dir for composition', async () => {
    let ctx!: ReturnType<typeof injectDropdownMenuContext>;
    const Consumer = defineComponent({
      setup() {
        ctx = injectDropdownMenuContext();
        return () => null;
      },
    });
    const Harness = defineComponent({
      setup() {
        return () => h(DropdownMenuRoot, { modal: false, dir: 'rtl' }, {
          default: () => [
            h(DropdownMenuTrigger, { 'data-testid': 'trigger' }, { default: () => 'Open' }),
            h(Consumer),
          ],
        });
      },
    });
    track(mount(Harness, { attachTo: document.body }));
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
