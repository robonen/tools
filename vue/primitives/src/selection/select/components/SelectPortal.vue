<script lang="ts">
/**
 * Teleports `SelectContent` to the document body (or `to`), mounted only while
 * the select is open or animating out (`forceMount` keeps it mounted).
 */
export interface SelectPortalProps {
  /** Teleport destination selector or element. @default `ConfigProvider` target, else `'body'` */
  to?: string | HTMLElement;
  /** Render inline instead of teleporting. */
  disabled?: boolean;
  /** Resolve `to` after the surrounding tree mounts. */
  defer?: boolean;
  /** Keep mounted while closed too. */
  forceMount?: boolean;
}
</script>

<script setup lang="ts">
import { useConfig } from '../../../utilities/config-provider/context';
import { injectSelectContext } from '../composables/context';

const { to, disabled = false, defer = false, forceMount = false } = defineProps<SelectPortalProps>();

const { rendered } = injectSelectContext();
const config = useConfig();
</script>

<template>
  <Teleport v-if="forceMount || rendered" :to="to ?? config.teleportTarget.value" :disabled="disabled" :defer="defer">
    <slot />
  </Teleport>
</template>
