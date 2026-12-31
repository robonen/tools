<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Individual roving-focus tag inside `TagGroupList`. */
export interface TagGroupItemProps extends /* @vue-ignore */ PrimitiveAttributes {
  value: string;
  disabled?: boolean;
  removable?: boolean;
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectTagGroupContext, provideTagGroupItemContext } from '../composables/context';
import { useTagGroupItem } from '../composables/useTagGroup';

const props = withDefaults(defineProps<TagGroupItemProps>(), {
  disabled: undefined,
  removable: undefined,
  as: 'span',
});

const group = injectTagGroupContext();
const api = useTagGroupItem({
  group,
  value: () => props.value,
  disabled: () => props.disabled,
  removable: () => props.removable,
});

provideTagGroupItemContext(api);
const { item } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="item">
    <slot :props="item" :selected="api.selected.value" />
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="item" :ref="item.ref">
    <slot :props="item" :selected="api.selected.value" />
  </span>
  <component :is="as" v-else v-bind="item" :ref="item.ref">
    <slot :props="item" :selected="api.selected.value" />
  </component>
</template>
