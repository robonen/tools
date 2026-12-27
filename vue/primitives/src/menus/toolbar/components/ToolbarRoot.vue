<script lang="ts">
import type { Keymap } from '@robonen/vue';
import type { Component } from 'vue';
import type { RovingAction } from '../../../core/behaviors/useRovingFocus';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Direction } from '../../../utilities/config-provider';
import type { ToolbarOrientation } from '../composables/useToolbar';

/**
 * A keyboard-navigable strip of controls — buttons, toggle groups, links, and
 * separators (`role="toolbar"`). Acts as a single tab stop: Tab enters on the
 * active control, arrow keys (and Home, End, PageUp, PageDown) roam across
 * enabled items, and Shift+Tab exits cleanly.
 */
export interface ToolbarRootProps extends /* @vue-ignore */ PrimitiveAttributes {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`). @default 'div'
   */
  as?: string | Component;
  /** Layout and arrow-navigation axis. @default 'horizontal' */
  orientation?: ToolbarOrientation;
  /** Reading direction (`'ltr'` or `'rtl'`). */
  dir?: Direction;
  /** Wrap arrow navigation at the ends. @default true */
  loop?: boolean;
  /** Disables every control in the toolbar. @default false */
  disabled?: boolean;
  /** Controlled id of the item currently holding the tab stop (`v-model:currentTabStopId`). */
  currentTabStopId?: string | null;
  /** Initial tab-stop item id while uncontrolled. */
  defaultCurrentTabStopId?: string;
  /** Prevent scrolling the target item into view on group entry focus. @default false */
  preventScrollOnEntryFocus?: boolean;
  /** Extra key bindings for roving navigation (`null` disables a key). */
  keymap?: Keymap<RovingAction>;
}

export interface ToolbarRootEmits {
  /** Fired when keyboard focus lands on the toolbar container before moving to the active item. */
  entryFocus: [event: Event];
  /** The active tab-stop item id changed (`v-model:currentTabStopId`). */
  'update:currentTabStopId': [value: string | null | undefined];
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideToolbarContext } from '../composables/context';
import { useToolbar } from '../composables/useToolbar';

const props = withDefaults(defineProps<ToolbarRootProps>(), {
  as: 'div',
  loop: undefined,
  disabled: undefined,
  currentTabStopId: undefined,
  preventScrollOnEntryFocus: undefined,
});
const emit = defineEmits<ToolbarRootEmits>();

const api = useToolbar({
  orientation: () => props.orientation,
  dir: () => props.dir,
  loop: () => props.loop,
  disabled: () => props.disabled,
  currentTabStopId: () => props.currentTabStopId,
  defaultCurrentTabStopId: props.defaultCurrentTabStopId,
  preventScrollOnEntryFocus: () => props.preventScrollOnEntryFocus,
  keymap: () => props.keymap,
  onEntryFocus: event => emit('entryFocus', event),
  onTabStopChange: id => emit('update:currentTabStopId', id),
});

provideToolbarContext(api);
defineExpose({ $el: api.element, element: api.element, currentTabStopId: api.currentTabStopId });

const { parts: { root } } = api;

defineSlots<{
  default?: (props: { props: typeof root.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot :props="root" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot :props="root" />
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" />
  </component>
</template>
