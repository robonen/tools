<script lang="ts">
/**
 * Moves the tooltip to the end of the page (or `to`), out of parents that clip
 * or stack it. Rendered while the tooltip is open and while it animates out.
 */
export interface TooltipPortalProps {
  /** Where to move the tooltip: a selector or an element. @default the `ConfigProvider` target, else `'body'` */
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
import { injectTooltipContext } from '../composables/context';

const { to, disabled = false, defer = false, forceMount = false } = defineProps<TooltipPortalProps>();

const { rendered } = injectTooltipContext();
const config = useConfig();
</script>

<template>
  <Teleport v-if="forceMount || rendered" :to="to ?? config.teleportTarget.value" :disabled="disabled" :defer="defer">
    <slot />
  </Teleport>
</template>
