import { describe, expect, it, vi } from 'vitest';
import { nextTick, ref } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useStepper } from '../composables/useStepper';
import { useStepperItem } from '../composables/useStepperItem';

function setup(options: Parameters<typeof useStepper>[0] = {}, count = 4, disabled: number[] = []) {
  return runComposable(() => {
    const stepper = useStepper(options);
    const items = Array.from({ length: count }, (_, i) => useStepperItem({ stepper, step: i + 1, disabled: disabled.includes(i + 1) }));
    return { stepper, items };
  });
}

describe('useStepper (logic)', () => {
  it('counts the registered steps once mounted', async () => {
    const { result: { stepper }, stop } = setup();
    await nextTick();
    expect(stepper.total.value).toBe(4);
    expect(stepper.isFirstStep.value).toBe(true);
    expect(stepper.hasNext.value).toBe(true);
    stop();
  });

  it('linear: refuses skipping ahead, out of range, and disabled steps', async () => {
    const onChange = vi.fn();
    const { result: { stepper }, stop } = setup({ onChange }, 4, [3]);
    await nextTick();
    expect(stepper.goToStep(3)).toBe(false);
    expect(stepper.goToStep(0)).toBe(false);
    expect(stepper.goToNextStep()).toBe(true);
    expect(stepper.isNextDisabled.value).toBe(true);
    expect(stepper.goToNextStep()).toBe(false);
    expect(stepper.goToStep(2)).toBe(false);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]![1]).toMatchObject({ reason: 'next' });
    stop();
  });

  it('not linear: any enabled step; isLastStep at the end', async () => {
    const { result: { stepper }, stop } = setup({ linear: false });
    await nextTick();
    expect(stepper.goToStep(4)).toBe(true);
    expect(stepper.isLastStep.value).toBe(true);
    expect(stepper.isNextDisabled.value).toBe(true);
    expect(stepper.goToStep(5)).toBe(false);
    stop();
  });

  it('follows and writes back a controlling ref', async () => {
    const model = ref(2);
    const { result: { stepper }, stop } = setup({ modelValue: model });
    await nextTick();
    stepper.goToNextStep();
    expect(model.value).toBe(3);
    model.value = 1;
    expect(stepper.value.value).toBe(1);
    stop();
  });

  it('refuses everything while disabled', async () => {
    const disabled = ref(true);
    const { result: { stepper, items }, stop } = setup({ disabled });
    await nextTick();
    expect(stepper.goToNextStep()).toBe(false);
    expect(items.every(item => !item.reachable.value)).toBe(true);
    disabled.value = false;
    expect(stepper.goToNextStep()).toBe(true);
    stop();
  });

  it('announces changes only, with a custom label', async () => {
    const { result: { stepper }, stop } = setup({ announceLabel: ({ value, total }) => `${value}/${total}` });
    await nextTick();
    expect(stepper.announcement.value).toBe('');
    stepper.goToNextStep();
    await nextTick();
    expect(stepper.announcement.value).toBe('2/4');
    stop();
  });
});

describe('useStepperItem (logic)', () => {
  it('states and reachability follow the current step; completed forces done', async () => {
    const { result: { stepper, items, forced }, stop } = runComposable(() => {
      const stepper = useStepper({ defaultValue: 2 });
      const items = [1, 2, 3, 4].map(step => useStepperItem({ stepper, step }));
      const forced = useStepperItem({ stepper, step: 5, completed: true });
      return { stepper, items, forced };
    });
    await nextTick();
    expect(items.map(item => item.state.value)).toEqual(['completed', 'active', 'inactive', 'inactive']);
    expect(items.map(item => item.reachable.value)).toEqual([true, true, true, false]);
    expect(forced.state.value).toBe('completed');
    expect(items[1]!.parts.item.value['aria-current']).toBe('step');
    expect(items[3]!.parts.trigger.value.disabled).toBe(true);
    expect(stepper.total.value).toBe(5);
    stop();
  });

  it('a step leaves the count when its scope ends', async () => {
    const { result: { stepper }, stop } = setup({}, 2);
    await nextTick();
    expect(stepper.total.value).toBe(2);
    stop();
    expect(stepper.total.value).toBe(0);
  });
});
