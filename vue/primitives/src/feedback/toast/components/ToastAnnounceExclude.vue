<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Excludes its subtree from the toast's harvested screen-reader announcement,
 * optionally substituting `altText`.
 */
export interface ToastAnnounceExcludeProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Alternate text announced by screen readers in place of the excluded subtree. */
  altText?: string;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { useToastAnnounceExclude } from '../composables/useToastParts';

const props = withDefaults(defineProps<ToastAnnounceExcludeProps>(), {
  as: 'div',
  altText: undefined,
});

const api = useToastAnnounceExclude({
  altText: () => props.altText,
});

defineExpose({ $el: api.element, element: api.element });

const { parts: { exclude } } = api;

defineSlots<{
  default?: (props: { props: typeof exclude.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="exclude">
    <slot :props="exclude" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="exclude" :ref="exclude.ref">
    <slot :props="exclude" />
  </div>
  <component :is="as" v-else v-bind="exclude" :ref="exclude.ref">
    <slot :props="exclude" />
  </component>
</template>
