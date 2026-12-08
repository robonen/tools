import type { ChangeDetails } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import { useControllable, useId } from '@robonen/vue';
import { computed, toValue } from 'vue';
import { useAgentDescriptor } from '../../../../../src/core/agent/descriptor';
import { definePart, useElement } from '../../../../../src/core/parts';

// A switch built the way the new primitives are (L2 composable: model, parts,
// agent descriptor). It is the kit's own subject and the template for the pilot.

export interface UseSampleSwitchOptions {
  modelValue?: MaybeRefOrGetter<boolean | undefined>;
  defaultChecked?: boolean;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  onChange?: (checked: boolean, details: ChangeDetails<'press'>) => void;
}

export function useSampleSwitch(options: UseSampleSwitchOptions = {}) {
  const element = useElement<HTMLButtonElement>();
  const id = useId(undefined, 'sample-switch');
  const model = useControllable<boolean, 'press'>({
    value: options.modelValue,
    defaultValue: options.defaultChecked ?? false,
    onChange: options.onChange,
  });
  const checked = computed(() => model.value.value);
  const disabled = computed(() => toValue(options.disabled) === true);
  const state = () => (checked.value ? 'checked' : 'unchecked');

  const setChecked = (next: boolean, source: 'user' | 'agent' = 'user', event?: Event) =>
    !disabled.value && model.set(next, { reason: 'press', source, event });

  const root = definePart(() => ({
    id: id.value,
    type: 'button',
    role: 'switch',
    'aria-checked': checked.value,
    'data-state': state(),
    'data-disabled': disabled.value ? '' : undefined,
    disabled: disabled.value || undefined,
    onClick: (event: Event) => setChecked(!checked.value, 'user', event),
  }), element.setRef);

  const thumb = definePart(() => ({
    'data-state': state(),
    'data-disabled': disabled.value ? '' : undefined,
  }));

  useAgentDescriptor({
    kind: 'switch',
    element: () => element.el.value,
    state: () => ({ checked: checked.value }),
    disabled: () => disabled.value,
    actions: { setChecked: (next: boolean) => setChecked(next, 'agent') },
  });

  return { checked, disabled, element: element.el, setChecked, parts: { root, thumb } };
}

export type UseSampleSwitchReturn = ReturnType<typeof useSampleSwitch>;
