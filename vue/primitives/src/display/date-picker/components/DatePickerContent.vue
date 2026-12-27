<script lang="ts">
import type { PopperContentProps } from '../../../overlays/popper/components/PopperContent.vue';
import type { DatePickerPortalProps } from './DatePickerPortal.vue';

/**
 * Floating `role="dialog"` popover panel containing the calendar. Auto-portals
 * to `ConfigProvider.teleportTarget` (`'body'`) unless wrapped in
 * `DatePickerPortal` or passed `:portal="false"`. Lazily instantiates Popper
 * positioning, focus trapping, and dismissal layers only while open (or
 * `forceMount`), so closed date-pickers pay zero overlay overhead.
 */
export interface DatePickerContentProps extends PopperContentProps {
  /** Keep mounted while closed for custom animations. @default false */
  forceMount?: boolean;
  /** Configure or disable built-in auto-portaling (`false` renders inline). @default true */
  portal?: boolean | Omit<DatePickerPortalProps, 'forceMount'>;
}

export interface DatePickerContentEmits {
  openAutoFocus: [event: Event];
  closeAutoFocus: [event: Event];
  escapeKeyDown: [event: KeyboardEvent];
  pointerDownOutside: [event: PointerEvent | MouseEvent];
  focusOutside: [event: FocusEvent];
  interactOutside: [event: PointerEvent | MouseEvent | FocusEvent];
  dismiss: [];
  placed: [];
}
</script>

<script setup lang="ts">
import type { PartBindings } from '../../../core/parts';
import { computed, useAttrs } from 'vue';
import { useConfig } from '../../../utilities/config-provider/context';
import { injectDatePickerContext, injectDatePickerPortalContext } from '../composables/context';
import DatePickerContentImpl from './DatePickerContentImpl.vue';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<DatePickerContentProps>(), {
  as: 'div',
  forceMount: undefined,
  portal: true,
  sideFlip: undefined,
  alignFlip: undefined,
  avoidCollisions: undefined,
  hideShiftedArrow: undefined,
  hideWhenDetached: undefined,
  disableUpdateOnLayoutShift: undefined,
  prioritizePosition: undefined,
});

const emit = defineEmits<DatePickerContentEmits>();
const attrs: Record<string, unknown> = useAttrs();

const picker = injectDatePickerContext();
const inExplicitPortal = injectDatePickerPortalContext(null) === true;
const config = useConfig();

const shouldMount = computed<boolean>(() =>
  props.forceMount === true || picker.rendered.value);

const portalDisabled = computed<boolean>(() => {
  if (inExplicitPortal || props.portal === false)
    return true;
  if (typeof props.portal === 'object')
    return Boolean(props.portal.disabled);
  return false;
});

const portalTo = computed<string | HTMLElement>(() => {
  if (typeof props.portal === 'object' && props.portal.to !== undefined)
    return props.portal.to;
  return config.teleportTarget.value;
});

const portalDefer = computed<boolean>(() =>
  typeof props.portal === 'object' ? Boolean(props.portal.defer) : false);

defineExpose({ $el: picker.contentElement, element: picker.contentElement });

defineSlots<{
  default?: (props: { props: PartBindings }) => unknown;
}>();
</script>

<template>
  <Teleport
    v-if="shouldMount"
    :to="portalTo"
    :disabled="portalDisabled"
    :defer="portalDefer"
  >
    <DatePickerContentImpl
      v-slot="{ props: slotProps }"
      :as="as"
      :force-mount="forceMount"
      :side="side"
      :side-offset="sideOffset"
      :side-flip="sideFlip"
      :align="align"
      :align-offset="alignOffset"
      :align-flip="alignFlip"
      :avoid-collisions="avoidCollisions"
      :collision-boundary="collisionBoundary"
      :collision-padding="collisionPadding"
      :arrow-padding="arrowPadding"
      :hide-shifted-arrow="hideShiftedArrow"
      :sticky="sticky"
      :hide-when-detached="hideWhenDetached"
      :position-strategy="positionStrategy"
      :update-position-strategy="updatePositionStrategy"
      :disable-update-on-layout-shift="disableUpdateOnLayoutShift"
      :prioritize-position="prioritizePosition"
      :reference="reference"
      :panel-attrs="attrs"
      @placed="emit('placed')"
      @open-auto-focus="emit('openAutoFocus', $event)"
      @close-auto-focus="emit('closeAutoFocus', $event)"
      @escape-key-down="emit('escapeKeyDown', $event)"
      @pointer-down-outside="emit('pointerDownOutside', $event)"
      @focus-outside="emit('focusOutside', $event)"
      @interact-outside="emit('interactOutside', $event)"
      @dismiss="emit('dismiss')"
    >
      <slot :props="slotProps" />
    </DatePickerContentImpl>
  </Teleport>
</template>
