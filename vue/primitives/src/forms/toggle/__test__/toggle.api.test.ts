import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { Toggle } from '..';

// VDOM-only API details. Behavior shared by every usage and both renderers is in toggle.spec.ts.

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

describe('toggle: non-button host (as="div")', () => {
  it('is focusable, toggles on Space and Enter, and is skipped while disabled', async () => {
    const disabled = ref(false);
    const w = track(mount(defineComponent({ setup: () => () => h(Toggle, { as: 'div', disabled: disabled.value }) }), { attachTo: document.body }));
    const root = w.get('[aria-pressed]').element as HTMLElement;
    expect(root.getAttribute('tabindex')).toBe('0');
    expect(root.hasAttribute('type')).toBe(false);
    press(root, ' ');
    await nextTick();
    expect(root.getAttribute('aria-pressed')).toBe('true');
    press(root, 'Enter');
    await nextTick();
    expect(root.getAttribute('aria-pressed')).toBe('false');
    disabled.value = true;
    await nextTick();
    expect(root.getAttribute('tabindex')).toBe('-1');
    expect(root.getAttribute('aria-disabled')).toBe('true');
    root.click();
    await nextTick();
    expect(root.getAttribute('aria-pressed')).toBe('false');
  });
});

describe('toggle: slot and v-model', () => {
  it('exposes pressed, state and disabled to the slot', async () => {
    const w = track(mount(Toggle, {
      props: { disabled: false },
      slots: { default: (scope: { pressed: boolean; state: string; disabled: boolean }) => `${scope.pressed}|${scope.state}|${scope.disabled}` },
      attachTo: document.body,
    }));
    expect(w.text()).toBe('false|off|false');
    await w.trigger('click');
    expect(w.text()).toBe('true|on|false');
  });

  it('rolls back a change the owner does not accept', async () => {
    const w = track(mount(Toggle, { props: { modelValue: false }, attachTo: document.body }));
    await w.trigger('click');
    await nextTick();
    expect(w.attributes('aria-pressed')).toBe('false');
    expect(w.emitted('update:modelValue')).toEqual([[true]]);
  });
});
