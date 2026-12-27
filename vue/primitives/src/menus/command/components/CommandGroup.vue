<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Labelled section (`role="group"`) that clusters related `CommandItem`s under
 * an optional `heading` prop or a `CommandGroupLabel` child, hiding itself
 * automatically when all of its items are filtered out.
 */
export interface CommandGroupProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Optional inline heading text. */
  heading?: string;
  /** Stable identifier for the group. */
  value?: string;
  /** Render even when every item in the group is filtered out. */
  forceMount?: boolean;
  /**
   * Element to render: a tag, a component, or `'template'` to merge onto your
   * own element via slot `props`.
   *
   * @default 'div'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectCommandContext, provideCommandGroupContext } from '../composables/context';
import { useCommandGroup } from '../composables/useCommandGroup';

const props = withDefaults(defineProps<CommandGroupProps>(), {
  forceMount: undefined,
  as: 'div',
});

const api = useCommandGroup({
  command: injectCommandContext(),
  heading: () => props.heading,
  value: () => props.value,
  forceMount: () => props.forceMount,
});

provideCommandGroupContext(api);
const { parts: { group, heading: headingPart }, headingText, visible } = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="group">
    <slot :props="group" :heading-props="headingPart" :visible="visible" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="group">
    <div v-if="headingText" v-bind="headingPart">
      {{ headingText }}
    </div>
    <slot :props="group" :heading-props="headingPart" :visible="visible" />
  </div>
  <component :is="as" v-else v-bind="group">
    <div v-if="headingText" v-bind="headingPart">
      {{ headingText }}
    </div>
    <slot :props="group" :heading-props="headingPart" :visible="visible" />
  </component>
</template>
