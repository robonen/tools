<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * The item inside a `MenuSub` that opens its `MenuSubContent` on hover, click,
 * Enter, Space, or the arrow toward the submenu (ArrowRight in LTR, ArrowLeft
 * in RTL), and serves as the submenu's anchor. Moving diagonally toward the
 * open submenu keeps it open through a pointer grace area.
 */
export interface MenuSubTriggerProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** It can't be chosen or focused. */
  disabled?: boolean;
  /** The text typeahead matches. @default its text */
  textValue?: string;
  /** The element to render. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectMenuContentContext, injectMenuContext } from '../composables/context';
import { useMenuSubTrigger } from '../composables/useMenuSubTrigger';

const props = withDefaults(defineProps<MenuSubTriggerProps>(), {
  as: 'div',
  disabled: undefined,
});

const api = useMenuSubTrigger({
  menu: injectMenuContext(),
  content: injectMenuContentContext(),
  disabled: () => props.disabled,
  textValue: () => props.textValue,
});

defineExpose({ $el: api.element, element: api.element });

const { trigger } = api.parts;

defineSlots<{
  default?: (props: { props: typeof trigger.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="trigger">
    <slot :props="trigger" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="trigger" :ref="trigger.ref">
    <slot :props="trigger" />
  </div>
  <component :is="as" v-else v-bind="trigger" :ref="trigger.ref">
    <slot :props="trigger" />
  </component>
</template>
