<script lang="ts">
import type { Component, ImgHTMLAttributes } from 'vue';
import type { PartBindings } from '../../../core/parts';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { AvatarImageLoadingStatus } from '../composables/context';

/**
 * Profile image inside `AvatarRoot`: preloads `src` out of band (mirroring
 * `referrerPolicy` and `crossOrigin`), detects browser-cached images
 * synchronously without a fallback flash, keeps the element mounted via
 * `display: none` while loading/errored, and reports status transitions via
 * `@loading-status-change`.
 */
export interface AvatarImageProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Image source URL. */
  src?: string;
  /** Alternative text describing the image. */
  alt?: string;
  /** Referrer policy mirrored onto both the preload `Image` and the rendered `<img>`. */
  referrerPolicy?: ImgHTMLAttributes['referrerpolicy'];
  /** CORS mode mirrored onto both the preload `Image` and the rendered `<img>`. */
  crossOrigin?: ImgHTMLAttributes['crossorigin'];
  /**
   * Element to render: `'img'` (default), another tag/component (which also
   * renders the default slot), or `'template'` to merge onto your own element.
   *
   * @default 'img'
   */
  as?: string | Component;
}

export interface AvatarImageEmits {
  /** Emitted whenever the image's loading status changes (`idle` / `loading` / `loaded` / `error`). */
  loadingStatusChange: [status: AvatarImageLoadingStatus];
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectAvatarContext } from '../composables/context';
import { useAvatarImage } from '../composables/useAvatarParts';

const props = withDefaults(defineProps<AvatarImageProps>(), {
  as: 'img',
});

const emit = defineEmits<AvatarImageEmits>();

const api = useAvatarImage({
  avatar: injectAvatarContext(),
  src: () => props.src,
  alt: () => props.alt,
  referrerPolicy: () => props.referrerPolicy,
  crossOrigin: () => props.crossOrigin,
  asTag: () => (typeof props.as === 'string' ? props.as : 'div'),
  onLoadingStatusChange: next => emit('loadingStatusChange', next),
});

defineExpose({
  $el: api.element,
  element: api.element,
  status: api.status,
  visible: api.visible,
});

const { status, visible } = api;
const { image } = api.parts;

defineSlots<{
  default?: (props: {
    props: PartBindings;
    status: AvatarImageLoadingStatus;
    visible: boolean;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="image">
    <slot :props="image" :status="status" :visible="visible" />
  </TemplateMerge>
  <img v-else-if="as === 'img'" v-bind="image" :ref="image.ref">
  <component :is="as" v-else v-bind="image" :ref="image.ref">
    <slot :props="image" :status="status" :visible="visible" />
  </component>
</template>
