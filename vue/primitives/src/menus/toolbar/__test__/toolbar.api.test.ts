import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import {
  ToolbarButton,
  ToolbarLink,
  ToolbarRoot,
  ToolbarSeparator,
  ToolbarToggleGroup,
  ToolbarToggleItem,
} from '../index';

afterEach(() => {
  document.body.innerHTML = '';
});

function press(el: Element, key: string, init: KeyboardEventInit = {}): boolean {
  return el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));
}

function mountToolbar(opts: { orientation?: 'horizontal' | 'vertical'; dir?: 'ltr' | 'rtl'; loop?: boolean } = {}) {
  const Harness = defineComponent({
    setup: () => () => h(ToolbarRoot, opts, {
      default: () => [
        h(ToolbarButton, { id: 'b1' }, { default: () => 'One' }),
        h(ToolbarButton, { id: 'b2' }, { default: () => 'Two' }),
        h(ToolbarSeparator),
        h(ToolbarButton, { id: 'b3' }, { default: () => 'Three' }),
      ],
    }),
  });
  return mount(Harness, { attachTo: document.body });
}

function mountButtons(opts: Record<string, unknown> = {}, count = 3) {
  const Harness = defineComponent({
    setup: () => () => h(ToolbarRoot, opts, {
      default: () => Array.from({ length: count }, (_, i) =>
        h(ToolbarButton, { id: `b${i + 1}` }, { default: () => `Item ${i + 1}` })),
    }),
  });
  return mount(Harness, { attachTo: document.body });
}

describe('Toolbar — core ARIA, roving navigation, and disabled items', () => {
  it('renders role="toolbar" with aria-orientation and single tab stop', async () => {
    const w = mountToolbar();
    await nextTick();
    const root = w.element as HTMLElement;
    expect(root.getAttribute('role')).toBe('toolbar');
    expect(root.getAttribute('aria-orientation')).toBe('horizontal');

    const btns = document.querySelectorAll<HTMLElement>('button');
    expect(btns[0]!.tabIndex).toBe(0);
    expect(btns[1]!.tabIndex).toBe(-1);
    expect(btns[2]!.tabIndex).toBe(-1);
    w.unmount();
  });

  it('ArrowRight moves focus forward and wraps; ArrowLeft reverses in RTL; Home/End/PageUp/PageDown jump to ends', async () => {
    const w = mountToolbar();
    await nextTick();
    const btns = document.querySelectorAll<HTMLElement>('button');
    btns[0]!.focus();
    press(btns[0]!, 'ArrowRight');
    await nextTick();
    expect(document.activeElement).toBe(btns[1]);

    press(btns[1]!, 'PageDown');
    await nextTick();
    expect(document.activeElement).toBe(btns[2]);

    press(btns[2]!, 'ArrowRight');
    await nextTick();
    expect(document.activeElement).toBe(btns[0]);

    press(btns[0]!, 'End');
    await nextTick();
    expect(document.activeElement).toBe(btns[2]);

    press(btns[2]!, 'PageUp');
    await nextTick();
    expect(document.activeElement).toBe(btns[0]);
    w.unmount();

    const rtl = mountToolbar({ dir: 'rtl' });
    await nextTick();
    const rtlBtns = document.querySelectorAll<HTMLElement>('button');
    rtlBtns[0]!.focus();
    press(rtlBtns[0]!, 'ArrowLeft');
    await nextTick();
    expect(document.activeElement).toBe(rtlBtns[1]);
    rtl.unmount();
  });

  it('loop=false clamps at enabled ends and skips disabled items', async () => {
    const Harness = defineComponent({
      setup: () => () => h(ToolbarRoot, { loop: false }, {
        default: () => [
          h(ToolbarButton, { id: 'b1', disabled: true }, { default: () => 'One' }),
          h(ToolbarButton, { id: 'b2' }, { default: () => 'Two' }),
          h(ToolbarButton, { id: 'b3' }, { default: () => 'Three' }),
          h(ToolbarButton, { id: 'b4', disabled: true }, { default: () => 'Four' }),
        ],
      }),
    });
    const w = mount(Harness, { attachTo: document.body });
    await nextTick();
    const btns = document.querySelectorAll<HTMLElement>('button');
    expect(btns[0]!.tabIndex).toBe(-1);
    expect(btns[1]!.tabIndex).toBe(0);

    btns[2]!.focus();
    press(btns[2]!, 'ArrowRight');
    await nextTick();
    expect(document.activeElement).toBe(btns[2]);
    expect(btns[2]!.tabIndex).toBe(0);
    w.unmount();
  });
});

describe('Toolbar — group reachability, entry focus, keyboard guards, and currentTabStopId', () => {
  it('group has tabindex 0 when enabled items exist, -1 when empty, and -1 during Shift+Tab until blur', async () => {
    const empty = mount(defineComponent({ setup: () => () => h(ToolbarRoot, {}, { default: () => [] }) }), { attachTo: document.body });
    expect((empty.element as HTMLElement).getAttribute('tabindex')).toBe('-1');
    empty.unmount();

    const w = mountButtons();
    await nextTick();
    expect((w.element as HTMLElement).getAttribute('tabindex')).toBe('0');

    const btns = document.querySelectorAll<HTMLElement>('button');
    btns[0]!.focus();
    press(btns[0]!, 'Tab', { shiftKey: true });
    await nextTick();
    expect((w.element as HTMLElement).getAttribute('tabindex')).toBe('-1');

    (w.element as HTMLElement).dispatchEvent(new FocusEvent('blur'));
    await nextTick();
    expect((w.element as HTMLElement).getAttribute('tabindex')).toBe('0');
    w.unmount();
  });

  it('ignores arrow navigation when a modifier key is held or event originated from a nested element', async () => {
    const Harness = defineComponent({
      setup: () => () => h(ToolbarRoot, {}, {
        default: () => [
          h(ToolbarButton, { id: 'b1' }, { default: () => [h('input', { id: 'nested' })] }),
          h(ToolbarButton, { id: 'b2' }, { default: () => 'Two' }),
        ],
      }),
    });
    const w = mount(Harness, { attachTo: document.body });
    await nextTick();
    const input = document.getElementById('nested')!;
    const btns = document.querySelectorAll<HTMLElement>('button');
    btns[0]!.focus();

    const notPrevented = press(btns[0]!, 'ArrowRight', { ctrlKey: true });
    await nextTick();
    expect(document.activeElement).toBe(btns[0]);
    expect(notPrevented).toBe(true);

    press(input, 'ArrowRight');
    await nextTick();
    expect(document.activeElement).not.toBe(btns[1]);
    w.unmount();
  });

  it('focusing the group element redirects focus to the active item unless entryFocus is prevented', async () => {
    const w = mountButtons();
    await nextTick();
    const root = w.element as HTMLElement;
    const btns = document.querySelectorAll<HTMLElement>('button');
    root.dispatchEvent(new FocusEvent('focus'));
    await nextTick();
    expect(document.activeElement).toBe(btns[0]);
    w.unmount();

    const onEntry = vi.fn((e: Event) => e.preventDefault());
    const w2 = mount(defineComponent({
      setup: () => () => h(ToolbarRoot, { onEntryFocus: onEntry }, {
        default: () => [h(ToolbarButton, { id: 'b1' }, { default: () => 'One' })],
      }),
    }), { attachTo: document.body });
    await nextTick();
    const btn = document.querySelector<HTMLElement>('button')!;
    (w2.element as HTMLElement).dispatchEvent(new FocusEvent('focus'));
    await nextTick();
    expect(onEntry).toHaveBeenCalled();
    expect(document.activeElement).not.toBe(btn);
    w2.unmount();
  });

  it('emits update:currentTabStopId when focus moves between items', async () => {
    const current = ref<string | null>(null);
    const Harness = defineComponent({
      setup: () => () => h(ToolbarRoot, {
        currentTabStopId: current.value,
        'onUpdate:currentTabStopId': (v: string | null | undefined) => { current.value = v ?? null; },
      }, {
        default: () => [
          h(ToolbarButton, { id: 'b1' }, { default: () => 'One' }),
          h(ToolbarButton, { id: 'b2' }, { default: () => 'Two' }),
        ],
      }),
    });
    const w = mount(Harness, { attachTo: document.body });
    await nextTick();
    const btns = document.querySelectorAll<HTMLElement>('button');
    btns[0]!.focus();
    await nextTick();
    expect(current.value).toBe('b1');

    press(btns[0]!, 'ArrowRight');
    await nextTick();
    expect(current.value).toBe('b2');
    w.unmount();
  });
});

describe('ToolbarSeparator, ToolbarLink, and ToolbarToggleGroup', () => {
  it('separator reactively tracks inherited inverse orientation, explicit orientation, and decorative mode', async () => {
    const orientation = ref<'horizontal' | 'vertical'>('horizontal');
    const sepOrientation = ref<'horizontal' | 'vertical' | undefined>(undefined);
    const decorative = ref(false);

    const Harness = defineComponent({
      setup: () => () => h(ToolbarRoot, { orientation: orientation.value }, {
        default: () => [
          h(ToolbarButton, { id: 'b1' }, { default: () => 'One' }),
          h(ToolbarSeparator, { orientation: sepOrientation.value, decorative: decorative.value }),
          h(ToolbarButton, { id: 'b2' }, { default: () => 'Two' }),
        ],
      }),
    });
    const w = mount(Harness, { attachTo: document.body });
    const sep = () => (w.element as Element).querySelector<HTMLElement>('.sep, span')!;

    expect(sep().getAttribute('role')).toBe('separator');
    expect(sep().getAttribute('aria-orientation')).toBe('vertical');

    orientation.value = 'vertical';
    await nextTick();
    expect(sep().getAttribute('aria-orientation')).toBe('horizontal');

    sepOrientation.value = 'vertical';
    await nextTick();
    expect(sep().getAttribute('aria-orientation')).toBe('vertical');

    decorative.value = true;
    await nextTick();
    expect(sep().getAttribute('role')).toBe('none');
    expect(sep().getAttribute('aria-orientation')).toBeNull();
    w.unmount();
  });

  it('ToolbarLink participates in roving focus and activates click on Space', async () => {
    const Harness = defineComponent({
      setup: () => () => h(ToolbarRoot, {}, {
        default: () => [
          h(ToolbarButton, { id: 'b1' }, { default: () => 'One' }),
          h(ToolbarLink, { id: 'l1', href: '#target' }, { default: () => 'Link' }),
        ],
      }),
    });
    const w = mount(Harness, { attachTo: document.body });
    await nextTick();
    const link = document.getElementById('l1') as HTMLAnchorElement;
    const btn = document.querySelector<HTMLElement>('button')!;
    const clicked = vi.fn((e: Event) => e.preventDefault());
    link.addEventListener('click', clicked);

    btn.focus();
    press(btn, 'ArrowRight');
    await nextTick();
    expect(document.activeElement).toBe(link);

    press(link, ' ');
    await nextTick();
    expect(clicked).toHaveBeenCalled();
    w.unmount();
  });

  it('ToolbarToggleGroup supports single and multiple v-model while delegating roving focus to the toolbar', async () => {
    const model = ref<string[]>([]);
    const Harness = defineComponent({
      setup: () => () => h(ToolbarRoot, {}, {
        default: () => [
          h(ToolbarToggleGroup, {
            multiple: true,
            modelValue: model.value,
            'onUpdate:modelValue': (v: string[]) => { model.value = v; },
          }, {
            default: () => [
              h(ToolbarToggleItem, { value: 'bold', id: 'm-bold' }, { default: () => 'B' }),
              h(ToolbarToggleItem, { value: 'skip', id: 'm-skip', disabled: true }, { default: () => 'S' }),
              h(ToolbarToggleItem, { value: 'italic', id: 'm-italic' }, { default: () => 'I' }),
            ],
          }),
        ],
      }),
    });
    const w = mount(Harness, { attachTo: document.body });
    await nextTick();
    const bold = document.getElementById('m-bold')!;
    const italic = document.getElementById('m-italic')!;

    bold.click();
    await nextTick();
    italic.click();
    await nextTick();
    expect(model.value).toEqual(['bold', 'italic']);

    bold.focus();
    press(bold, 'ArrowRight');
    await nextTick();
    expect(document.activeElement).toBe(italic);
    w.unmount();
  });
});
