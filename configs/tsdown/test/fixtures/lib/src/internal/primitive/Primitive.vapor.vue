<script setup lang="ts">
const { as = 'div' } = defineProps<{ as?: string }>();
</script>

<template>
  <component :is="as"><slot /></component>
</template>
