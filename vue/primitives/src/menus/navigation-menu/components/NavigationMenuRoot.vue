<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Direction } from '../../../utilities/config-provider';
import type { NavigationMenuOrientation } from '../composables/useNavigationMenu';

/**
 * A site navigation landmark (`<nav>` by default) containing links and
 * disclosure mega-menu panels, optionally rendered into a shared animated
 * `NavigationMenuViewport` with an active-trigger `NavigationMenuIndicator`.
 */
export interface NavigationMenuRootProps extends /* @vue-ignore */ PrimitiveAttributes {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`). @default 'nav'
   */
  as?: string | Component;
  /** Controlled active item value (`v-model`, `''` when closed). */
  modelValue?: string;
  /** Initial active item value while uncontrolled. @default '' */
  defaultValue?: string;
  /** Reading direction (`'ltr'` or `'rtl'`). */
  dir?: Direction;
  /** Layout and arrow-navigation axis. @default 'horizontal' */
  orientation?: NavigationMenuOrientation;
  /** Accessible label for the landmark. @default 'Main' */
  ariaLabel?: string;
  /** Delay (ms) between hovering a trigger and opening its panel. @default 200 */
  delayDuration?: number;
  /** Window (ms) after leaving a trigger during which switching skips `delayDuration`. @default 300 */
  skipDelayDuration?: number;
  /** Disable opening/toggling panels on mouse click. @default false */
  disableClickTrigger?: boolean;
  /** Disable opening panels on mouse hover. @default false */
  disableHoverTrigger?: boolean;
  /** Disable closing when the pointer leaves the menu/content. @default false */
  disablePointerLeaveClose?: boolean;
  /** Unmount closed content panels (`false` keeps them `hidden`). @default true */
  unmountOnHide?: boolean;
}

export interface NavigationMenuRootEmits {
  /** The active item value changed (`v-model`). */
  'update:modelValue': [value: string];
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideNavigationMenuContext } from '../composables/context';
import { useNavigationMenu } from '../composables/useNavigationMenu';

const props = withDefaults(defineProps<NavigationMenuRootProps>(), {
  as: 'nav',
  modelValue: undefined,
  disableClickTrigger: undefined,
  disableHoverTrigger: undefined,
  disablePointerLeaveClose: undefined,
  unmountOnHide: undefined,
});
const emit = defineEmits<NavigationMenuRootEmits>();

const api = useNavigationMenu({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  dir: () => props.dir,
  orientation: () => props.orientation,
  ariaLabel: () => props.ariaLabel,
  delayDuration: () => props.delayDuration,
  skipDelayDuration: () => props.skipDelayDuration,
  disableClickTrigger: () => props.disableClickTrigger,
  disableHoverTrigger: () => props.disableHoverTrigger,
  disablePointerLeaveClose: () => props.disablePointerLeaveClose,
  unmountOnHide: () => props.unmountOnHide,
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
  <nav v-else-if="as === 'nav'" v-bind="root" :ref="root.ref">
    <slot :props="root" :model-value="activeValue" />
  </nav>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :model-value="activeValue" />
  </component>
</template>
