<script setup lang="ts">
import { ref } from 'vue';
import { useLabel } from '../../composables/useLabel';

const { withFor = true } = defineProps<{ withFor?: boolean }>();
const subscribed = ref(false);

const { parts: { root: label } } = useLabel({ for: () => (withFor ? 'email' : undefined) });
const { parts: { root: wrap } } = useLabel();
</script>

<template>
  <div>
    <label v-bind="label" data-label>Email</label>
    <input id="email" type="email">
    <label v-bind="wrap" data-wrap>
      <input v-model="subscribed" type="checkbox">
      Subscribe
    </label>
    <output data-subscribed>{{ subscribed }}</output>
  </div>
</template>
