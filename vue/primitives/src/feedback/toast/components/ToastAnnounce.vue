<script lang="ts">
/**
 * Visually-hidden live region that defers injecting its content by two
 * animation frames (with a 1s fallback) so screen readers reliably announce
 * newly mounted toast text.
 */
export interface ToastAnnounceProps {
  /** `aria-live` politeness for the announce region. @default 'polite' */
  ariaLive?: 'assertive' | 'polite';
}
</script>

<script setup lang="ts">
import { injectToastProviderContext } from '../composables/context';
import { useToastAnnounce } from '../composables/useToastParts';

const props = defineProps<ToastAnnounceProps>();

const provider = injectToastProviderContext();
const api = useToastAnnounce({
  provider,
  ariaLive: () => props.ariaLive,
});

defineExpose({ $el: api.element, element: api.element });

const { label, rendered, parts: { announce } } = api;

defineSlots<{
  default?: () => unknown;
}>();
</script>

<template>
  <span v-if="rendered" v-bind="announce" :ref="announce.ref">
    {{ label }}
    <slot />
  </span>
</template>
