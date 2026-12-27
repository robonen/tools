import { getAccessibleName } from '@robonen/platform/browsers';
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref, shallowRef } from 'vue';
import { SwitchRoot, SwitchThumb } from '..';

// VDOM-only API details. Behavior shared by every usage and both renderers is in switch.spec.ts.

const mounted: Array<{ unmount: () => void }> = [];
const track = <T extends { unmount: () => void }>(wrapper: T) => {
  mounted.push(wrapper);
  return wrapper;
};

afterEach(() => {
  mounted.splice(0).forEach(w => w.unmount());
  document.body.innerHTML = '';
});

const press = (el: Element, key: string) =>
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

describe('switchRoot: non-button host (as="div")', () => {
  it('is focusable and toggles on Space and Enter, not other keys', async () => {
    const w = track(mount(SwitchRoot, { props: { as: 'div' }, attachTo: document.body }));
    const root = w.get('[role="switch"]').element as HTMLElement;
    expect(root.tagName).toBe('DIV');
    expect(root.getAttribute('tabindex')).toBe('0');
    expect(root.hasAttribute('type')).toBe(false);

    press(root, ' ');
    await nextTick();
    expect(root.getAttribute('aria-checked')).toBe('true');
    press(root, 'Enter');
    await nextTick();
    expect(root.getAttribute('aria-checked')).toBe('false');
    press(root, 'a');
    await nextTick();
    expect(root.getAttribute('aria-checked')).toBe('false');
  });

  it('marks disabled with aria-disabled and tabindex -1, and ignores input', async () => {
    const w = track(mount(SwitchRoot, { props: { as: 'div', disabled: true }, attachTo: document.body }));
    const root = w.get('[role="switch"]').element as HTMLElement;
    expect(root.getAttribute('aria-disabled')).toBe('true');
    expect(root.getAttribute('tabindex')).toBe('-1');
    root.click();
    press(root, ' ');
    await nextTick();
    expect(root.getAttribute('aria-checked')).toBe('false');
  });
});

describe('switchRoot: generic values', () => {
  it('emits the truthy/falsy pair through v-model', async () => {
    const onUpdate = vi.fn();
    const w = track(mount(SwitchRoot, {
      props: { truthy: 'on', falsy: 'off', modelValue: 'off', 'onUpdate:modelValue': onUpdate },
      attachTo: document.body,
    }));
    await w.get('[role="switch"]').trigger('click');
    expect(onUpdate).toHaveBeenCalledWith('on');
  });

  it('toggles between two object identities', async () => {
    const light = { mode: 'light' };
    const dark = { mode: 'dark' };
    const model = shallowRef(light);
    const w = track(mount(defineComponent(() => () => h(SwitchRoot, {
      truthy: dark,
      falsy: light,
      modelValue: model.value,
      'onUpdate:modelValue': (v: unknown) => {
        model.value = v as typeof light;
      },
    })), { attachTo: document.body }));
    await w.get('[role="switch"]').trigger('click');
    expect(model.value).toBe(dark);
    expect(w.get('[role="switch"]').attributes('aria-checked')).toBe('true');
  });

  it('submits the serialized truthy value', async () => {
    const w = track(mount(defineComponent(() => () => h('form', [h(SwitchRoot, { name: 'theme', truthy: 'dark', falsy: 'light', defaultValue: 'dark' })])), { attachTo: document.body }));
    expect(new FormData(w.get('form').element as HTMLFormElement).get('theme')).toBe('dark');
  });
});

describe('switchRoot: naming, form events, expose', () => {
  it('takes its accessible name from <label for>, and the label toggles it', async () => {
    const w = track(mount(defineComponent(() => () => [h('label', { for: 'sw' }, 'Airplane mode'), h(SwitchRoot, { id: 'sw' })]), { attachTo: document.body }));
    const root = w.get('[role="switch"]').element as HTMLElement;
    expect(getAccessibleName(root)).toBe('Airplane mode');
    (w.get('label').element as HTMLElement).click();
    await nextTick();
    expect(root.getAttribute('aria-checked')).toBe('true');
  });

  it('dispatches input and change on the form input when changed in code', async () => {
    const model = ref(false);
    const w = track(mount(defineComponent(() => () => h(SwitchRoot, { name: 'wifi', modelValue: model.value })), { attachTo: document.body }));
    const input = w.get('input').element as HTMLInputElement;
    const events: string[] = [];
    input.addEventListener('input', () => events.push('input'));
    input.addEventListener('change', () => events.push('change'));
    model.value = true;
    await nextTick();
    await nextTick();
    expect(input.checked).toBe(true);
    expect(events).toEqual(['input', 'change']);
  });

  it('exposes its element', () => {
    const sw = ref<{ element: HTMLElement | null }>();
    track(mount(defineComponent(() => () => h(SwitchRoot, { ref: sw })), { attachTo: document.body }));
    expect(sw.value!.element).toBe(document.querySelector('[role="switch"]'));
  });
});

describe('switchThumb', () => {
  it('renders a custom element and gets checked in its slot', async () => {
    let checked: unknown;
    const w = track(mount(SwitchRoot, {
      attachTo: document.body,
      slots: { default: () => h(SwitchThumb, { as: 'div' }, { default: (p: { checked: boolean }) => (checked = p.checked) && null }) },
    }));
    expect(w.find('[role="switch"] div').exists()).toBe(true);
    await w.get('[role="switch"]').trigger('click');
    await nextTick();
    expect(checked).toBe(true);
  });

  it('throws outside a switch', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(() => mount(SwitchThumb)).toThrow(/switch/);
  });
});
