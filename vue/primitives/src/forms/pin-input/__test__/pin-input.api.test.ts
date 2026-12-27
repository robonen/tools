import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { PinInputInput, PinInputRoot } from '..';

// VDOM-only API details. Behavior shared by every usage and both renderers is in pin-input.spec.ts.

const mounted: Array<{ unmount: () => void }> = [];
afterEach(() => {
  mounted.splice(0).forEach(w => w.unmount());
  document.body.innerHTML = '';
});

const cells = () => [...document.querySelectorAll<HTMLInputElement>('input[data-index]')];

function mountPin(props: Record<string, unknown> = {}, slot?: (scope: Record<string, unknown>) => void) {
  const model = ref<string[]>((props.modelValue as string[] | undefined) ?? []);
  const completed: string[] = [];
  const root = ref<{ clear: () => void; focus: () => void; code: string }>();
  const length = (props.length as number | undefined) ?? 4;
  const w = mount(defineComponent({
    setup: () => () => h('div', [
      h('label', { for: 'otp' }, 'Code'),
      h(PinInputRoot, {
        ref: root,
        id: 'otp',
        ...props,
        modelValue: model.value,
        'onUpdate:modelValue': (v: string[]) => {
          model.value = v;
        },
        onComplete: (code: string) => completed.push(code),
      }, {
        default: (scope: Record<string, unknown>) => {
          slot?.(scope);
          return Array.from({ length }, (_, i) => h(PinInputInput, { index: i }));
        },
      }),
    ]),
  }), { attachTo: document.body });
  mounted.push(w);
  return { model, completed, root };
}

describe('pinInputRoot', () => {
  it('a label points at the first cell', async () => {
    mountPin();
    await nextTick();
    expect(cells()[0]!.id).toBe('otp');
    expect(cells()[0]!.labels![0]!.textContent).toBe('Code');
    expect(cells()[1]!.id).toBe('');
  });

  it('passes the value, code and completeness; exposes clear and focus', async () => {
    let scope: Record<string, unknown> = {};
    const { root, model } = mountPin({ modelValue: ['1', '2', '3', '4'] }, (s) => {
      scope = s;
    });
    await nextTick();
    expect(scope).toMatchObject({ value: ['1', '2', '3', '4'], code: '1234', isComplete: true, props: expect.objectContaining({ role: 'group' }) });
    expect(root.value!.code).toBe('1234');
    root.value!.clear();
    await nextTick();
    expect(model.value).toEqual(['', '', '', '']);
    root.value!.focus();
    expect(document.activeElement).toBe(cells()[0]);
  });

  it('a form reset restores the code without reporting it complete', async () => {
    const completed: string[] = [];
    const w = mount(defineComponent({
      setup: () => () => h('form', [
        h(PinInputRoot, { length: 2, defaultValue: ['1', '2'], name: 'c', onComplete: (code: string) => completed.push(code) }, {
          default: () => [h(PinInputInput, { index: 0 }), h(PinInputInput, { index: 1 })],
        }),
      ]),
    }), { attachTo: document.body });
    mounted.push(w);
    await nextTick();
    cells()[0]!.value = '9';
    cells()[0]!.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
    expect(completed).toEqual(['92']);
    document.querySelector('form')!.reset();
    await nextTick();
    await Promise.resolve();
    expect(completed).toEqual(['92']);
    expect(cells()[0]!.value).toBe('1');
    expect(new FormData(document.querySelector('form')!).get('c')).toBe('12');
  });
});

describe('pinInputInput', () => {
  it('typing with the caret before the character replaces it too', async () => {
    const { model } = mountPin({ modelValue: ['a', 'b'] });
    await nextTick();
    const cell = cells()[0]!;
    cell.focus();
    cell.value = 'xa';
    cell.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
    expect(model.value[0]).toBe('x');
    expect(cell.value).toBe('x');
    expect(document.activeElement).toBe(cells()[1]);
  });

  it('a refused character leaves the cell as it was', async () => {
    const { model } = mountPin({ type: 'number', modelValue: ['5'] });
    await nextTick();
    const cell = cells()[0]!;
    cell.value = '5x';
    cell.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
    expect(model.value[0]).toBe('5');
    expect(cell.value).toBe('5');
  });

  it('Backspace on an empty cell skips a disabled previous one', async () => {
    const model = ref<string[]>(['1', '2', '']);
    const w = mount(defineComponent({
      setup: () => () => h(PinInputRoot, {
        length: 3,
        modelValue: model.value,
        'onUpdate:modelValue': (v: string[]) => {
          model.value = v;
        },
      }, {
        default: () => [
          h(PinInputInput, { index: 0 }),
          h(PinInputInput, { index: 1, disabled: true }),
          h(PinInputInput, { index: 2 }),
        ],
      }),
    }), { attachTo: document.body });
    mounted.push(w);
    await nextTick();
    cells()[2]!.focus();
    cells()[2]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }));
    await nextTick();
    expect(model.value).toEqual(['', '2', '']);
    expect(document.activeElement).toBe(cells()[0]);
  });
});
