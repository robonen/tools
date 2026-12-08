<script setup lang="ts">
import { useCollapsible } from '../../composables/useCollapsible';

const { defaultOpen = false, disabled = false, unmountOnHide = true } = defineProps<{ defaultOpen?: boolean; disabled?: boolean; unmountOnHide?: boolean }>();

const { rendered, parts: { root, trigger, content } } = useCollapsible({
  defaultOpen,
  disabled: () => disabled,
  unmountOnHide: () => unmountOnHide,
});
</script>

<template>
  <div v-bind="root" :ref="root.ref">
    <button v-bind="trigger" :ref="trigger.ref">
      Details
    </button>
    <div v-if="rendered" v-bind="content" :ref="content.ref" class="cc">
      <p>Shipping takes three days.</p>
    </div>
  </div>
</template>
