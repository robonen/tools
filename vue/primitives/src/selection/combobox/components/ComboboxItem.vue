<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { ComboboxAcceptableValue } from '../composables/filter';
import type { ComboboxItemSelectEvent } from '../composables/useComboboxItem';

/**
 * Selectable option (`role="option"`) inside `ComboboxContent`. Unmounts from
 * the DOM (`v-if`) when filtered out while staying registered in `ComboboxRoot`,
 * and emits a cancelable `select` event on click and keyboard `Enter`.
 */
export interface ComboboxItemProps<V = ComboboxAcceptableValue> extends /* @vue-ignore */ PrimitiveAttributes {
  /** Option value (must not be an empty string `""`). */
  value: V;
  /** Explicit searchable text label. Falls back to element `textContent`. */
  textValue?: string;
  /** Disable this option. @default false */
  disabled?: boolean;
  /** Explicit element id. */
  id?: string;
  /** Element or component to render, or `'template'` to merge onto child. @default 'div' */
  as?: string | Component;
}

export interface ComboboxItemEmits<V = ComboboxAcceptableValue> {
  /** Cancelable: call `event.preventDefault()` to veto selection/auto-close. */
  select: [event: ComboboxItemSelectEvent<V>];
}
</script>

<script setup lang="ts" generic="V = ComboboxAcceptableValue">
import type { UseComboboxReturn } from '../composables/useCombobox';
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import {
  injectComboboxContext,
  injectComboboxGroupContext,
  injectComboboxVirtualRowContext,
  provideComboboxItemContext,
} from '../composables/context';
import { useComboboxItem } from '../composables/useComboboxItem';

const props = withDefaults(defineProps<ComboboxItemProps<V>>(), {
  disabled: undefined,
});

const emit = defineEmits<ComboboxItemEmits<V>>();

const combobox = injectComboboxContext() as unknown as UseComboboxReturn<V>;
const group = injectComboboxGroupContext(null);
const virtualRow = injectComboboxVirtualRowContext(null);

const api = useComboboxItem<V>({
  combobox,
  group,
  virtualRow,
  value: () => props.value,
  textValue: () => props.textValue,
  disabled: () => props.disabled,
  id: () => props.id,
  onSelect: event => emit('select', event),
});

provideComboboxItemContext(api);

defineExpose({
  id: api.id,
  isVisible: api.visible,
  isHighlighted: api.highlighted,
  element: api.element,
});

const { rendered: isRendered, selected, highlighted, disabled: itemDisabled } = api;
const { item } = api.parts;
</script>

<template>
  <TemplateMerge v-if="isRendered && as === 'template'" :part="item">
    <slot :props="item" :selected="selected" :highlighted="highlighted" :disabled="itemDisabled" />
  </TemplateMerge>
  <div v-else-if="isRendered && (!as || as === 'div')" v-bind="item" :ref="item.ref">
    <slot :selected="selected" :highlighted="highlighted" :disabled="itemDisabled" />
  </div>
  <Primitive v-else-if="isRendered" :as="as" v-bind="item" :ref="item.ref">
    <slot :selected="selected" :highlighted="highlighted" :disabled="itemDisabled" />
  </Primitive>
</template>
