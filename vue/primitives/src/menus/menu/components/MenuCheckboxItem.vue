<script lang="ts">
import type { CheckedState } from '../composables/constants';
import type { MenuItemEmits, MenuItemProps } from './MenuItem.vue';

/**
 * A toggleable menu item (`role="menuitemcheckbox"`). Choosing it flips its
 * state (indeterminate becomes checked) and closes the menu unless
 * `event.preventDefault()` is called in `select`. Pair with `MenuItemIndicator`
 * to display a check mark.
 */
export interface MenuCheckboxItemProps extends MenuItemProps {
  /** The controlled checked state (`v-model:checked`), or `'indeterminate'`. */
  checked?: CheckedState;
  /** The initial state while uncontrolled. @default false */
  defaultChecked?: CheckedState;
}

export interface MenuCheckboxItemEmits extends MenuItemEmits {
  'update:checked': [value: CheckedState];
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectMenuContentContext, provideMenuItemIndicatorContext } from '../composables/context';
import { useMenuCheckboxItem } from '../composables/useMenuCheckboxItem';

const props = withDefaults(defineProps<MenuCheckboxItemProps>(), {
  as: 'div',
  checked: undefined,
  disabled: undefined,
});
const emit = defineEmits<MenuCheckboxItemEmits>();

const api = useMenuCheckboxItem({
  content: injectMenuContentContext(),
  checked: () => props.checked,
  defaultChecked: props.defaultChecked,
  disabled: () => props.disabled,
  textValue: () => props.textValue,
  onChange: value => emit('update:checked', value),
  onSelect: event => emit('select', event),
});

provideMenuItemIndicatorContext({ checked: api.checked });
defineExpose({ $el: api.element, element: api.element });

const { checked: checkedState, parts: { item } } = api;

defineSlots<{
  default?: (props: { props: typeof item.value; checked: CheckedState }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="item">
    <slot :props="item" :checked="checkedState" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="item" :ref="item.ref">
    <slot :props="item" :checked="checkedState" />
  </div>
  <component :is="as" v-else v-bind="item" :ref="item.ref">
    <slot :props="item" :checked="checkedState" />
  </component>
</template>
