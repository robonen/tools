import type { VueWrapper } from '@vue/test-utils';
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';

import {
  ITEM_SELECT,
  MenuAnchor,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuItemIndicator,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuRoot,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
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

interface MountMenuOptions {
  modal?: boolean;
  onSelect?: (event: Event) => void;
  items?: () => unknown;
}

function mountMenu(options: MountMenuOptions = {}) {
  const open = ref(false);
  const Harness = defineComponent({
    setup() {
      return () => h(
        MenuRoot,
        {
          open: open.value,
          'onUpdate:open': (v: boolean) => { open.value = v; },
          modal: options.modal,
        },
        {
          default: () => [
            h(MenuAnchor, null, { default: () => h('button', { type: 'button' }, 'Anchor') }),
            h(MenuContent, null, {
              default: () => options.items?.() ?? [
                h(MenuItem, { class: 'consumer-item', onSelect: options.onSelect }, { default: () => 'Alpha' }),
                h(MenuItem, null, { default: () => 'Bravo' }),
                h(MenuItem, null, { default: () => 'Charlie' }),
              ],
            }),
          ],
        },
      );
    },
  });
  track(mount(Harness, { attachTo: document.body }));
  return { open };
}

async function openMenu(open: { value: boolean }) {
  open.value = true;
  await nextTick();
  await nextTick();
}

function content(): HTMLElement {
  return document.querySelector<HTMLElement>('[role="menu"]')!;
}

function items(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]'));
}

function usePointer() {
  // Flip the shared isUsingKeyboard ref into "pointer" mode.
  document.dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
}

function useKeyboard() {
  document.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true }));
}

function setter<T>(r: { value: T }): (v: T) => void {
  return (v: T) => {
    r.value = v;
  };
}

function keydown(el: HTMLElement, key: string, init: KeyboardEventInit = {}) {
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));
}

describe('menu — item rendering (roving focus merged onto the item element)', () => {
  it('puts consumer class, roving tab stop, and collection registration on the menuitem itself', async () => {
    const { open } = mountMenu();
    await openMenu(open);

    const [alpha] = items();
    expect(alpha).toBeTruthy();
    expect(alpha!.classList.contains('consumer-item')).toBe(true);
    expect(alpha!.hasAttribute('data-primitives-menu-item')).toBe(true);
    expect(alpha!.hasAttribute('tabindex')).toBe(true);
    // No wrapper span between the content and the item.
    expect(alpha!.parentElement?.getAttribute('role')).toBe('menu');
  });

  it('sets data-highlighted on the same element that carries consumer attrs on hover', async () => {
    const { open } = mountMenu();
    await openMenu(open);

    const [alpha] = items();
    alpha!.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse' }));
    await nextTick();

    expect(document.activeElement).toBe(alpha);
    expect(alpha!.hasAttribute('data-highlighted')).toBe(true);
    expect(alpha!.classList.contains('consumer-item')).toBe(true);
  });
});

describe('menu — keyboard navigation after a pointer-open', () => {
  it('focuses the content on mount so key events reach the menu', async () => {
    usePointer();
    const { open } = mountMenu();
    await openMenu(open);

    expect(document.activeElement).toBe(content());
  });

  it('ArrowDown from the content focuses the first item, then roves to the next', async () => {
    usePointer();
    const { open } = mountMenu();
    await openMenu(open);

    keydown(content(), 'ArrowDown');
    await nextTick();
    expect(document.activeElement).toBe(items()[0]);

    keydown(items()[0]!, 'ArrowDown');
    await nextTick();
    expect(document.activeElement).toBe(items()[1]);
  });

  it('End from the content focuses the last item', async () => {
    usePointer();
    const { open } = mountMenu();
    await openMenu(open);

    keydown(content(), 'End');
    await nextTick();
    expect(document.activeElement).toBe(items().at(-1));
  });

  it('Enter on the focused item selects it and closes the menu', async () => {
    usePointer();
    const selected: Event[] = [];
    const { open } = mountMenu({ onSelect: e => selected.push(e) });
    await openMenu(open);

    keydown(content(), 'ArrowDown');
    keydown(items()[0]!, 'Enter');
    await nextTick();

    expect(selected).toHaveLength(1);
    expect(open.value).toBe(false);
  });
});

describe('menu — dismissal', () => {
  it('closes on Escape and releases the modal body pointer-events lock', async () => {
    const { open } = mountMenu();
    await openMenu(open);
    expect(document.body.style.pointerEvents).toBe('none');

    keydown(document.body, 'Escape');
    await nextTick();
    await nextTick();

    expect(open.value).toBe(false);
    expect(content()).toBeNull();
    expect(document.body.style.pointerEvents).not.toBe('none');
  });

  it('closes on pointerdown outside the content', async () => {
    const { open } = mountMenu();
    await openMenu(open);

    document.documentElement.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await nextTick();
    await nextTick();

    expect(open.value).toBe(false);
    expect(content()).toBeNull();
  });

  it('closes a non-modal menu on Escape too', async () => {
    const { open } = mountMenu({ modal: false });
    await openMenu(open);
    expect(document.body.style.pointerEvents).not.toBe('none');

    keydown(document.body, 'Escape');
    await nextTick();

    expect(open.value).toBe(false);
  });
});

describe('menu — @select contract', () => {
  it('emits the cancelable ITEM_SELECT event to the consumer', async () => {
    const selected: Event[] = [];
    const { open } = mountMenu({ onSelect: e => selected.push(e) });
    await openMenu(open);

    items()[0]!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await nextTick();

    expect(selected).toHaveLength(1);
    expect(selected[0]!.type).toBe(ITEM_SELECT);
    expect(open.value).toBe(false);
  });

  it('keeps the menu open when the consumer calls event.preventDefault() in @select', async () => {
    const { open } = mountMenu({ onSelect: e => e.preventDefault() });
    await openMenu(open);

    items()[0]!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await nextTick();

    expect(open.value).toBe(true);
    expect(content()).toBeTruthy();
  });
});

describe('menu — submenu trigger', () => {
  function mountWithSub() {
    const subOpen = ref(false);
    const menu = mountMenu({
      items: () => [
        h(MenuItem, null, { default: () => 'Alpha' }),
        h(MenuSub, {
          open: subOpen.value,
          'onUpdate:open': (v: boolean) => { subOpen.value = v; },
        }, {
          default: () => [
            h(MenuSubTrigger, { class: 'sub-trigger' }, { default: () => 'More' }),
            h(MenuSubContent, null, {
              default: () => h(MenuItem, null, { default: () => 'Nested' }),
            }),
          ],
        }),
      ],
    });
    return { ...menu, subOpen };
  }

  it('renders as a single element: consumer class and data-state on the menuitem, no anchor wrapper', async () => {
    const { open } = mountWithSub();
    await openMenu(open);

    const trigger = document.querySelector<HTMLElement>('.sub-trigger')!;
    expect(trigger.getAttribute('role')).toBe('menuitem');
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('data-state')).toBe('closed');
    expect(trigger.parentElement?.getAttribute('role')).toBe('menu');
  });

  it('opens the submenu on click', async () => {
    const { open, subOpen } = mountWithSub();
    await openMenu(open);

    const trigger = document.querySelector<HTMLElement>('.sub-trigger')!;
    trigger.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await nextTick();
    await nextTick();

    expect(subOpen.value).toBe(true);
    expect(trigger.getAttribute('data-state')).toBe('open');
    const menus = document.querySelectorAll('[role="menu"]');
    expect(menus.length).toBe(2);
  });
});

describe('menu — Group / Label accessible name wiring', () => {
  it('points group aria-labelledby at the nested label id', async () => {
    const open = ref(false);
    const Harness = defineComponent({
      setup() {
        return () => h(MenuRoot, { open: open.value, 'onUpdate:open': setter(open) }, {
          default: () => [
            h(MenuAnchor, null, { default: () => h('button', 'Anchor') }),
            h(MenuContent, null, {
              default: () => h(MenuGroup, null, {
                default: () => [
                  h(MenuLabel, { class: 'lbl' }, { default: () => 'Section' }),
                  h(MenuItem, null, { default: () => 'Alpha' }),
                ],
              }),
            }),
          ],
        });
      },
    });
    track(mount(Harness, { attachTo: document.body }));
    await openMenu(open);

    const group = document.querySelector<HTMLElement>('[role="group"]')!;
    const label = document.querySelector<HTMLElement>('.lbl')!;
    expect(group.getAttribute('aria-labelledby')).toBeTruthy();
    expect(label.id).toBe(group.getAttribute('aria-labelledby'));
  });
});

describe('menu — keyboard: Tab is trapped inside content', () => {
  it('prevents default on Tab originating inside the content', async () => {
    const open = ref(false);
    const Harness = defineComponent({
      setup() {
        return () => h(MenuRoot, { open: open.value, 'onUpdate:open': setter(open) }, {
          default: () => [
            h(MenuAnchor, null, { default: () => h('button', 'Anchor') }),
            h(MenuContent, null, { default: () => h(MenuItem, null, { default: () => 'Alpha' }) }),
          ],
        });
      },
    });
    track(mount(Harness, { attachTo: document.body }));
    await openMenu(open);

    const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    content().dispatchEvent(event);
    await nextTick();
    expect(event.defaultPrevented).toBe(true);
  });
});

describe('menu — keyboard: Space during typeahead does not select', () => {
  function mountTypeahead() {
    const open = ref(false);
    const selected: Event[] = [];
    const Harness = defineComponent({
      setup() {
        return () => h(MenuRoot, { open: open.value, 'onUpdate:open': setter(open) }, {
          default: () => [
            h(MenuAnchor, null, { default: () => h('button', 'Anchor') }),
            h(MenuContent, null, {
              default: () => [
                h(MenuItem, { onSelect: (e: Event) => selected.push(e) }, { default: () => 'Alpha' }),
                h(MenuItem, null, { default: () => 'Bravo' }),
              ],
            }),
          ],
        });
      },
    });
    track(mount(Harness, { attachTo: document.body }));
    return { open, selected };
  }

  it('Space selects when not searching', async () => {
    usePointer();
    const { open, selected } = mountTypeahead();
    await openMenu(open);
    const item = document.querySelector<HTMLElement>('[role="menuitem"]')!;
    item.focus();
    keydown(item, ' ');
    await nextTick();
    expect(selected).toHaveLength(1);
  });

  it('Space is swallowed (no select) while a typeahead search is active', async () => {
    usePointer();
    const { open, selected } = mountTypeahead();
    await openMenu(open);
    keydown(content(), 'a');
    await nextTick();
    const item = document.querySelector<HTMLElement>('[role="menuitem"]')!;
    item.focus();
    keydown(item, ' ');
    await nextTick();
    expect(selected).toHaveLength(0);
    expect(open.value).toBe(true);
  });
});

describe('menu — MenuSub uncontrolled open + parent-close auto-dismiss', () => {
  function mountSub() {
    const open = ref(false);
    const Harness = defineComponent({
      setup() {
        return () => h(MenuRoot, { open: open.value, 'onUpdate:open': setter(open) }, {
          default: () => [
            h(MenuAnchor, null, { default: () => h('button', 'Anchor') }),
            h(MenuContent, null, {
              default: () => h(MenuSub, null, {
                default: () => [
                  h(MenuSubTrigger, { class: 'sub-trigger' }, { default: () => 'More' }),
                  h(MenuSubContent, null, { default: () => h(MenuItem, null, { default: () => 'Nested' }) }),
                ],
              }),
            }),
          ],
        });
      },
    });
    track(mount(Harness, { attachTo: document.body }));
    return { open };
  }

  it('opens the submenu without an external v-model (uncontrolled)', async () => {
    const { open } = mountSub();
    await openMenu(open);
    const trigger = document.querySelector<HTMLElement>('.sub-trigger')!;
    trigger.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await nextTick();
    await nextTick();
    expect(trigger.getAttribute('data-state')).toBe('open');
    expect(document.querySelectorAll('[role="menu"]').length).toBe(2);
  });

  it('closes the submenu when the parent menu closes', async () => {
    const { open } = mountSub();
    await openMenu(open);
    const trigger = document.querySelector<HTMLElement>('.sub-trigger')!;
    trigger.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await nextTick();
    await nextTick();
    expect(document.querySelectorAll('[role="menu"]').length).toBe(2);

    open.value = false;
    await nextTick();
    await nextTick();
    expect(document.querySelectorAll('[role="menu"]').length).toBe(0);
  });

  it('reopening the parent does not reopen a previously open submenu', async () => {
    const { open } = mountSub();
    await openMenu(open);
    const trigger = document.querySelector<HTMLElement>('.sub-trigger')!;
    trigger.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await nextTick();
    await nextTick();
    expect(document.querySelectorAll('[role="menu"]').length).toBe(2);

    open.value = false;
    await nextTick();
    await nextTick();
    await openMenu(open);
    expect(document.querySelectorAll('[role="menu"]').length).toBe(1);
  });
});

describe('menu — submenu close key returns focus to the trigger', () => {
  function mountSub(dir?: 'ltr' | 'rtl') {
    const open = ref(false);
    const subOpen = ref(false);
    const Harness = defineComponent({
      setup() {
        return () => h(MenuRoot, { open: open.value, 'onUpdate:open': setter(open), dir }, {
          default: () => [
            h(MenuAnchor, null, { default: () => h('button', 'Anchor') }),
            h(MenuContent, null, {
              default: () => h(MenuSub, { open: subOpen.value, 'onUpdate:open': setter(subOpen) }, {
                default: () => [
                  h(MenuSubTrigger, { class: 'sub-trigger' }, { default: () => 'More' }),
                  h(MenuSubContent, null, { default: () => h(MenuItem, null, { default: () => 'Nested' }) }),
                ],
              }),
            }),
          ],
        });
      },
    });
    track(mount(Harness, { attachTo: document.body }));
    return { open, subOpen };
  }

  it('ArrowLeft inside an open submenu closes it and refocuses the trigger (ltr)', async () => {
    useKeyboard();
    const { open, subOpen } = mountSub('ltr');
    await openMenu(open);
    const trigger = document.querySelector<HTMLElement>('.sub-trigger')!;
    trigger.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await nextTick();
    await nextTick();
    expect(subOpen.value).toBe(true);

    const subContent = document.querySelectorAll<HTMLElement>('[role="menu"]')[1]!;
    keydown(subContent, 'ArrowLeft');
    await nextTick();
    await nextTick();

    expect(subOpen.value).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });
});

describe('menu — submenu pointer grace area', () => {
  function mountSub() {
    const open = ref(false);
    const subOpen = ref(false);
    const Harness = defineComponent({
      setup() {
        return () => h(MenuRoot, { open: open.value, 'onUpdate:open': setter(open) }, {
          default: () => [
            h(MenuAnchor, null, { default: () => h('button', 'Anchor') }),
            h(MenuContent, { style: 'width:200px' }, {
              default: () => [
                h(MenuSub, { open: subOpen.value, 'onUpdate:open': setter(subOpen) }, {
                  default: () => [
                    h(MenuSubTrigger, { class: 'sub-trigger' }, { default: () => 'More' }),
                    h(MenuSubContent, { style: 'width:150px;height:80px' }, {
                      default: () => h(MenuItem, null, { default: () => 'Nested' }),
                    }),
                  ],
                }),
                h(MenuItem, { class: 'sibling' }, { default: () => 'Sibling' }),
              ],
            }),
          ],
        });
      },
    });
    track(mount(Harness, { attachTo: document.body }));
    return { open, subOpen };
  }

  function pointerMove(el: HTMLElement, x: number, y: number) {
    el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', clientX: x, clientY: y }));
  }

  it('keeps focus from being stolen by a sibling while the pointer travels toward the open submenu', async () => {
    const { open, subOpen } = mountSub();
    await openMenu(open);

    const trigger = document.querySelector<HTMLElement>('.sub-trigger')!;
    trigger.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await nextTick();
    await nextTick();
    expect(subOpen.value).toBe(true);

    const subContent = document.querySelectorAll<HTMLElement>('[role="menu"]')[1]!;
    const subRect = subContent.getBoundingClientRect();
    const parentContent = content();
    const triggerRect = trigger.getBoundingClientRect();

    pointerMove(parentContent, triggerRect.left + 1, triggerRect.top + 5);
    pointerMove(parentContent, triggerRect.left + 10, triggerRect.top + 5);

    trigger.dispatchEvent(new PointerEvent('pointerleave', {
      bubbles: true,
      pointerType: 'mouse',
      clientX: triggerRect.right,
      clientY: triggerRect.top + 5,
    }));
    await nextTick();

    const sibling = document.querySelector<HTMLElement>('.sibling')!;
    const insideGraceX = (triggerRect.right + subRect.left) / 2;
    const insideGraceY = subRect.top + 2;
    sibling.dispatchEvent(new PointerEvent('pointermove', {
      bubbles: true,
      pointerType: 'mouse',
      clientX: insideGraceX,
      clientY: insideGraceY,
    }));
    await nextTick();

    expect(document.activeElement).not.toBe(sibling);
  });

  it('focuses a sibling normally when moving away from the submenu (no grace match)', async () => {
    const { open, subOpen } = mountSub();
    await openMenu(open);

    const trigger = document.querySelector<HTMLElement>('.sub-trigger')!;
    trigger.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await nextTick();
    await nextTick();
    expect(subOpen.value).toBe(true);

    const parentContent = content();
    const triggerRect = trigger.getBoundingClientRect();

    pointerMove(parentContent, triggerRect.left + 20, triggerRect.top + 5);
    pointerMove(parentContent, triggerRect.left + 5, triggerRect.top + 5);

    const sibling = document.querySelector<HTMLElement>('.sibling')!;
    const sibRect = sibling.getBoundingClientRect();
    sibling.dispatchEvent(new PointerEvent('pointermove', {
      bubbles: true,
      pointerType: 'mouse',
      clientX: sibRect.left + 2,
      clientY: sibRect.top + 2,
    }));
    await nextTick();

    expect(document.activeElement).toBe(sibling);
  });
});

describe('menu — checkbox / radio expose checked state via slot', () => {
  it('MenuCheckboxItem default slot receives the checked state', async () => {
    const open = ref(false);
    const seen: unknown[] = [];
    const Harness = defineComponent({
      setup() {
        return () => h(MenuRoot, { open: open.value, 'onUpdate:open': setter(open) }, {
          default: () => [
            h(MenuAnchor, null, { default: () => h('button', 'Anchor') }),
            h(MenuContent, null, {
              default: () => h(MenuCheckboxItem, { checked: true }, {
                default: (slotProps: { checked: unknown }) => {
                  seen.push(slotProps.checked);
                  return 'Toggle';
                },
              }),
            }),
          ],
        });
      },
    });
    track(mount(Harness, { attachTo: document.body }));
    await openMenu(open);
    expect(seen).toContain(true);
  });

  it('MenuRadioItem default slot receives whether it is checked', async () => {
    const open = ref(false);
    const seen: boolean[] = [];
    const Harness = defineComponent({
      setup() {
        return () => h(MenuRoot, { open: open.value, 'onUpdate:open': setter(open) }, {
          default: () => [
            h(MenuAnchor, null, { default: () => h('button', 'Anchor') }),
            h(MenuContent, null, {
              default: () => h(MenuRadioGroup, { modelValue: 'a' }, {
                default: () => [
                  h(MenuRadioItem, { value: 'a' }, {
                    default: (slotProps: { checked: boolean }) => {
                      seen.push(slotProps.checked);
                      return 'A';
                    },
                  }),
                  h(MenuRadioItem, { value: 'b' }, {
                    default: (slotProps: { checked: boolean }) => {
                      seen.push(slotProps.checked);
                      return 'B';
                    },
                  }),
                ],
              }),
            }),
          ],
        });
      },
    });
    track(mount(Harness, { attachTo: document.body }));
    await openMenu(open);
    expect(seen).toContain(true);
    expect(seen).toContain(false);
  });
});

describe('menu — radio group accepts non-string values and renders through a group', () => {
  it('selects by numeric value and exposes role=group with a labelledby hook', async () => {
    const open = ref(false);
    const model = ref<number | undefined>(undefined);
    const Harness = defineComponent({
      setup() {
        return () => h(MenuRoot, { open: open.value, 'onUpdate:open': setter(open) }, {
          default: () => [
            h(MenuAnchor, null, { default: () => h('button', 'Anchor') }),
            h(MenuContent, null, {
              default: () => h(MenuRadioGroup, {
                modelValue: model.value,
                'onUpdate:modelValue': setter(model),
              }, {
                default: () => [
                  h(MenuLabel, null, { default: () => 'Pick' }),
                  h(MenuRadioItem, { value: 1, class: 'r1', onSelect: (e: Event) => e.preventDefault() }, {
                    default: () => h(MenuItemIndicator, { class: 'ind' }, { default: () => '•' }),
                  }),
                  h(MenuRadioItem, { value: 2, class: 'r2' }, { default: () => 'Two' }),
                ],
              }),
            }),
          ],
        });
      },
    });
    track(mount(Harness, { attachTo: document.body }));
    await openMenu(open);

    const group = document.querySelector<HTMLElement>('[role="group"]')!;
    expect(group).toBeTruthy();
    expect(group.getAttribute('aria-labelledby')).toBeTruthy();

    const r1 = document.querySelector<HTMLElement>('[role="menuitemradio"].r1')!;
    expect(r1).toBeTruthy();
    r1.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await nextTick();
    await nextTick();
    await nextTick();
    expect(model.value).toBe(1);
    expect(r1.getAttribute('aria-checked')).toBe('true');
  });
});
