<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';
import type { TagValue } from '../composables/useTagsInput';

/**
 * One tag. Contains its `TagsInputItemText` (which names it) and an optional
 * `TagsInputItemDelete`. `data-state="active"` marks the tag the keyboard
 * selected.
 */
export interface TagsInputItemProps<T extends TagValue = string> extends /* @vue-ignore */ PrimitiveAttributes {
  /** The tag. */
  value: T;
  /** Its position; needed when the same tag may appear twice. */
  index?: number;
  /** Disables this tag alone: it cannot be removed. */
  disabled?: boolean;
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`).
   *
   * @default 'div'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts" generic="T extends TagValue = string">
import type { TagsInputMembership } from '../composables/useTagsInputItem';
import { TemplateMerge } from '../../../core/parts';
import { injectTagsInputContext, provideTagsInputItemContext } from '../composables/context';
import { useTagsInputItem } from '../composables/useTagsInputItem';

const props = withDefaults(defineProps<TagsInputItemProps<T>>(), {
  disabled: undefined,
  as: 'div',
});

const api = useTagsInputItem<T>({
  tags: injectTagsInputContext() as unknown as TagsInputMembership<T>,
  value: () => props.value,
  index: () => props.index,
  disabled: () => props.disabled,
});

provideTagsInputItemContext(api);

const { parts: { item }, text, selected } = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="item">
    <slot :props="item" :value="value" :text="text" :selected="selected" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="item">
    <slot :props="item" :value="value" :text="text" :selected="selected" />
  </div>
  <component :is="as" v-else v-bind="item">
    <slot :props="item" :value="value" :text="text" :selected="selected" />
  </component>
</template>
