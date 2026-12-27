<script lang="ts">
import type { ReferenceElement } from '@floating-ui/vue';
import type { PrimitiveProps } from '../../../core/primitive';

/**
 * The element `PopperContent` is placed against. Pass `reference` to anchor
 * to something else (a virtual reference, an element outside the component).
 */
export interface PopperAnchorProps extends PrimitiveProps {
  /** Anchor to this instead of the rendered element. */
  reference?: ReferenceElement;
}
</script>

<script setup lang="ts">
import { mergeProps, useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectPopperContext } from '../composables/context';
import { usePopperAnchor } from '../composables/usePopperAnchor';

const props = withDefaults(defineProps<PopperAnchorProps>(), { as: 'div' });
const attrs: Record<string, unknown> = useAttrs();

const { parts: { anchor } } = usePopperAnchor({ popper: injectPopperContext(), reference: () => props.reference });

defineSlots<{
  default?: (props: { props: typeof anchor.value }) => unknown;
}>();

// With `as="template"` the attributes given to the anchor are merged onto your element (components built
// on the popper pass theirs through it); otherwise they fall through. Merged in the render: `attrs` is not reactive.
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="mergeProps(attrs, anchor)">
    <slot :props="mergeProps(attrs, anchor)" />
  </TemplateMerge>
  <component :is="as" v-else v-bind="anchor" :ref="anchor.ref">
    <slot :props="anchor" />
  </component>
</template>
