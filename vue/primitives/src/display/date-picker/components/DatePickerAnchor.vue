<script lang="ts">
import type { PopperAnchorProps } from '../../../overlays/popper';

/**
 * Custom positioning anchor for `DatePickerContent` (for example, wrapping the
 * field + trigger input group). While mounted, the trigger stops acting as the
 * anchor.
 */
export interface DatePickerAnchorProps extends PopperAnchorProps {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectDatePickerContext } from '../composables/context';
import { useDatePickerAnchor } from '../composables/useDatePickerParts';

const props = withDefaults(defineProps<DatePickerAnchorProps>(), {
  as: 'div',
});

const picker = injectDatePickerContext();
const api = useDatePickerAnchor({
  picker,
  reference: () => props.reference,
});

defineExpose({ $el: api.element, element: api.element });

const { parts: { anchor } } = api;

defineSlots<{
  default?: (props: { props: typeof anchor.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="anchor">
    <slot :props="anchor" />
  </TemplateMerge>
  <div
    v-else-if="as === 'div'"
    v-bind="anchor"
    :ref="anchor.ref"
  >
    <slot :props="anchor" />
  </div>
  <Primitive
    v-else
    :as="as"
    v-bind="anchor"
    :ref="anchor.ref"
  >
    <slot :props="anchor" />
  </Primitive>
</template>
