<script setup lang="ts">
import { ref } from 'vue';
import SwitchRoot from '../../components/SwitchRoot.vue';
import SwitchThumb from '../../components/SwitchThumb.vue';

const { defaultChecked = false, disabled = false, required = false, name, label = 'Wi-Fi' } = defineProps<{ defaultChecked?: boolean; disabled?: boolean; required?: boolean; name?: string; label?: string }>();
const on = ref(defaultChecked);
</script>

<template>
  <form aria-label="Settings">
    <SwitchRoot v-model="on" :default-value="defaultChecked" :disabled="disabled" :required="required" :name="name" :aria-label="label">
      <SwitchThumb />
    </SwitchRoot>
    <button type="reset">
      Reset
    </button>
  </form>
  <output>{{ on }}</output>
</template>
