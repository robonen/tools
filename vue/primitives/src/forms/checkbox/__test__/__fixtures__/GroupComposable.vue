<script setup lang="ts">
import { useCheckboxGroup } from '../../composables/useCheckboxGroup';
import GroupItem from './parts/GroupItem.vue';

const { defaultValue = ['cheese'], disabled = false, required = false, name, lockOlives = false, roving = false } = defineProps<{ defaultValue?: string[]; disabled?: boolean; required?: boolean; name?: string; lockOlives?: boolean; roving?: boolean }>();
const all = ['cheese', 'mushrooms', 'olives'];

const group = useCheckboxGroup<string>({
  defaultValue,
  allValues: all,
  disabled: () => disabled,
  required: () => required,
  name: () => name,
  rovingFocus: () => roving,
});
const { root } = group.parts;
</script>

<template>
  <form aria-label="Order">
    <div v-bind="root" :ref="root.ref" aria-label="Toppings">
      <GroupItem :group="group" parent label="All toppings" />
      <GroupItem v-for="item in all" :key="item" :group="group" :value="item" :label="item" :disabled="lockOlives && item === 'olives'" />
    </div>
    <button type="reset">
      Reset
    </button>
  </form>
</template>
