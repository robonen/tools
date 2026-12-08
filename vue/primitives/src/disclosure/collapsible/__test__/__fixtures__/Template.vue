<script setup lang="ts">
import { ref } from 'vue';
import CollapsibleContent from '../../components/CollapsibleContent.vue';
import CollapsibleRoot from '../../components/CollapsibleRoot.vue';
import CollapsibleTrigger from '../../components/CollapsibleTrigger.vue';

const { defaultOpen = false, disabled = false, unmountOnHide = true } = defineProps<{ defaultOpen?: boolean; disabled?: boolean; unmountOnHide?: boolean }>();
const open = ref(defaultOpen);
</script>

<template>
  <CollapsibleRoot v-slot="{ props: root }" v-model:open="open" :default-open="defaultOpen" :disabled="disabled" :unmount-on-hide="unmountOnHide" as="template">
    <section v-bind="root" :ref="root.ref" aria-label="Shipping">
      <CollapsibleTrigger v-slot="{ props }" as="template">
        <button v-bind="props" :ref="props.ref" class="mine">
          Details
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent class="cc">
        <p>Shipping takes three days.</p>
      </CollapsibleContent>
    </section>
  </CollapsibleRoot>
  <output>{{ open }}</output>
</template>
