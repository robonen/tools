<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Individual page button (`data-type="page"`): selects its 1-based `value` page
 * on click and marks the active page with `aria-current="page"` and
 * `data-selected="true"`.
 */
export interface PaginationListItemProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** 1-based page number this button navigates to. */
  value: number;
  /** Disable this page button independently of the root. @default false */
  disabled?: boolean;
  /** Element or component to render, or `'template'` to merge onto child. @default 'button' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectPaginationContext } from '../composables/context';
import { usePaginationListItem } from '../composables/usePaginationParts';

const props = withDefaults(defineProps<PaginationListItemProps>(), {
  disabled: undefined,
});

const pagination = injectPaginationContext();
const api = usePaginationListItem({
  pagination,
  value: () => props.value,
  disabled: () => props.disabled,
  nativeButton: () => !props.as || props.as === 'button' || props.as === 'template',
});

defineExpose({
  element: api.element,
  selected: api.selected,
  disabled: api.disabled,
});

const { selected, disabled: isDisabled } = api;
const { item } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="item">
    <slot :props="item" :selected="selected" :disabled="isDisabled">
      {{ value }}
    </slot>
  </TemplateMerge>
  <button v-else-if="!as || as === 'button'" v-bind="item" :ref="item.ref">
    <slot :props="item" :selected="selected" :disabled="isDisabled">
      {{ value }}
    </slot>
  </button>
  <Primitive v-else :as="as" v-bind="item" :ref="item.ref">
    <slot :props="item" :selected="selected" :disabled="isDisabled">
      {{ value }}
    </slot>
  </Primitive>
</template>
