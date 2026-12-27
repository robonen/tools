<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Groups related menu items under `role="group"`. Place a `MenuLabel` inside
 * to name the group via `aria-labelledby`.
 */
export interface MenuGroupProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** The element to render. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideMenuGroupContext } from '../composables/context';
import { useMenuGroup } from '../composables/useMenuGroup';

withDefaults(defineProps<MenuGroupProps>(), { as: 'div' });

const api = useMenuGroup();
provideMenuGroupContext(api);

const { group } = api.parts;

defineSlots<{
  default?: (props: { props: typeof group.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="group">
    <slot :props="group" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="group">
    <slot :props="group" />
  </div>
  <component :is="as" v-else v-bind="group">
    <slot :props="group" />
  </component>
</template>
