<script setup lang="ts">
import { ref } from 'vue';
import CollapsibleContent from '../../components/CollapsibleContent.vue';
import CollapsibleRoot from '../../components/CollapsibleRoot.vue';
import CollapsibleTrigger from '../../components/CollapsibleTrigger.vue';

const { defaultOpen = false, disabled = false, unmountOnHide = true } = defineProps<{ defaultOpen?: boolean; disabled?: boolean; unmountOnHide?: boolean }>();
const open = ref(defaultOpen);
</script>

<template>
  <CollapsibleRoot v-model:open="open" :default-open="defaultOpen" :disabled="disabled" :unmount-on-hide="unmountOnHide">
    <CollapsibleTrigger>Details</CollapsibleTrigger>
    <CollapsibleContent class="cc">
      <p>Shipping takes three days.</p>
    </CollapsibleContent>
  </CollapsibleRoot>
  <output>{{ open }}</output>
</template>
