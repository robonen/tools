<script lang="ts">
import type { Component } from 'vue';
import type { PartBindings } from '../../../core/parts';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { AvatarImageLoadingStatus } from '../composables/context';

/**
 * Container representing a user identity with an image and graceful fallback.
 * Tracks the image's loading status in context and stamps `data-status` for CSS
 * hooks.
 */
export interface AvatarRootProps extends /* @vue-ignore */ PrimitiveAttributes {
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
import { provideAvatarContext } from '../composables/context';
import { useAvatar } from '../composables/useAvatar';

withDefaults(defineProps<AvatarRootProps>(), {
  as: 'span',
});

const api = useAvatar();
provideAvatarContext(api);

defineExpose({
  $el: api.element,
  element: api.element,
  status: api.status,
});

const { status } = api;
const { root } = api.parts;

defineSlots<{
  default?: (props: {
    props: PartBindings;
    status: AvatarImageLoadingStatus;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot :props="root" :status="status" />
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="root" :ref="root.ref">
    <slot :props="root" :status="status" />
  </span>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :status="status" />
  </component>
</template>
