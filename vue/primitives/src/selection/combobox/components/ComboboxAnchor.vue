<script lang="ts">
import type { PopperAnchorProps } from '../../../overlays/popper/components/PopperAnchor.vue';

/**
 * Positioning anchor wrapping `ComboboxInput` (and optional `ComboboxTrigger` /
 * `ComboboxCancel`). Connects to `usePopper` and marks the outside-blur boundary.
 */
export interface ComboboxAnchorProps extends PopperAnchorProps {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectComboboxContext } from '../composables/context';
import { useComboboxAnchor } from '../composables/useComboboxInput';

const props = defineProps<ComboboxAnchorProps>();

const combobox = injectComboboxContext();
const api = useComboboxAnchor({
  combobox,
  reference: () => props.reference,
});

defineExpose({ element: api.element });

const { anchor } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="anchor">
    <slot :props="anchor" />
  </TemplateMerge>
  <div v-else-if="!as || as === 'div'" v-bind="anchor" :ref="anchor.ref">
    <slot />
  </div>
  <Primitive v-else :as="as" v-bind="anchor" :ref="anchor.ref">
    <slot />
  </Primitive>
</template>
