<script setup lang="ts">
import { Primitive } from '../../internal';
import { injectSwitch } from './context';

const api = injectSwitch();
</script>

<template>
  <Primitive as="span" :data-state="api.state.value" />
</template>
