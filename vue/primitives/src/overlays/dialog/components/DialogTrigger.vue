<script lang="ts">
import type { Component } from 'vue';

/** The button that opens and closes the dialog. Carries `aria-haspopup`, `aria-expanded`, `aria-controls` (while open) and `data-state`; focus returns to it when the dialog closes. */
export interface DialogTriggerProps {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`).
   *
   * @default 'button'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { mergeProps } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectDialogContext } from '../composables/context';

defineOptions({ inheritAttrs: false });

const { as = 'button' } = defineProps<DialogTriggerProps>();

const { parts: { trigger } } = injectDialogContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="trigger">
    <slot :props="trigger" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="mergeProps(trigger, $attrs)" :ref="trigger.ref">
    <slot />
  </button>
  <component :is="as" v-else v-bind="mergeProps(trigger, $attrs)" :ref="trigger.ref">
    <slot />
  </component>
</template>
