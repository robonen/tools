<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';
import type { Keymap } from '@robonen/vue';
import type { RovingAction } from '../../../core/behaviors/useRovingFocus';
import type { AccordionType } from '../composables/useAccordion';

/**
 * Stacked sections whose headers show and hide their panels (WAI-ARIA
 * accordion). Holds which items are open (`v-model`: a value, or a list with
 * `type="multiple"`); contains an `AccordionItem` per section, each with an
 * `AccordionHeader` around its `AccordionTrigger`, and an `AccordionContent`.
 * The triggers stay in the tab order; arrows, Home and End move between them.
 */
/** The open item(s) of an accordion of the given type: a value for `single`, a list for `multiple`. */
export type AccordionModel<Type extends AccordionType = AccordionType> = Type extends 'multiple' ? string[] : string;

export interface AccordionRootProps<Type extends AccordionType = AccordionType> extends /* @vue-ignore */ PrimitiveAttributes {
  /** The controlled open item(s) (`v-model`): a value, or a list with `type="multiple"`. */
  modelValue?: AccordionModel<Type>;
  /** The initially open item(s) while uncontrolled. */
  defaultValue?: AccordionModel<Type>;
  /** One open item, or any number. @default from the value's shape: a list is `'multiple'` */
  type?: Type;
  /** Single: the open item can be closed too. */
  collapsible?: boolean;
  disabled?: boolean;
  /** Which arrow keys move between the triggers. @default 'vertical' */
  orientation?: 'horizontal' | 'vertical';
  /** @default the `ConfigProvider` direction, else `'ltr'` */
  dir?: 'ltr' | 'rtl';
  /** The arrows wrap around. @default true */
  loop?: boolean;
  /** Unmount closed content (`false`: keep it as `hidden="until-found"`); items can override. @default true */
  unmountOnHide?: boolean;
  /** Extra key bindings for the triggers; `null` removes one. */
  keymap?: Keymap<RovingAction>;
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`).
   *
   * @default 'div'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts" generic="Type extends AccordionType = AccordionType">
import { TemplateMerge } from '../../../core/parts';
import { provideAccordionContext } from '../composables/context';
import { useAccordion } from '../composables/useAccordion';

const props = withDefaults(defineProps<AccordionRootProps<Type>>(), {
  modelValue: undefined,
  collapsible: undefined,
  disabled: undefined,
  loop: undefined,
  unmountOnHide: undefined,
  as: 'div',
});

const emit = defineEmits<{
  /** A value (`undefined` once a collapsible one closes) in single mode, a list in multiple mode. */
  'update:modelValue': [value: Type extends 'multiple' ? string[] : string | undefined];
}>();

const api = useAccordion({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  type: () => props.type,
  collapsible: () => props.collapsible,
  disabled: () => props.disabled,
  orientation: () => props.orientation,
  dir: () => props.dir,
  loop: () => props.loop,
  unmountOnHide: () => props.unmountOnHide,
  keymap: () => props.keymap,
  onChange: value => emit('update:modelValue', value as Type extends 'multiple' ? string[] : string | undefined),
});

provideAccordionContext(api);

// Plain calls: bound as handlers, they would get the event as change details.
const toggle = (value: string) => api.toggle(value);

defineExpose({ element: api.element, value: api.value, toggle });

const { root } = api.parts;
// Not `modelValue`: the prop of that name is in the template's scope.
const { value: current } = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot :props="root" :model-value="current" :toggle="toggle" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot :props="root" :model-value="current" :toggle="toggle" />
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :model-value="current" :toggle="toggle" />
  </component>
</template>
