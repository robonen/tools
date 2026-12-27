<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * The panel revealed when its item's trigger is active. Teleports into the
 * shared `NavigationMenuViewport` when one is mounted (inline otherwise),
 * stays mounted during item-to-item viewport crossfades with `data-motion`,
 * supports arrow-key and `Tab` navigation across its links, and dismisses on
 * Escape or outside interaction.
 */
export interface NavigationMenuContentProps extends /* @vue-ignore */ PrimitiveAttributes {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`). @default 'div'
   */
  as?: string | Component;
  /** Keep mounted regardless of open state. @default false */
  forceMount?: boolean;
  /** Block pointer events outside the panel while open. @default false */
  disableOutsidePointerEvents?: boolean;
}

export interface NavigationMenuContentEmits {
  escapeKeyDown: [event: KeyboardEvent];
  pointerDownOutside: [event: PointerEvent | MouseEvent];
  focusOutside: [event: FocusEvent];
  interactOutside: [event: PointerEvent | MouseEvent | FocusEvent];
  dismiss: [];
  pointerEnterContent: [];
  pointerLeaveContent: [];
}

export type NavigationMenuContentImplProps = NavigationMenuContentProps;
export type NavigationMenuContentImplEmits = NavigationMenuContentEmits;
</script>

<script setup lang="ts">
import type { PartBindings } from '../../../core/parts';
import { mergeProps, useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectNavigationMenuItemContext, provideNavigationMenuContentContext } from '../composables/context';
import { useNavigationMenuContent } from '../composables/useNavigationMenuContent';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<NavigationMenuContentProps>(), {
  as: 'div',
  forceMount: undefined,
  disableOutsidePointerEvents: undefined,
});
const emit = defineEmits<NavigationMenuContentEmits>();
const attrs: Record<string, unknown> = useAttrs();

const api = useNavigationMenuContent({
  item: injectNavigationMenuItemContext(),
  forceMount: () => props.forceMount,
  disableOutsidePointerEvents: () => props.disableOutsidePointerEvents,
  onEscapeKeyDown: event => emit('escapeKeyDown', event),
  onPointerDownOutside: event => emit('pointerDownOutside', event),
  onFocusOutside: event => emit('focusOutside', event),
  onInteractOutside: event => emit('interactOutside', event),
  onDismiss: () => emit('dismiss'),
  onPointerEnterContent: () => emit('pointerEnterContent'),
  onPointerLeaveContent: () => emit('pointerLeaveContent'),
});

provideNavigationMenuContentContext(api);
defineExpose({ $el: api.element, element: api.element });

const { rendered, viewport, parts: { content } } = api;

defineSlots<{
  default?: (props: { props: PartBindings }) => unknown;
}>();
</script>

<template>
  <Teleport v-if="rendered" :to="viewport ?? 'body'" :disabled="!viewport">
    <TemplateMerge v-if="as === 'template'" :part="mergeProps(attrs, content)">
      <slot :props="mergeProps(attrs, content)" />
    </TemplateMerge>
    <div v-else-if="as === 'div'" v-bind="mergeProps(attrs, content)" :ref="content.ref">
      <slot :props="mergeProps(attrs, content)" />
    </div>
    <component :is="as" v-else v-bind="mergeProps(attrs, content)" :ref="content.ref">
      <slot :props="mergeProps(attrs, content)" />
    </component>
  </Teleport>
</template>
