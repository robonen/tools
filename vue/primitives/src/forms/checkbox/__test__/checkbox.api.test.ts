import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { CheckboxGroupRoot, CheckboxIndicator, CheckboxRoot } from '..';

// VDOM-only API details. Behavior shared by every usage and both renderers is in checkbox.spec.ts.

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

describe('checkboxRoot: non-button host (as="div")', () => {
  it('is focusable and toggles on Space only', async () => {
    const w = track(mount(CheckboxRoot, { props: { as: 'div' }, attachTo: document.body }));
    const root = w.get('[role="checkbox"]').element as HTMLElement;
    expect(root.getAttribute('tabindex')).toBe('0');
    press(root, 'Enter');
    await nextTick();
    expect(root.getAttribute('aria-checked')).toBe('false');
    press(root, ' ');
    await nextTick();
    expect(root.getAttribute('aria-checked')).toBe('true');
  });
});

describe('checkboxRoot: v-model', () => {
  it('models a string pair', async () => {
    const model = ref<string>('no');
    const w = track(mount(defineComponent({
      setup: () => () => h(CheckboxRoot<string>, {
        modelValue: model.value,
        truthy: 'yes',
        falsy: 'no',
        'onUpdate:modelValue': (v: string | 'indeterminate') => { model.value = v; },
      }),
    }), { attachTo: document.body }));
    const root = w.get('[role="checkbox"]').element as HTMLElement;
    root.click();
    await nextTick();
    expect(model.value).toBe('yes');
    expect(root.dataset.state).toBe('checked');
  });

  it('rolls back a change the owner does not accept', async () => {
    const w = track(mount(CheckboxRoot, { props: { modelValue: false }, attachTo: document.body }));
    const root = w.get('[role="checkbox"]').element as HTMLElement;
    root.click();
    await nextTick();
    await nextTick();
    expect(root.getAttribute('aria-checked')).toBe('false');
    expect(w.emitted('update:modelValue')).toEqual([[true]]);
  });

  it('passes its part, state and value to the slot', async () => {
    let scope: Record<string, unknown> = {};
    track(mount(CheckboxRoot, {
      props: { defaultValue: 'indeterminate' },
      slots: {
        default: (s: Record<string, unknown>) => {
          scope = s;
          return '';
        },
      },
      attachTo: document.body,
    }));
    await nextTick();
    expect(scope).toMatchObject({ state: 'indeterminate', value: 'indeterminate', props: { role: 'checkbox', 'aria-checked': 'mixed' } });
  });

  it('exposes the root element', () => {
    const w = track(mount(CheckboxRoot, { attachTo: document.body }));
    expect((w.vm as unknown as { element: HTMLElement }).element).toBe(w.get('[role="checkbox"]').element);
  });
});

describe('checkboxIndicator', () => {
  it('stays rendered with forceMount and mirrors the state', async () => {
    const w = track(mount(CheckboxRoot, {
      slots: { default: () => h(CheckboxIndicator, { forceMount: true }, () => '✓') },
      attachTo: document.body,
    }));
    const indicator = w.get('[role="checkbox"] span').element as HTMLElement;
    expect(indicator.dataset.state).toBe('unchecked');
    (w.get('[role="checkbox"]').element as HTMLElement).click();
    await nextTick();
    expect(indicator.dataset.state).toBe('checked');
  });
});

describe('checkboxGroupRoot', () => {
  it('emits the new selection', async () => {
    const w = track(mount(CheckboxGroupRoot, {
      props: { defaultValue: ['a'] },
      slots: { default: () => [h(CheckboxRoot, { value: 'a' }), h(CheckboxRoot, { value: 'b' })] },
      attachTo: document.body,
    }));
    const boxes = w.findAll('[role="checkbox"]');
    (boxes[1]!.element as HTMLElement).click();
    await nextTick();
    expect(w.emitted('update:modelValue')).toEqual([[['a', 'b']]]);
  });

  it('renders the tag from `as`', () => {
    const w = track(mount(CheckboxGroupRoot, { props: { as: 'fieldset' }, attachTo: document.body }));
    expect(w.element.tagName).toBe('FIELDSET');
    expect(w.attributes('role')).toBe('group');
  });
});
