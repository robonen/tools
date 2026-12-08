import type { UseRovingFocusOptions } from '../useRovingFocus';
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { defineComponent, h, nextTick, ref } from 'vue';
import { useRovingFocus } from '../useRovingFocus';

const Item = defineComponent({
  props: { roving: { type: Object, required: true }, value: { type: String, required: true }, disabled: Boolean },
  setup(props) {
    const item = (props.roving as ReturnType<typeof useRovingFocus<string>>).item({ key: () => props.value, disabled: () => props.disabled });
    return () => h('button', { tabindex: item.tabindex.value, onKeydown: item.onKeydown, onFocus: item.onFocus, onBlur: item.onBlur, ref: item.ref, 'data-key': props.value }, props.value);
  },
});

const mounted: Array<{ unmount: () => void }> = [];
afterEach(() => {
  mounted.splice(0).forEach(w => w.unmount());
  document.body.innerHTML = '';
});

function group(options: UseRovingFocusOptions<string> = {}, keys = ['a', 'b', 'c'], disabledKeys: string[] = []) {
  const order = ref(keys);
  let roving!: ReturnType<typeof useRovingFocus<string>>;
  const w = mount(defineComponent({
    setup() {
      roving = useRovingFocus<string>(options);
      return () => h('div', [
        h('button', { id: 'before' }, 'before'),
        ...order.value.map(key => h(Item, { key, roving, value: key, disabled: disabledKeys.includes(key) })),
        h('button', { id: 'after' }, 'after'),
      ]);
    },
  }), { attachTo: document.body });
  mounted.push(w);
  const el = (key: string) => document.querySelector<HTMLElement>(`[data-key="${key}"]`)!;
  return { roving: () => roving, el, order, focused: () => (document.activeElement as HTMLElement).dataset.key };
}

describe('useRovingFocus', () => {
  it('puts the first enabled item in the tab order and moves with arrows', async () => {
    const g = group({}, ['a', 'b', 'c'], ['a']);
    await nextTick();
    expect(g.el('b').tabIndex).toBe(0);
    expect(g.el('a').tabIndex).toBe(-1);
    g.el('b').focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(g.focused()).toBe('c');
    await userEvent.keyboard('{ArrowRight}');
    expect(g.focused()).toBe('b');
    expect(g.el('b').tabIndex).toBe(0);
  });

  it('stops at the ends without loop', async () => {
    const g = group({ loop: false });
    g.el('c').focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(g.focused()).toBe('c');
  });

  it('follows page order after a reorder', async () => {
    const g = group();
    g.order.value = ['c', 'a', 'b'];
    await nextTick();
    g.el('c').focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(g.focused()).toBe('a');
  });

  it('gives the tab stop back to the preferred item when focus leaves', async () => {
    const preferred = ref('c');
    const g = group({ preferred });
    await nextTick();
    expect(g.el('c').tabIndex).toBe(0);
    g.el('a').focus();
    await nextTick();
    expect(g.el('a').tabIndex).toBe(0);
    expect(g.el('c').tabIndex).toBe(-1);
    document.getElementById('after')!.focus();
    await nextTick();
    expect(g.el('c').tabIndex).toBe(0);
  });

  it('takes keymap overrides and ignores keys of the other orientation', async () => {
    const g = group({ orientation: 'horizontal', keymap: { j: 'right', ArrowRight: null } });
    g.el('a').focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(g.focused()).toBe('a');
    await userEvent.keyboard('{ArrowRight}');
    expect(g.focused()).toBe('a');
    await userEvent.keyboard('j');
    expect(g.focused()).toBe('b');
  });

  it('lists entries in page order', async () => {
    const g = group({}, ['a', 'b'], ['b']);
    g.order.value = ['b', 'a'];
    await nextTick();
    expect(g.roving().entries().map(entry => [entry.key, entry.disabled])).toEqual([['b', true], ['a', false]]);
  });
});
