<script lang="ts">
import type { AcceptableValue } from '../composables/constants';
import type { MenuItemEmits, MenuItemProps } from './MenuItem.vue';

/**
 * A mutually exclusive option inside a `MenuRadioGroup` (`role="menuitemradio"`).
 * Choosing it sets the group's value to `value` and closes the menu unless
 * `event.preventDefault()` is called in `select`. Pair with `MenuItemIndicator`
 * to display the active mark.
 */
export interface MenuRadioItemProps<T = AcceptableValue> extends MenuItemProps {
  /** The value this option represents in its `MenuRadioGroup`. */
  value: T;
}

export type MenuRadioItemEmits = MenuItemEmits;
</script>

<script setup lang="ts" generic="T = AcceptableValue">
import { TemplateMerge } from '../../../core/parts';
import { injectMenuContentContext, injectMenuRadioGroupContext, provideMenuItemIndicatorContext } from '../composables/context';
import { useMenuRadioItem } from '../composables/useMenuRadioGroup';

const props = withDefaults(defineProps<MenuRadioItemProps<T>>(), {
  as: 'div',
  disabled: undefined,
});
const emit = defineEmits<MenuRadioItemEmits>();

const api = useMenuRadioItem<T>({
  content: injectMenuContentContext(),
  group: injectMenuRadioGroupContext(),
  value: () => props.value,
  disabled: () => props.disabled,
  textValue: () => props.textValue,
  onSelect: event => emit('select', event),
});

provideMenuItemIndicatorContext({ checked: api.checked });
defineExpose({ $el: api.element, element: api.element });

const { checked, parts: { item } } = api;

defineSlots<{
  default?: (props: { props: typeof item.value; checked: boolean }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="item">
    <slot :props="item" :checked="checked" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="item" :ref="item.ref">
    <slot :props="item" :checked="checked" />
  </div>
  <component :is="as" v-else v-bind="item" :ref="item.ref">
    <slot :props="item" :checked="checked" />
  </component>
</template>
