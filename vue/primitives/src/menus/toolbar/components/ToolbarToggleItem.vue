<script lang="ts">
import type { ToggleGroupItemProps } from '../../../forms/toggle-group';

/**
 * One toggle button inside a `ToolbarToggleGroup`: combines toggle selection
 * (`aria-pressed` / `role="radio"`, `data-state`, form submission) with the
 * surrounding `ToolbarRoot`'s single roving tab stop.
 */
export interface ToolbarToggleItemProps extends ToggleGroupItemProps {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectToggleGroupContext } from '../../../forms/toggle-group/composables/context';
import { injectToolbarContext } from '../composables/context';
import { useToolbarToggleItem } from '../composables/useToolbarToggleGroup';

const props = withDefaults(defineProps<ToolbarToggleItemProps>(), {
  as: 'button',
  disabled: undefined,
});

const api = useToolbarToggleItem({
  toolbar: injectToolbarContext(),
  group: injectToggleGroupContext(),
  value: () => props.value,
  id: () => props.id,
  disabled: () => props.disabled,
  nativeButton: () => props.as === 'button' || props.as === 'template',
});

defineExpose({ $el: api.element, element: api.element });

const { pressed, state, disabled: isDisabled, hasInput, parts: { item, input } } = api;
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="item">
      <slot :props="item" :pressed="pressed" :state="state" :disabled="isDisabled" />
    </TemplateMerge>
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </template>
  <button v-else-if="as === 'button'" v-bind="item" :ref="item.ref">
    <slot :props="item" :pressed="pressed" :state="state" :disabled="isDisabled" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </button>
  <component :is="as" v-else v-bind="item" :ref="item.ref">
    <slot :props="item" :pressed="pressed" :state="state" :disabled="isDisabled" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </component>
</template>
