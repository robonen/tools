<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { CalendarCellTriggerSlotProps } from '../composables/useCalendar';

export type { CalendarCellTriggerSlotProps };

/** Focusable, clickable day button (`role="button"`) inside `CalendarCell`. */
export interface CalendarCellTriggerProps extends PrimitiveProps, /* @vue-ignore */ PrimitiveAttributes {
  /** Day represented by this trigger. */
  day: Date;
  /** Month this cell belongs to (defaults to enclosing `CalendarGrid`). */
  month?: Date;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectCalendarContext, injectCalendarGridContext } from '../composables/context';
import { useCalendarCellTrigger } from '../composables/useCalendarParts';

const props = withDefaults(defineProps<CalendarCellTriggerProps>(), {
  as: 'div',
  month: undefined,
});

const calendar = injectCalendarContext();
const grid = injectCalendarGridContext(null);
const api = useCalendarCellTrigger({
  calendar,
  grid,
  day: () => props.day,
  month: () => props.month,
});

const { slotProps, parts: { trigger } } = api;

defineExpose({
  $el: api.element,
  element: api.element,
});

defineSlots<{
  default?: (props: CalendarCellTriggerSlotProps & { props: typeof trigger.value }) => unknown;
}>();
</script>

<template>
  <div
    v-if="as === 'div'"
    v-bind="trigger"
    :ref="trigger.ref"
  >
    <slot
      :props="trigger"
      :day-value="slotProps.dayValue"
      :disabled="slotProps.disabled"
      :selected="slotProps.selected"
      :today="slotProps.today"
      :outside-view="slotProps.outsideView"
      :outside-visible-view="slotProps.outsideVisibleView"
      :unavailable="slotProps.unavailable"
    >
      {{ slotProps.dayValue }}
    </slot>
  </div>
  <TemplateMerge
    v-else-if="as === 'template'"
    :part="trigger"
  >
    <slot
      :props="trigger"
      :day-value="slotProps.dayValue"
      :disabled="slotProps.disabled"
      :selected="slotProps.selected"
      :today="slotProps.today"
      :outside-view="slotProps.outsideView"
      :outside-visible-view="slotProps.outsideVisibleView"
      :unavailable="slotProps.unavailable"
    />
  </TemplateMerge>
  <Primitive
    v-else
    :as="as"
    v-bind="trigger"
    :ref="trigger.ref"
  >
    <slot
      :props="trigger"
      :day-value="slotProps.dayValue"
      :disabled="slotProps.disabled"
      :selected="slotProps.selected"
      :today="slotProps.today"
      :outside-view="slotProps.outsideView"
      :outside-visible-view="slotProps.outsideVisibleView"
      :unavailable="slotProps.unavailable"
    >
      {{ slotProps.dayValue }}
    </slot>
  </Primitive>
</template>
