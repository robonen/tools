import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { ToolbarButton, ToolbarRoot, ToolbarSeparator } from '../index';

// VDOM-only API details (`loop=false` boundary clamping and explicit
// `ToolbarSeparator` orientation/decorative overrides). Shared roving/toggle
// behavior lives in `toolbar.spec.ts` and `RovingFocus.test.ts`.

afterEach(() => {
  document.body.innerHTML = '';
});

function press(el: Element, key: string): boolean {
  return el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
}

describe('Toolbar / VDOM API details', () => {
  it('loop=false clamps at enabled ends and skips disabled items', async () => {
    const w = mount(defineComponent({
      setup: () => () => h(ToolbarRoot, { loop: false }, {
        default: () => [
          h(ToolbarButton, { id: 'b1', disabled: true }, { default: () => 'One' }),
          h(ToolbarButton, { id: 'b2' }, { default: () => 'Two' }),
          h(ToolbarButton, { id: 'b3' }, { default: () => 'Three' }),
          h(ToolbarButton, { id: 'b4', disabled: true }, { default: () => 'Four' }),
        ],
      }),
    }), { attachTo: document.body });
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

  it('ToolbarSeparator honors inherited inverse orientation, explicit override, and decorative mode', async () => {
    const orientation = ref<'horizontal' | 'vertical'>('horizontal');
    const sepOrientation = ref<'horizontal' | 'vertical' | undefined>(undefined);
    const decorative = ref(false);

    const w = mount(defineComponent({
      setup: () => () => h(ToolbarRoot, { orientation: orientation.value }, {
        default: () => [
          h(ToolbarButton, { id: 'b1' }, { default: () => 'One' }),
          h(ToolbarSeparator, { orientation: sepOrientation.value, decorative: decorative.value }),
          h(ToolbarButton, { id: 'b2' }, { default: () => 'Two' }),
        ],
      }),
    }), { attachTo: document.body });
    const sep = () => (w.element as Element).querySelector<HTMLElement>('span')!;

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
});
