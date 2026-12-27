<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { SelectAcceptableValue } from '../composables/useSelect';
import type { SelectItemSelectEvent } from '../composables/useSelectItem';

/**
 * Selectable option (`role="option"`) inside `SelectContent`: guards against
 * empty-string values, registers its label for `SelectValue`, and emits a
 * cancelable `select` event on click, Enter, or Space.
 */
export interface SelectItemProps<V = SelectAcceptableValue> extends /* @vue-ignore */ PrimitiveAttributes {
  /** Option value (must not be an empty string `""`). */
  value: V;
  /** Disable this option. */
  disabled?: boolean;
  /** Explicit plain-text label for typeahead and `SelectValue`. */
  textValue?: string;
  /** Explicit element id. */
  id?: string;
  /**
   * Element to render: a tag, a component, or `'template'` to merge onto your
   * own element via slot `props`.
   *
   * @default 'div'
   */
  as?: string | Component;
}

export interface SelectItemEmits<V = SelectAcceptableValue> {
  select: [event: SelectItemSelectEvent<V>];
}
</script>

<script setup lang="ts" generic="V = SelectAcceptableValue">
import { TemplateMerge } from '../../../core/parts';
import { injectSelectContentContext, injectSelectContext, provideSelectItemContext } from '../composables/context';
import { useSelectItem } from '../composables/useSelectItem';

const props = withDefaults(defineProps<SelectItemProps<V>>(), {
  disabled: undefined,
  as: 'div',
});

const emit = defineEmits<SelectItemEmits<V>>();

const api = useSelectItem<V>({
  select: injectSelectContext() as never,
  content: injectSelectContentContext() as never,
  value: () => props.value,
  disabled: () => props.disabled,
  textValue: () => props.textValue,
  id: () => props.id,
  onSelect: event => emit('select', event),
});

provideSelectItemContext({
  textId: api.textId,
  textElement: api.textElement,
  textCount: api.textCount,
  domLabel: api.domLabel,
  selected: api.selected,
});

defineExpose({ element: api.element, selected: api.selected, highlighted: api.highlighted });
const { parts: { item }, selected, highlighted, disabled: itemDisabled } = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="item">
    <slot :props="item" :selected="selected" :highlighted="highlighted" :disabled="itemDisabled" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="item" :ref="item.ref">
    <slot :props="item" :selected="selected" :highlighted="highlighted" :disabled="itemDisabled" />
  </div>
  <component :is="as" v-else v-bind="item" :ref="item.ref">
    <slot :props="item" :selected="selected" :highlighted="highlighted" :disabled="itemDisabled" />
  </component>
</template>
