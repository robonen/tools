<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { NavigationMenuOrientation } from '../composables/useNavigationMenu';

/**
 * A nested navigation menu placed inside a `NavigationMenuContent` panel:
 * maintains its own independent active item value while inheriting reading
 * direction and behavior flags from the outer `NavigationMenuRoot`.
 */
export interface NavigationMenuSubProps extends /* @vue-ignore */ PrimitiveAttributes {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`). @default 'div'
   */
  as?: string | Component;
  /** Controlled active item value (`v-model`, `''` when closed). */
  modelValue?: string;
  /** Initial active item value while uncontrolled. @default '' */
  defaultValue?: string;
  /** Submenu layout and arrow-navigation axis. @default 'horizontal' */
  orientation?: NavigationMenuOrientation;
}

export interface NavigationMenuSubEmits {
  /** The active submenu item value changed (`v-model`). */
  'update:modelValue': [value: string];
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectNavigationMenuContext, provideNavigationMenuContext } from '../composables/context';
import { useNavigationMenu } from '../composables/useNavigationMenu';

const props = withDefaults(defineProps<NavigationMenuSubProps>(), {
  as: 'div',
  modelValue: undefined,
});
const emit = defineEmits<NavigationMenuSubEmits>();

const api = useNavigationMenu({
  parent: injectNavigationMenuContext(),
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  orientation: () => props.orientation,
  onChange: value => emit('update:modelValue', value),
});

provideNavigationMenuContext(api);
defineExpose({ $el: api.element, element: api.element, value: api.value });

const { value: activeValue, parts: { root } } = api;

defineSlots<{
  default?: (props: { props: typeof root.value; modelValue: string }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot :props="root" :model-value="activeValue" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot :props="root" :model-value="activeValue" />
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :model-value="activeValue" />
  </component>
</template>
