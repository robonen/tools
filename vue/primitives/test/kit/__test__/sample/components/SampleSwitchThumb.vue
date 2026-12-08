<script setup lang="ts">
import { injectSampleSwitch } from '../composables/context';

const { thumb } = injectSampleSwitch().parts;
</script>

<template>
  <span v-bind="thumb" />
</template>
