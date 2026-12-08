<script setup lang="ts">
import { ref } from 'vue';
import CheckboxGroupRoot from '../../components/CheckboxGroupRoot.vue';
import CheckboxIndicator from '../../components/CheckboxIndicator.vue';
import CheckboxRoot from '../../components/CheckboxRoot.vue';

const { defaultValue = ['cheese'], disabled = false, required = false, name, lockOlives = false, roving = false } = defineProps<{ defaultValue?: string[]; disabled?: boolean; required?: boolean; name?: string; lockOlives?: boolean; roving?: boolean }>();
const all = ['cheese', 'mushrooms', 'olives'];
const toppings = ref([...defaultValue]);
</script>

<template>
  <form aria-label="Order">
    <CheckboxGroupRoot v-slot="{ props: group }" v-model="toppings" :default-value="defaultValue" :all-values="all" :disabled="disabled" :required="required" :name="name" :roving-focus="roving" as="template">
      <fieldset v-bind="group" :ref="group.ref" class="mine" aria-label="Toppings">
        <CheckboxRoot v-slot="{ props }" parent as="template">
          <button v-bind="props" :ref="props.ref" aria-label="All toppings">
            <CheckboxIndicator v-slot="{ state }">
              {{ state === 'indeterminate' ? '–' : '✓' }}
            </CheckboxIndicator>
          </button>
        </CheckboxRoot>
        <CheckboxRoot v-for="item in all" v-slot="{ props }" :key="item" :value="item" :disabled="lockOlives && item === 'olives'" as="template">
          <button v-bind="props" :ref="props.ref" :aria-label="item">
            <CheckboxIndicator>✓</CheckboxIndicator>
          </button>
        </CheckboxRoot>
      </fieldset>
    </CheckboxGroupRoot>
    <button type="reset">
      Reset
    </button>
  </form>
  <output>{{ toppings.join(',') }}</output>
</template>
