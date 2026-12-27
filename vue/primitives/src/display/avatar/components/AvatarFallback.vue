<script lang="ts">
import type { Component } from 'vue';
import type { PartBindings } from '../../../core/parts';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Fallback content (initials or icon) inside `AvatarRoot`: renders while the
 * image is not yet `'loaded'` and supports an optional `delayMs` to prevent
 * flicker on fast connections.
 */
export interface AvatarFallbackProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Delay in ms before rendering the fallback. @default 0 */
  delayMs?: number;
  /**
   * Element to render: a tag, a component, or `'template'` to merge onto your
   * own element via slot `props`.
   *
   * @default 'span'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectAvatarContext } from '../composables/context';
import { useAvatarFallback } from '../composables/useAvatarParts';

const props = withDefaults(defineProps<AvatarFallbackProps>(), {
  as: 'span',
});

const api = useAvatarFallback({
  avatar: injectAvatarContext(),
  delayMs: () => props.delayMs,
});

defineExpose({
  $el: api.element,
  element: api.element,
  visible: api.visible,
});

const { visible } = api;
const { fallback } = api.parts;

defineSlots<{
  default?: (props: {
    props: PartBindings;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="visible && as === 'template'" :part="fallback">
    <slot :props="fallback" />
  </TemplateMerge>
  <span v-else-if="visible && as === 'span'" v-bind="fallback" :ref="fallback.ref">
    <slot :props="fallback" />
  </span>
  <component :is="as" v-else-if="visible" v-bind="fallback" :ref="fallback.ref">
    <slot :props="fallback" />
  </component>
</template>
