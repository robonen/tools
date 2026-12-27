<script lang="ts">
/**
 * Teleports `ComboboxContent` into `body` (or `ConfigProvider.teleportTarget`)
 * only while the combobox popup is rendered (`open`, exiting animation, or
 * `forceMount`). Renders nothing while closed.
 */
export interface ComboboxPortalProps {
  /** Teleport destination selector or element. @default `ConfigProvider` target, else `'body'` */
  to?: string | HTMLElement;
  /** Render inline instead of teleporting. @default false */
  disabled?: boolean;
  /** Resolve `to` after the surrounding tree mounts. @default false */
  defer?: boolean;
  /** Keep the portal mounted while closed. @default false */
  forceMount?: boolean;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { useConfig } from '../../../utilities/config-provider';
import { injectComboboxContext } from '../composables/context';

const props = withDefaults(defineProps<ComboboxPortalProps>(), {
  disabled: false,
  defer: false,
  forceMount: false,
});

const config = useConfig();
const combobox = injectComboboxContext();

const target = computed(() => props.to ?? config.teleportTarget.value);
const shouldRender = computed(() => props.forceMount || combobox.contentRendered.value);
</script>

<template>
  <Teleport
    v-if="shouldRender && target"
    :to="target"
    :disabled="props.disabled"
    :defer="props.defer"
  >
    <slot />
  </Teleport>
</template>
