<script setup lang="ts">
import { computed, ref } from 'vue';
import ListboxContent from '../../components/ListboxContent.vue';
import ListboxFilter from '../../components/ListboxFilter.vue';
import ListboxItem from '../../components/ListboxItem.vue';
import ListboxItemIndicator from '../../components/ListboxItemIndicator.vue';
import ListboxRoot from '../../components/ListboxRoot.vue';

const { defaultValue, multiple = false, selectionBehavior, disabled = false, lockCherry = false, name, filter = false } = defineProps<{ defaultValue?: string | string[]; multiple?: boolean; selectionBehavior?: 'toggle' | 'replace'; disabled?: boolean; lockCherry?: boolean; name?: string; filter?: boolean }>();
const fruits = ['Apple', 'Banana', 'Cherry', 'Durian'];
const value = ref(defaultValue);
const query = ref('');
const shown = computed(() => fruits.filter(f => f.toLowerCase().includes(query.value.toLowerCase())));
</script>

<template>
  <form aria-label="Order">
    <ListboxRoot v-model="value" :default-value="defaultValue" :multiple="multiple" :selection-behavior="selectionBehavior" :disabled="disabled" :name="name">
      <ListboxFilter v-if="filter" v-model="query" aria-label="Search fruit" />
      <ListboxContent v-slot="{ props: list }" as="template">
        <ul v-bind="list" :ref="list.ref" class="mine" aria-label="Fruit">
          <ListboxItem v-for="f in shown" v-slot="{ props }" :key="f" :value="f" :disabled="lockCherry && f === 'Cherry'" as="template">
            <li v-bind="props" :ref="props.ref">
              {{ f }}
              <ListboxItemIndicator>✓</ListboxItemIndicator>
            </li>
          </ListboxItem>
        </ul>
      </ListboxContent>
    </ListboxRoot>
  </form>
  <output>{{ value }}</output>
</template>
