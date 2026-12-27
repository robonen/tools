<script lang="ts">
import type { ReferenceElement } from '@floating-ui/vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { AnchorHTMLAttributes, Component } from 'vue';

/**
 * The element that opens the card while hovered or focused, and that the
 * card is placed against: a link (`<a>`) by default.
 */
export interface HoverCardTriggerProps extends /* @vue-ignore */ PrimitiveAttributes, /* @vue-ignore */ Pick<AnchorHTMLAttributes, 'href' | 'target' | 'rel' | 'download' | 'hreflang'> {
  /** The element to render; `'template'` merges onto your own. @default 'a' */
  as?: string | Component;
  /** Place the card against this (an element or a virtual reference) instead of the trigger. */
  reference?: ReferenceElement;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectHoverCardContext } from '../composables/context';
import { useHoverCardTrigger } from '../composables/useHoverCardTrigger';

const props = withDefaults(defineProps<HoverCardTriggerProps>(), { as: 'a' });

const { element, parts: { trigger } } = useHoverCardTrigger({
  hoverCard: injectHoverCardContext(),
  reference: () => props.reference,
});

defineExpose({ element });
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="trigger">
    <slot :props="trigger" />
  </TemplateMerge>
  <a v-else-if="as === 'a'" v-bind="trigger" :ref="trigger.ref">
    <slot :props="trigger" />
  </a>
  <component :is="as" v-else v-bind="trigger" :ref="trigger.ref">
    <slot :props="trigger" />
  </component>
</template>
