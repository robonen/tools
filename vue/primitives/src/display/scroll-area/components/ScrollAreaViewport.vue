<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Scrollable viewport inside `ScrollAreaRoot`: hides native OS scrollbars via
 * a reference-counted `<style>` tag in `document.head` (with CSP `nonce`
 * support) while preserving native scrolling and focusability (`tabindex="0"`).
 */
export interface ScrollAreaViewportProps extends PrimitiveProps, /* @vue-ignore */ PrimitiveAttributes {
  /** Explicit DOM `id` overriding the generated `viewportId`. */
  id?: string;
  /** Inline CSP `nonce` applied to the injected `<style>` tag (falls back to `ConfigProvider`). */
  nonce?: string;
  /** `tabindex` on the scrollable panel so keyboard users can focus and arrow-scroll natively. @default 0 */
  tabindex?: number;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectScrollAreaContext } from '../composables/context';
import { useScrollAreaViewport } from '../composables/useScrollAreaParts';

const props = withDefaults(defineProps<ScrollAreaViewportProps>(), {
  as: 'div',
  id: undefined,
  nonce: undefined,
  tabindex: undefined,
});

const scrollArea = injectScrollAreaContext();
const api = useScrollAreaViewport({
  scrollArea,
  id: () => props.id,
  nonce: () => props.nonce,
  tabindex: () => props.tabindex,
});

const {
  parts: { viewport, content },
} = api;

defineExpose({
  $el: api.element,
  element: api.element,
  contentElement: api.contentElement,
});
</script>

<template>
  <div
    v-if="as === 'div'"
    v-bind="viewport"
    :ref="viewport.ref"
  >
    <div
      v-bind="content"
      :ref="content.ref"
    >
      <slot :props="viewport" />
    </div>
  </div>
  <TemplateMerge
    v-else-if="as === 'template'"
    :part="viewport"
  >
    <slot
      :props="viewport"
      :content-props="content"
    />
  </TemplateMerge>
  <Primitive
    v-else
    :as="as"
    v-bind="viewport"
    :ref="viewport.ref"
  >
    <div
      v-bind="content"
      :ref="content.ref"
    >
      <slot :props="viewport" />
    </div>
  </Primitive>
</template>
