<script setup lang="ts">
import { ref } from 'vue';
import Label from '../../components/Label.vue';

const { withFor = true } = defineProps<{ withFor?: boolean }>();
const subscribed = ref(false);
</script>

<template>
  <div>
    <Label v-slot="{ props: label }" :for="withFor ? 'email' : undefined" as="template">
      <label v-bind="label" class="mine" data-label>Email</label>
    </Label>
    <input id="email" type="email">
    <Label v-slot="{ props: label }" as="template">
      <label v-bind="label" data-wrap>
        <input v-model="subscribed" type="checkbox">
        Subscribe
      </label>
    </Label>
    <output data-subscribed>{{ subscribed }}</output>
  </div>
</template>
