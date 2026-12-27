import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { StepperItem, StepperRoot, StepperSeparator, StepperTitle, StepperTrigger } from '..';

// VDOM-only API details. Behavior shared by every usage and both renderers is in stepper.spec.ts.

const mounted: Array<{ unmount: () => void }> = [];
afterEach(() => {
  mounted.splice(0).forEach(w => w.unmount());
  document.body.innerHTML = '';
});

interface Exposed {
  value: number;
  total: number;
  isLastStep: boolean;
  goToStep: (step: number) => boolean;
  goToNextStep: () => boolean;
  goToPrevStep: () => boolean;
}

function mountStepper(props: Record<string, unknown> = {}, onScope?: (scope: Record<string, unknown>) => void) {
  const model = ref(1);
  const root = ref<Exposed>();
  const w = mount(defineComponent({
    setup: () => () => h(StepperRoot, {
      ref: root,
      'aria-label': 'Steps',
      ...props,
      modelValue: model.value,
      'onUpdate:modelValue': (v: number) => {
        model.value = v;
      },
    } as Record<string, unknown>, {
      default: (scope: Record<string, unknown>) => {
        onScope?.(scope);
        return [1, 2, 3].map(step => h(StepperItem, { key: step, step }, () => [
          h(StepperTrigger, null, () => String(step)),
          h(StepperTitle, null, () => `Step ${step}`),
          h(StepperSeparator, { 'data-orientation': 'vertical' }),
        ]));
      },
    }),
  }), { attachTo: document.body });
  mounted.push(w);
  return { model, root };
}

describe('stepperRoot', () => {
  it('exposes the state and the navigation', async () => {
    const { root, model } = mountStepper({ linear: false });
    await nextTick();
    expect(root.value!.total).toBe(3);
    expect(root.value!.goToStep(3)).toBe(true);
    await nextTick();
    expect(model.value).toBe(3);
    expect(root.value!.isLastStep).toBe(true);
    expect(root.value!.goToNextStep()).toBe(false);
    expect(root.value!.goToPrevStep()).toBe(true);
  });

  it('passes the state and actions to the slot', async () => {
    let scope: Record<string, unknown> = {};
    mountStepper({}, (s) => {
      scope = s;
    });
    await nextTick();
    await nextTick();
    expect(scope).toMatchObject({ value: 1, total: 3, isFirstStep: true, hasNext: true, hasPrev: false, isNextDisabled: false, isPrevDisabled: true });
    (scope.goToNextStep as () => void)();
    await nextTick();
    expect(scope).toMatchObject({ value: 2, hasPrev: true });
  });

  it('announceLabel words the live region', async () => {
    const { root } = mountStepper({ announceLabel: ({ value, total }: { value: number; total: number }) => `Schritt ${value} von ${total}` });
    await nextTick();
    root.value!.goToNextStep();
    await nextTick();
    expect(document.querySelector('[role="status"]')!.textContent).toBe('Schritt 2 von 3');
  });

  it('a separator keeps an orientation given as an attribute', async () => {
    mountStepper();
    await nextTick();
    expect(document.querySelector('[aria-hidden="true"]')!.getAttribute('data-orientation')).toBe('vertical');
  });
});
