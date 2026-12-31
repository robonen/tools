<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { AutocompleteOption } from '../composables/useAutocomplete';

/** Suggestion option (`role="option"`) inside `AutocompleteContent`. */
export interface AutocompleteItemProps extends /* @vue-ignore */ PrimitiveAttributes {
  option: AutocompleteOption;
  index: number;
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectAutocompleteContext } from '../composables/context';
import { useAutocompleteItem } from '../composables/useAutocomplete';

const props = withDefaults(defineProps<AutocompleteItemProps>(), { as: 'div' });
const autocomplete = injectAutocompleteContext();
const api = useAutocompleteItem({
  autocomplete,
  option: () => props.option,
  index: () => props.index,
});

const { item } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="item">
    <slot :props="item" :highlighted="api.highlighted.value" :selected="api.selected.value">
      {{ props.option.label ?? props.option.value }}
    </slot>
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="item">
    <slot :props="item" :highlighted="api.highlighted.value" :selected="api.selected.value">
      {{ props.option.label ?? props.option.value }}
    </slot>
  </div>
  <component :is="as" v-else v-bind="item">
    <slot :props="item" :highlighted="api.highlighted.value" :selected="api.selected.value">
      {{ props.option.label ?? props.option.value }}
    </slot>
  </component>
</template>
