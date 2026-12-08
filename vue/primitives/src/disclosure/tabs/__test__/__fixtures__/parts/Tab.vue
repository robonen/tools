<script setup lang="ts">
import type { TabsMembership } from '../../../composables/useTabs';
import { useTabsTrigger } from '../../../composables/useTabsTrigger';

const { tabs, value, disabled = false } = defineProps<{ tabs: TabsMembership; value: string; disabled?: boolean }>();

const { parts: { trigger } } = useTabsTrigger({ tabs, value: () => value, disabled: () => disabled });
</script>

<template>
  <button v-bind="trigger" :ref="trigger.ref">
    <slot />
  </button>
</template>
