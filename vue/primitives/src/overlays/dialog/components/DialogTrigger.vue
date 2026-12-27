<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { ButtonHTMLAttributes, Component } from 'vue';

/** The button that opens and closes the dialog. Carries `aria-haspopup`, `aria-expanded`, `aria-controls` (while open) and `data-state`; focus returns to it when the dialog closes. */
export interface DialogTriggerProps extends /* @vue-ignore */ PrimitiveAttributes, /* @vue-ignore */ Pick<ButtonHTMLAttributes, 'disabled'> {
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
import { TemplateMerge } from '../../../core/parts';
import { injectDialogContext } from '../composables/context';


const { as = 'button' } = defineProps<DialogTriggerProps>();

const { parts: { trigger } } = injectDialogContext();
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
