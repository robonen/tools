<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Align, Side } from '../../../overlays/popper/composables/placement';

/** Positioned suggestion listbox popup inside `AutocompleteRoot`. */
export interface AutocompleteContentProps extends /* @vue-ignore */ PrimitiveAttributes {
  side?: Side;
  sideOffset?: number;
  align?: Align;
  alignOffset?: number;
  avoidCollisions?: boolean;
  forceMount?: boolean;
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { mergeProps, useAttrs } from 'vue';
import { usePresence } from '../../../core/behaviors/usePresence';
import { TemplateMerge } from '../../../core/parts';
import { forwardPopperOptions } from '../../../overlays/popper/composables/forward';
import { injectAutocompleteContext } from '../composables/context';
import { useAutocompleteContent } from '../composables/useAutocomplete';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<AutocompleteContentProps>(), {
  side: 'bottom',
  sideOffset: 4,
  align: 'start',
  alignOffset: 0,
  avoidCollisions: true,
  forceMount: undefined,
  as: 'div',
});

const attrs: Record<string, unknown> = useAttrs();
const autocomplete = injectAutocompleteContext();
const presence = usePresence(() => Boolean(props.forceMount) || autocomplete.open.value);
const api = useAutocompleteContent({
  autocomplete,
  presenceRef: presence.setRef,
  ...forwardPopperOptions(props),
});

const { wrapper, content } = api.parts;
</script>

<template>
  <div v-if="presence.isPresent.value" v-bind="wrapper" :ref="wrapper.ref">
    <TemplateMerge v-if="as === 'template'" :part="mergeProps(attrs, content)">
      <slot :props="mergeProps(attrs, content)" :options="autocomplete.filteredOptions.value" />
    </TemplateMerge>
    <div v-else-if="as === 'div'" v-bind="mergeProps(attrs, content)" :ref="content.ref">
      <slot :props="mergeProps(attrs, content)" :options="autocomplete.filteredOptions.value" />
    </div>
    <component :is="as" v-else v-bind="mergeProps(attrs, content)" :ref="content.ref">
      <slot :props="mergeProps(attrs, content)" :options="autocomplete.filteredOptions.value" />
    </component>
  </div>
</template>
