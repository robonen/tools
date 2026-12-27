<script lang="ts">
export type { DrawerRootEmits, DrawerRootProps } from './rootOptions';

/**
 * A drawer opened from inside another drawer's content. Like `DrawerRoot`, and the parent drawer recedes as this one opens and follows its drag.
 */
</script>

<script setup lang="ts">
import type { DrawerRootEmits, DrawerRootProps } from './rootOptions';
import { provideDialogContext } from '../../dialog/composables/context';
import { injectDrawerContext, provideDrawerContext } from '../composables/context';
import { useDrawer } from '../composables/useDrawer';
import { DRAWER_ROOT_DEFAULTS, drawerRootOptions } from './rootOptions';

const props = withDefaults(defineProps<DrawerRootProps>(), DRAWER_ROOT_DEFAULTS);
const emit = defineEmits<DrawerRootEmits>();

defineSlots<{
  default?: (props: { open: boolean; close: () => void }) => unknown;
}>();

const drawer = useDrawer({ ...drawerRootOptions(props, emit), parent: injectDrawerContext() });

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
