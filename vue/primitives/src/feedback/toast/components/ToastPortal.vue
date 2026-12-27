<script lang="ts">
/**
 * Teleports `ToastViewport` (or toast content) out of ancestor overflow and
 * stacking contexts into `to` (defaults to `ConfigProvider.teleportTarget`,
 * `'body'`).
 */
export interface ToastPortalProps {
  /** Teleport target selector or element. @default `ConfigProvider.teleportTarget` (`'body'`) */
  to?: string | HTMLElement;
  /** Render inline instead of teleporting. @default false */
  disabled?: boolean;
  /** Defer resolving `to` until after mount. @default false */
  defer?: boolean;
}
</script>

<script setup lang="ts">
import { useConfig } from '../../../utilities/config-provider/context';

const {
  to,
  disabled = false,
  defer = false,
} = defineProps<ToastPortalProps>();

const config = useConfig();

defineSlots<{
  default?: () => unknown;
}>();
</script>

<template>
  <Teleport
    :to="to ?? config.teleportTarget.value"
    :disabled="disabled"
    :defer="defer"
  >
    <slot />
  </Teleport>
</template>
