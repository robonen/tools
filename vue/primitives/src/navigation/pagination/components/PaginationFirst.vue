<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Button (`aria-label="First Page"`) that jumps to page `1`. Automatically
 * disabled on page `1`, when `total` is `0`, or when the root is disabled.
 */
export interface PaginationFirstProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Disable this control independently of the root and boundary state. @default false */
  disabled?: boolean;
  /** Element or component to render, or `'template'` to merge onto child. @default 'button' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectPaginationContext } from '../composables/context';
import { usePaginationFirst } from '../composables/usePaginationParts';

const props = withDefaults(defineProps<PaginationFirstProps>(), {
  disabled: undefined,
});

const pagination = injectPaginationContext();
const api = usePaginationFirst({
  pagination,
  disabled: () => props.disabled,
  nativeButton: () => !props.as || props.as === 'button' || props.as === 'template',
});

defineExpose({
  element: api.element,
  disabled: api.disabled,
});

const { disabled: isDisabled } = api;
const { control } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="control">
    <slot :props="control" :disabled="isDisabled">
      First page
    </slot>
  </TemplateMerge>
  <button v-else-if="!as || as === 'button'" v-bind="control" :ref="control.ref">
    <slot :props="control" :disabled="isDisabled">
      First page
    </slot>
  </button>
  <Primitive v-else :as="as" v-bind="control" :ref="control.ref">
    <slot :props="control" :disabled="isDisabled">
      First page
    </slot>
  </Primitive>
</template>
