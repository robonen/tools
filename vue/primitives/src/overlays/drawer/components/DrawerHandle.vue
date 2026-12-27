<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * The grab handle. Dragging it moves the drawer (also with `handleOnly`); a
 * tap moves to the next snap point, and past the last one (or without snap
 * points) closes a dismissible drawer. Hidden from assistive technology. Its
 * content goes into an inner hit area that enlarges the touch target.
 */
export interface DrawerHandleProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Don't cycle snap points on a tap. */
  preventCycle?: boolean;
  /** The element to render. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { injectDrawerContext } from '../composables/context';
import { useDrawerHandle } from '../composables/useDrawerHandle';

const props = withDefaults(defineProps<DrawerHandleProps>(), { as: 'div' });

const { parts: { handle, hitArea } } = useDrawerHandle({ drawer: injectDrawerContext(), preventCycle: () => props.preventCycle });
</script>

<template>
  <div v-if="as === 'div'" v-bind="handle" :ref="handle.ref">
    <span v-bind="hitArea">
      <slot />
    </span>
  </div>
  <component :is="as" v-else v-bind="handle" :ref="handle.ref">
    <span v-bind="hitArea">
      <slot />
    </span>
  </component>
</template>
