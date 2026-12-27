<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Scrollable option viewport (`role="presentation"`) inside `SelectContent`:
 * injects a CSP `nonce`-aware scrollbar-hiding `<style>` tag into `<head>` and
 * expands the item-aligned panel on scroll.
 */
export interface SelectViewportProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** CSP `nonce` for the scrollbar-hiding `<style>` tag (`ConfigProvider` fallback). */
  nonce?: string;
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
import { injectSelectContentContext } from '../composables/context';
import { useSelectViewport } from '../composables/useSelectContent';

const props = withDefaults(defineProps<SelectViewportProps>(), {
  as: 'div',
});

const api = useSelectViewport({
  content: injectSelectContentContext(),
  nonce: () => props.nonce,
});

defineExpose({ element: api.element });
const { parts: { viewport } } = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="viewport">
    <slot :props="viewport" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="viewport" :ref="viewport.ref">
    <slot :props="viewport" />
  </div>
  <component :is="as" v-else v-bind="viewport" :ref="viewport.ref">
    <slot :props="viewport" />
  </component>
</template>
