import type { ChangeDetails } from '@robonen/vue';
import type { AgentItem } from '..';
import { useControllable } from '@robonen/vue';
import { defineComponent, h, ref } from 'vue';
import { definePart, useElement } from '../../parts';
import { useAgentDescriptor } from '../descriptor';

/** A minimal switch built the way the new composables are: model, part, descriptor. */
export const TestSwitch = defineComponent({
  props: {
    label: String,
    defaultChecked: Boolean,
    disabled: Boolean,
    veto: Boolean,
    onChanged: Function,
  },
  setup(props) {
    const element = useElement<HTMLButtonElement>();
    const model = useControllable<boolean, 'press'>({
      defaultValue: props.defaultChecked,
      onBeforeChange: (_value, details) => {
        if (props.veto)
          details.cancel();
      },
      onChange: (value, details: ChangeDetails<'press'>) => (props.onChanged as ((v: boolean, d: ChangeDetails<'press'>) => void) | undefined)?.(value, details),
    });
    const root = definePart(() => ({
      type: 'button',
      role: 'switch',
      'aria-label': props.label,
      'aria-checked': model.value.value,
      disabled: props.disabled || undefined,
      onClick: (event: Event) => model.set(!model.value.value, { reason: 'press', source: 'user', event }),
    }), element.setRef);

    useAgentDescriptor({
      kind: 'switch',
      element: () => element.el.value,
      state: () => ({ checked: model.value.value }),
      disabled: () => props.disabled,
      actions: { setChecked: (checked: boolean) => model.set(checked, { reason: 'press', source: 'agent' }) },
    });

    return () => h('button', root.value);
  },
});

/** A list-like component whose value is one of its items. */
export const TestSelect = defineComponent({
  props: {
    label: String,
    items: { type: Array as () => AgentItem[], required: true },
    defaultValue: null,
  },
  setup(props) {
    const element = useElement<HTMLElement>();
    const model = useControllable<unknown>({ defaultValue: props.defaultValue });

    useAgentDescriptor({
      kind: 'select',
      element: () => element.el.value,
      state: () => ({ value: model.value.value }),
      items: () => props.items,
      actions: { setValue: (value: unknown) => model.set(value, { source: 'agent' }) },
    });

    return () => h('div', { ref: element.setRef, role: 'combobox', 'aria-label': props.label, 'data-value': String(model.value.value) }, props.items.find(item => item.value === model.value.value)?.label ?? '');
  },
});

/** A dialog: its buttons are its own and pressed through it. */
export const TestDialog = defineComponent({
  props: { label: String },
  setup(props, { slots }) {
    const element = useElement<HTMLElement>();

    useAgentDescriptor({
      kind: 'dialog',
      element: () => element.el.value,
      state: () => ({ open: true }),
      actions: {},
    });

    return () => h('div', { ref: element.setRef, role: 'dialog', 'aria-label': props.label }, slots.default?.());
  },
});

/** A text field with v-model on a native input. */
export const TestField = defineComponent({
  props: { label: { type: String, required: true }, type: { type: String, default: 'text' } },
  setup(props, { expose }) {
    const value = ref('');
    expose({ value });

    const onInput = (event: Event) => {
      value.value = (event.target as HTMLInputElement).value;
    };

    return () => h('label', [props.label, h('input', { type: props.type, value: value.value, onInput })]);
  },
});
