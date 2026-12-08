<script lang="ts">
/**
 * A text input that filters the options: it keeps focus while the arrows,
 * Home/End and Enter drive the list, and the first option is highlighted when
 * the text changes. Filter the options you render from `v-model`.
 */
export interface ListboxFilterProps {
  /** The text (`v-model`). */
  modelValue?: string;
  disabled?: boolean;
}
</script>

<script setup lang="ts">
import { mergeProps } from 'vue';
import { injectListboxContext } from '../composables/context';
import { useListboxFilter } from '../composables/useListboxFilter';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ListboxFilterProps>(), { modelValue: undefined, disabled: undefined });
const emit = defineEmits<{ 'update:modelValue': [text: string] }>();

const { parts: { input } } = useListboxFilter({
  listbox: injectListboxContext(),
  disabled: () => props.disabled,
  onInput: text => emit('update:modelValue', text),
});
</script>

<template>
  <input v-bind="mergeProps(input, $attrs)" :value="modelValue">
</template>
