<script lang="ts">
import type { ReferenceElement } from '@floating-ui/vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { ButtonHTMLAttributes, Component } from 'vue';

/**
 * The control the tooltip describes: a `<button>` by default. Hover and
 * focus open the tooltip; leaving, blur and a press close it.
 */
export interface TooltipTriggerProps extends /* @vue-ignore */ PrimitiveAttributes, /* @vue-ignore */ Pick<ButtonHTMLAttributes, 'disabled'> {
  /** The element to render; `'template'` merges onto your own. @default 'button' */
  as?: string | Component;
  /** Place the tooltip against this (an element or a virtual reference) instead of the trigger. */
  reference?: ReferenceElement;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectTooltipContext } from '../composables/context';
import { useTooltipTrigger } from '../composables/useTooltipTrigger';

const props = withDefaults(defineProps<TooltipTriggerProps>(), { as: 'button' });

const { element, parts: { trigger } } = useTooltipTrigger({
  tooltip: injectTooltipContext(),
  reference: () => props.reference,
});

defineExpose({ element });
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="trigger">
    <slot :props="trigger" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="trigger" :ref="trigger.ref">
    <slot :props="trigger" />
  </button>
  <component :is="as" v-else v-bind="trigger" :ref="trigger.ref">
    <slot :props="trigger" />
  </component>
</template>
