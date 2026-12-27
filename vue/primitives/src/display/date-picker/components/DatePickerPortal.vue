<script lang="ts">
/**
 * Explicit portal boundary for `DatePickerContent`. `DatePickerContent`
 * auto-portals by default unless wrapped in `DatePickerPortal` or given
 * `:portal="false"`.
 */
export interface DatePickerPortalProps {
  /** Teleport target selector or element. @default `ConfigProvider.teleportTarget` (`'body'`) */
  to?: string | HTMLElement;
  /** Render inline instead of teleporting. @default false */
  disabled?: boolean;
  /** Defer resolving `to` until after mount. @default false */
  defer?: boolean;
  /** Keep mounted even while closed. @default false */
  forceMount?: boolean;
}
</script>

<script setup lang="ts">
import { useConfig } from '../../../utilities/config-provider/context';
import { injectDatePickerContext, provideDatePickerPortalContext } from '../composables/context';

const {
  to,
  disabled = false,
  defer = false,
  forceMount = false,
} = defineProps<DatePickerPortalProps>();

const { rendered } = injectDatePickerContext();
const config = useConfig();

provideDatePickerPortalContext(true);
</script>

<template>
  <Teleport
    v-if="forceMount || rendered"
    :to="to ?? config.teleportTarget.value"
    :disabled="disabled"
    :defer="defer"
  >
    <slot />
  </Teleport>
</template>
