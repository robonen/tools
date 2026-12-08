<script setup lang="ts">
import { ref } from 'vue';
import SampleSwitchRoot from '../components/SampleSwitchRoot.vue';
import SampleSwitchThumb from '../components/SampleSwitchThumb.vue';

const { defaultChecked = false, disabled = false, label = 'Wi-Fi' } = defineProps<{ defaultChecked?: boolean; disabled?: boolean; label?: string }>();
const on = ref(defaultChecked);
</script>

<template>
  <SampleSwitchRoot v-model="on" :disabled="disabled" :aria-label="label">
    <SampleSwitchThumb />
  </SampleSwitchRoot>
  <output>{{ on }}</output>
</template>
