<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * An action in a menu (`role="menuitem"`). Hovering or navigating with arrow
 * keys focuses it (`data-highlighted`); clicking, pressing Enter or Space, or
 * releasing a drag over it emits `select` and closes the menu unless
 * `event.preventDefault()` is called.
 */
export interface MenuItemProps extends /* @vue-ignore */ Omit<PrimitiveAttributes, 'onSelect'> {
  /** It can't be chosen or focused. */
  disabled?: boolean;
  /** The text typeahead matches. @default its text */
  textValue?: string;
  /** The element to render. @default 'div' */
  as?: string | Component;
}

export interface MenuItemEmits {
  /** Emitted when chosen; `event.preventDefault()` keeps the menu open. */
  select: [event: Event];
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectMenuContentContext } from '../composables/context';
import { useMenuItem } from '../composables/useMenuItem';

const props = withDefaults(defineProps<MenuItemProps>(), {
  as: 'div',
  disabled: undefined,
});
const emit = defineEmits<MenuItemEmits>();

const api = useMenuItem({
  content: injectMenuContentContext(),
  disabled: () => props.disabled,
  textValue: () => props.textValue,
  onSelect: event => emit('select', event),
});

defineExpose({ $el: api.element, element: api.element });

const { item } = api.parts;

defineSlots<{
  default?: (props: { props: typeof item.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="item">
    <slot :props="item" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="item" :ref="item.ref">
    <slot :props="item" />
  </div>
  <component :is="as" v-else v-bind="item" :ref="item.ref">
    <slot :props="item" />
  </component>
</template>
