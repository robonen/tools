<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { AcceptableValue } from '../composables/constants';

/**
 * A group of mutually exclusive `MenuRadioItem` options (`role="group"`). Bind
 * `v-model` to control the selected value or pass `defaultValue` to leave it
 * uncontrolled; values may be strings, numbers, booleans, or objects. A nested
 * `MenuLabel` names the group via `aria-labelledby`.
 */
export interface MenuRadioGroupProps<T = AcceptableValue> extends /* @vue-ignore */ PrimitiveAttributes {
  /** The controlled selected value (`v-model`). */
  modelValue?: T;
  /** The initial selected value while uncontrolled. */
  defaultValue?: T;
  /** How values are compared. @default structural equality */
  by?: (a: T | undefined, b: T | undefined) => boolean;
  /** The element to render. @default 'div' */
  as?: string | Component;
}

export interface MenuRadioGroupEmits<T = AcceptableValue> {
  'update:modelValue': [value: T];
}
</script>

<script setup lang="ts" generic="T = AcceptableValue">
import { TemplateMerge } from '../../../core/parts';
import { provideMenuGroupContext, provideMenuRadioGroupContext } from '../composables/context';
import { useMenuRadioGroup } from '../composables/useMenuRadioGroup';

const props = withDefaults(defineProps<MenuRadioGroupProps<T>>(), {
  as: 'div',
  modelValue: undefined,
});
const emit = defineEmits<MenuRadioGroupEmits<T>>();

const api = useMenuRadioGroup<T>({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  by: props.by,
  onValueChange: value => emit('update:modelValue', value),
});

provideMenuRadioGroupContext(api as never);
provideMenuGroupContext(api);

const { value, parts: { group } } = api;

defineSlots<{
  default?: (props: { props: typeof group.value; modelValue: T | undefined }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="group">
    <slot :props="group" :model-value="value" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="group">
    <slot :props="group" :model-value="value" />
  </div>
  <component :is="as" v-else v-bind="group">
    <slot :props="group" :model-value="value" />
  </component>
</template>
