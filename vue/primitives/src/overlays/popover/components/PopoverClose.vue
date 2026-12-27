<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/** A button that closes the popover, like an "×" in the corner or a "Done" button. */
export interface PopoverCloseProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** The element to render; `'template'` merges onto your own. @default 'button' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectPopoverContext } from '../composables/context';

const { as = 'button' } = defineProps<PopoverCloseProps>();

const { parts: { close } } = injectPopoverContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="close">
    <slot :props="close" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="close" :ref="close.ref">
    <slot :props="close" />
  </button>
  <component :is="as" v-else v-bind="close" :ref="close.ref">
    <slot :props="close" />
  </component>
</template>
