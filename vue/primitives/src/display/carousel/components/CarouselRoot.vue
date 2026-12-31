<script lang="ts">
import type { KeymapOverrides } from '@robonen/vue';
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Direction } from '../../../utilities/config-provider';
import type {
  CarouselAlign,
  CarouselAutoplayOptions,
  CarouselKeyAction,
  CarouselOrientation,
} from '../composables/useCarousel';

/**
 * Accessible WAI-ARIA carousel container supporting both standard DOM slides
 * (`CarouselSlide`) and first-class Fenwick-tree virtualization for thousands
 * of slides (`CarouselVirtualizer`), with pointer dragging, loop, RTL,
 * reduced-motion-aware autoplay, and Agent Bridge integration.
 */
export interface CarouselRootProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Controlled active slide index (`0`-based). */
  modelValue?: number;
  /** Initial uncontrolled slide index. @default 0 */
  defaultValue?: number;
  /** Scroll axis (`'horizontal' | 'vertical'`). @default 'horizontal' */
  orientation?: CarouselOrientation;
  /** Reading direction (`'ltr' | 'rtl'`, inherits from `ConfigProvider`). */
  dir?: Direction;
  /** Wrap around from last slide to first and vice versa. @default false */
  loop?: boolean;
  /** Number of slides advanced per step. @default 1 */
  slidesPerScroll?: number;
  /** Scroll snap alignment (`'start' | 'center' | 'end' | 'auto'`). @default 'start' */
  align?: CarouselAlign;
  /** Enable pointer drag scrolling on the viewport. @default true */
  draggable?: boolean;
  /** Autoplay config (`true`, delay ms, or options object). @default false */
  autoplay?: boolean | number | CarouselAutoplayOptions;
  /** Explicit slide count override. */
  slideCount?: number;
  disabled?: boolean;
  id?: string;
  keymap?: KeymapOverrides<CarouselKeyAction>;
  /** Element tag, component, or `'template'` to merge onto your own element. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideCarouselContext } from '../composables/context';
import { useCarousel } from '../composables/useCarousel';

const props = withDefaults(defineProps<CarouselRootProps>(), {
  modelValue: undefined,
  orientation: undefined,
  dir: undefined,
  loop: undefined,
  slidesPerScroll: undefined,
  align: undefined,
  draggable: undefined,
  autoplay: undefined,
  slideCount: undefined,
  disabled: undefined,
  id: undefined,
  keymap: undefined,
  as: 'div',
});

const emit = defineEmits<{
  'update:modelValue': [index: number];
}>();

const api = useCarousel({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  orientation: () => props.orientation,
  dir: () => props.dir,
  loop: () => props.loop,
  slidesPerScroll: () => props.slidesPerScroll,
  align: () => props.align,
  draggable: () => props.draggable,
  autoplay: () => props.autoplay,
  slideCount: () => props.slideCount,
  disabled: () => props.disabled,
  id: () => props.id,
  keymap: () => props.keymap,
  onChange: index => emit('update:modelValue', index),
});

provideCarouselContext(api);
defineExpose({
  element: api.element,
  activeIndex: api.activeIndex,
  totalCount: api.totalCount,
  canPrev: api.canPrev,
  canNext: api.canNext,
  isPlaying: api.isPlaying,
  scrollTo: api.scrollTo,
  prev: api.prev,
  next: api.next,
  play: api.play,
  pause: api.pause,
  toggleAutoplay: api.toggleAutoplay,
});

const { root, status } = api.parts;
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot
        :props="root"
        :active-index="api.activeIndex.value"
        :total-count="api.totalCount.value"
        :can-prev="api.canPrev.value"
        :can-next="api.canNext.value"
        :is-playing="api.isPlaying.value"
        :progress="api.progress.value"
      />
    </TemplateMerge>
    <span v-bind="status">{{ api.statusText.value }}</span>
  </template>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :active-index="api.activeIndex.value"
      :total-count="api.totalCount.value"
      :can-prev="api.canPrev.value"
      :can-next="api.canNext.value"
      :is-playing="api.isPlaying.value"
      :progress="api.progress.value"
    />
    <span v-bind="status">{{ api.statusText.value }}</span>
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :active-index="api.activeIndex.value"
      :total-count="api.totalCount.value"
      :can-prev="api.canPrev.value"
      :can-next="api.canNext.value"
      :is-playing="api.isPlaying.value"
      :progress="api.progress.value"
    />
    <span v-bind="status">{{ api.statusText.value }}</span>
  </component>
</template>
