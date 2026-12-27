<script setup lang="ts">
import { ref } from 'vue';
import Label from '../../components/Label.vue';

const { withFor = true } = defineProps<{ withFor?: boolean }>();
const subscribed = ref(false);
</script>

<template>
  <div>
    <Label :for="withFor ? 'email' : undefined" data-label>Email</Label>
    <input id="email" type="email">
    <Label data-wrap>
      <input v-model="subscribed" type="checkbox">
      Subscribe
    </Label>
    <output data-subscribed>{{ subscribed }}</output>
  </div>
</template>
