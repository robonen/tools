<script lang="ts">
import type { ReferenceElement } from '@floating-ui/vue';
import type { PrimitiveProps } from '../../../core/primitive';

/**
 * Places the content against this element (or `reference`) instead of the
 * trigger, which then only opens and closes the popover. Put it anywhere
 * inside the root.
 */
export interface PopoverAnchorProps extends PrimitiveProps {
  /** Anchor to this (an element or a virtual reference) instead of the rendered element. */
  reference?: ReferenceElement;
}
</script>

<script setup lang="ts">
import { mergeProps, useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectPopoverContext } from '../composables/context';
import { usePopoverAnchor } from '../composables/usePopoverAnchor';

const props = withDefaults(defineProps<PopoverAnchorProps>(), { as: 'div' });
const attrs: Record<string, unknown> = useAttrs();

const { element, parts: { anchor } } = usePopoverAnchor({ popover: injectPopoverContext(), reference: () => props.reference });

defineExpose({ element });

defineSlots<{
  default?: (props: { props: typeof anchor.value }) => unknown;
}>();

// With `as="template"` the attributes given to the anchor are merged onto your element; otherwise they fall through.
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="mergeProps(attrs, anchor)">
    <slot :props="mergeProps(attrs, anchor)" />
  </TemplateMerge>
  <component :is="as" v-else v-bind="anchor" :ref="anchor.ref">
    <slot :props="anchor" />
  </component>
</template>
