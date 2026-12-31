<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Align, Side } from '../../../overlays/popper/composables/placement';

/** Positioned popup panel inside `ColorPickerRoot`. */
export interface ColorPickerContentProps extends /* @vue-ignore */ PrimitiveAttributes {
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
import { injectColorPickerContext } from '../composables/context';
import { useColorPickerContent } from '../composables/useColorPicker';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ColorPickerContentProps>(), {
  side: 'bottom',
  sideOffset: 6,
  align: 'start',
  alignOffset: 0,
  avoidCollisions: true,
  forceMount: undefined,
  as: 'div',
});

const attrs: Record<string, unknown> = useAttrs();
const picker = injectColorPickerContext();
const presence = usePresence(() => Boolean(props.forceMount) || picker.open.value);
const api = useColorPickerContent({
  picker,
  presenceRef: presence.setRef,
  ...forwardPopperOptions(props),
});

const { wrapper, content } = api.parts;
</script>

<template>
  <div v-if="presence.isPresent.value" v-bind="wrapper" :ref="wrapper.ref">
    <TemplateMerge v-if="as === 'template'" :part="mergeProps(attrs, content)">
      <slot :props="mergeProps(attrs, content)" />
    </TemplateMerge>
    <div v-else-if="as === 'div'" v-bind="mergeProps(attrs, content)" :ref="content.ref">
      <slot :props="mergeProps(attrs, content)" />
    </div>
    <component :is="as" v-else v-bind="mergeProps(attrs, content)" :ref="content.ref">
      <slot :props="mergeProps(attrs, content)" />
    </component>
  </div>
</template>
