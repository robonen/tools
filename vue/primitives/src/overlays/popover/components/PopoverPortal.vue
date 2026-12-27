<script lang="ts">
/**
 * Moves the content to the end of the page (or `to`), out of parents that
 * clip or stack it. Rendered while the popover is open and while the content
 * animates out.
 */
export interface PopoverPortalProps {
  /** Where to move the content: a selector or an element. @default the `ConfigProvider` target, else `'body'` */
  to?: string | HTMLElement;
  /** Render in place instead. */
  disabled?: boolean;
  /** Resolve `to` after the rest of the page mounts (for a target rendered by the same tree). */
  defer?: boolean;
  /** Keep it rendered while closed too. */
  forceMount?: boolean;
}
</script>

<script setup lang="ts">
import { useConfig } from '../../../utilities/config-provider/context';
import { injectPopoverContext } from '../composables/context';

const { to, disabled = false, defer = false, forceMount = false } = defineProps<PopoverPortalProps>();

const { rendered } = injectPopoverContext();
const config = useConfig();
</script>

<template>
  <Teleport v-if="forceMount || rendered" :to="to ?? config.teleportTarget.value" :disabled="disabled" :defer="defer">
    <slot />
  </Teleport>
</template>
