<script setup lang="ts">
import { ref } from 'vue';
import Toggle from '../../components/Toggle.vue';

const { defaultPressed = false, disabled = false, required = false, name, label = 'Bold' } = defineProps<{ defaultPressed?: boolean; disabled?: boolean; required?: boolean; name?: string; label?: string }>();
const on = ref(defaultPressed);
</script>

<template>
  <form aria-label="Editor">
    <Toggle v-model="on" :default-value="defaultPressed" :disabled="disabled" :required="required" :name="name" :aria-label="label">
      B
    </Toggle>
    <button type="reset">
      Reset
    </button>
  </form>
  <output>{{ on }}</output>
</template>
