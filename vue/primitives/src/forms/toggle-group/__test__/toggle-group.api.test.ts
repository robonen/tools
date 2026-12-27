import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { ToggleGroupItem, ToggleGroupRoot } from '..';
import { provideConfig } from '../../../utilities/config-provider';

// VDOM-only API details. Behavior shared by every usage and both renderers is in toggle-group.spec.ts.

const ConfigProvider = defineComponent({
  props: { dir: { type: String, default: undefined } },
  setup(props, { slots }) {
    provideConfig({ dir: () => props.dir as 'ltr' | 'rtl' | undefined });
    return () => slots.default?.();
  },
});

const mounted: Array<{ unmount: () => void }> = [];
afterEach(() => {
  mounted.splice(0).forEach(w => w.unmount());
  document.body.innerHTML = '';
});

const press = (el: Element, key: string, init: KeyboardEventInit = {}) =>
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));
const byId = (id: string) => document.getElementById(id)!;

function mountGroup(props: Record<string, unknown> = {}, values: unknown[] = ['a', 'b', 'c'], wrap?: (node: ReturnType<typeof h>) => ReturnType<typeof h>) {
  const { lockLast = false, ...rootProps } = props;
  const model = ref<unknown>(rootProps.modelValue);
  const Harness = defineComponent({
    setup: () => () => {
      const group = h(ToggleGroupRoot, {
        ...rootProps,
        modelValue: model.value,
        'onUpdate:modelValue': (v: unknown) => { model.value = v; },
      }, {
        default: () => values.map((value, i) => h(ToggleGroupItem, { key: i, value, id: `i${i}`, disabled: i === 2 && lockLast === true }, { default: () => String(i) })),
      });
      return wrap ? wrap(group) : group;
    },
  });
  const wrapper = mount(Harness, { attachTo: document.body });
  mounted.push(wrapper);
  return { wrapper, model };
}

describe('toggleGroup: values', () => {
  it('takes numbers and objects, compared deeply', async () => {
    const { model } = mountGroup({ multiple: true, modelValue: [{ k: 1 }] }, [{ k: 1 }, { k: 2 }, 3]);
    await nextTick();
    expect(byId('i0').getAttribute('aria-pressed')).toBe('true');
    byId('i2').click();
    await nextTick();
    expect(model.value).toEqual([{ k: 1 }, 3]);
  });
});

describe('toggleGroup: keyboard', () => {
  it('PageUp and PageDown jump to the ends, skipping a disabled item', async () => {
    mountGroup({ lockLast: true }, ['a', 'b', 'c']);
    await nextTick();
    byId('i0').focus();
    press(byId('i0'), 'PageDown');
    expect(document.activeElement).toBe(byId('i1'));
    press(byId('i1'), 'PageUp');
    expect(document.activeElement).toBe(byId('i0'));
  });

  it('leaves arrows with modifier keys to the browser', async () => {
    mountGroup();
    await nextTick();
    byId('i0').focus();
    press(byId('i0'), 'ArrowRight', { ctrlKey: true });
    expect(document.activeElement).toBe(byId('i0'));
  });

  it('moves with vertical arrows when vertical', async () => {
    mountGroup({ orientation: 'vertical' });
    await nextTick();
    byId('i0').focus();
    press(byId('i0'), 'ArrowRight');
    expect(document.activeElement).toBe(byId('i0'));
    press(byId('i0'), 'ArrowDown');
    expect(document.activeElement).toBe(byId('i1'));
  });

  it('inherits rtl from the config, where ArrowRight goes back; its own dir wins', async () => {
    const { wrapper } = mountGroup({}, ['a', 'b'], node => h(ConfigProvider, { dir: 'rtl' }, { default: () => node }));
    await nextTick();
    expect(wrapper.find('[role="radiogroup"]').attributes('dir')).toBe('rtl');
    byId('i1').focus();
    press(byId('i1'), 'ArrowRight');
    expect(document.activeElement).toBe(byId('i0'));
    wrapper.unmount();
    mounted.length = 0;

    const own = mountGroup({ dir: 'ltr' }, ['a'], node => h(ConfigProvider, { dir: 'rtl' }, { default: () => node }));
    await nextTick();
    expect(own.wrapper.find('[role="radiogroup"]').attributes('dir')).toBe('ltr');
  });
});

describe('toggleGroup: pointer', () => {
  it('focuses an item on mousedown (Safari does not on click)', async () => {
    mountGroup({}, ['a', 'b']);
    await nextTick();
    byId('i1').dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(byId('i1'));
  });
});

describe('toggleGroupItem: non-button host', () => {
  it('toggles on Space and Enter', async () => {
    const model = ref<unknown>();
    const w = mount(defineComponent({
      setup: () => () => h(ToggleGroupRoot, { multiple: true, modelValue: model.value as never, 'onUpdate:modelValue': (v: unknown) => { model.value = v; } }, {
        default: () => h(ToggleGroupItem, { value: 'a', as: 'div', id: 'd' }, { default: () => 'A' }),
      }),
    }), { attachTo: document.body });
    mounted.push(w);
    await nextTick();
    press(byId('d'), ' ');
    await nextTick();
    expect(model.value).toEqual(['a']);
    press(byId('d'), 'Enter');
    await nextTick();
    expect(model.value).toEqual([]);
  });
});
