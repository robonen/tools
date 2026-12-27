<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { ButtonHTMLAttributes, Component } from 'vue';

/**
 * The button that opens and closes the popover (`aria-haspopup="dialog"`,
 * `aria-expanded`). The content is placed against it, unless a PopoverAnchor
 * is rendered, and is named by its text.
 */
export interface PopoverTriggerProps extends /* @vue-ignore */ PrimitiveAttributes, /* @vue-ignore */ Pick<ButtonHTMLAttributes, 'disabled'> {
  /** The element to render; `'template'` merges onto your own. @default 'button' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectPopoverContext } from '../composables/context';

const { as = 'button' } = defineProps<PopoverTriggerProps>();

const { parts: { trigger } } = injectPopoverContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="trigger">
    <slot :props="trigger" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="trigger" :ref="trigger.ref">
    <slot :props="trigger" />
  </button>
  <component :is="as" v-else v-bind="trigger" :ref="trigger.ref">
    <slot :props="trigger" />
  </component>
</template>
