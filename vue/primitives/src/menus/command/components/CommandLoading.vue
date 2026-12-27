<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Accessible progress indicator (`role="progressbar"`) for asynchronous command
 * results; marks an enclosing `CommandList` as `aria-busy="true"` while mounted.
 */
export interface CommandLoadingProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Accessible label describing the loading state. @default 'Loading' */
  label?: string;
  /** Optional `0..100` progress value (`aria-valuenow`). */
  progress?: number;
  /**
   * Element to render: a tag, a component, or `'template'` to merge onto your
   * own element via slot `props`.
   *
   * @default 'div'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectOptionalCommandContext } from '../composables/context';
import { useCommandLoading } from '../composables/useCommandStates';

const props = withDefaults(defineProps<CommandLoadingProps>(), {
  as: 'div',
});

const { progress: currentProgress, parts: { loading } } = useCommandLoading({
  command: injectOptionalCommandContext(),
  label: () => props.label,
  progress: () => props.progress,
});
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="loading">
    <slot :props="loading" :progress="currentProgress" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="loading">
    <slot :props="loading" :progress="currentProgress" />
  </div>
  <component :is="as" v-else v-bind="loading">
    <slot :props="loading" :progress="currentProgress" />
  </component>
</template>
