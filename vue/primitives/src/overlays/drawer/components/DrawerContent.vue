<script lang="ts">
import type { DialogContentEmits, DialogContentProps } from '../../dialog/components/DialogContent.vue';

/**
 * The drawer panel: follows a drag, settles on a snap point or closes past
 * the threshold. Focus stays where it was when it opens. Bring your own size
 * and look; the drawer stylesheet animates it through its `data-drawer-*`
 * attributes. Mark children that must not start a drag with
 * `data-drawer-no-drag`.
 */
export interface DrawerContentProps extends Omit<DialogContentProps, 'role'> {}
export type DrawerContentEmits = DialogContentEmits;
</script>

<script setup lang="ts">
import { injectDrawerContext } from '../composables/context';
import { useDrawerContent } from '../composables/useDrawerContent';

const props = withDefaults(defineProps<DrawerContentProps>(), { forceMount: undefined, as: 'div' });
const emit = defineEmits<DrawerContentEmits>();

const { rendered, element, parts: { content } } = useDrawerContent({
  drawer: injectDrawerContext(),
  forceMount: () => props.forceMount,
  onOpenAutoFocus: event => emit('openAutoFocus', event),
  onCloseAutoFocus: event => emit('closeAutoFocus', event),
  onEscapeKeyDown: event => emit('escapeKeyDown', event),
  onPointerDownOutside: event => emit('pointerDownOutside', event),
  onFocusOutside: event => emit('focusOutside', event),
  onInteractOutside: event => emit('interactOutside', event),
  onDismiss: () => emit('dismiss'),
});

defineExpose({ element });
</script>

<template>
  <div v-if="as === 'div' && rendered" v-bind="content" :ref="content.ref">
    <slot />
  </div>
  <component :is="as" v-else-if="as !== 'div' && rendered" v-bind="content" :ref="content.ref">
    <slot />
  </component>
</template>
