<script setup lang="ts">
import type { TabsMembership } from '../../../composables/useTabs';
import { useTabsContent } from '../../../composables/useTabsContent';

const { tabs, value } = defineProps<{ tabs: TabsMembership; value: string }>();

const { rendered, parts: { content } } = useTabsContent({ tabs, value: () => value });
</script>

<template>
  <div v-if="rendered" v-bind="content" :ref="content.ref">
    <slot />
  </div>
</template>
