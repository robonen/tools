<script lang="ts">
export type { DrawerRootEmits, DrawerRootProps } from './rootOptions';

/**
 * A panel that slides in from an edge and can be swiped away: a bottom sheet on phones, a side panel. A modal dialog by default (focus trap, page hidden and locked, an overlay), with snap points (`v-model:active-snap-point`), four `direction`s and a scaled page behind it. Holds the open state (`v-model:open`); renders no element.
 */
</script>

<script setup lang="ts">
import type { DrawerRootEmits, DrawerRootProps } from './rootOptions';
import { provideDialogContext } from '../../dialog/composables/context';
import { provideDrawerContext } from '../composables/context';
import { useDrawer } from '../composables/useDrawer';
import { DRAWER_ROOT_DEFAULTS, drawerRootOptions } from './rootOptions';

const props = withDefaults(defineProps<DrawerRootProps>(), DRAWER_ROOT_DEFAULTS);
const emit = defineEmits<DrawerRootEmits>();

defineSlots<{
  default?: (props: { open: boolean; close: () => void }) => unknown;
}>();

const drawer = useDrawer({ ...drawerRootOptions(props, emit) });

// The dialog parts (trigger, close, portal, title, description) serve it as they are.
provideDialogContext(drawer);
provideDrawerContext(drawer);
defineExpose({ open: drawer.open, activeSnapPoint: drawer.activeSnapPoint });

const { open: isOpen } = drawer;
const close = () => drawer.setOpen(false, { reason: 'close', source: 'api' });
</script>

<template>
  <slot :open="isOpen" :close="close" />
</template>
