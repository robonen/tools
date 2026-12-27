<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Scrollable viewport (`role="presentation"`) inside `ComboboxContent` that
 * hides native scrollbars via a CSP `nonce`-capable `<style>` tag.
 */
export interface ComboboxViewportProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** CSP `nonce` applied to the injected `<style>` tag (falls back to `ConfigProvider`). */
  nonce?: string;
  /** Element or component to render, or `'template'` to merge onto child. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectComboboxContentContext } from '../composables/context';
import { useComboboxViewport } from '../composables/useComboboxContent';

const props = defineProps<ComboboxViewportProps>();

const content = injectComboboxContentContext();
const api = useComboboxViewport({
  content,
  nonce: () => props.nonce,
});

defineExpose({ element: api.element });

const { viewport } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="viewport">
    <slot :props="viewport" />
  </TemplateMerge>
  <div v-else-if="!as || as === 'div'" v-bind="viewport" :ref="viewport.ref">
    <slot />
  </div>
  <Primitive v-else :as="as" v-bind="viewport" :ref="viewport.ref">
    <slot />
  </Primitive>
</template>
