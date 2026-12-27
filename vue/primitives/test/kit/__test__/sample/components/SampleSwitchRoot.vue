<script setup lang="ts">
import { TemplateMerge } from '../../../../../src/core/parts';
import { provideSampleSwitch } from '../composables/context';
import { useSampleSwitch } from '../composables/useSampleSwitch';

const props = withDefaults(defineProps<{
  modelValue?: boolean;
  defaultChecked?: boolean;
  disabled?: boolean;
  as?: 'button' | 'template';
}>(), { modelValue: undefined, disabled: undefined, as: 'button' });

const emit = defineEmits<{ 'update:modelValue': [checked: boolean] }>();

const api = useSampleSwitch({
  modelValue: () => props.modelValue,
  defaultChecked: props.defaultChecked,
  disabled: () => props.disabled,
  onChange: checked => emit('update:modelValue', checked),
});

provideSampleSwitch(api);

const { root } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot :props="root" />
  </TemplateMerge>
  <button v-else v-bind="root" :ref="root.ref">
    <slot :props="root" />
  </button>
</template>
