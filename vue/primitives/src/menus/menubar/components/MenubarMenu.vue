<script lang="ts">
/**
 * A single pull-down menu within a `MenubarRoot`, pairing one `MenubarTrigger`
 * with its `MenubarContent`. Identified by `value` (auto-generated when
 * omitted). Renders no element.
 */
export interface MenubarMenuProps {
  /** Unique identifier of this menu in the bar; generated automatically when omitted. */
  value?: string;
  /** Base id for the trigger and content elements. */
  id?: string;
}
</script>

<script setup lang="ts">
import { providePopperContext } from '../../../overlays/popper/composables/context';
import { provideMenuContext } from '../../menu';
import { injectMenubarContext, provideMenubarMenuContext } from '../composables/context';
import { useMenubarMenu } from '../composables/useMenubarMenu';

const props = defineProps<MenubarMenuProps>();

defineSlots<{
  default?: (props: { open: boolean }) => unknown;
}>();

const api = useMenubarMenu({
  menubar: injectMenubarContext(),
  value: () => props.value,
  id: () => props.id,
});

provideMenubarMenuContext(api);
provideMenuContext(api);
providePopperContext(api.popper);
defineExpose({ open: api.open, value: api.value });

const { open: isOpen } = api;
</script>

<template>
  <slot :open="isOpen" />
</template>
