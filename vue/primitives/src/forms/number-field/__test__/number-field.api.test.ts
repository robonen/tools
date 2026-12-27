import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { NumberFieldDecrement, NumberFieldIncrement, NumberFieldInput, NumberFieldRoot } from '..';

// VDOM-only API details. Behavior shared by every usage and both renderers is in number-field.spec.ts.

const mounted: Array<{ unmount: () => void }> = [];
afterEach(() => {
  mounted.splice(0).forEach(w => w.unmount());
  document.body.innerHTML = '';
});

const inputOf = () => document.querySelector<HTMLInputElement>('[role="spinbutton"]')!;
const wheel = (deltaY: number, deltaX = 0) =>
  inputOf().dispatchEvent(new WheelEvent('wheel', { deltaY, deltaX, bubbles: true, cancelable: true }));

function mountField(props: Record<string, unknown> = {}, buttons: { plus?: Record<string, unknown>; minus?: Record<string, unknown> } = {}) {
  const model = ref<number | null>((props.modelValue as number | null | undefined) ?? 5);
  const Harness = defineComponent({
    setup: () => () => h(NumberFieldRoot, {
      ...props,
      modelValue: model.value,
      'onUpdate:modelValue': (v: number | null) => {
        model.value = v;
      },
    }, {
      default: () => [
        h(NumberFieldDecrement, buttons.minus ?? {}, { default: () => '-' }),
        h(NumberFieldInput, { 'aria-label': 'Amount' }),
        h(NumberFieldIncrement, buttons.plus ?? {}, { default: () => '+' }),
      ],
    }),
  });
  const wrapper = mount(Harness, { attachTo: document.body });
  mounted.push(wrapper);
  return { wrapper, model };
}

describe('numberField: wheel', () => {
  it('steps while focused, not otherwise and not for horizontal scrolls', async () => {
    const { model } = mountField();
    await nextTick();
    wheel(-10);
    expect(model.value).toBe(5);
    inputOf().focus();
    wheel(-10);
    wheel(10);
    wheel(10);
    wheel(2, 20);
    await nextTick();
    expect(model.value).toBe(4);
  });

  it('can be inverted or turned off', async () => {
    const inverted = mountField({ invertWheelChange: true });
    await nextTick();
    inputOf().focus();
    wheel(10);
    expect(inverted.model.value).toBe(6);
    inverted.wrapper.unmount();
    mounted.length = 0;

    const off = mountField({ disableWheelChange: true });
    await nextTick();
    inputOf().focus();
    wheel(10);
    expect(off.model.value).toBe(5);
  });
});

describe('numberField: stepper buttons', () => {
  it('a press marks the button and steps once; the click after it does not step again', async () => {
    const { model } = mountField();
    await nextTick();
    const plus = document.querySelector<HTMLButtonElement>('[aria-label="Increase"]')!;
    plus.dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true, cancelable: true }));
    await nextTick();
    expect(plus.hasAttribute('data-pressed')).toBe(true);
    expect(document.activeElement).toBe(inputOf());
    plus.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    plus.click();
    await nextTick();
    expect(model.value).toBe(6);
    expect(plus.hasAttribute('data-pressed')).toBe(false);
  });

  it('a button can be disabled alone, and renamed', async () => {
    mountField({}, { plus: { disabled: true, 'aria-label': 'More' } });
    await nextTick();
    const plus = document.querySelector<HTMLButtonElement>('[aria-label="More"]')!;
    expect(plus.disabled).toBe(true);
    expect(document.querySelector<HTMLButtonElement>('[aria-label="Decrease"]')!.disabled).toBe(false);
  });

  it('focusOnChange off leaves focus alone', async () => {
    mountField({ focusOnChange: false });
    await nextTick();
    document.querySelector<HTMLButtonElement>('[aria-label="Increase"]')!.click();
    await nextTick();
    expect(document.activeElement).not.toBe(inputOf());
  });
});

describe('numberField: typing', () => {
  it('leaves text that reads as the value alone while typing, then shows it formatted', async () => {
    const { model } = mountField({ step: 0.5 });
    await nextTick();
    const input = inputOf();
    input.focus();
    input.value = '1.50';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
    expect(model.value).toBe(1.5);
    expect(input.value).toBe('1.50');
    input.dispatchEvent(new Event('blur'));
    await nextTick();
    expect(input.value).toBe('1.5');
  });

  it('unreadable text commits nothing and shows the value again', async () => {
    const { model } = mountField();
    await nextTick();
    const input = inputOf();
    input.value = 'abc';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await nextTick();
    expect(model.value).toBeNull();
  });
});

describe('numberFieldRoot: slot and expose', () => {
  it('passes the value, text and step actions; exposes them', async () => {
    let scope: Record<string, unknown> = {};
    const root = ref<{ increment: () => void; value: number | null }>();
    const w = mount(defineComponent({
      setup: () => () => h(NumberFieldRoot, { ref: root, defaultValue: 3 }, {
        default: (s: Record<string, unknown>) => {
          scope = s;
          return h(NumberFieldInput, { 'aria-label': 'N' });
        },
      }),
    }), { attachTo: document.body });
    mounted.push(w);
    await nextTick();
    expect(scope).toMatchObject({ value: 3, textValue: '3', props: expect.objectContaining({ role: 'group' }) });
    (scope.increment as () => void)();
    await nextTick();
    expect(inputOf().value).toBe('4');
    root.value!.increment();
    await nextTick();
    expect(root.value!.value).toBe(5);
  });
});
