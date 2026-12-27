import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { Radio, RadioGroupItem, RadioGroupRoot } from '..';
import { provideConfig } from '../../../utilities/config-provider';

// VDOM-only API details. Behavior shared by every usage and both renderers is in radio-group.spec.ts.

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
const checkedOf = (id: string) => byId(id).getAttribute('aria-checked');

function mountGroup(props: Record<string, unknown> = {}, values: unknown[] = ['a', 'b', 'c'], options: { lockLast?: boolean; owner?: (v: unknown) => boolean; wrap?: (node: ReturnType<typeof h>) => ReturnType<typeof h>; as?: string } = {}) {
  const model = ref<unknown>(props.modelValue);
  const Harness = defineComponent({
    setup: () => () => {
      const group = h(RadioGroupRoot, {
        ...props,
        modelValue: model.value,
        'onUpdate:modelValue': (v: unknown) => {
          if (options.owner?.(v) !== false)
            model.value = v;
        },
      }, {
        default: () => values.map((value, i) => h(RadioGroupItem, { key: i, value, id: `i${i}`, as: options.as, disabled: i === values.length - 1 && options.lockLast === true }, { default: () => String(i) })),
      });
      return options.wrap ? options.wrap(group) : group;
    },
  });
  const wrapper = mount(Harness, { attachTo: document.body });
  mounted.push(wrapper);
  return { wrapper, model };
}

describe('radioGroup: values', () => {
  it('takes numbers and objects, compared deeply', async () => {
    const { model } = mountGroup({ modelValue: { k: 1 } }, [{ k: 1 }, { k: 2 }, 3]);
    await nextTick();
    expect(checkedOf('i0')).toBe('true');
    byId('i2').click();
    await nextTick();
    expect(model.value).toBe(3);
    expect(checkedOf('i0')).toBe('false');
  });

  it('an owner that refuses a change keeps the old value', async () => {
    const { model } = mountGroup({ modelValue: 'a' }, ['a', 'b'], { owner: v => v !== 'b' });
    await nextTick();
    byId('i0').focus();
    press(byId('i0'), 'ArrowDown');
    await nextTick();
    await Promise.resolve();
    await nextTick();
    expect(document.activeElement).toBe(byId('i1'));
    expect(model.value).toBe('a');
    expect(checkedOf('i0')).toBe('true');
    expect(checkedOf('i1')).toBe('false');
  });
});

describe('radioGroup: keyboard', () => {
  it('PageUp and PageDown jump to the ends and check, skipping a disabled radio', async () => {
    const { model } = mountGroup({ modelValue: 'a' }, ['a', 'b', 'c'], { lockLast: true });
    await nextTick();
    byId('i0').focus();
    press(byId('i0'), 'PageDown');
    await nextTick();
    expect(document.activeElement).toBe(byId('i1'));
    expect(model.value).toBe('b');
    press(byId('i1'), 'PageUp');
    await nextTick();
    expect(model.value).toBe('a');
  });

  it('leaves arrows with modifier keys to the browser', async () => {
    const { model } = mountGroup({ modelValue: 'a' });
    await nextTick();
    byId('i0').focus();
    press(byId('i0'), 'ArrowDown', { ctrlKey: true });
    await nextTick();
    expect(document.activeElement).toBe(byId('i0'));
    expect(model.value).toBe('a');
  });

  it('inherits rtl from the config, where ArrowRight goes back; its own dir wins', async () => {
    const { wrapper } = mountGroup({ modelValue: 'b' }, ['a', 'b'], { wrap: node => h(ConfigProvider, { dir: 'rtl' }, { default: () => node }) });
    await nextTick();
    expect(wrapper.find('[role="radiogroup"]').attributes('dir')).toBe('rtl');
    byId('i1').focus();
    press(byId('i1'), 'ArrowRight');
    expect(document.activeElement).toBe(byId('i0'));
    wrapper.unmount();
    mounted.length = 0;

    const own = mountGroup({ dir: 'ltr' }, ['a'], { wrap: node => h(ConfigProvider, { dir: 'rtl' }, { default: () => node }) });
    await nextTick();
    expect(own.wrapper.find('[role="radiogroup"]').attributes('dir')).toBe('ltr');
  });
});

describe('radioGroup: pointer and labels', () => {
  it('focuses a radio on mousedown (Safari does not on click)', async () => {
    mountGroup({}, ['a', 'b']);
    await nextTick();
    byId('i1').dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(byId('i1'));
  });

  it('a <label for> names and checks its radio', async () => {
    const { model } = mountGroup({}, ['a', 'b'], {
      wrap: node => h('div', [node, h('label', { for: 'i1', id: 'l1' }, 'Second')]),
    });
    await nextTick();
    expect((byId('i1') as HTMLButtonElement).labels?.[0]?.textContent).toBe('Second');
    byId('l1').click();
    await nextTick();
    expect(model.value).toBe('b');
  });
});

describe('radioGroupItem: non-button host', () => {
  it('gets tabindex and checks on Space but not Enter', async () => {
    const { model } = mountGroup({}, ['a', 'b'], { as: 'div' });
    await nextTick();
    expect(byId('i0').getAttribute('tabindex')).toBe('0');
    expect(byId('i0').hasAttribute('type')).toBe(false);
    press(byId('i1'), 'Enter');
    await nextTick();
    expect(model.value).toBeUndefined();
    press(byId('i1'), ' ');
    await nextTick();
    expect(model.value).toBe('b');
  });

  it('a disabled non-button radio gets aria-disabled', async () => {
    mountGroup({ disabled: true }, ['a'], { as: 'div' });
    await nextTick();
    expect(byId('i0').getAttribute('aria-disabled')).toBe('true');
  });
});

describe('radioGroupItem: slot', () => {
  it('passes props, checked, state and disabled', async () => {
    let scope: Record<string, unknown> = {};
    const w = mount(defineComponent({
      setup: () => () => h(RadioGroupRoot, { defaultValue: 'a' }, {
        default: () => h(RadioGroupItem, { value: 'a' }, {
          default: (s: Record<string, unknown>) => {
            scope = s;
            return 'A';
          },
        }),
      }),
    }), { attachTo: document.body });
    mounted.push(w);
    await nextTick();
    expect(scope).toMatchObject({ checked: true, state: 'checked', disabled: false, props: expect.objectContaining({ role: 'radio' }) });
  });
});

describe('radio: Enter on a native button', () => {
  it('neither checks nor submits the form', async () => {
    let submitted = 0;
    const w = mount(defineComponent({
      setup: () => () => h('form', {
        onSubmit: (e: Event) => {
          e.preventDefault();
          submitted++;
        },
      }, [h(Radio, { id: 'r' }, { default: () => 'R' })]),
    }), { attachTo: document.body });
    mounted.push(w);
    await nextTick();
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    byId('r').dispatchEvent(event);
    await nextTick();
    expect(event.defaultPrevented).toBe(true);
    expect(submitted).toBe(0);
    expect(checkedOf('r')).toBe('false');
  });
});
