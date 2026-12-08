<script setup lang="ts">
import { computed, shallowRef } from 'vue';
import { useListbox } from '../../composables/useListbox';
import { useListboxFilter } from '../../composables/useListboxFilter';
import Option from './parts/Option.vue';

const { defaultValue, multiple = false, selectionBehavior, disabled = false, lockCherry = false, name, filter = false } = defineProps<{ defaultValue?: string | string[]; multiple?: boolean; selectionBehavior?: 'toggle' | 'replace'; disabled?: boolean; lockCherry?: boolean; name?: string; filter?: boolean }>();
const fruits = ['Apple', 'Banana', 'Cherry', 'Durian'];

const listbox = useListbox<string>({
  defaultValue,
  multiple: () => multiple,
  selectionBehavior: () => selectionBehavior,
  disabled: () => disabled,
  name: () => name,
});
const { root, list } = listbox.parts;
const { inputs } = listbox;
const query = shallowRef('');
// A filter takes the keyboard from the list, so it joins only when rendered.
const input = filter
  ? useListboxFilter({ listbox, onInput: (text) => { query.value = text; } }).parts.input
  : undefined;
const shown = computed(() => fruits.filter(f => f.toLowerCase().includes(query.value.toLowerCase())));
</script>

<template>
  <form aria-label="Order">
    <div v-bind="root">
      <input v-if="input" v-bind="input" aria-label="Search fruit">
      <div v-bind="list" :ref="list.ref" aria-label="Fruit">
        <Option v-for="f in shown" :key="f" :listbox="listbox" :value="f" :disabled="lockCherry && f === 'Cherry'">
          {{ f }}
        </Option>
      </div>
      <input v-for="i in inputs" :key="i.value" v-bind="i">
    </div>
  </form>
</template>
