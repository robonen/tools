<script setup lang="ts">
import { ref } from 'vue';
import CheckboxIndicator from '../../components/CheckboxIndicator.vue';
import CheckboxRoot from '../../components/CheckboxRoot.vue';

const { defaultChecked = false, disabled = false, required = false, name, label = 'Accept terms' } = defineProps<{ defaultChecked?: boolean | 'indeterminate'; disabled?: boolean; required?: boolean; name?: string; label?: string }>();
const accepted = ref(defaultChecked);
</script>

<template>
  <form aria-label="Terms">
    <CheckboxRoot v-slot="{ props }" v-model="accepted" :default-value="defaultChecked" :disabled="disabled" :required="required" :name="name" as="template">
      <button v-bind="props" :ref="props.ref" class="mine" :aria-label="label">
        <CheckboxIndicator v-slot="{ state }">
          {{ state === 'indeterminate' ? '–' : '✓' }}
        </CheckboxIndicator>
      </button>
    </CheckboxRoot>
    <button type="reset">
      Reset
    </button>
  </form>
  <output>{{ accepted }}</output>
</template>
