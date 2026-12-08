<script setup lang="ts">
import { Primitive } from '../../internal/primitive';
import { provideSwitch } from './context';
import { useSwitch } from './useSwitch';

const { as = 'button' } = defineProps<{ as?: string }>();
const api = useSwitch();
provideSwitch(api);
</script>

<template>
  <Primitive :as="as" role="switch" :data-state="api.state.value" @click="api.toggle()">
    <slot />
  </Primitive>
</template>
